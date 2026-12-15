/* =========================================================
   SR.BOSS Hair Artist – Script (GRUND WEB)
   ========================================================= */

/* Öffnungszeiten (lt. Instagram, Dez. 2026): Mo–Sa 09–18 Uhr, Sonntag geschlossen.
   Schlüssel = Wochentag (0 = Sonntag … 6 = Samstag), Werte = [von, bis]. Leeres Array = geschlossen. */
const OPENING_HOURS = {
  0: [],
  1: [["09:00", "18:00"]],
  2: [["09:00", "18:00"]],
  3: [["09:00", "18:00"]],
  4: [["09:00", "18:00"]],
  5: [["09:00", "18:00"]],
  6: [["09:00", "18:00"]],
};
/* Letzter buchbarer Termin = Schließzeit minus diese Minuten. */
const LAST_SLOT_BEFORE_CLOSE = 30;
const SLOT_STEP = 30;
/* Terminanfragen laufen über Instagram-Direktnachricht (Link steht in index.html bei #openInsta). */
const PHONE = "08341 7150061";

const DAY_NAMES = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/* ---------- Navigation ---------- */
const nav = $("#nav");
const burger = $("#burger");
const links = $("#navLinks");
const fab = $(".fab");

function onScroll() {
  const y = window.scrollY;
  nav.classList.toggle("scrolled", y > 40);
  const t = $("#termin").getBoundingClientRect();
  fab.classList.toggle("show", y > window.innerHeight * 0.8 && (t.top > window.innerHeight || t.bottom < 0));
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

function setMenu(open) {
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Menü schließen" : "Menü öffnen");
  links.classList.toggle("open", open);
  document.body.style.overflow = open ? "hidden" : "";
}
burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
$$("a", links).forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

/* ---------- Scroll-Reveal ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const siblings = $$(".reveal", e.target.parentElement);
    e.target.style.transitionDelay = `${Math.min(siblings.indexOf(e.target), 5) * 80}ms`;
    e.target.classList.add("in");
    io.unobserve(e.target);
  });
}, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
$$(".reveal").forEach((el) => io.observe(el));

/* ---------- Fotos: echtes Bild anzeigen, sobald es existiert ---------- */
function loadImg(src, cb) { const img = new Image(); img.onload = () => cb(src); img.src = src; }
$$(".photo[data-img]").forEach((el) => loadImg(el.dataset.img, (src) => {
  el.style.setProperty("--img", `url("${src}")`); el.classList.add("has-img");
}));

/* ---------- Vorher / Nachher ---------- */
function initBA(ba) {
  const range = $("input", ba);
  const set = () => ba.style.setProperty("--pos", `${range.value}%`);
  range.addEventListener("input", set);
  set();
  let loaded = 0;
  [["before", ".ba-before"], ["after", ".ba-after"]].forEach(([key, sel]) => {
    if (!ba.dataset[key]) return;
    loadImg(ba.dataset[key], (src) => {
      $(sel, ba).style.backgroundImage = `url("${src}")`;
      if (++loaded === 2) ba.classList.add("has-img");
    });
  });
}
$$(".ba").forEach(initBA);

// Paare aus der Verwaltung (Supabase) laden – sonst bleiben die fest eingebauten stehen
(async () => {
  const grid = $(".ba-grid");
  if (!grid || !window.SB || !SB.ready()) return;
  let rows;
  try { rows = await SB.list("vorher_nachher"); } catch (e) { return; }
  if (!Array.isArray(rows)) return;
  rows = rows.filter((r) => (r.ort || "beide") !== "galerie");
  const sec = $("#vorher-nachher");
  if (!rows.length) {
    sec.hidden = true;
    $$('a[href="#vorher-nachher"]').forEach((a) => { a.hidden = true; });
    return;
  }
  grid.innerHTML = "";
  rows.forEach((r) => {
    const fig = document.createElement("figure");
    fig.className = "ba reveal in";
    fig.dataset.before = SB.src(r.vorher_pfad, r.vorher_url);
    fig.dataset.after = SB.src(r.nachher_pfad, r.nachher_url);
    fig.innerHTML = '<div class="ba-img ba-after ph ph-blond"></div><div class="ba-img ba-before ph ph-dark"></div>' +
      '<span class="ba-label ba-label-l">Vorher</span><span class="ba-label ba-label-r">Nachher</span>' +
      '<div class="ba-handle" aria-hidden="true"></div><input type="range" min="0" max="100" value="50">';
    $("input", fig).setAttribute("aria-label", "Vorher-Nachher-Vergleich: " + (r.text || "Ergebnis"));
    if (r.text) {
      const cap = document.createElement("figcaption");
      cap.textContent = r.text;
      fig.appendChild(cap);
    }
    grid.appendChild(fig);
    initBA(fig);
  });
})();

/* ---------- Öffnungszeiten: heute markieren + Live-Status ---------- */
function berlinNow() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, min: (Number(get("hour")) % 24) * 60 + Number(get("minute")) };
}
const now = berlinNow();
const todayLi = $(`#hoursList li[data-day="${now.day}"]`);
if (todayLi) todayLi.classList.add("today");

