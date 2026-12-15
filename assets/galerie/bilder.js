/*
  GALERIE-BILDER
  ==============
  Neues Bild hinzufügen:
    1. Bild in diesen Ordner legen (assets/galerie/), z. B. "balayage-02.jpg"
       (am besten JPG, ca. 1200–1600 px breit)
    2. Unten eine Zeile ergänzen, z. B.:
         { datei: "balayage-02.jpg", text: "Balayage in Karamell", kategorie: "Farbe" },
    Neue Bilder einfach OBEN in die Liste schreiben – dann stehen sie in der Galerie zuerst.

  Kategorien (bestimmen die Filter-Buttons): "Damen", "Herren", "Farbe", "Salon"
  Eine neue Kategorie entsteht automatisch, sobald ein Bild sie verwendet.
  Pfade, die mit "../" beginnen, zeigen auf Bilder außerhalb dieses Ordners.
*/
window.GALERIE = [
  { datei: "../img/nachher-1.jpg?v=2", text: "Von orange-stichig zu natürlichem Braun", kategorie: "Farbe" },
  { datei: "../img/nachher-3.jpg?v=2", text: "Blond zu kühlem Silber", kategorie: "Farbe" },
  { datei: "../img/herren.jpg?v=2", text: "Herrenbereich – Pflege bis ins Detail", kategorie: "Herren" },
  { datei: "../img/nachher-2.jpg?v=2", text: "Dunkel zu warmem Braun-Gold", kategorie: "Damen" },
  { datei: "../img/salon-innen.jpg?v=2", text: "Unser Salon in der Sudetenstraße", kategorie: "Salon" },
  { datei: "../img/team.jpg?v=2", text: "Das Team bei der Arbeit", kategorie: "Herren" },
  { datei: "../img/salon-lounge.jpg?v=2", text: "Wartebereich mit Tee & Kaffee", kategorie: "Salon" },
  { datei: "../img/aussen.jpg?v=2", text: "Ladenfront – Sudetenstr. 69", kategorie: "Salon" },
];
