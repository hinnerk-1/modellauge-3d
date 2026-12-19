# Das Auge – Anatomisches Präparat

Statische Lernanwendung für Sekundarstufe I. Kein Build-Prozess. Lokaler Start:
`python3 -m http.server 8080` aus diesem Ordner. Dann http://localhost:8080 öffnen.

- Die Einstiegsillustration ist eine mit KI erzeugte schematische Präparatdarstellung; die Auswahl von Strukturen ist interaktiv.
- Im 3D-Schnitt, Außen- und Schichtenmodus wird das tatsächliche vorhandene Three.js-Geometriemodell gerendert. Bei fehlendem WebGL wird die gleiche Mesh-Geometrie softwarebasiert als Canvas2D projiziert, mit reduzierter Material-/Linienqualität.
- Funktionsschnitt: paraxiale Berechnung mit reduzierten Winkeln und kalibrierten Linsenleistungen, echte Apertur und lokale Netzhautebene. Außerhalb des Auges wird die Grafik gestaucht; Stauchung und Vergrößerung des Netzhautbildes sind vermerkt.
- 3D-Texturen aus dem Bestand, unabhängige Helligkeits- und Adaptationssimulation, Signalmodell und Übungsfragen.
- Three.js ist lokal eingebunden (Offline-First). Die Dateien können unverändert über GitHub Pages bereitgestellt werden. Kein externer Dienst für die Simulation erforderlich.
- Test: `node tests/optics.test.mjs`. Konzept und Recherche liegen unter `docs/`.
- Kurze Einblendung der Modellgrenzen für Lernende. Keine medizinische Diagnose.

## Visuelle Überarbeitung
Alle sechs Lernansichten teilen die Material- und Farbpalette des Präparats. Bildmaterialien (Präparat, Vorderansicht, Alltagsszene und vergrößerte Sinneszellen/Gehirn) sind KI-Illustrationen, keine Mikrofotografien. Die veränderliche Pupille wird durch radiale Abtastung der Iris dargestellt. Im optischen Funktionsschnitt werden Gewebetexturen auf geometrisch definierte Formen begrenzt; berechnete Lichtwege, Fokus und Netzhautpunkte bleiben unabhängig von den Illustrationen. Texturen auf dem 3D-Mesh und eine pixelweise UV-/Tiefenpuffer-Darstellung im Software-Renderer verbessern den Zusammenhang zur Startansicht. Die Texturen sind keine histologischen Messdaten; Gewebedicken bleiben vergrößert. Die 3D-Geometrie erreicht nicht dieselbe Detailtreue wie die statischen Präparate.
