// Galerie-Verwaltung: Anmelden, Passwort vergessen, Bilder hochladen/bearbeiten/löschen
(() => {
  const KATEGORIEN = ["Damen", "Herren", "Farbe", "Salon"];
  const MAX = 1600;
  const $ = (id) => document.getElementById(id);
  const views = ["vSetup", "vLogin", "vForgot", "vNewPass", "vDash"];
  let rows = [];

  function go(v) {
    views.forEach((x) => { $(x).hidden = x !== v; });
    $("logoutBtn").hidden = v !== "vDash";
    if (v !== "vDash") $("newPassBack").hidden = true;
  }
  function msg(text, type = "ok") {
    const m = $("msg");
    if (!text) { m.hidden = true; return; }
    m.textContent = text;
    m.className = "admin-msg " + type;
    m.hidden = false;
    m.scrollIntoView({ block: "nearest" });
  }
  function deutsch(e) {
    const t = String((e && e.message) || e);
    if (/invalid login credentials/i.test(t)) return "E-Mail oder Passwort ist falsch.";
    if (/email not confirmed/i.test(t)) return "Diese E-Mail-Adresse ist noch nicht bestätigt.";
    if (/rate limit|too many|security purposes/i.test(t)) return "Zu viele Versuche. Bitte in ein paar Minuten erneut probieren.";
    if (/should be different/i.test(t)) return "Das neue Passwort muss sich vom alten unterscheiden.";
    if (/password should be at least|weak/i.test(t)) return "Das Passwort ist zu kurz oder zu einfach.";
    if (/jwt|expired|anmelden/i.test(t)) return "Ihre Sitzung ist abgelaufen. Bitte neu anmelden.";
    if (/row-level security|violates|permission|unauthorized/i.test(t)) return "Keine Berechtigung für diese Aktion.";
    if (/failed to fetch|network/i.test(t)) return "Keine Verbindung. Bitte Internet prüfen.";
    return "Fehler: " + t;
  }
  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.textContent; btn.textContent = label || "Bitte warten …"; btn.disabled = true; }
    else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
  }

  // ---------- Start ----------
  async function start() {
    if (!SB.ready()) return go("vSetup");
    const rec = SB.takeRecoveryFromUrl();
    if (rec && rec.error) { go("vForgot"); return msg("Der Link ist ungültig oder abgelaufen. Bitte neu anfordern.", "err"); }
    if (rec && rec.type === "recovery") { go("vNewPass"); return msg("Bitte legen Sie jetzt ein neues Passwort fest."); }
    if (SB.session) {
      try { await SB.me(); return enterDash(); } catch (e) { await SB.logout(); }
    }
    go("vLogin");
  }

  async function enterDash() {
    let admin = false;
    try { admin = await SB.isAdmin(); } catch (e) { admin = false; }
    if (!admin) {
      await SB.logout();
      go("vLogin");
      return msg("Dieses Konto hat keine Berechtigung, die Galerie zu verwalten.", "err");
    }
    $("who").textContent = SB.session.email || "";
    go("vDash");
    await Promise.all([load(), loadVN()]);
  }

  // ---------- Formulare ----------
  $("fLogin").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("lEmail").value.trim(), pass = $("lPass").value;
    if (!email || !pass) return msg("Bitte E-Mail und Passwort eingeben.", "err");
    const b = e.submitter; busy(b, true, "Anmelden …");
    try { await SB.login(email, pass); $("lPass").value = ""; msg(""); await enterDash(); }
    catch (err) { msg(deutsch(err), "err"); }
    finally { busy(b, false); }
  });

  $("toForgot").addEventListener("click", () => { $("fEmail").value = $("lEmail").value; msg(""); go("vForgot"); });
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => { msg(""); go(b.dataset.go); }));

  $("fForgot").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("fEmail").value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return msg("Bitte eine gültige E-Mail-Adresse eingeben.", "err");
    const b = e.submitter; busy(b, true, "Senden …");
    const back = location.origin + location.pathname;
    try {
      await SB.forgot(email, back);
      msg("Falls ein Konto mit dieser Adresse existiert, ist jetzt eine E-Mail mit Link unterwegs. Bitte auch im Spam-Ordner nachsehen.");
      go("vLogin");
    } catch (err) { msg(deutsch(err), "err"); }
    finally { busy(b, false); }
  });

  $("fNewPass").addEventListener("submit", async (e) => {
    e.preventDefault();
    const p1 = $("nPass").value, p2 = $("nPass2").value;
    if (p1.length < 8) return msg("Das Passwort braucht mindestens 8 Zeichen.", "err");
    if (p1 !== p2) return msg("Die beiden Passwörter stimmen nicht überein.", "err");
    const b = e.submitter; busy(b, true, "Speichern …");
    try {
      await SB.setPassword(p1);
      $("nPass").value = $("nPass2").value = "";
      msg("Neues Passwort gespeichert.");
      await enterDash();
    } catch (err) { msg(deutsch(err), "err"); }
    finally { busy(b, false); }
  });

  $("toChangePass").addEventListener("click", () => { msg(""); go("vNewPass"); $("newPassBack").hidden = false; });
  $("logoutBtn").addEventListener("click", async () => { await SB.logout(); msg("Sie sind abgemeldet."); go("vLogin"); });

  // ---------- Galerie-Liste ----------
  function catOptions(sel, current) {
    const cats = [...new Set([...KATEGORIEN, ...rows.map((r) => r.kategorie)].filter(Boolean))];
    sel.innerHTML = "";
    cats.forEach((c) => { const o = document.createElement("option"); o.value = o.textContent = c; if (c === current) o.selected = true; sel.appendChild(o); });
  }

  async function load() {
    try { rows = await SB.list("galerie", true); } catch (err) { return msg(deutsch(err), "err"); }
    catOptions($("uCat"), $("uCat").value || KATEGORIEN[0]);
    render();
  }

  function render() {
    const list = $("list");
    list.innerHTML = "";
    $("count").textContent = "(" + rows.length + ")";
    rows.forEach((r, i) => {
      const li = document.createElement("li");
      li.className = "admin-item";
      const img = document.createElement("img");
      img.src = SB.imageSrc(r); img.alt = ""; img.loading = "lazy";
      const fields = document.createElement("div");
      fields.className = "admin-fields";
      const t = document.createElement("input");
      t.type = "text"; t.value = r.text || ""; t.maxLength = 120; t.placeholder = "Beschreibung"; t.setAttribute("aria-label", "Beschreibung");
      const s = document.createElement("select"); s.setAttribute("aria-label", "Kategorie");
      catOptions(s, r.kategorie);
      const saveField = async (f, v) => {
        try { await SB.update(r.id, { [f]: v }); r[f] = v; msg("Gespeichert."); }
        catch (err) { msg(deutsch(err), "err"); }
      };
      t.addEventListener("change", () => saveField("text", t.value.trim()));
      s.addEventListener("change", () => saveField("kategorie", s.value));
      fields.append(t, s);

      const tools = document.createElement("div");
      tools.className = "admin-tools";
      const up = tbtn("↑", "Nach oben", i === 0, () => move(i, -1));
      const down = tbtn("↓", "Nach unten", i === rows.length - 1, () => move(i, 1));
      const del = tbtn("Löschen", "Bild löschen", false, async () => {
        if (!confirm("Dieses Bild wirklich aus der Galerie löschen?")) return;
        try { await SB.remove(r); rows.splice(i, 1); render(); msg("Bild gelöscht."); }
        catch (err) { msg(deutsch(err), "err"); }
      });
      del.classList.add("danger");
      tools.append(...freigabe(r, "galerie", li, render), up, down, del);
      li.append(img, fields, tools);
      list.appendChild(li);
    });
  }
  function tbtn(label, aria, disabled, fn) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label; b.setAttribute("aria-label", aria); b.disabled = disabled; b.className = "tbtn";
    b.addEventListener("click", fn);
    return b;
  }

  // Bilder, bei denen die Erkennung unsicher war, erscheinen erst nach Freigabe
  function freigabe(r, table, li, redraw) {
    if (r.sichtbar !== false) return [];
    li.classList.add("wartet");
    const b = tbtn("Freigeben", "Bild freigeben und anzeigen", false, async () => {
      try { await SB.update(r.id, { sichtbar: true }, table); r.sichtbar = true; redraw(); msg("Freigegeben – das Bild ist jetzt sichtbar."); }
      catch (err) { msg(deutsch(err), "err"); }
    });
    b.classList.add("ok");
    return [b];
  }

  $("syncBtn").addEventListener("click", async () => {
    const b = $("syncBtn");
    busy(b, true, "Prüfe Instagram …");
    try {
      const r = await SB.syncInstagram();
      const t = [r.paare && r.paare + " Vorher/Nachher-Paar(e)", r.bilder && r.bilder + " Einzelbild(er)"].filter(Boolean).join(" und ");
      msg((t ? "Neu übernommen: " + t + "." : "Keine neuen Bilder übernommen.") +
        (r.wartet ? " " + r.wartet + " davon warten auf Ihre Freigabe." : "") +
        (r.uebersprungen ? " " + r.uebersprungen + " übersprungen (Werbung/Text)." : "") +
        (r.offen ? " " + r.offen + " weitere folgen beim nächsten Abgleich." : "") +
        (r.fehler ? " " + r.fehler + " mit Fehler, neuer Versuch folgt." : ""), r.fehler ? "err" : "ok");
      await Promise.all([load(), loadVN()]);
    } catch (err) {
      msg(err.status === 404 ? "Der Instagram-Abgleich ist noch nicht eingerichtet." : deutsch(err), "err");
    } finally { busy(b, false); }
  });

  async function move(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= rows.length) return;
    [rows[i], rows[j]] = [rows[j], rows[i]];
    render();
    try {
      // Reihenfolge sauber neu durchnummerieren (nur geänderte speichern)
      const jobs = [];
      rows.forEach((r, k) => { if (r.sort !== k + 1) { r.sort = k + 1; jobs.push(SB.update(r.id, { sort: k + 1 })); } });
      await Promise.all(jobs);
    } catch (err) { msg(deutsch(err), "err"); await load(); }
  }

  // ---------- Hochladen ----------
  async function shrink(file) {
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch (e) {
      // Fallback über <img> (z. B. ältere Safari-Versionen)
      bmp = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error("Dieses Bildformat wird nicht unterstützt.")); im.src = URL.createObjectURL(file); });
    }
    const w = bmp.width, h = bmp.height, f = Math.min(1, MAX / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.round(w * f); c.height = Math.round(h * f);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((res) => c.toBlob(res, "image/jpeg", 0.85));
  }

  $("fUpload").addEventListener("submit", async (e) => {
    e.preventDefault();
    const files = [...$("uFiles").files];
    if (!files.length) return msg("Bitte zuerst ein oder mehrere Bilder auswählen.", "err");
    const b = $("uBtn");
    const text = $("uText").value.trim(), kategorie = $("uCat").value;
    let top = rows.length ? Math.min(...rows.map((r) => r.sort)) : 1;
    let ok = 0;
    try {
      for (let k = 0; k < files.length; k++) {
        busy(b, true, "Lade hoch … " + (k + 1) + "/" + files.length);
        const blob = await shrink(files[k]);
        const pfad = new Date().toISOString().slice(0, 10) + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + ".jpg";
        await SB.upload(pfad, blob);
        top -= 1;
        await SB.add({ pfad, text, kategorie, sort: top });
        ok++;
      }
      $("fUpload").reset();
      msg(ok === 1 ? "Bild hochgeladen – es ist jetzt in der Galerie." : ok + " Bilder hochgeladen – sie sind jetzt in der Galerie.");
    } catch (err) {
      msg((ok ? ok + " Bild(er) hochgeladen, dann: " : "") + deutsch(err), "err");
    } finally {
      busy(b, false);
      await load();
    }
  });

  // ---------- Tabs ----------
  document.querySelectorAll("[data-tab]").forEach((t) => t.addEventListener("click", () => {
    document.querySelectorAll("[data-tab]").forEach((x) => {
      const on = x === t;
      x.classList.toggle("active", on); x.setAttribute("aria-selected", on ? "true" : "false");
      $(x.dataset.tab).hidden = !on;
    });
    msg("");
  }));

  // ---------- Vorher / Nachher ----------
  let vn = [];
  const T = "vorher_nachher";
  const ORTE = [["beide", "Startseite + Galerie"], ["start", "nur Startseite"], ["galerie", "nur Galerie"]];

  async function loadVN() {
    try { vn = await SB.list(T, true); } catch (err) { return msg(deutsch(err), "err"); }
    catOptions($("vnCat"), $("vnCat").value || "Farbe");
    renderVN();
  }

  function renderVN() {
    const list = $("vnList");
    list.innerHTML = "";
    $("vnCount").textContent = "(" + vn.length + ")";
    vn.forEach((r, i) => {
      const li = document.createElement("li");
      li.className = "admin-item vn-item";
      const pics = document.createElement("div");
      pics.className = "vn-thumbs";
      [[r.vorher_pfad, r.vorher_url, "Vorher"], [r.nachher_pfad, r.nachher_url, "Nachher"]].forEach(([p, u, l]) => {
        const f = document.createElement("figure");
        const im = document.createElement("img"); im.src = SB.src(p, u); im.alt = l; im.loading = "lazy";
        const c = document.createElement("figcaption"); c.textContent = l;
        f.append(im, c); pics.appendChild(f);
      });
      const fields = document.createElement("div");
      fields.className = "admin-fields vn-fields";
      const saveVN = async (f, v) => {
        try { await SB.update(r.id, { [f]: v }, T); r[f] = v; msg("Gespeichert."); }
        catch (err) { msg(deutsch(err), "err"); }
      };
      const t = document.createElement("input");
      t.type = "text"; t.value = r.text || ""; t.maxLength = 120; t.placeholder = "Beschreibung"; t.setAttribute("aria-label", "Beschreibung");
      t.addEventListener("change", () => saveVN("text", t.value.trim()));
      const o = document.createElement("select"); o.setAttribute("aria-label", "Anzeigen auf");
      ORTE.forEach(([v, l]) => { const op = document.createElement("option"); op.value = v; op.textContent = l; if ((r.ort || "beide") === v) op.selected = true; o.appendChild(op); });
      o.addEventListener("change", () => saveVN("ort", o.value));
      const k = document.createElement("select"); k.setAttribute("aria-label", "Kategorie");
      catOptions(k, r.kategorie || "Farbe");
      k.addEventListener("change", () => saveVN("kategorie", k.value));
      fields.append(t, o, k);
      const tools = document.createElement("div");
      tools.className = "admin-tools";
      const del = tbtn("Löschen", "Paar löschen", false, async () => {
        if (!confirm("Dieses Vorher/Nachher-Paar wirklich löschen?")) return;
        try { await SB.remove(r, T); vn.splice(i, 1); renderVN(); msg("Paar gelöscht."); }
        catch (err) { msg(deutsch(err), "err"); }
      });
      del.classList.add("danger");
      tools.append(...freigabe(r, T, li, renderVN), tbtn("↑", "Nach vorne", i === 0, () => moveVN(i, -1)), tbtn("↓", "Nach hinten", i === vn.length - 1, () => moveVN(i, 1)), del);
      li.append(pics, fields, tools);
      list.appendChild(li);
    });
  }

  async function moveVN(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= vn.length) return;
    [vn[i], vn[j]] = [vn[j], vn[i]];
    renderVN();
    try {
      const jobs = [];
      vn.forEach((r, k) => { if (r.sort !== k + 1) { r.sort = k + 1; jobs.push(SB.update(r.id, { sort: k + 1 }, T)); } });
      await Promise.all(jobs);
    } catch (err) { msg(deutsch(err), "err"); await loadVN(); }
  }

  // Vorschau der beiden gewählten Bilder
  function preview() {
    const b = $("vnBefore").files[0], a = $("vnAfter").files[0];
    $("vnPreview").hidden = !(b || a);
    if (b) $("vnPrevB").src = URL.createObjectURL(b);
    if (a) $("vnPrevA").src = URL.createObjectURL(a);
  }
  $("vnBefore").addEventListener("change", preview);
  $("vnAfter").addEventListener("change", preview);

  $("fVN").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fb = $("vnBefore").files[0], fa = $("vnAfter").files[0];
    if (!fb || !fa) return msg("Bitte ein Vorher- UND ein Nachher-Bild auswählen.", "err");
    const b = $("vnBtn");
    busy(b, true, "Lade hoch …");
    const base = "vorher-nachher/" + new Date().toISOString().slice(0, 10) + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    try {
      const [bb, ab] = await Promise.all([shrink(fb), shrink(fa)]);
      await SB.upload(base + "-vorher.jpg", bb);
      await SB.upload(base + "-nachher.jpg", ab);
      const top = vn.length ? Math.min(...vn.map((r) => r.sort)) - 1 : 1;
      await SB.add({ vorher_pfad: base + "-vorher.jpg", nachher_pfad: base + "-nachher.jpg", text: $("vnText").value.trim(), ort: $("vnOrt").value, kategorie: $("vnCat").value, sort: top }, T);
      const wo = { beide: "auf der Startseite und in der Galerie", start: "auf der Startseite", galerie: "in der Galerie" }[$("vnOrt").value];
      $("fVN").reset(); $("vnPreview").hidden = true;
      msg("Paar hochgeladen – es ist jetzt " + wo + ".");
    } catch (err) { msg(deutsch(err), "err"); }
    finally { busy(b, false); await loadVN(); }
  });

  start();
})();
