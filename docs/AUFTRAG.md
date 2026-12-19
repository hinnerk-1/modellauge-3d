# Modellauge 3D – Weiterentwicklung (Konzeptphase)

Stand: 18.12.2026
Basis: https://github.com/hinnerk-1/modellauge-3d, main, Baum 8b9fc3934e048ed65d81a7b1fec832c2e4038c13.
Status: Quellcode gesichtet, Recherche und drei visuelle Entwürfe erstellt. Keine Implementierung beauftragt, keine Änderung am Repository. Die Auswahl der Startansicht steht aus.

## Zielgruppe und Lernziel

Sekundarstufe I, Schwerpunkt IGS Niedersachsen, Doppeljahrgang 7/8; aufbauend auf Jahrgang 5/6. Lernende erklären den Zusammenhang von anatomischer Struktur, Lichtweg, Bildentstehung, Scharfstellung und Wahrnehmung. Sie erproben Sehfehler und deren Korrektur. Lernweg: Vermuten – Verändern – Beobachten – Erklären – Übertragen. Kein Lehrerbereich.

## Bestand (Quellcode-Review)

| Baustein | Bestand | Entscheidung |
|---|---|---|
| index.html, style.css | Schlanke Stellarium-artige UI, Sek I/II, Schieber, Werkzeugleiste, Punkte/Labels | Neue Oberfläche, Fokus auf eine Leitfrage. |
| main.js | Three.js-Rendering, OrbitControls, Raycasting, ResizeObserver, Animationsloop, Testhook | Renderer/Modultechnik übernehmen, Perspektiven zweckgebunden begrenzen, Eingabe- und Renderlogik entkoppeln. |
| src/eyeModel.js, src/geometry/thickShell.js | Volumenschalen, transparente Hornhaut/Linse, Iris, deformierbare Linse, Ziliarkörper und Fasern, Retina, Papille und Nerv | Geometrie auf Schnitt, Schichtfreilegung, außen/innen, Iris-/Pupillenexploration und Anatomie prüfen; Farben beibehalten, wo klar. Makula/Fovea unterscheiden, Papille nasal zur Fovea. |
| src/optics.js | Zwei paraxiale Brechungsstufen, zwei Bündel, Retina-Textur, Defokus, Sek-II-Overlays | Rechenkern neu kalibrieren. Keine erzwungenen Strahlendpunkte, keine fiktiven Bildpositionen. |
| src/state.js | Reaktiver Zustand, gekoppelter Abstand und Akkommodation | Abstand, Akkommodation, Helligkeit, Adaptationszustand, Axiallänge/Korrekturlinse getrennt. |
| src/labels.js | Projizierte Pins; Sek-I-Anatomie und Sek-II-Optik | Weniger gleichzeitig sichtbare Labels; echte Iris-/Pupillenbeschriftung, kollisionsarme Callouts, zugängliche Liste. |
| src/textures.js | Prozedurale Oberflächen und Objekt-/Projektionsbilder | Für Anatomie ggf. beibehalten; optische Punktabbildung und Unschärfe neu berechnen. |
| src/ui.js | Zustandsbindung, Tastaturkürzel, Infofenster | Direkte Steuerung, konsistente 44px-Ziele; Rücksetzen meint gesamten Versuch, nicht allein Kamera. |
| vendor, site.webmanifest | Lokal gespeicherte Three.js-Bibliothek und Manifest | Bewährter statischer Aufbau. Für CDN-Version exakt versionieren; lokale Kopie als Offline-Option erhalten (vor Umsetzung klären). Kein Build. |

### Befunde, priorisiert

