// Galerie: lädt die Bilder aus Supabase (Verwaltung über admin.html).
// Ist Supabase nicht eingerichtet oder nicht erreichbar, wird assets/galerie/bilder.js verwendet.
(async () => {
  const BASE = "assets/galerie/";
  let items = (window.GALERIE || []).filter((b) => b && b.datei).map((b) => ({ ...b, src: BASE + b.datei }));
  let pairs = (window.GALERIE_PAARE || []).map((p) => ({ ba: true, text: p.text, kategorie: p.kategorie, before: BASE + p.vorher, after: BASE + p.nachher }));
  if (window.SB && SB.ready()) {
    try {
      const [rows, vn] = await Promise.all([SB.list(), SB.list("vorher_nachher").catch(() => [])]);
      if (Array.isArray(rows)) items = rows.filter((r) => r.sichtbar !== false).map((r) => ({ text: r.text, kategorie: r.kategorie, src: SB.imageSrc(r) }));
      if (Array.isArray(vn)) pairs = vn.filter((r) => r.sichtbar !== false && (r.ort || "beide") !== "start").map((r) => ({
        ba: true, text: r.text, kategorie: r.kategorie || "Farbe",
        before: SB.src(r.vorher_pfad, r.vorher_url), after: SB.src(r.nachher_pfad, r.nachher_url) }));
    } catch (e) { /* Rückfall auf bilder.js */ }
  }
  // Gemischt anzeigen: nach je zwei Paaren ein Einzelbild
  const singles = items, mixed = [];
  for (let p = 0, e = 0; p < pairs.length || e < singles.length;) {
    mixed.push(...pairs.slice(p, p + 2)); p += 2;
    if (e < singles.length) mixed.push(singles[e++]);
  }
  items = mixed;
  const STEP = 24; // so viele Bilder auf einmal, Rest über "Mehr anzeigen"
  const BA_FILTER = "Vorher / Nachher";
  const grid = document.getElementById("galerie");
  const filters = document.getElementById("filters");
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lbImg");
  const lbCap = document.getElementById("lbCap");
  let visible = items;
  let current = 0;

  const src = (b) => b.src;

  // Filter-Buttons
  const cats = ["Alle", ...(pairs.length ? [BA_FILTER] : []), ...[...new Set(items.map((b) => b.kategorie).filter(Boolean))].sort((a, b) => a.localeCompare(b, "de"))];
  cats.forEach((c, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = c;
    btn.className = "filter" + (i === 0 ? " active" : "");
    btn.setAttribute("aria-pressed", i === 0 ? "true" : "false");
    btn.addEventListener("click", () => {
      filters.querySelectorAll(".filter").forEach((f) => { f.classList.remove("active"); f.setAttribute("aria-pressed", "false"); });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      render(c === "Alle" ? items : c === BA_FILTER ? pairs : items.filter((b) => b.kategorie === c));
    });
    filters.appendChild(btn);
  });
  if (cats.length < 3) filters.hidden = true;

  // Paare erst laden, wenn sie in die Nähe des Bildschirms kommen
  const seen = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { seen.unobserve(e.target); e.target._load(); }
  }), { rootMargin: "600px" }) : null;

  function baItem(b) {
    const fig = document.createElement("figure");
    fig.className = "m-item m-ba";
    const ba = document.createElement("div");
    ba.className = "ba";
    ba.innerHTML = '<div class="ba-img ba-after"></div><div class="ba-img ba-before"></div>' +
      '<span class="ba-label ba-label-l">Vorher</span><span class="ba-label ba-label-r">Nachher</span>' +
      '<div class="ba-handle" aria-hidden="true"></div><input type="range" min="0" max="100" value="50">';
    const range = ba.querySelector("input");
    range.setAttribute("aria-label", "Vorher-Nachher-Vergleich: " + (b.text || "Ergebnis"));
    const set = () => ba.style.setProperty("--pos", range.value + "%");
    range.addEventListener("input", set); set();
    const load = () => {
      ba.querySelector(".ba-before").style.backgroundImage = 'url("' + b.before + '")';
      ba.querySelector(".ba-after").style.backgroundImage = 'url("' + b.after + '")';
    };
    if (seen) { ba._load = load; seen.observe(ba); } else load();
    fig.appendChild(ba);
    if (b.text) { const cap = document.createElement("figcaption"); cap.textContent = b.text; fig.appendChild(cap); }
    return fig;
  }

  function render(list) {
    visible = list.filter((b) => !b.ba); // Großansicht nur für Einzelbilder
    grid.innerHTML = "";
    more.onclick = () => add(list);
    shown = 0;
    add(list);
  }

  const more = document.getElementById("more");
  let shown = 0;
  function add(list) {
    list.slice(shown, shown + STEP).forEach((b) => {
      if (b.ba) return grid.appendChild(baItem(b));
      const i = visible.indexOf(b);
      const fig = document.createElement("figure");
      fig.className = "m-item";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", "Bild vergrößern: " + (b.text || ""));
      const img = document.createElement("img");
      img.src = src(b);
      img.alt = b.text || "";
      img.loading = "lazy";
      img.onerror = () => fig.remove(); // fehlende Datei einfach ausblenden
      btn.appendChild(img);
      btn.addEventListener("click", () => open(i));
      fig.appendChild(btn);
      if (b.text) {
        const cap = document.createElement("figcaption");
        cap.textContent = b.text;
        fig.appendChild(cap);
      }
      grid.appendChild(fig);
    });
    shown = Math.min(shown + STEP, list.length);
    more.hidden = shown >= list.length;
    more.textContent = "Mehr anzeigen (" + (list.length - shown) + ")";
  }

  function show(i) {
    current = (i + visible.length) % visible.length;
    const b = visible[current];
    lbImg.src = src(b);
    lbImg.alt = b.text || "";
    lbCap.textContent = b.text || "";
  }
  function open(i) {
    show(i);
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("lbClose").focus();
  }
  function close() {
    lb.hidden = true;
    document.body.style.overflow = "";
  }

  document.getElementById("lbClose").addEventListener("click", close);
  document.getElementById("lbPrev").addEventListener("click", () => show(current - 1));
  document.getElementById("lbNext").addEventListener("click", () => show(current + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(current - 1);
    if (e.key === "ArrowRight") show(current + 1);
  });
  // Wischen am Handy
  let x0 = null;
  lb.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    x0 = null;
  });

  render(items);
})();
