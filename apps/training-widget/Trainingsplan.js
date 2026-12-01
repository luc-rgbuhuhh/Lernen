// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-green; icon-glyph: running;

// =====================================================================
//  Trainingsplan-Widget für Scriptable (iOS)
//  - Widget zeigt: heutiges Training, Wochenfortschritt, Gesamtzahl
//  - Antippen des Widgets öffnet ein Menü: "Heute erledigt", Plan, …
//  - Fortschritt wird in iCloud Drive/Scriptable/trainingsplan-daten.json
//    gespeichert (Fallback: lokal auf dem Gerät).
// =====================================================================

// ---------- 1. DEIN PLAN (hier anpassen) -----------------------------
// Tage: 1 = Montag … 7 = Sonntag.  rest: true = Ruhetag.
// symbol: Name eines SF-Symbols (z. B. figure.run, dumbbell.fill,
//         figure.yoga, bicycle, figure.pool.swim, bed.double.fill)
const PLAN = {
  1: { titel: "Lauf locker",    details: "30 min, ruhiges Tempo",           symbol: "figure.run" },
  2: { titel: "Kraft Oberkörper", details: "3×10 Liegestütz, Rudern, Schulter", symbol: "dumbbell.fill" },
  3: { titel: "Ruhetag",        details: "Dehnen / Spazieren",              symbol: "bed.double.fill", rest: true },
  4: { titel: "Intervalle",     details: "6×400 m, 90 s Pause",             symbol: "figure.run" },
  5: { titel: "Kraft Beine",    details: "Kniebeugen, Ausfallschritte, Core", symbol: "dumbbell.fill" },
  6: { titel: "Langer Lauf",    details: "60 min locker",                   symbol: "figure.run" },
  7: { titel: "Ruhetag",        details: "Mobility 15 min",                 symbol: "figure.yoga", rest: true },
};

// ---------- 2. Farben -------------------------------------------------
const C = {
  bg:     Color.dynamic(new Color("#F4F7F4"), new Color("#141A16")),
  text:   Color.dynamic(new Color("#1A1F1B"), new Color("#ECF2ED")),
  muted:  Color.dynamic(new Color("#5E6A61"), new Color("#9AA69D")),
  accent: Color.dynamic(new Color("#1E8A4C"), new Color("#3FCB7A")),
  empty:  Color.dynamic(new Color("#D5DDD7"), new Color("#2C3630")),
  rest:   Color.dynamic(new Color("#B9C3BC"), new Color("#3A453E")),
};
const TAGE_KURZ = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

// ---------- 3. Datenspeicher -----------------------------------------
const DATEI = "trainingsplan-daten.json";

function fileManager() {
  try {
    const fm = FileManager.iCloud();
    fm.documentsDirectory(); // wirft, wenn iCloud nicht verfügbar
    return fm;
  } catch (e) {
    return FileManager.local();
  }
}

async function ladeDaten() {
  const fm = fileManager();
  const pfad = fm.joinPath(fm.documentsDirectory(), DATEI);
  if (!fm.fileExists(pfad)) return { erledigt: {} };
  try {
    if (fm.isFileStoredIniCloud && fm.isFileStoredIniCloud(pfad) && !fm.isFileDownloaded(pfad)) {
      await fm.downloadFileFromiCloud(pfad);
    }
    const d = JSON.parse(fm.readString(pfad));
    if (!d.erledigt) d.erledigt = {};
    return d;
  } catch (e) {
    return { erledigt: {} };
  }
}

function speichereDaten(d) {
  const fm = fileManager();
  fm.writeString(fm.joinPath(fm.documentsDirectory(), DATEI), JSON.stringify(d));
}

// ---------- 4. Datums-Helfer (lokale Zeit, nicht UTC) ----------------
function schluessel(datum) {
  const j = datum.getFullYear();
  const m = String(datum.getMonth() + 1).padStart(2, "0");
  const t = String(datum.getDate()).padStart(2, "0");
  return `${j}-${m}-${t}`;
}
function wochentag(datum) { // 1 = Mo … 7 = So
  const w = datum.getDay();
  return w === 0 ? 7 : w;
}
function wochenTage(heute) { // Datum-Objekte Mo…So der aktuellen Woche
  const mo = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() - (wochentag(heute) - 1));
  return [...Array(7)].map((_, i) => new Date(mo.getFullYear(), mo.getMonth(), mo.getDate() + i));
}