1. **Optik:** P_CORNEA und pLens in optics.js sind Szenenparameter; die Anzeige (43 dpt Hornhaut plus linear interpolierte Linsenwerte 16–30 dpt) ist unabhängig davon. Die optische Leistung eines separierten Systems ist zudem nicht einfach die Summe zweier Brechkräfte. Szenenmaßstab laut state.js ca. 5 mm/Einheit, Objektabstand 3,10–6,55 Einheiten -> ca. 15,5–32,75 mm, während die separate Telemetrie deutlich größere Abstände nennt. Anschaulichkeit darf die tatsächliche numerische Distanz nicht ersetzen. 
2. **Strahlen:** traceTwoStageRay berechnet paraxiale Neigungen mit dünnen Elementen an festen Ebenen. updateBundle versetzt die sichtbaren Knickpunkte an gekrümmte/verschobene Oberflächen, erzwingt im Schärfefall einen Endpunkt auf der Retina und nutzt sonst eine Ebene. Bildhöhe wird zusätzlich begrenzt, Unschärfe überwiegend über Opazität simuliert. Die gezeichneten Segmente sind folglich nicht konsequent die Schnittpunkte berechneter Strahlen.
3. **Kausalität:** Standardmäßig koppelt setAccommodation den Gegenstand an den Linsenzustand. Ein direkt verschiebbarer Gegenstand fehlt in der UI. Im natürlichen Modus Abstand -> Defokus -> Akkommodation; im manuellen Versuch unabhängig steuerbar.
4. **Iris:** 3D-Geometrie vorhanden, Pupillendurchmesser nur an Nah-/Ferneinstellung gekoppelt (Teil der Nahreaktion); keine unabhängige Lichtreaktion. Iris/Pupille fehlen in der Pin-Liste.
5. **Neurobiologie:** Retina-Info erwähnt Stäbchen/Zapfen, aber keine modellierte Signalverarbeitung; die Sehnervbeschreibung suggeriert eine Umdeutung des fertigen Bildes. Stattdessen räumlich kodierte Signale und Gehirnverarbeitung.
6. **Erweiterungen:** Sehfehler/Korrektur, Hell-Dunkel-Adaptation, blinder-Fleck-Selbsttest, Lernweg, Modellgrenzen und integrierte Übungen fehlen.
7. **UI:** Freies Drehen und Zoomen machen Lichtweg bei wechselnder Perspektive weniger eindeutig. Auf schmalen Bühnen wird der Gegenstand laut computeDefaultView absichtlich ausgeblendet. Canvas touch-action:none kann vertikales Scrollen blockieren. Pin-Touchziele, Labelüberlagerungen und Reduzierte-Bewegung-Unterstützung prüfen; kontinuierlicher Loop und Idle-Puls ohne sichtbaren Pause-Schalter. Vorhandene Fokusstile und ARIA-Bedienelemente übernehmen.
8. **Redundanz:** Sek-II-Schichten (Dispersion, Hauptebenen) und dekorativer Smartphone-Detailgrad nicht Kern der Sek-I-Startansicht. Klick auf Linse für Info löst zugleich Akkommodationswechsel aus; diese Aktionen trennen.

Der Quellcode-Review umfasst die eigene App-Logik, HTML/CSS und Dokumentation; die Bibliotheken wurden als lokale Abhängigkeiten erfasst, nicht zeilenweise auditiert. Ein Browser-Start der unveränderten Kopie war in dieser Umgebung technisch nicht möglich (Chromium-Binärdatei fehlt; keine veröffentlichte GitHub-Pages-Version). UI-Einschätzung beruht daher auf Quellcode, nicht einem beobachteten Screenshot. Die generierten Bilder sind keine physikalisch geprüften Screenshots.

## Kern und Vertiefung

- Kern: Lichtquelle → (beleuchteter Gegenstand) → Auge; Hornhaut und Linse, Iris/Pupille, Ziliarmuskel/Zonulafasern, Glaskörper, Netzhaut, Sehnerv; Schalen in anatomischer Ansicht. Bild in Modell umgekehrt und verkleinert; Schärfe und Unschärfe; Akkommodation; Kurz- und Weitsichtigkeit mit passenden Brillengläsern.
- Ergänzender kurzer Lernpfad: gelber Fleck/Fovea und Papille/blinder Fleck, Stäbchen/Zapfen; Pupillenreaktion; retinaler Anpassungsprozess; neuronale Signale und subjektiver Eindruck; Alterssichtigkeit (Grenze der Akkommodation, nicht einfach kurzes Auge).
- Vertiefung: qualitative Kamerablende, Tiefenschärfe, Unterschied Bildweite/Brennweite, optionale dpt-Anzeige und vereinfachte Sehrezeptorverteilung; detaillierte Haupt-/Brennebenen, Dispersion, Signalphysiologie nur bei didaktischem Mehrwert.

