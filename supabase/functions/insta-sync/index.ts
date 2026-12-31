// INSTAGRAM-ABGLEICH
// Holt neue Beiträge über die offizielle Instagram-Schnittstelle, lässt sie von Claude
// auswerten und trägt sie in die Galerie ein. Start: stündlich per Cron oder über admin.html.
// Benötigte Secrets: INSTAGRAM_TOKEN, ANTHROPIC_API_KEY (siehe supabase/INSTAGRAM.md)
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";
import { auswerten, laden, zuschneiden } from "./bild.ts";

const IG = "https://graph.instagram.com";
const URL_ = Deno.env.get("SUPABASE_URL")!;
const PRO_LAUF = 1; // Bildbearbeitung braucht Rechenzeit (Grenze: 2 s je Aufruf)
const MAX_VERSUCHE = 3;
// Erlaubte Absender für den Knopf in admin.html. Eigene Domain als Secret WEBSITE_URL eintragen.
const SEITEN = ["https://jg139725.github.io", (Deno.env.get("WEBSITE_URL") ?? "").replace(/\/+$/, "")].filter(Boolean);
const cors = (req: Request) => {
  const von = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": SEITEN.includes(von) ? von : SEITEN[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};

type Medium = { media_type: string; media_url?: string };
type Beitrag = Medium & { id: string; shortcode: string; caption?: string; timestamp: string; children?: { data: Medium[] } };
type Aufgabe = { id: string; url: string; caption: string };

function geheim(neu: string, alt: string): string {
  const liste = Deno.env.get(neu);
  if (liste) { try { const k = JSON.parse(liste); if (k.default) return k.default; } catch { /* altes Format */ } }
  return Deno.env.get(alt) ?? "";
}

async function darf(req: Request, db: SupabaseClient): Promise<boolean> {
  const cron = req.headers.get("x-sync-secret");
  if (cron) {
    const { data } = await db.rpc("insta_sync_secret");
    return typeof data === "string" && data.length >= 32 && data === cron;
  }
  const auth = req.headers.get("authorization");
  if (!auth) return false;
  const nutzer = createClient(URL_, geheim("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY"), { global: { headers: { Authorization: auth } } });
  const { data } = await nutzer.rpc("is_admin");
  return data === true;
}

/** Liest den Instagram-Zugang und verlängert ihn wöchentlich (er gilt jeweils 60 Tage). */
async function zugang(db: SupabaseClient): Promise<string> {
  const { data, error } = await db.from("insta_zugang").select("token, erneuert").eq("id", 1).maybeSingle();
  if (error) throw new Error("Zugang nicht lesbar: " + error.message);
  let token = data?.token as string | undefined;
  if (!token) {
    token = Deno.env.get("INSTAGRAM_TOKEN");
    if (!token) throw new Error("INSTAGRAM_TOKEN fehlt");
    await db.from("insta_zugang").insert({ id: 1, token });
    return token;
  }
  if (Date.now() - Date.parse(data!.erneuert) > 7 * 864e5) {
    const r = await fetch(`${IG}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`);
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.access_token) {
      token = j.access_token as string;
      await db.from("insta_zugang").update({ token, erneuert: new Date().toISOString() }).eq("id", 1);
    } else console.error("Instagram-Zugang nicht verlängert:", r.status);
  }
  return token;
}

async function beitraege(token: string): Promise<Aufgabe[]> {
  const felder = "id,shortcode,caption,media_type,media_url,timestamp,children{media_type,media_url}";
  const r = await fetch(`${IG}/me/media?fields=${encodeURIComponent(felder)}&limit=30&access_token=${encodeURIComponent(token)}`);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("Instagram antwortet mit Fehler " + r.status + ": " + (j?.error?.message ?? ""));
  const liste = (j.data as Beitrag[]).sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp)); // älteste zuerst
  return liste.flatMap((p) => {
    const medien = p.media_type === "CAROUSEL_ALBUM" ? p.children?.data ?? [] : [p];
    return medien.flatMap((m, i) => m.media_type === "IMAGE" && m.media_url
      ? [{ id: i ? `${p.shortcode}#${i + 1}` : p.shortcode, url: m.media_url, caption: p.caption ?? "" }] : []);
  });
}