const live = $("#liveStatus");
(function liveStatus() {
  const slots = OPENING_HOURS[now.day] || [];
  const open = slots.find(([a, b]) => now.min >= toMin(a) && now.min < toMin(b));
  if (open) {
    live.textContent = `Jetzt geöffnet · bis ${open[1]} Uhr`;
    live.classList.add("open");
  } else {
    const later = slots.find(([a]) => toMin(a) > now.min);
    if (later) live.textContent = `Geschlossen · heute ab ${later[0]} Uhr`;
    else {
      for (let i = 1; i <= 7; i++) {
        const d = (now.day + i) % 7;
        if (OPENING_HOURS[d].length) {
          live.textContent = `Geschlossen · ${i === 1 ? "morgen" : DAY_NAMES[d]} ab ${OPENING_HOURS[d][0][0]} Uhr`;
          break;
        }
      }
    }
  }
  live.hidden = false;
})();

/* ---------- Terminformular ---------- */
const form = $("#bookingForm");
const dateEl = $("#f-date");
const timeEl = $("#f-time");
const errEl = $("#formError");

const pad = (n) => String(n).padStart(2, "0");
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = new Date();
dateEl.min = isoDate(today);
const max = new Date(today); max.setMonth(max.getMonth() + 3);
dateEl.max = isoDate(max);

function fillTimes() {
  const prev = timeEl.value;
  timeEl.innerHTML = "";
  const d = dateEl.value ? new Date(`${dateEl.value}T12:00`) : null;
  const slots = d ? OPENING_HOURS[d.getDay()] : [];
  if (!d) { timeEl.add(new Option("Erst Tag wählen", "")); return; }
  if (!slots.length) { timeEl.add(new Option(`${DAY_NAMES[d.getDay()]} geschlossen`, "")); return; }
  const isToday = dateEl.value === isoDate(new Date());
  const nowMin = berlinNow().min;
  timeEl.add(new Option("Bitte wählen …", ""));
  slots.forEach(([a, b]) => {
    for (let m = toMin(a); m <= toMin(b) - LAST_SLOT_BEFORE_CLOSE; m += SLOT_STEP) {
      if (isToday && m <= nowMin + 30) continue;
      timeEl.add(new Option(`${toTime(m)} Uhr`, toTime(m)));
    }
  });
  if (timeEl.options.length === 1) timeEl.options[0].text = "Heute keine Zeit mehr frei";
  if ([...timeEl.options].some((o) => o.value === prev)) timeEl.value = prev;
}
dateEl.addEventListener("change", fillTimes);
fillTimes();

form.addEventListener("submit", (e) => {
  e.preventDefault();
  $$(".invalid", form).forEach((el) => el.classList.remove("invalid"));
  const missing = $$("[required]", form).filter((el) => !el.value.trim());
  missing.forEach((el) => el.classList.add("invalid"));
  if (missing.length) {
    errEl.textContent = "Bitte füllen Sie alle Pflichtfelder aus.";
    errEl.hidden = false;
    missing[0].focus();
    return;
  }
  const data = Object.fromEntries(new FormData(form));
  const day = new Date(`${data.date}T12:00`);
  const dateStr = `${DAY_NAMES[day.getDay()]}, ${day.toLocaleDateString("de-DE")}`;
  const msg = [
    "Hallo SR.BOSS, ich möchte gerne einen Termin anfragen:",
    "",
    `Name: ${data.name}`,
    `Leistung: ${data.service}`,
    `Wunschtermin: ${dateStr}, ${data.time} Uhr`,
    data.note.trim() ? `Anmerkung: ${data.note.trim()}` : "",
  ].filter((l, i) => l || i === 1).join("\n");

  errEl.hidden = true;
  // Instagram kann keinen Text vorausfüllen: erst Nachricht zeigen, dann per Tipp kopieren + Chat öffnen
  $("#formMsg").value = msg;
  $("#copyState").hidden = true;
  $("#formDone").hidden = false;
  $("#formDone").scrollIntoView({ block: "center", behavior: "smooth" });
});

// Kopieren muss direkt im Tipp passieren (sonst blockieren iPhone/Android die Zwischenablage)
function copyMsg(text) {
  let ok = false;
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("aria-hidden", "true");
  ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;";
  document.body.appendChild(ta);
  ta.focus();
  ta.setSelectionRange(0, text.length);
  try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
  ta.remove();
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).catch(() => {});
  $("#copyState").hidden = false;
  $("#copyState").textContent = ok || navigator.clipboard ? "✓ Text kopiert – jetzt in Instagram einfügen" : "Bitte den Text oben markieren und kopieren";
  return ok;
}
$("#openInsta").addEventListener("click", () => copyMsg($("#formMsg").value)); // Link öffnet danach Instagram
$("#copyAgain").addEventListener("click", () => copyMsg($("#formMsg").value));

$("#year").textContent = new Date().getFullYear();