## Drei Konzepte (optischer Funktionsumfang identisch)

1. **Anatomisches Präparat:** große volumetrische Schnittansicht auf hellem Materialgrund. Außen/Schnitt/Schichten, direkte Auswahl, wenige eindeutige Labels, kompakter Funktionssatz. Räumlichkeit ist Erkenntniswerkzeug. Bei Optik Übergang auf feste Schnittansicht.
2. **Optische Werkbank:** dunkler, klarer Experimentiertisch mit festem, optisch konsistentem Seitenschnitt, verschiebbarem Objekt, numerischer Distanz und manuellem/automatischem Fokus. Zwei verschiedenfarbige/verschieden markierte Strahlenbündel, sichtbarer Abbildungspunkt, kleines vergrößertes Netzhautbild. Brillenglas direkt in Lichtweg platzieren. Anatomie bleibt ergänzender 3D-Modus. Empfehlung als Start, weil unmittelbare kausale Interaktion und curriculares Kernziel am stärksten zusammenfallen.
3. **Durch deine Augen:** Ausgangspunkt ein subjektiv dargestelltes Klassenzimmer (Buch/Tafel) oder eine andere Alltagsszene. Auswahl des Blickziels verändert Bildschärfe und verknüpfte Anatomieansicht. Detail-Strahlengang bei Bedarf öffnen; weitere Situationen Dunkelheit/Brille. Subjektiver Eindruck ausdrücklich Simulation, nicht vollständiges Modell des Gehirns.

Entwürfe sind visuelle Konzepte. Anatomische Proportionen, grafische Zonulaverläufe, Strahlen und Maßstabsdarstellung müssen in der Umsetzung korrigiert/validiert werden; keine Bildgenerator-Strahlen als Daten übernehmen.

## Geplanter Rechenkern

- Metrische Größen unabhängig von Darstellung; Entfernungen in cm/m, Augenabmessungen in mm, optische Brechkraft in dpt. Darstellung ggf. übersichtlich komprimiert und ausdrücklich nicht maßstabsgetreu.
- Für Kernmodell einfaches paraxiales Zwei-Element-System mit festen, kalibrierten Positionen und Brechkräften in realen Einheiten: reduzierter Winkel n*theta, Translation y += d/n * q, Brechung q -= P*y; getrennte Hornhaut-/Linsenleistung und endlicher Pupillenquerschnitt. Alternativ konsistentes Snell-Raytracing, sofern Parameter plausibel und Grafik exakt dieselbe Geometrie nutzt.
- Keine gleichzeitige Behauptung, paraxiale Dünnlinsenrechnung sei exakte Oberflächenbrechung. Dünne optische Ebenen in der Funktionsansicht kennzeichnen. Für gekrümmte Retina reale Schnittpunkte berechneter Strahlen verwenden (oder klar markierte lokale Abbildungsebene).
- Gegenstandsposition -> Strahlen/Abbildungsfehler -> automatische Einstellung, innerhalb kalibrierter Akkommodationsgrenzen. Manueller Modus hält Brechkraft unabhängig. Auf der Retina gemessene Bündelstreuung bestimmt Unschärfe/Abbildungsqualität; Fokus außerhalb Auge nur als geometrische Fortsetzung. Bildkoordinaten und Vergrößerung aus Strahlen, Sichtbarkeit nicht mit Schärfe verwechseln.
- Kurz-/Weitsichtigkeit vorwiegend axial demonstrieren, Alternativursachen im Text; Altersweitsichtigkeit als geringere maximal mögliche Akkommodation. Korrektur durch negative/positive Zusatzlinse im Strahlengang. Keine vorgetäuschte automatische Korrektur.
- Pupillenlichtreaktion unabhängig steuerbar; kleinerer Durchmesser begrenzt Bündel und beeinflusst Tiefenschärfe, nicht die Brechkraft. Nahreaktion als zusätzlicher biologischer Zusammenhang optional.
- Helligkeits- und Adaptationsversuch getrennte Zeitskalen (schnelle Pupillenreaktion vs. verzögerte Netzhautempfindlichkeit; Zeitraffer gekennzeichnet). Stäbchen/Zapfen qualitativ; neuronale Signale als andere visuelle Form, nicht Lichtstrahlen im Nerv.
- Ein Modellzustand speist 3D-Ansicht, Schnitt, Netzhautbild und subjektive Unschärfesimulation. Zustände klar benennen, keine voneinander unabhängigen Animationen.

