// Kleiner Supabase-Client ohne externe Bibliothek (nur fetch).
// ZUGANGSDATEN: Project URL und Publishable Key aus Supabase → Project Settings → API.
// Beide sind öffentlich und dürfen im Code stehen; geschützt wird über die Zugriffsregeln (RLS).
window.SB_CONFIG = {
  url: "https://sbnlipedesqxpehxxxlq.supabase.co",
  key: "sb_publishable_Jsy4nzvDG4GFls_mmWFewg_wFtHjWUk",
};

window.SB = (() => {
  const C = window.SB_CONFIG;
  const ready = () => !!(C.url && C.key);
  const STORE = "srboss-admin-session";
  const BUCKET = "galerie";

  let session = null;
  try { session = JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e) { session = null; }

  function save(s) {
    session = s ? { access_token: s.access_token, refresh_token: s.refresh_token,
      expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (Number(s.expires_in) || 3600),
      email: (s.user && s.user.email) || (session && session.email) || "" } : null;
    if (session) localStorage.setItem(STORE, JSON.stringify(session));
    else localStorage.removeItem(STORE);
  }

  async function req(path, { method = "GET", body, headers = {}, auth = false, raw = false } = {}) {
    const h = { apikey: C.key, ...headers };
    if (auth) {
      await fresh();
      if (!session) throw new Error("Bitte erneut anmelden.");
      h.Authorization = "Bearer " + session.access_token;
    }
    if (body !== undefined && !raw) { h["Content-Type"] = "application/json"; body = JSON.stringify(body); }
    const r = await fetch(C.url + path, { method, headers: h, body });
    const text = await r.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!r.ok) {
      const msg = (data && (data.msg || data.message || data.error_description || data.error)) || ("Fehler " + r.status);
      const err = new Error(msg); err.status = r.status; err.code = data && (data.error_code || data.code); throw err;
    }
    return data;
  }

  async function fresh() {
    if (!session) return;
    if (session.expires_at - 60 > Date.now() / 1000) return;
    try {
      save(await req("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: session.refresh_token } }));
    } catch (e) { save(null); }
  }

  return {
    ready,
    get session() { return session; },
    // --- Anmeldung ---
    async login(email, password) {
      save(await req("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } }));
    },
    async logout() {
      try { await req("/auth/v1/logout", { method: "POST", auth: true }); } catch (e) { /* egal */ }
      save(null);
    },
    async forgot(email, redirectTo) {
      await req("/auth/v1/recover?redirect_to=" + encodeURIComponent(redirectTo), { method: "POST", body: { email } });
    },
    // Link aus der "Passwort vergessen"-Mail: Tokens stehen im #-Teil der Adresse
    takeRecoveryFromUrl() {
      const p = new URLSearchParams(location.hash.slice(1));
      if (p.get("error_description")) { history.replaceState(null, "", location.pathname); return { error: p.get("error_description") }; }
      if (!p.get("access_token")) return null;
      save({ access_token: p.get("access_token"), refresh_token: p.get("refresh_token"),
        expires_at: Number(p.get("expires_at")) || undefined, expires_in: p.get("expires_in") });
      history.replaceState(null, "", location.pathname);
      return { type: p.get("type") };
    },
    async setPassword(password) {
      const u = await req("/auth/v1/user", { method: "PUT", body: { password }, auth: true });
      if (u && u.email) { session.email = u.email; save(session); }
    },
    async me() {
      const u = await req("/auth/v1/user", { auth: true });
      if (u && u.email) { session.email = u.email; save(session); }
      return u;
    },
    async isAdmin() {
      return await req("/rest/v1/rpc/is_admin", { method: "POST", body: {}, auth: true });
    },
    // --- Galerie ---
    publicUrl(pfad) { return C.url + "/storage/v1/object/public/" + BUCKET + "/" + pfad.split("/").map(encodeURIComponent).join("/"); },
    imageSrc(b) { return b.pfad ? this.publicUrl(b.pfad) : b.url; },
    async list(table = "galerie", auth = false) {
      // Mit Anmeldung kommen auch Bilder, die noch auf Freigabe warten
      return await req("/rest/v1/" + table + "?select=*&order=sort.asc,id.desc", { auth });
    },
    async add(row, table = "galerie") {
      const r = await req("/rest/v1/" + table, { method: "POST", body: row, auth: true, headers: { Prefer: "return=representation" } });
      return r && r[0];
    },
    async update(id, fields, table = "galerie") {
      await req("/rest/v1/" + table + "?id=eq." + id, { method: "PATCH", body: fields, auth: true });
    },
    async remove(row, table = "galerie") {
      await req("/rest/v1/" + table + "?id=eq." + row.id, { method: "DELETE", auth: true });
      for (const p of [row.pfad, row.vorher_pfad, row.nachher_pfad].filter(Boolean)) {
        try { await req("/storage/v1/object/" + BUCKET + "/" + p, { method: "DELETE", auth: true }); } catch (e) { /* Datei evtl. schon weg */ }
      }
    },
    // Instagram-Abgleich sofort starten (Server-Funktion "insta-sync")
    async syncInstagram() { return await req("/functions/v1/insta-sync", { method: "POST", body: {}, auth: true }); },
    src(pfad, url) { return pfad ? this.publicUrl(pfad) : url; },
    async upload(pfad, blob) {
      await req("/storage/v1/object/" + BUCKET + "/" + pfad, { method: "POST", body: blob, raw: true, auth: true,
        headers: { "Content-Type": blob.type || "image/jpeg", "x-upsert": "false", "cache-control": "max-age=31536000" } });
    },
  };
})();