async function uebernehmen(db: SupabaseClient, ki: Anthropic, a: Aufgabe) {
  const r = await fetch(a.url);
  if (!r.ok) throw new Error("Bild nicht ladbar: " + r.status);
  const { bild, jpeg } = await laden(new Uint8Array(await r.arrayBuffer()));
  const b = await auswerten(ki, bild, jpeg, a.caption);
  if (b.typ === "ungeeignet") return { ergebnis: "uebersprungen", wartet: false };

  const sichtbar = b.sicher && !b.kind_erkennbar;
  const basis = "insta/" + a.id.replace("#", "-");
  const hoch = async (pfad: string, daten: Uint8Array) => {
    const { error } = await db.storage.from("galerie").upload(pfad, daten, { contentType: "image/jpeg", upsert: true, cacheControl: "31536000" });
    if (error) throw new Error("Hochladen: " + error.message);
    return pfad;
  };
  const paar = b.typ === "vorher_nachher";
  const tabelle = paar ? "vorher_nachher" : "galerie";
  const zeile = paar
    ? {
      vorher_pfad: await hoch(basis + "-v.jpg", await zuschneiden(bild, b.vorher!)),
      nachher_pfad: await hoch(basis + "-n.jpg", await zuschneiden(bild, b.nachher!)),
      ort: "galerie",
    }
    : { pfad: await hoch(basis + ".jpg", jpeg) };
  const { data: erste } = await db.from(tabelle).select("sort").order("sort").limit(1).maybeSingle();
  const { error } = await db.from(tabelle).insert({ ...zeile, text: b.text, kategorie: b.kategorie, sichtbar, insta_id: a.id, sort: (erste?.sort ?? 1) - 1 });
  if (error && error.code !== "23505") throw new Error("Eintragen: " + error.message); // 23505 = schon vorhanden
  return { ergebnis: paar ? "paar" : "bild", wartet: !sichtbar };
}

export async function abgleich(db: SupabaseClient, ki: Anthropic) {
  const alle = await beitraege(await zugang(db));
  const { data: log, error } = await db.from("insta_log").select("insta_id, ergebnis, versuche").in("insta_id", alle.map((a) => a.id));
  if (error) throw new Error("Protokoll nicht lesbar: " + error.message);
  const stand = new Map(log.map((l) => [l.insta_id as string, l]));
  const neu = alle.filter((a) => { const l = stand.get(a.id); return !l || (l.ergebnis === "fehler" && l.versuche < MAX_VERSUCHE); });
  const erg = { paare: 0, bilder: 0, wartet: 0, uebersprungen: 0, fehler: 0, offen: Math.max(0, neu.length - PRO_LAUF) };
  for (const a of neu.slice(0, PRO_LAUF)) {
    const versuche = (stand.get(a.id)?.versuche ?? 0) + 1;
    let ergebnis = "fehler", hinweis = "";
    try {
      const r = await uebernehmen(db, ki, a);
      ergebnis = r.ergebnis;
      if (r.wartet) { erg.wartet++; hinweis = "wartet auf Freigabe"; }
      if (ergebnis === "paar") erg.paare++; else if (ergebnis === "bild") erg.bilder++; else erg.uebersprungen++;
    } catch (e) {
      erg.fehler++;
      hinweis = String((e as Error).message ?? e).slice(0, 300);
      console.error(a.id, hinweis);
    }
    await db.from("insta_log").upsert({ insta_id: a.id, ergebnis, hinweis, versuche, zeit: new Date().toISOString() });
  }
  return erg;
}

if (import.meta.main) {
  Deno.serve(async (req) => {
    const antwort = (d: unknown, status = 200) => Response.json(d, { status, headers: cors(req) });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
    if (req.method !== "POST") return antwort({ message: "Nur POST" }, 405);
    const db = createClient(URL_, geheim("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"));
    if (!await darf(req, db)) return antwort({ message: "Keine Berechtigung" }, 401);
    try { return antwort(await abgleich(db, new Anthropic())); }
    catch (e) { console.error(e); return antwort({ message: String((e as Error).message ?? e) }, 500); }
  });
}