## Lernen am Modell

- Vermutung: Raumlampe aus, beleuchteter Gegenstand nicht selbstleuchtend -> kein Licht zum Auge. Pfeile zeigen Empfangsrichtung.
- Nah/Fern: Buch an Auge heranführen, ggf. manuell Fokus wiederherstellen, Kontraktion/Faserspannung/Linsenkrümmung beobachten; Transfer Smartphone–Tafel.
- Pupille: Raumlicht umschalten; zuerst Pupillengröße beobachten, danach langsamer Adaptationseffekt getrennt verfolgen.
- Brille: Verschiebe Retina/Axiallänge in Fehlersicht; setze Sammel- oder Zerstreuungslinse ein; Schärfe am Modell kontrollieren und Fehler unmittelbar begründen.
- Zuordnung: Struktur im Modell auswählen und Funktion zuordnen, direkte Hervorhebung statt Quizseite.
- Blinder Fleck: Monokularer Selbstversuch (ein Auge schließen, Fixiermarke ansehen, seitliche Markierung bei variablem Abstand verschwindet), kein Test der Sehgesundheit.
- Stimmt das? Karten am relevanten Experiment; nach Antwort sichtbarer Gegenbeweis am Modell, kein bloßes rot/grün.
- Modellgrenzen einblendbar (Perspektive/Größe/Farben, reduzierte Optik/Beugung/Aberrationen, vereinfachte Adaptation, Retina/Gehirn, individuelle Unterschiede).

## Oberfläche und Prüfung

- Kein großer Kopfbereich, keine Navigation wie eine Website. Große Modellfläche, eine Leitfrage je Ansicht, zentrale Steuerung und beobachtbare Wirkung auf dem ersten Bildschirm; vertiefende Inhalte erst bei Bedarf.
- Einheitliche Abstände 4/8/12/16/24/32/48 px; 44 px Bedienelemente und Touchziele; Pause, Zurücksetzen, Lernweg, Stimmt das? konsistent. Rauschen und dekorative Bewegung vermeiden. Farbcodierung plus andere visuelle Merkmale (z. B. unterschiedliche Quellmarken und Strichmuster).
- 390 px, iPad hoch/quer, Desktop. Tastaturbedienbare Alternative für jedes Drag- und Canvas-Element, sichtbarer Fokus, sinnvolle ARIA-Beschriftung, keine Hover-Abhängigkeit, reduzierte Bewegung, kein Scroll-Zwang/Pinch-Zoom-Block.
- Statische HTML/CSS/JS-Module, Three.js-CDN mit fixierter Version bzw. abgestimmter Offline-Fallback, GitHub Pages-taugliche relative Pfade. Umsetzung ausschließlich in eigenem Ordner, z. B. modellauge-v2/; Bestand und Standardbranche nicht überschreiben.
- Rechnerische Grenzfälle testen: ferne/parallele und nahe divergierende Bündel, ausreichende und ausgeschöpfte Akkommodation, Vorder-/Hinterfokus, Lichtweg durch Pupille, unterschiedliche Apertur, Plus/Minusglas, Abbildungsvorzeichen, expliziter Einheitenabgleich, endliche Werte ohne NaN. Anatomische Nah- und Fernzustände gegen Referenzen prüfen. Keine echte Brillenstärke/Diagnose aus Simulation ableiten.
- Browserprüfung aller Bedienelemente und Schüleraufgaben, mobile Scrollbarkeit, Fokus, Bedienung ohne Hover, reduzierte Bewegung, WebGL-Fallback bzw. funktionale 2D-Ansicht. Abschluss erst, wenn tatsächlich in Browsern visuell und funktional geprüft.

