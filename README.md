# Das Auge – Anatomisches Präparat

Statische Lernanwendung für Sekundarstufe I. Kein Build-Prozess. Lokaler Start:
`python3 -m http.server 8080` aus diesem Ordner. Dann http://localhost:8080 öffnen.

- Die Einstiegsillustration ist eine mit KI erzeugte schematische Präparatdarstellung; die Auswahl von Strukturen ist interaktiv.
- Anatomie in drei Illustrationen derselben Serie (Schnitt, Außen, Schichten; mit Gemini/Nano Banana Pro aus dem ursprünglichen ChatGPT-Präparat erzeugt). Schilder, Markierungen und Antippen beziehen sich auf Bildkoordinaten in `src/anatomy.js`. Vereinfachungen einzelner Bilder stehen als Hinweis (i) am Bild. Originale in voller Auflösung: `docs/bilder-original/`.
- Funktionsschnitt: paraxiale Berechnung mit reduzierten Winkeln und kalibrierten Linsenleistungen, echte Apertur und lokale Netzhautebene. Außerhalb des Auges wird die Grafik gestaucht; Stauchung und Vergrößerung des Netzhautbildes sind vermerkt.
- Materialtexturen für den Funktionsschnitt, unabhängige Helligkeits- und Adaptationssimulation, Signalmodell und Übungsfragen.
- Keine externen Bibliotheken (Offline-First), kein Build. Kein externer Dienst für die Simulation erforderlich.
- Test: `node tests/optics.test.mjs`. Konzept und Recherche liegen unter `docs/`.
- Kurze Einblendung der Modellgrenzen für Lernende. Keine medizinische Diagnose.

## Visuelle Überarbeitung
Alle sechs Lernansichten teilen die Material- und Farbpalette des Präparats. Bildmaterialien (Präparat, Vorderansicht, Alltagsszene und vergrößerte Sinneszellen/Gehirn) sind KI-Illustrationen, keine Mikrofotografien. Die veränderliche Pupille wird durch radiale Abtastung der Iris dargestellt. Im optischen Funktionsschnitt werden Gewebetexturen auf geometrisch definierte Formen begrenzt; berechnete Lichtwege, Fokus und Netzhautpunkte bleiben unabhängig von den Illustrationen. Texturen auf dem 3D-Mesh und eine pixelweise UV-/Tiefenpuffer-Darstellung im Software-Renderer verbessern den Zusammenhang zur Startansicht. Die Texturen sind keine histologischen Messdaten; Gewebedicken bleiben vergrößert. Die 3D-Geometrie erreicht nicht dieselbe Detailtreue wie die statischen Präparate. Seit 19.12.2026 ersetzen drei Illustrationen das frühere drehbare 3D-Modell.
