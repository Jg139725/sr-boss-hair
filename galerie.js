// Galerie: lädt die Bilder aus Supabase (Verwaltung über admin.html).
// Ist Supabase nicht eingerichtet oder nicht erreichbar, wird assets/galerie/bilder.js verwendet.
(async () => {
  const BASE = "assets/galerie/";
  let items = (window.GALERIE || []).filter((b) => b && b.datei).map((b) => ({ ...b, src: BASE + b.datei }));
  if (window.SB && SB.ready()) {
    try {
      const rows = await SB.list();
      if (Array.isArray(rows)) items = rows.map((r) => ({ text: r.text, kategorie: r.kategorie, src: SB.imageSrc(r) }));
    } catch (e) { /* Rückfall auf bilder.js */ }
  }
  const grid = document.getElementById("galerie");
  const filters = document.getElementById("filters");
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lbImg");
  const lbCap = document.getElementById("lbCap");
  let visible = items;
  let current = 0;

  const src = (b) => b.src;

  // Filter-Buttons
  const cats = ["Alle", ...new Set(items.map((b) => b.kategorie).filter(Boolean))];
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
      render(c === "Alle" ? items : items.filter((b) => b.kategorie === c));
    });
    filters.appendChild(btn);
  });
  if (cats.length < 3) filters.hidden = true;

  function render(list) {
    visible = list;
    grid.innerHTML = "";
    list.forEach((b, i) => {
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