## Nächster Schritt

Auf Auswahl des Gestaltungskonzepts warten. Kein Code vor Auswahl. Die Auswahl bestimmt Startansicht und Interaktionssprache, nicht die fachliche Abdeckung. Anschließend Umsetzung, fachliche und technische Prüfung, Abschluss ohne Funktionsinflation.

## Implementierungsstand 18.12.2026
Erste umgesetzte Testversion: grafisch hochwertiger interaktiver Einstieg als Illustration, separate reale 3D-Geometrie in drei Ansichten, softwarebasierte Mesh-Projektion bei fehlendem WebGL, optischer Rechenkern und sechs Lernansichten. Die WebGL-Darstellung konnte wegen deaktiviertem WebGL im Cloud-Browser nicht unmittelbar beurteilt werden; Canvas2D-Mesh-Rendering und initiale Illustration wurden im Browser getestet, inklusive 390px-iframe, Schichtenfreilegung, manuellem Fokus und Brillenkorrektur, Lichtsteuerung und Fragen. 491 automatisierte optische Einzelprüfungen erfolgreich. iOS Safari und iPad müssen auf realen Geräten nachgetestet werden. Die Illustration selbst ist nicht drehbar – echte räumliche Interaktion im 3D-Schnitt. Farbcodierung und Texturen sind didaktisch vereinfacht; optische Ansicht ist geometrisches Modell und keine exakte Augenphysiologie. 

## Visuelle Kohärenz – zweite Iteration
Nach Rückmeldung: optischer Funktionsschnitt, Akkommodationsdetail, Brillenkorrektur, Iris/Adaptation und neuronale Lernansicht folgen derselben anatomischen Präparat-Ästhetik. Photoillustrationen werden dort genutzt, wo sie sich sinnvoll mit berechneten oder modelldefinierten Änderungen verbinden lassen. Echte 3D-Geometrie bleibt beweglich und erhält konsistente Texturen, glattere CPU-Darstellung und Studiolicht im WebGL-Modus. Kein vorgetäuschter fotorealistischer 3D-Scan. Optik-Rechenkern unverändert; 491 Prüfungen bestanden. Browserprüfung: 3D/Schichten/Außen, Lichtweg, Brillenkorrektur, Pupillenreaktion/Zeitraffer, Stäbchen/Zapfen, 390px-Layout. Direkter Test auf iPhone/iPad und WebGL-Rendering ausstehend.

## Bildentstehung – Modellhaus
Statt eines abstrakten Pfeils dient ein asymmetrisches, 16 mm hohes Modellhaus als Gegenstand. Strahlen beginnen an Dachspitze und Basis, die Abbildungspunkte ergeben sich aus dem optischen Rechenkern. Der einheitlich vergrößerte, am berechneten Netzhautpunkt verankerte Bildausschnitt zeigt dasselbe Symbol um 180° gedreht (bei allen unterstützten Zuständen negative Abbildungsorientierung). Bildhöhe wird in Millimetern berechnet und angezeigt. Die Unschärfe folgt der berechneten Streuung, ist aber für die Erkennbarkeit des Symbols in der Vergrößerung begrenzt. Bei ausgeschalteter Lampe keine Lichtstrahlen und kein Netzhautbild.

## Bildentstehung – präzisierter Funktionsschnitt
Das Modellhaus wird in der Rechnung auf 8 mm Höhe verkleinert. Beide sichtbaren Hausdarstellungen haben exakt denselben Maßstab; die umgekehrte Vergleichsdarstellung ist außerhalb des Auges rechts platziert und bezeichnet eine Vergrößerung. Ein auffällig gestrichelter Beschriftungspfeil zeigt von der Vergleichsdarstellung auf die berechneten Bildpunkte der Netzhaut, nicht auf den Sehnerv. Die Lichtstrahlen sind aus expliziten geraden Teilstrecken aufgebaut; keine Richtungsänderung an der Pupille, nur an den modellierten Brechebenen. Die reale Bildhöhe bleibt berechnet und vermerkt.