// ---------- 5. Auswertung --------------------------------------------
function auswerten(daten, heute) {
  const tage = wochenTage(heute);
  const woche = tage.map((d) => {
    const wt = wochentag(d);
    return {
      kurz: TAGE_KURZ[wt - 1],
      rest: !!PLAN[wt].rest,
      erledigt: !!daten.erledigt[schluessel(d)],
      istHeute: schluessel(d) === schluessel(heute),
    };
  });
  const geplant = woche.filter((t) => !t.rest).length;
  const geschafft = woche.filter((t) => !t.rest && t.erledigt).length;

  // Serie: aufeinanderfolgende Trainingstage (Ruhetage zählen nicht,
  // unterbrechen aber auch nicht). Heute zählt erst, wenn erledigt.
  let serie = 0;
  const d = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate());
  if (!daten.erledigt[schluessel(d)]) d.setDate(d.getDate() - 1);
  for (let i = 0; i < 400; i++) {
    const wt = wochentag(d);
    if (daten.erledigt[schluessel(d)]) serie++;
    else if (!PLAN[wt].rest) break;
    d.setDate(d.getDate() - 1);
  }

  return {
    woche, geplant, geschafft, serie,
    gesamt: Object.values(daten.erledigt).filter(Boolean).length,
    heute: PLAN[wochentag(heute)],
    heuteErledigt: !!daten.erledigt[schluessel(heute)],
  };
}

// ---------- 6. Widget -------------------------------------------------
function symbolBild(name, groesse) {
  const s = SFSymbol.named(name) || SFSymbol.named("figure.run");
  s.applyFont(Font.systemFont(groesse));
  return s.image;
}

function wochenLeiste(parent, a, punkt) {
  const reihe = parent.addStack();
  reihe.layoutHorizontally();
  a.woche.forEach((t, i) => {
    const spalte = reihe.addStack();
    spalte.layoutVertically();
    spalte.centerAlignContent();
    const p = spalte.addStack();
    p.size = new Size(punkt, punkt);
    p.cornerRadius = punkt / 2;
    p.backgroundColor = t.erledigt ? C.accent : t.rest ? C.rest : C.empty;
    if (t.istHeute) { p.borderWidth = 2; p.borderColor = C.text; }
    if (punkt >= 14) {
      spalte.addSpacer(2);
      const l = spalte.addText(t.kurz);
      l.font = Font.systemFont(9);
      l.textColor = t.istHeute ? C.text : C.muted;
    }
    if (i < 6) reihe.addSpacer(null);
  });
}

