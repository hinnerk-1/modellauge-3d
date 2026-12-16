# Modellauge 3D (Sek I & Sek II)

Interaktives, offline-fähiges 3D-Modellauge mit Three.js im minimalistischen Stellarium-/Sonnenverlauf-Interface.

## Merkmale

- **Solider Sagittalschnitt mit echter Wandstärke**: Lederhaut (cremeweiß), Aderhaut (dunkelrot, vaskularisiert) und Netzhaut (ockergelb/orange) als wasserdichte Volumenkörper mit geschlossenen Schnittflächen – frei drehbar ohne hohle Kanten.
- **Direkte Manipulation & Affordance**: Die transparent-blaue Linse reagiert zuverlässig auf Mouseover (Fresnel-/Puls-Shader-Highlight) und Klicks (Akkommodation Nahsicht ↔ Fernsicht mit kausaler Verformung von Linse, Ziliarmuskel und Zonulafasern).
- **Physikalischer Strahlengang**: 3D-Gegenstand vor dem Auge, zweistufige Lichtbrechung an Hornhaut und Linse, umgekehrtes, verkleinertes Netzhautbild sowie Echtzeit-Schieberegler.
- **Sek I / Sek II Modus**:
  - *Sek I*: Drei Augenhäute, Hornhaut, Vorderkammer, Glaskörper, Linse, Ziliarmuskel, Gelber und Blinder Fleck.
  - *Sek II*: Blendbare Zusatzebenen für Brechkraftaufteilung (Hornhaut ~43 dpt vs. Linse 16–30 dpt), reelle & virtuelle Brennpunkte ($F_1$, $F_2$, Hauptebene $H'$) und chromatische Aberrationen (Dispersion R/G/B).
- **Offline-First**: Three.js und OrbitControls liegen vollständig lokal unter `vendor/` ohne externe CDNs.

## Lokaler Start

```bash
python3 -m http.server 8080
```

Anschließend im Browser `http://localhost:8080` öffnen.
