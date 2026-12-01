# Trainingsplan-Widget (iOS, Scriptable)

Ein Fitness-Widget für den Home- und Sperrbildschirm. Es läuft in der kostenlosen
App **Scriptable** (App Store, Entwickler: Simon B. Støvring), ohne Mac und ohne Xcode.

## Was es kann

- zeigt das **heutige Training** aus deinem Wochenplan (Titel, Details, Symbol)
- **Wochenfortschritt** (z. B. 3/5) mit Punkten Mo–So, Serie 🔥 und Gesamtzahl
- **Antippen** des Widgets öffnet ein Menü: „✓ Heute erledigt“, „Gestern nachtragen“,
  Wochenplan, Vorschau, Zurücksetzen
- Größen: klein, mittel, groß (mit ganzem Wochenplan) und Sperrbildschirm
  (rechteckig, rund, einzeilig)
- Fortschritt liegt in `iCloud Drive/Scriptable/trainingsplan-daten.json`
  (ohne iCloud lokal auf dem Gerät)

## Installation

1. **Scriptable** aus dem App Store installieren.
2. Die Datei `Trainingsplan.js` auf dem iPhone öffnen (z. B. über die GitHub-App
   oder github.com → Datei → „Raw“) und den **gesamten** Text kopieren.
3. In Scriptable oben rechts **+** tippen, Text einfügen und oben den Namen
   **Trainingsplan** vergeben.
4. Das Skript einmal mit ▶︎ starten → es öffnet sich das Menü (Test).
5. Home-Bildschirm lange drücken → **Bearbeiten → Widget hinzufügen** → *Scriptable*
   → Größe wählen → hinzufügen.
6. Das neue Widget lange drücken → **Widget bearbeiten** → bei *Script*
   **Trainingsplan** wählen. Bei *When Interacting* **Run Script** wählen
   (das Skript setzt das Antipp-Ziel aber auch selbst).

Sperrbildschirm: Sperrbildschirm lange drücken → **Anpassen** → Widget-Bereich →
Scriptable → Skript wie oben auswählen.

## Plan anpassen

Ganz oben im Skript steht `const PLAN = { … }`. Tag `1` = Montag … `7` = Sonntag.

```js
4: { titel: "Intervalle", details: "6×400 m, 90 s Pause", symbol: "figure.run" },
3: { titel: "Ruhetag", details: "Dehnen", symbol: "bed.double.fill", rest: true },
```

- `rest: true` → Ruhetag (zählt nicht zum Wochenziel, unterbricht keine Serie)
- `symbol` → Name eines SF-Symbols, z. B. `figure.run`, `dumbbell.fill`,
  `bicycle`, `figure.pool.swim`, `figure.yoga`

## Hinweise und Grenzen

- iOS aktualisiert Widgets selbst, nicht sofort. Nach „Heute erledigt“ kann es
  einen Moment dauern, bis das Widget das ✓ zeigt.
- Keine Strava-Anbindung: Einheiten werden von Hand abgehakt. Eine automatische
  Übernahme aus Strava bräuchte einen eigenen Strava-API-Zugang (OAuth).
- Getestet wurde die Logik mit einer nachgebauten Scriptable-API unter Node.js,
  **nicht** auf einem echten iPhone.