function baueWidget(a, familie) {
  const w = new ListWidget();
  w.url = URLScheme.forRunningScript();
  const morgen = new Date();
  morgen.setHours(24, 0, 5, 0);
  w.refreshAfterDate = morgen; // neuer Tag → neues Training

  const status = a.heuteErledigt ? "✓ erledigt" : a.heute.rest ? "Ruhetag" : "offen";

  // --- Sperrbildschirm-Widgets ---
  if (familie === "accessoryInline") {
    w.addText(`${a.heute.titel} · ${a.geschafft}/${a.geplant} diese Woche`);
    return w;
  }
  if (familie === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true;
    const t1 = w.addText(`${a.geschafft}/${a.geplant}`);
    t1.font = Font.boldSystemFont(16); t1.centerAlignText();
    const t2 = w.addText("Woche");
    t2.font = Font.systemFont(9); t2.centerAlignText();
    return w;
  }
  if (familie === "accessoryRectangular") {
    const t1 = w.addText(a.heute.titel);
    t1.font = Font.boldSystemFont(14); t1.lineLimit = 1;
    const t2 = w.addText(a.heute.details);
    t2.font = Font.systemFont(11); t2.lineLimit = 1;
    const t3 = w.addText(`${status} · Woche ${a.geschafft}/${a.geplant}`);
    t3.font = Font.systemFont(11);
    return w;
  }

  // --- Home-Bildschirm-Widgets ---
  w.backgroundColor = C.bg;
  w.setPadding(14, 14, 14, 14);

  const kopf = w.addStack();
  kopf.centerAlignContent();
  const ic = kopf.addImage(symbolBild(a.heute.symbol, 16));
  ic.imageSize = new Size(18, 18);
  ic.tintColor = a.heuteErledigt ? C.accent : C.text;
  kopf.addSpacer(6);
  const label = kopf.addText("HEUTE");
  label.font = Font.semiboldSystemFont(11);
  label.textColor = C.muted;
  kopf.addSpacer();
  const st = kopf.addText(status);
  st.font = Font.semiboldSystemFont(11);
  st.textColor = a.heuteErledigt ? C.accent : C.muted;

  w.addSpacer(6);
  const titel = w.addText(a.heute.titel);
  titel.font = Font.boldSystemFont(familie === "small" ? 17 : 20);
  titel.textColor = C.text;
  titel.lineLimit = 2;
  titel.minimumScaleFactor = 0.7;

  const det = w.addText(a.heute.details);
  det.font = Font.systemFont(12);
  det.textColor = C.muted;
  det.lineLimit = familie === "small" ? 2 : 1;

  w.addSpacer();

  if (familie !== "small") {
    const zahlen = w.addStack();
    const z = zahlen.addText(`Woche ${a.geschafft}/${a.geplant}`);
    z.font = Font.semiboldSystemFont(12); z.textColor = C.text;
    zahlen.addSpacer();
    const s = zahlen.addText(`🔥 ${a.serie}  ·  gesamt ${a.gesamt}`);
    s.font = Font.systemFont(12); s.textColor = C.muted;
    w.addSpacer(6);
    wochenLeiste(w, a, 16);
  } else {
    const z = w.addText(`Woche ${a.geschafft}/${a.geplant}  ·  🔥 ${a.serie}`);
    z.font = Font.semiboldSystemFont(11); z.textColor = C.text;
    w.addSpacer(5);
    wochenLeiste(w, a, 11);
  }

  if (familie === "large") {
    w.addSpacer(10);
    const tage = wochenTage(new Date());
    tage.forEach((d) => {
      const wt = wochentag(d);
      const zeile = w.addStack();
      const tag = zeile.addText(TAGE_KURZ[wt - 1]);
      tag.font = Font.semiboldSystemFont(12);
      tag.textColor = C.muted;
      zeile.addSpacer(8);
      const p = zeile.addText(PLAN[wt].titel);
      p.font = Font.systemFont(12);
      p.textColor = PLAN[wt].rest ? C.muted : C.text;
      p.lineLimit = 1;
      w.addSpacer(3);
    });
  }
  return w;
}

// ---------- 7. Menü in der App ---------------------------------------
async function menue(daten) {
  const heute = new Date();
  const k = schluessel(heute);
  const a = auswerten(daten, heute);

  const m = new Alert();
  m.title = `${TAGE_KURZ[wochentag(heute) - 1]}: ${a.heute.titel}`;
  m.message = `${a.heute.details}\n\nWoche ${a.geschafft}/${a.geplant} · Serie ${a.serie} · gesamt ${a.gesamt}`;
  m.addAction(a.heuteErledigt ? "Heute wieder auf offen setzen" : "✓ Heute erledigt");
  m.addAction("Gestern nachtragen");
  m.addAction("Wochenplan ansehen");
  m.addAction("Widget-Vorschau");
  m.addDestructiveAction("Fortschritt zurücksetzen");
  m.addCancelAction("Schließen");
  const wahl = await m.presentSheet();

  if (wahl === 0) {
    if (a.heuteErledigt) delete daten.erledigt[k]; else daten.erledigt[k] = true;
    speichereDaten(daten);
  } else if (wahl === 1) {
    const g = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() - 1);
    daten.erledigt[schluessel(g)] = true;
    speichereDaten(daten);
  } else if (wahl === 2) {
    const p = new Alert();
    p.title = "Wochenplan";
    p.message = [1, 2, 3, 4, 5, 6, 7]
      .map((wt) => `${TAGE_KURZ[wt - 1]}: ${PLAN[wt].titel} – ${PLAN[wt].details}`)
      .join("\n");
    p.addAction("OK");
    await p.presentAlert();
  } else if (wahl === 3) {
    await baueWidget(auswerten(daten, new Date()), "medium").presentMedium();
  } else if (wahl === 4) {
    const s = new Alert();
    s.title = "Wirklich alles löschen?";
    s.message = "Alle erledigten Tage werden entfernt.";
    s.addDestructiveAction("Löschen");
    s.addCancelAction("Abbrechen");
    if ((await s.presentAlert()) === 0) {
      daten.erledigt = {};
      speichereDaten(daten);
    }
  }
}

// ---------- 8. Start --------------------------------------------------
const daten = await ladeDaten();
if (config.runsInWidget) {
  const w = baueWidget(auswerten(daten, new Date()), config.widgetFamily);
  Script.setWidget(w);
} else {
  await menue(daten);
}
Script.complete();
