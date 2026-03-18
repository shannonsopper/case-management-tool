'use strict';

const db = require('./database');

// ---------------------------------------------------------------------------
// RVG Gebührentabelle (Anlage 2 zu § 13 RVG)
// ---------------------------------------------------------------------------
const gebuehrenTabelle = [
  { bis: 500, wert: 49.00 },
  { bis: 1000, wert: 88.50 },
  { bis: 1500, wert: 120.50 },
  { bis: 2000, wert: 150.00 },
  { bis: 3000, wert: 201.71 },
  { bis: 4000, wert: 238.00 },
  { bis: 5000, wert: 274.00 },
  { bis: 6000, wert: 310.00 },
  { bis: 7000, wert: 346.00 },
  { bis: 8000, wert: 382.00 },
  { bis: 9000, wert: 418.00 },
  { bis: 10000, wert: 454.00 },
  { bis: 13000, wert: 522.00 },
  { bis: 16000, wert: 586.00 },
  { bis: 19000, wert: 650.00 },
  { bis: 22000, wert: 714.00 },
  { bis: 25000, wert: 778.00 },
  { bis: 30000, wert: 892.00 },
  { bis: 35000, wert: 1006.00 },
  { bis: 40000, wert: 1120.00 },
  { bis: 45000, wert: 1234.00 },
  { bis: 50000, wert: 1348.00 },
];

function getEineGebuehr(streitwert) {
  for (const stufe of gebuehrenTabelle) {
    if (streitwert <= stufe.bis) return stufe.wert;
  }
  return gebuehrenTabelle[gebuehrenTabelle.length - 1].wert;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

// ---------------------------------------------------------------------------
// Instanz-ID reference map (auto-increment IDs after insertion order)
//
// ID  1  = V1  vorgerichtlich
// ID  2  = V1  mahnverfahren
// ID  3  = V1  instanz1
// ID  4  = V2  vorgerichtlich
// ID  5  = V2  instanz1
// ID  6  = V3  instanz1
// ID  7  = V4  vorgerichtlich
// ID  8  = V4  instanz1
// ID  9  = V5  instanz1
// ID 10  = V6  vorgerichtlich
// ID 11  = V7  instanz1
// ID 12  = V8  instanz1
// ID 13  = V8  instanz2
// ID 14  = V9  instanz1
// ID 15  = V10 vorgerichtlich
// ID 16  = V10 instanz1
// ID 17  = V11 instanz1
// ID 18  = V12 instanz1
// ID 19  = V13 instanz1
// ID 20  = V14 instanz1
// ID 21  = V15 vorgerichtlich
// ID 22  = V15 instanz1
// ID 23  = V16 instanz1
// ID 24  = V17 vorgerichtlich
// ID 25  = V17 instanz1
// ID 26  = V18 instanz1
// ID 27  = V19 instanz1
// ID 28  = V20 instanz1
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Seed everything inside a transaction
// ---------------------------------------------------------------------------
const seed = db.transaction(() => {
  // ------------------------------------------------------------------
  // 0. Delete existing data (FK order: children first)
  // ------------------------------------------------------------------
  const tables = [
    'audit_log',
    'email_log',
    'benachrichtigungsregeln',
    'auslagen',
    'gebuehrenpositionen',
    'rechnungen',
    'dokumente',
    'aufgaben',
    'termine',
    'fristen',
    'instanzen',
    'verfahren',
    'gegner',
    'mandanten',
    'anwaelte',
  ];
  for (const t of tables) {
    db.prepare(`DELETE FROM ${t}`).run();
  }
  db.prepare(`DELETE FROM sqlite_sequence`).run();
  console.log('Existing data deleted.');

  // ------------------------------------------------------------------
  // 1. Anwälte
  // ------------------------------------------------------------------
  const insertAnwalt = db.prepare(`
    INSERT INTO anwaelte (name, kuerzel, email, rolle, farbe)
    VALUES (@name, @kuerzel, @email, @rolle, @farbe)
  `);
  const anwaelte = [
    { name: 'M. Klein', kuerzel: 'MK', email: 'mk@legalflow.de', rolle: 'partner', farbe: '#185FA5' },
    { name: 'S. Bauer', kuerzel: 'SB', email: 'sb@legalflow.de', rolle: 'anwalt', farbe: '#059669' },
    { name: 'P. Wolf', kuerzel: 'PW', email: 'pw@legalflow.de', rolle: 'anwalt', farbe: '#7C3AED' },
  ];
  for (const a of anwaelte) insertAnwalt.run(a);
  const MK = 1, SB = 2, PW = 3;
  console.log(`${anwaelte.length} Anwälte eingefügt.`);

  // ------------------------------------------------------------------
  // 2. Mandanten
  // ------------------------------------------------------------------
  const insertMandant = db.prepare(`
    INSERT INTO mandanten (name, strasse, plz, ort, email, telefon)
    VALUES (@name, @strasse, @plz, @ort, @email, @telefon)
  `);
  const mandanten = [
    { name: 'Hans Müller', strasse: 'Leopoldstr. 42', plz: '80802', ort: 'München', email: 'h.mueller@gmx.de', telefon: '089 12345678' },
    { name: 'TechStart GmbH', strasse: 'Friedrichstr. 118', plz: '10117', ort: 'Berlin', email: 'info@techstart.de', telefon: '030 98765432' },
    { name: 'Anna Schneider', strasse: 'Eppendorfer Baum 23', plz: '20249', ort: 'Hamburg', email: 'anna.schneider@web.de', telefon: '040 55667788' },
    { name: 'Bauwerk AG', strasse: 'Mainzer Landstr. 55', plz: '60329', ort: 'Frankfurt', email: 'recht@bauwerk-ag.de', telefon: '069 44332211' },
    { name: 'Klaus Weber', strasse: 'Ehrenstr. 9', plz: '50672', ort: 'Köln', email: 'k.weber@t-online.de', telefon: '0221 7788990' },
  ];
  for (const m of mandanten) insertMandant.run(m);
  console.log(`${mandanten.length} Mandanten eingefügt.`);

  // ------------------------------------------------------------------
  // 3. Gegner
  // ------------------------------------------------------------------
  const insertGegner = db.prepare(`
    INSERT INTO gegner (name, strasse, plz, ort, anwalt_gegner, email)
    VALUES (@name, @strasse, @plz, @ort, @anwalt_gegner, @email)
  `);
  const gegner = [
    { name: 'Versicherung XY AG', strasse: 'Königinstr. 28', plz: '80539', ort: 'München', anwalt_gegner: 'RA Dr. Thomas Richter, München', email: 'schaden@versicherung-xy.de' },
    { name: 'Schmidt Immobilien GmbH', strasse: 'Kurfürstendamm 199', plz: '10707', ort: 'Berlin', anwalt_gegner: 'RA Carla Brandt, Berlin', email: 'info@schmidt-immo.de' },
    { name: 'Autohaus Berger KG', strasse: 'Kieler Str. 77', plz: '22525', ort: 'Hamburg', anwalt_gegner: 'RA Florian Stein, Hamburg', email: 'info@autohaus-berger.de' },
    { name: 'Stadtwerke Musterstadt', strasse: 'Rathausplatz 1', plz: '60311', ort: 'Frankfurt', anwalt_gegner: 'RA Sabine Krämer, Frankfurt', email: 'recht@stadtwerke-musterstadt.de' },
    { name: 'Dr. Petra Fischer', strasse: 'Hohenzollernring 12', plz: '50672', ort: 'Köln', anwalt_gegner: 'RA Markus Engel, Köln', email: 'p.fischer@praxis-fischer.de' },
  ];
  for (const g of gegner) insertGegner.run(g);
  console.log(`${gegner.length} Gegner eingefügt.`);

  // ------------------------------------------------------------------
  // 4. Verfahren (20)
  // ------------------------------------------------------------------
  const insertVerfahren = db.prepare(`
    INSERT INTO verfahren
      (az_intern, mandant_id, gegner_id, anwalt_id, streitwert,
       forderungsart, beschreibung, status, ergebnis, ist_pkh, prioritaet,
       erstellt_am, aktualisiert_am)
    VALUES
      (@az_intern, @mandant_id, @gegner_id, @anwalt_id, @streitwert,
       @forderungsart, @beschreibung, @status, @ergebnis, @ist_pkh, @prioritaet,
       @erstellt_am, @aktualisiert_am)
  `);

  const verfahrenData = [
    // --- M. Klein (MK=1) — 7 cases ---
    /* V1  */ { az_intern: '2024-00847', mandant_id: 1, gegner_id: 1, anwalt_id: MK, streitwert: 25000, forderungsart: 'Schadensersatz', beschreibung: 'Verkehrsunfall A8 – Totalschaden und Schmerzensgeld', status: 'laufend', ergebnis: null, ist_pkh: 0, prioritaet: 'hoch', erstellt_am: '2024-06-12 09:15:00', aktualisiert_am: '2026-03-10 14:30:00' },
    /* V2  */ { az_intern: '2024-00923', mandant_id: 2, gegner_id: 2, anwalt_id: MK, streitwert: 85000, forderungsart: 'Kaufpreisforderung', beschreibung: 'Kaufpreisrückforderung wg. mangelhafter Büroausstattung', status: 'laufend', ergebnis: null, ist_pkh: 0, prioritaet: 'kritisch', erstellt_am: '2024-08-03 11:00:00', aktualisiert_am: '2026-03-15 08:45:00' },
    /* V3  */ { az_intern: '2025-00102', mandant_id: 3, gegner_id: 3, anwalt_id: MK, streitwert: 12500, forderungsart: 'Schadensersatz', beschreibung: 'Mangelhaftes Gebrauchtfahrzeug – Rücktritt vom Kaufvertrag', status: 'laufend', ergebnis: null, ist_pkh: 1, prioritaet: 'normal', erstellt_am: '2025-01-15 10:30:00', aktualisiert_am: '2026-03-12 16:00:00' },
    /* V4  */ { az_intern: '2024-00712', mandant_id: 4, gegner_id: 4, anwalt_id: MK, streitwert: 250000, forderungsart: 'Werkvertrag', beschreibung: 'Werklohnforderung Bauprojekt Offenbach – Mangelbeseitigung', status: 'laufend', ergebnis: null, ist_pkh: 0, prioritaet: 'kritisch', erstellt_am: '2024-04-22 08:00:00', aktualisiert_am: '2026-03-17 11:20:00' },
    /* V5  */ { az_intern: '2024-00501', mandant_id: 5, gegner_id: 5, anwalt_id: MK, streitwert: 8000, forderungsart: 'Schadensersatz', beschreibung: 'Arzthaftung – fehlerhafte Diagnose', status: 'erledigt', ergebnis: 'vergleich', ist_pkh: 1, prioritaet: 'normal', erstellt_am: '2024-02-10 14:00:00', aktualisiert_am: '2025-11-20 10:00:00' },
    /* V6  */ { az_intern: '2025-00305', mandant_id: 1, gegner_id: 4, anwalt_id: MK, streitwert: 18000, forderungsart: 'Mietforderung', beschreibung: 'Mietrückstand Gewerbeeinheit Stachus', status: 'ruhend', ergebnis: null, ist_pkh: 0, prioritaet: 'niedrig', erstellt_am: '2025-03-28 09:00:00', aktualisiert_am: '2026-01-15 13:45:00' },
    /* V7  */ { az_intern: '2025-00410', mandant_id: 2, gegner_id: 1, anwalt_id: MK, streitwert: 45000, forderungsart: 'Versicherungsleistung', beschreibung: 'Betriebsunterbrechungsversicherung – Leistungsverweigerung', status: 'laufend', ergebnis: null, ist_pkh: 0, prioritaet: 'hoch', erstellt_am: '2025-04-15 10:00:00', aktualisiert_am: '2026-03-16 09:30:00' },

    // --- S. Bauer (SB=2) — 7 cases ---
    /* V8  */ { az_intern: '2024-00655', mandant_id: 3, gegner_id: 2, anwalt_id: SB, streitwert: 35000, forderungsart: 'Mietforderung', beschreibung: 'Wohnungsmietstreit – Eigenbedarfskündigung angefochten', status: 'laufend', ergebnis: null, ist_pkh: 0, prioritaet: 'hoch', erstellt_am: '2024-03-18 13:30:00', aktualisiert_am: '2026-03-14 10:00:00' },
    /* V9  */ { az_intern: '2024-00789', mandant_id: 4, gegner_id: 3, anwalt_id: SB, streitwert: 15000, forderungsart: 'Werkvertrag', beschreibung: 'Nachbesserungsanspruch Dachdeckerarbeiten', status: 'laufend', ergebnis: null, ist_pkh: 0, prioritaet: 'normal', erstellt_am: '2024-05-06 08:45:00', aktualisiert_am: '2026-02-28 15:30:00' },
    /* V10 */ { az_intern: '2025-00088', mandant_id: 5, gegner_id: 1, anwalt_id: SB, streitwert: 50000, forderungsart: 'Versicherungsleistung', beschreibung: 'Berufsunfähigkeitsversicherung – Leistungsablehnung', status: 'laufend', ergebnis: null, ist_pkh: 0, prioritaet: 'kritisch', erstellt_am: '2025-01-08 11:15:00', aktualisiert_am: '2026-03-17 14:00:00' },
    /* V11 */ { az_intern: '2024-00444', mandant_id: 1, gegner_id: 5, anwalt_id: SB, streitwert: 5500, forderungsart: 'Schadensersatz', beschreibung: 'Behandlungsfehler – Zahnersatz', status: 'erledigt', ergebnis: 'gewonnen', ist_pkh: 0, prioritaet: 'normal', erstellt_am: '2024-01-22 09:00:00', aktualisiert_am: '2025-09-15 11:00:00' },
    /* V12 */ { az_intern: '2025-00195', mandant_id: 2, gegner_id: 4, anwalt_id: SB, streitwert: 120000, forderungsart: 'Kaufpreisforderung', beschreibung: 'Softwarelizenz-Streit – Kaufpreis für nicht gelieferte Module', status: 'laufend', ergebnis: null, ist_pkh: 0, prioritaet: 'hoch', erstellt_am: '2025-02-12 14:30:00', aktualisiert_am: '2026-03-11 09:15:00' },
    /* V13 */ { az_intern: '2025-00330', mandant_id: 3, gegner_id: 3, anwalt_id: SB, streitwert: 7500, forderungsart: 'Kaufpreisforderung', beschreibung: 'Gebrauchtwagen – verdeckte Mängel § 434 BGB', status: 'ausgesetzt', ergebnis: null, ist_pkh: 1, prioritaet: 'niedrig', erstellt_am: '2025-03-20 10:00:00', aktualisiert_am: '2026-02-05 16:30:00' },
    /* V14 */ { az_intern: '2024-00333', mandant_id: 4, gegner_id: 2, anwalt_id: SB, streitwert: 2000, forderungsart: 'Mietforderung', beschreibung: 'Mietkaution-Rückforderung nach Auszug', status: 'erledigt', ergebnis: 'verloren', ist_pkh: 0, prioritaet: 'niedrig', erstellt_am: '2024-01-10 15:00:00', aktualisiert_am: '2025-07-03 10:45:00' },

    // --- P. Wolf (PW=3) — 6 cases ---
    /* V15 */ { az_intern: '2024-00910', mandant_id: 5, gegner_id: 4, anwalt_id: PW, streitwert: 22000, forderungsart: 'Schadensersatz', beschreibung: 'Stromausfall – Betriebsschaden in Gastronomie', status: 'laufend', ergebnis: null, ist_pkh: 0, prioritaet: 'hoch', erstellt_am: '2024-07-19 09:30:00', aktualisiert_am: '2026-03-13 11:00:00' },
    /* V16 */ { az_intern: '2025-00055', mandant_id: 1, gegner_id: 2, anwalt_id: PW, streitwert: 42000, forderungsart: 'Mietforderung', beschreibung: 'Gewerbemietvertrag – Mietminderung wg. Baulärm', status: 'laufend', ergebnis: null, ist_pkh: 0, prioritaet: 'normal', erstellt_am: '2025-01-03 08:00:00', aktualisiert_am: '2026-03-16 14:00:00' },
    /* V17 */ { az_intern: '2025-00222', mandant_id: 2, gegner_id: 5, anwalt_id: PW, streitwert: 10000, forderungsart: 'Werkvertrag', beschreibung: 'IT-Dienstleistung – ausstehende Vergütung', status: 'laufend', ergebnis: null, ist_pkh: 0, prioritaet: 'normal', erstellt_am: '2025-02-20 13:00:00', aktualisiert_am: '2026-03-15 10:30:00' },
    /* V18 */ { az_intern: '2025-00480', mandant_id: 3, gegner_id: 1, anwalt_id: PW, streitwert: 30000, forderungsart: 'Versicherungsleistung', beschreibung: 'Hausratversicherung – Einbruchschaden abgelehnt', status: 'laufend', ergebnis: null, ist_pkh: 0, prioritaet: 'hoch', erstellt_am: '2025-05-02 10:00:00', aktualisiert_am: '2026-03-17 08:00:00' },
    /* V19 */ { az_intern: '2024-00600', mandant_id: 4, gegner_id: 3, anwalt_id: PW, streitwert: 9500, forderungsart: 'Kaufpreisforderung', beschreibung: 'Baumaterial – Lieferung mangelhaft', status: 'erledigt', ergebnis: 'gewonnen', ist_pkh: 0, prioritaet: 'normal', erstellt_am: '2024-03-05 11:00:00', aktualisiert_am: '2025-10-08 14:20:00' },
    /* V20 */ { az_intern: '2025-00390', mandant_id: 5, gegner_id: 5, anwalt_id: PW, streitwert: 3500, forderungsart: 'Schadensersatz', beschreibung: 'Nachbarschaftsstreit – Baumfällung und Sachbeschädigung', status: 'ausgesetzt', ergebnis: null, ist_pkh: 0, prioritaet: 'niedrig', erstellt_am: '2025-03-25 15:30:00', aktualisiert_am: '2026-01-20 09:00:00' },
  ];

  for (const v of verfahrenData) insertVerfahren.run(v);
  console.log(`${verfahrenData.length} Verfahren eingefügt.`);

  // ------------------------------------------------------------------
  // 5. Instanzen (28)
  // ------------------------------------------------------------------
  const insertInstanz = db.prepare(`
    INSERT INTO instanzen
      (verfahren_id, typ, az_gericht, gericht, richter, anwalt_id, status,
       ergebnis, datum_einreichung, datum_urteil, streitwert_instanz, reihenfolge)
    VALUES
      (@verfahren_id, @typ, @az_gericht, @gericht, @richter, @anwalt_id, @status,
       @ergebnis, @datum_einreichung, @datum_urteil, @streitwert_instanz, @reihenfolge)
  `);

  const instanzenData = [
    // V1 (2024-00847, MK, Schadensersatz 25k) – 3 instances → IDs 1, 2, 3
    { verfahren_id: 1, typ: 'vorgerichtlich', az_gericht: null, gericht: null, richter: null, anwalt_id: MK, status: 'abgeschlossen', ergebnis: 'ohne Einigung', datum_einreichung: '2024-06-15', datum_urteil: null, streitwert_instanz: 25000, reihenfolge: 1 },
    { verfahren_id: 1, typ: 'mahnverfahren', az_gericht: '24-1234567-0-8', gericht: 'AG Coburg (Mahnverfahren)', richter: null, anwalt_id: MK, status: 'abgeschlossen', ergebnis: 'Widerspruch', datum_einreichung: '2024-09-01', datum_urteil: null, streitwert_instanz: 25000, reihenfolge: 2 },
    { verfahren_id: 1, typ: 'instanz1', az_gericht: '205 C 1234/25', gericht: 'AG München', richter: 'Ri Schuster', anwalt_id: MK, status: 'offen', ergebnis: null, datum_einreichung: '2025-01-20', datum_urteil: null, streitwert_instanz: 25000, reihenfolge: 3 },

    // V2 (2024-00923, MK, Kaufpreis 85k) – 2 instances → IDs 4, 5
    { verfahren_id: 2, typ: 'vorgerichtlich', az_gericht: null, gericht: null, richter: null, anwalt_id: MK, status: 'abgeschlossen', ergebnis: 'ohne Einigung', datum_einreichung: '2024-08-10', datum_urteil: null, streitwert_instanz: 85000, reihenfolge: 1 },
    { verfahren_id: 2, typ: 'instanz1', az_gericht: '12 O 567/25', gericht: 'LG Berlin', richter: 'VRiLG Hoffmann', anwalt_id: MK, status: 'offen', ergebnis: null, datum_einreichung: '2025-03-05', datum_urteil: null, streitwert_instanz: 85000, reihenfolge: 2 },

    // V3 (2025-00102, MK, Schadensersatz 12.5k) – 1 instance → ID 6
    { verfahren_id: 3, typ: 'instanz1', az_gericht: '221 C 890/25', gericht: 'AG Hamburg-Mitte', richter: 'Ri Petersen', anwalt_id: MK, status: 'offen', ergebnis: null, datum_einreichung: '2025-02-10', datum_urteil: null, streitwert_instanz: 12500, reihenfolge: 1 },

    // V4 (2024-00712, MK, Werkvertrag 250k) – 2 instances → IDs 7, 8
    { verfahren_id: 4, typ: 'vorgerichtlich', az_gericht: null, gericht: null, richter: null, anwalt_id: MK, status: 'abgeschlossen', ergebnis: 'ohne Einigung', datum_einreichung: '2024-05-01', datum_urteil: null, streitwert_instanz: 250000, reihenfolge: 1 },
    { verfahren_id: 4, typ: 'instanz1', az_gericht: '2-10 O 45/25', gericht: 'LG Frankfurt', richter: 'RiLG Becker', anwalt_id: MK, status: 'offen', ergebnis: null, datum_einreichung: '2025-04-01', datum_urteil: null, streitwert_instanz: 250000, reihenfolge: 2 },

    // V5 (2024-00501, MK, erledigt, vergleich 8k) – 1 instance → ID 9
    { verfahren_id: 5, typ: 'instanz1', az_gericht: '113 C 456/24', gericht: 'AG Köln', richter: 'Ri Meier', anwalt_id: MK, status: 'abgeschlossen', ergebnis: 'Vergleich', datum_einreichung: '2024-03-15', datum_urteil: '2025-11-10', streitwert_instanz: 8000, reihenfolge: 1 },

    // V6 (2025-00305, MK, ruhend 18k) – 1 instance → ID 10
    { verfahren_id: 6, typ: 'vorgerichtlich', az_gericht: null, gericht: null, richter: null, anwalt_id: MK, status: 'ruhend', ergebnis: null, datum_einreichung: '2025-04-01', datum_urteil: null, streitwert_instanz: 18000, reihenfolge: 1 },

    // V7 (2025-00410, MK, Versicherung 45k) – 1 instance → ID 11
    { verfahren_id: 7, typ: 'instanz1', az_gericht: '3 O 112/26', gericht: 'LG München I', richter: 'VRiLG Winkler', anwalt_id: MK, status: 'offen', ergebnis: null, datum_einreichung: '2025-10-15', datum_urteil: null, streitwert_instanz: 45000, reihenfolge: 1 },

    // V8 (2024-00655, SB, Mietforderung 35k) – 2 instances → IDs 12, 13
    { verfahren_id: 8, typ: 'instanz1', az_gericht: '67 C 789/24', gericht: 'AG Berlin-Mitte', richter: 'Ri Scholz', anwalt_id: SB, status: 'abgeschlossen', ergebnis: 'stattgegeben', datum_einreichung: '2024-04-20', datum_urteil: '2025-06-15', streitwert_instanz: 35000, reihenfolge: 1 },
    { verfahren_id: 8, typ: 'instanz2', az_gericht: '5 S 234/25', gericht: 'LG Berlin', richter: 'VRiLG Neumann', anwalt_id: SB, status: 'offen', ergebnis: null, datum_einreichung: '2025-08-01', datum_urteil: null, streitwert_instanz: 35000, reihenfolge: 2 },

    // V9 (2024-00789, SB, Werkvertrag 15k) – 1 instance → ID 14
    { verfahren_id: 9, typ: 'instanz1', az_gericht: '318 C 555/25', gericht: 'AG Frankfurt', richter: 'Ri Lang', anwalt_id: SB, status: 'offen', ergebnis: null, datum_einreichung: '2025-05-12', datum_urteil: null, streitwert_instanz: 15000, reihenfolge: 1 },

    // V10 (2025-00088, SB, Versicherung 50k) – 2 instances → IDs 15, 16
    { verfahren_id: 10, typ: 'vorgerichtlich', az_gericht: null, gericht: null, richter: null, anwalt_id: SB, status: 'abgeschlossen', ergebnis: 'Ablehnung', datum_einreichung: '2025-01-15', datum_urteil: null, streitwert_instanz: 50000, reihenfolge: 1 },
    { verfahren_id: 10, typ: 'instanz1', az_gericht: '25 O 99/25', gericht: 'LG Köln', richter: 'RiLG Albrecht', anwalt_id: SB, status: 'offen', ergebnis: null, datum_einreichung: '2025-06-01', datum_urteil: null, streitwert_instanz: 50000, reihenfolge: 2 },

    // V11 (2024-00444, SB, erledigt, gewonnen 5.5k) – 1 instance → ID 17
    { verfahren_id: 11, typ: 'instanz1', az_gericht: '109 C 321/24', gericht: 'AG München', richter: 'Ri Krause', anwalt_id: SB, status: 'abgeschlossen', ergebnis: 'stattgegeben', datum_einreichung: '2024-02-28', datum_urteil: '2025-09-01', streitwert_instanz: 5500, reihenfolge: 1 },

    // V12 (2025-00195, SB, Kaufpreis 120k) – 1 instance → ID 18
    { verfahren_id: 12, typ: 'instanz1', az_gericht: '4 O 211/25', gericht: 'LG Berlin', richter: 'RiLG Vogt', anwalt_id: SB, status: 'offen', ergebnis: null, datum_einreichung: '2025-07-10', datum_urteil: null, streitwert_instanz: 120000, reihenfolge: 1 },

    // V13 (2025-00330, SB, ausgesetzt 7.5k) – 1 instance → ID 19
    { verfahren_id: 13, typ: 'instanz1', az_gericht: '45 C 678/25', gericht: 'AG Hamburg-Harburg', richter: 'Ri Bruns', anwalt_id: SB, status: 'ausgesetzt', ergebnis: null, datum_einreichung: '2025-04-20', datum_urteil: null, streitwert_instanz: 7500, reihenfolge: 1 },

    // V14 (2024-00333, SB, erledigt, verloren 2k) – 1 instance → ID 20
    { verfahren_id: 14, typ: 'instanz1', az_gericht: '220 C 100/24', gericht: 'AG Berlin-Charlottenburg', richter: 'Ri Fischer', anwalt_id: SB, status: 'abgeschlossen', ergebnis: 'abgewiesen', datum_einreichung: '2024-02-15', datum_urteil: '2025-06-30', streitwert_instanz: 2000, reihenfolge: 1 },

    // V15 (2024-00910, PW, Schadensersatz 22k) – 2 instances → IDs 21, 22
    { verfahren_id: 15, typ: 'vorgerichtlich', az_gericht: null, gericht: null, richter: null, anwalt_id: PW, status: 'abgeschlossen', ergebnis: 'ohne Einigung', datum_einreichung: '2024-07-25', datum_urteil: null, streitwert_instanz: 22000, reihenfolge: 1 },
    { verfahren_id: 15, typ: 'instanz1', az_gericht: '10 O 88/25', gericht: 'LG Frankfurt', richter: 'RiLG Sommer', anwalt_id: PW, status: 'offen', ergebnis: null, datum_einreichung: '2025-03-10', datum_urteil: null, streitwert_instanz: 22000, reihenfolge: 2 },

    // V16 (2025-00055, PW, Mietforderung 42k) – 1 instance → ID 23
    { verfahren_id: 16, typ: 'instanz1', az_gericht: '411 C 200/25', gericht: 'AG München', richter: 'Ri Hartmann', anwalt_id: PW, status: 'offen', ergebnis: null, datum_einreichung: '2025-04-15', datum_urteil: null, streitwert_instanz: 42000, reihenfolge: 1 },

    // V17 (2025-00222, PW, Werkvertrag 10k) – 2 instances → IDs 24, 25
    { verfahren_id: 17, typ: 'vorgerichtlich', az_gericht: null, gericht: null, richter: null, anwalt_id: PW, status: 'abgeschlossen', ergebnis: 'ohne Einigung', datum_einreichung: '2025-02-25', datum_urteil: null, streitwert_instanz: 10000, reihenfolge: 1 },
    { verfahren_id: 17, typ: 'instanz1', az_gericht: '91 C 333/25', gericht: 'AG Köln', richter: 'Ri Lorenz', anwalt_id: PW, status: 'offen', ergebnis: null, datum_einreichung: '2025-06-20', datum_urteil: null, streitwert_instanz: 10000, reihenfolge: 2 },

    // V18 (2025-00480, PW, Versicherung 30k) – 1 instance → ID 26
    { verfahren_id: 18, typ: 'instanz1', az_gericht: '8 O 55/26', gericht: 'LG Hamburg', richter: 'VRiLG Otto', anwalt_id: PW, status: 'offen', ergebnis: null, datum_einreichung: '2026-01-10', datum_urteil: null, streitwert_instanz: 30000, reihenfolge: 1 },

    // V19 (2024-00600, PW, erledigt, gewonnen 9.5k) – 1 instance → ID 27
    { verfahren_id: 19, typ: 'instanz1', az_gericht: '302 C 410/24', gericht: 'AG Frankfurt', richter: 'Ri Huber', anwalt_id: PW, status: 'abgeschlossen', ergebnis: 'stattgegeben', datum_einreichung: '2024-04-10', datum_urteil: '2025-10-01', streitwert_instanz: 9500, reihenfolge: 1 },

    // V20 (2025-00390, PW, ausgesetzt 3.5k) – 1 instance → ID 28
    { verfahren_id: 20, typ: 'instanz1', az_gericht: '55 C 901/25', gericht: 'AG Köln', richter: 'Ri Jansen', anwalt_id: PW, status: 'ausgesetzt', ergebnis: null, datum_einreichung: '2025-05-05', datum_urteil: null, streitwert_instanz: 3500, reihenfolge: 1 },
  ];

  for (const i of instanzenData) insertInstanz.run(i);
  console.log(`${instanzenData.length} Instanzen eingefügt.`);

  // ------------------------------------------------------------------
  // 6. Fristen (25)
  //    TODAY = 2026-03-18
  // ------------------------------------------------------------------
  const insertFrist = db.prepare(`
    INSERT INTO fristen
      (verfahren_id, instanz_id, anwalt_id, titel, typ, faellig_am, erledigt, erledigt_am, notizen)
    VALUES
      (@verfahren_id, @instanz_id, @anwalt_id, @titel, @typ, @faellig_am, @erledigt, @erledigt_am, @notizen)
  `);

  const fristenData = [
    // --- Overdue (before 2026-03-18, erledigt=0) --- 4 items
    { verfahren_id: 1,  instanz_id: 3,  anwalt_id: MK, titel: 'Replik auf Klageerwiderung',       typ: 'gesetzlich', faellig_am: '2026-03-10', erledigt: 0, erledigt_am: null, notizen: 'Gegner hat am 05.03. erwidert' },
    { verfahren_id: 8,  instanz_id: 13, anwalt_id: SB, titel: 'Berufungsbegründung einreichen',    typ: 'gesetzlich', faellig_am: '2026-03-12', erledigt: 0, erledigt_am: null, notizen: 'Fristverlängerung prüfen!' },
    { verfahren_id: 10, instanz_id: 16, anwalt_id: SB, titel: 'Beweisangebote nachreichen',        typ: 'notiert',    faellig_am: '2026-03-15', erledigt: 0, erledigt_am: null, notizen: 'Gutachten liegt vor' },
    { verfahren_id: 15, instanz_id: 22, anwalt_id: PW, titel: 'Stellungnahme zum Gutachten',       typ: 'gesetzlich', faellig_am: '2026-03-14', erledigt: 0, erledigt_am: null, notizen: 'Privatgutachter kontaktiert' },

    // --- Within 3 days (March 19–21) --- 5 items
    { verfahren_id: 2,  instanz_id: 5,  anwalt_id: MK, titel: 'Klageerwiderung Frist',             typ: 'gesetzlich', faellig_am: '2026-03-19', erledigt: 0, erledigt_am: null, notizen: 'Entwurf in Bearbeitung' },
    { verfahren_id: 4,  instanz_id: 8,  anwalt_id: MK, titel: 'Schriftsatz zur Mängelrüge',        typ: 'gesetzlich', faellig_am: '2026-03-20', erledigt: 0, erledigt_am: null, notizen: null },
    { verfahren_id: 9,  instanz_id: 14, anwalt_id: SB, titel: 'Fotovorlage Mängeldokumentation',   typ: 'notiert',    faellig_am: '2026-03-19', erledigt: 0, erledigt_am: null, notizen: 'Mandant soll Fotos liefern' },
    { verfahren_id: 17, instanz_id: 25, anwalt_id: PW, titel: 'Klagebegründung fertigstellen',     typ: 'gesetzlich', faellig_am: '2026-03-21', erledigt: 0, erledigt_am: null, notizen: null },
    { verfahren_id: 12, instanz_id: 18, anwalt_id: SB, titel: 'Erwiderung auf Widerklage',         typ: 'gesetzlich', faellig_am: '2026-03-20', erledigt: 0, erledigt_am: null, notizen: 'Widerklage über 30.000 EUR' },

    // --- Within 7 days (March 22–25) --- 5 items
    { verfahren_id: 3,  instanz_id: 6,  anwalt_id: MK, titel: 'Gutachterkosten-Vorschuss beantragen', typ: 'notiert',    faellig_am: '2026-03-22', erledigt: 0, erledigt_am: null, notizen: 'PKH-Antrag berücksichtigen' },
    { verfahren_id: 7,  instanz_id: 11, anwalt_id: MK, titel: 'Schriftsatz Versicherungsbedingungen', typ: 'gesetzlich', faellig_am: '2026-03-23', erledigt: 0, erledigt_am: null, notizen: null },
    { verfahren_id: 16, instanz_id: 23, anwalt_id: PW, titel: 'Mietminderungsberechnung vorlegen',    typ: 'notiert',    faellig_am: '2026-03-24', erledigt: 0, erledigt_am: null, notizen: 'Sachverständiger bestellt' },
    { verfahren_id: 10, instanz_id: 16, anwalt_id: SB, titel: 'Antrag auf Sachverständigen',          typ: 'gesetzlich', faellig_am: '2026-03-25', erledigt: 0, erledigt_am: null, notizen: null },
    { verfahren_id: 18, instanz_id: 26, anwalt_id: PW, titel: 'Schadensaufstellung einreichen',       typ: 'notiert',    faellig_am: '2026-03-25', erledigt: 0, erledigt_am: null, notizen: 'Belege vom Mandanten angefordert' },

    // --- Within 14 days (March 26–April 1) --- 6 items
    { verfahren_id: 1,  instanz_id: 3,  anwalt_id: MK, titel: 'Beweisantritt ergänzen',              typ: 'notiert',       faellig_am: '2026-03-27', erledigt: 0, erledigt_am: null, notizen: null },
    { verfahren_id: 2,  instanz_id: 5,  anwalt_id: MK, titel: 'Zeugenliste vorlegen',                 typ: 'notiert',       faellig_am: '2026-03-30', erledigt: 0, erledigt_am: null, notizen: '3 Zeugen benannt' },
    { verfahren_id: 9,  instanz_id: 14, anwalt_id: SB, titel: 'Kostenvorschuss Gutachten überweisen', typ: 'wiedervorlage', faellig_am: '2026-03-28', erledigt: 0, erledigt_am: null, notizen: '2.500 EUR auf Gerichtskonto' },
    { verfahren_id: 15, instanz_id: 22, anwalt_id: PW, titel: 'Schriftsatz Schadensberechnung',       typ: 'gesetzlich',    faellig_am: '2026-03-31', erledigt: 0, erledigt_am: null, notizen: null },
    { verfahren_id: 12, instanz_id: 18, anwalt_id: SB, titel: 'Vertragsdokumente vorlegen',           typ: 'wiedervorlage', faellig_am: '2026-04-01', erledigt: 0, erledigt_am: null, notizen: 'Softwarelizenzverträge kopieren' },
    { verfahren_id: 4,  instanz_id: 8,  anwalt_id: MK, titel: 'Fristverlängerung beantragen',         typ: 'notiert',       faellig_am: '2026-03-26', erledigt: 0, erledigt_am: null, notizen: null },

    // --- Further out (April+) --- 5 items
    { verfahren_id: 7,  instanz_id: 11, anwalt_id: MK, titel: 'Wiedervorlage Versicherungsgutachten',    typ: 'wiedervorlage', faellig_am: '2026-04-15', erledigt: 0, erledigt_am: null, notizen: null },
    { verfahren_id: 16, instanz_id: 23, anwalt_id: PW, titel: 'Stellungnahme Sachverständigengutachten', typ: 'gesetzlich',    faellig_am: '2026-04-20', erledigt: 0, erledigt_am: null, notizen: null },
    { verfahren_id: 18, instanz_id: 26, anwalt_id: PW, titel: 'Klageänderung prüfen',                    typ: 'wiedervorlage', faellig_am: '2026-05-01', erledigt: 0, erledigt_am: null, notizen: 'Ggf. Erweiterung des Klageantrags' },
    { verfahren_id: 8,  instanz_id: 13, anwalt_id: SB, titel: 'Berufungsverhandlung vorbereiten',        typ: 'notiert',       faellig_am: '2026-04-10', erledigt: 0, erledigt_am: null, notizen: null },
    { verfahren_id: 3,  instanz_id: 6,  anwalt_id: MK, titel: 'PKH-Überprüfung Jahresfrist',            typ: 'wiedervorlage', faellig_am: '2026-06-01', erledigt: 0, erledigt_am: null, notizen: 'Einkommensnachweise anfordern' },
  ];

  for (const f of fristenData) insertFrist.run(f);
  console.log(`${fristenData.length} Fristen eingefügt.`);

  // ------------------------------------------------------------------
  // 7. Termine (15)
  // ------------------------------------------------------------------
  const insertTermin = db.prepare(`
    INSERT INTO termine
      (verfahren_id, instanz_id, anwalt_id, titel, typ, datum, uhrzeit, ort, erledigt, notizen)
    VALUES
      (@verfahren_id, @instanz_id, @anwalt_id, @titel, @typ, @datum, @uhrzeit, @ort, @erledigt, @notizen)
  `);

  const termineData = [
    // Past
    { verfahren_id: 1,  instanz_id: 3,  anwalt_id: MK, titel: 'Gütetermin Müller ./. Versicherung XY', typ: 'guetetermin',     datum: '2026-02-10', uhrzeit: '10:00', ort: 'AG München, Saal 201',          erledigt: 1, notizen: 'Kein Vergleich erzielt' },
    { verfahren_id: 8,  instanz_id: 12, anwalt_id: SB, titel: 'Urteilsverkündung Mietstreit',          typ: 'gerichtstermin',  datum: '2025-06-15', uhrzeit: '09:00', ort: 'AG Berlin-Mitte, Saal 112',     erledigt: 1, notizen: 'Klage stattgegeben' },
    { verfahren_id: 11, instanz_id: 17, anwalt_id: SB, titel: 'Verhandlung Zahnersatz',                typ: 'gerichtstermin',  datum: '2025-08-20', uhrzeit: '11:30', ort: 'AG München, Saal 305',          erledigt: 1, notizen: 'Urteil zugunsten Mandant' },
    { verfahren_id: 5,  instanz_id: 9,  anwalt_id: MK, titel: 'Vergleichsgespräch',                    typ: 'besprechung',     datum: '2025-11-05', uhrzeit: '14:00', ort: 'Kanzlei LegalFlow',             erledigt: 1, notizen: 'Vergleich geschlossen über 6.000 EUR' },
    { verfahren_id: 19, instanz_id: 27, anwalt_id: PW, titel: 'Urteilsverkündung Baumaterial',         typ: 'gerichtstermin',  datum: '2025-10-01', uhrzeit: '09:30', ort: 'AG Frankfurt, Saal 4',          erledigt: 1, notizen: 'Vollständig stattgegeben' },

    // Upcoming
    { verfahren_id: 2,  instanz_id: 5,  anwalt_id: MK, titel: 'Hauptverhandlung Kaufpreis TechStart', typ: 'gerichtstermin',  datum: '2026-03-25', uhrzeit: '10:30', ort: 'LG Berlin, Saal 201',                       erledigt: 0, notizen: 'Sachverständiger als Zeuge geladen' },
    { verfahren_id: 4,  instanz_id: 8,  anwalt_id: MK, titel: 'Ortstermin Baustelle Offenbach',       typ: 'gerichtstermin',  datum: '2026-04-02', uhrzeit: '09:00', ort: 'Baustelle Berliner Str. 55, Offenbach',      erledigt: 0, notizen: 'Gutachter begleitet' },
    { verfahren_id: 10, instanz_id: 16, anwalt_id: SB, titel: 'Verhandlung BU-Versicherung',          typ: 'gerichtstermin',  datum: '2026-03-28', uhrzeit: '14:00', ort: 'LG Köln, Saal 110',                          erledigt: 0, notizen: 'Ärztliches Gutachten vorbereiten' },
    { verfahren_id: 12, instanz_id: 18, anwalt_id: SB, titel: 'Besprechung mit Mandant TechStart',    typ: 'besprechung',     datum: '2026-03-20', uhrzeit: '15:00', ort: 'Kanzlei LegalFlow',                          erledigt: 0, notizen: 'Widerklage besprechen' },
    { verfahren_id: 15, instanz_id: 22, anwalt_id: PW, titel: 'Gütetermin Stromausfall',              typ: 'guetetermin',     datum: '2026-04-08', uhrzeit: '10:00', ort: 'LG Frankfurt, Saal 5',                       erledigt: 0, notizen: null },
    { verfahren_id: 17, instanz_id: 25, anwalt_id: PW, titel: 'Telefonat mit Gegneranwalt Engel',     typ: 'telefonat',       datum: '2026-03-19', uhrzeit: '11:00', ort: null,                                          erledigt: 0, notizen: 'Vergleichsoptionen ausloten' },
    { verfahren_id: 18, instanz_id: 26, anwalt_id: PW, titel: 'Gütetermin Hausratversicherung',       typ: 'guetetermin',     datum: '2026-04-15', uhrzeit: '09:30', ort: 'LG Hamburg, Saal 302',                        erledigt: 0, notizen: null },
    { verfahren_id: 7,  instanz_id: 11, anwalt_id: MK, titel: 'Telefonat Mandant TechStart',          typ: 'telefonat',       datum: '2026-03-21', uhrzeit: '16:00', ort: null,                                          erledigt: 0, notizen: 'Status Versicherungsklage besprechen' },
    { verfahren_id: 9,  instanz_id: 14, anwalt_id: SB, titel: 'Verhandlung Werkvertrag Dach',         typ: 'gerichtstermin',  datum: '2026-04-22', uhrzeit: '10:30', ort: 'AG Frankfurt, Saal 8',                        erledigt: 0, notizen: null },
    { verfahren_id: 16, instanz_id: 23, anwalt_id: PW, titel: 'Ortstermin Mietobjekt Stachus',        typ: 'gerichtstermin',  datum: '2026-04-28', uhrzeit: '14:00', ort: 'Gewerbeobjekt Karlsplatz 3, München',         erledigt: 0, notizen: 'Lärmprotokoll mitbringen' },
  ];

  for (const t of termineData) insertTermin.run(t);
  console.log(`${termineData.length} Termine eingefügt.`);

  // ------------------------------------------------------------------
  // 8. Aufgaben (25) – 5 Kanban columns
  // ------------------------------------------------------------------
  const insertAufgabe = db.prepare(`
    INSERT INTO aufgaben
      (verfahren_id, instanz_id, anwalt_id, erstellt_von, titel, beschreibung,
       typ, status, prioritaet, faellig_am)
    VALUES
      (@verfahren_id, @instanz_id, @anwalt_id, @erstellt_von, @titel, @beschreibung,
       @typ, @status, @prioritaet, @faellig_am)
  `);

  const aufgabenData = [
    // --- offen (6) ---
    { verfahren_id: 1,  instanz_id: 3,  anwalt_id: MK, erstellt_von: MK, titel: 'Replik entwerfen',               beschreibung: 'Erwiderung auf Klageerwiderung der Versicherung XY AG',             typ: 'schriftsatz', status: 'offen', prioritaet: 'hoch',     faellig_am: '2026-03-19' },
    { verfahren_id: 4,  instanz_id: 8,  anwalt_id: MK, erstellt_von: MK, titel: 'Baugutachten beauftragen',        beschreibung: 'Sachverständigen für Mängelgutachten finden',                       typ: 'allgemein',   status: 'offen', prioritaet: 'kritisch', faellig_am: '2026-03-22' },
    { verfahren_id: 10, instanz_id: 16, anwalt_id: SB, erstellt_von: SB, titel: 'Ärztliche Unterlagen anfordern',  beschreibung: 'Atteste und Befunde beim Mandanten anfordern',                      typ: 'mandant',     status: 'offen', prioritaet: 'hoch',     faellig_am: '2026-03-20' },
    { verfahren_id: 15, instanz_id: 22, anwalt_id: PW, erstellt_von: PW, titel: 'Schadensberechnung erstellen',    beschreibung: 'Betriebsausfallschaden berechnen',                                  typ: 'pruefung',    status: 'offen', prioritaet: 'normal',   faellig_am: '2026-03-25' },
    { verfahren_id: 18, instanz_id: 26, anwalt_id: PW, erstellt_von: MK, titel: 'Klageschrift Hausratversicherung', beschreibung: 'Klageschrift vorbereiten nach Ablehnung des Versicherers',          typ: 'schriftsatz', status: 'offen', prioritaet: 'hoch',     faellig_am: '2026-03-21' },
    { verfahren_id: 3,  instanz_id: 6,  anwalt_id: MK, erstellt_von: MK, titel: 'PKH-Unterlagen zusammenstellen', beschreibung: 'Einkommensnachweise und Vermögensauskunft des Mandanten',            typ: 'mandant',     status: 'offen', prioritaet: 'normal',   faellig_am: '2026-03-28' },

    // --- in_bearbeitung (5) ---
    { verfahren_id: 2,  instanz_id: 5,  anwalt_id: MK, erstellt_von: MK, titel: 'Klageerwiderung TechStart',       beschreibung: 'Schriftsatz zur Klageerwiderung ausarbeiten',                       typ: 'schriftsatz', status: 'in_bearbeitung', prioritaet: 'kritisch', faellig_am: '2026-03-19' },
    { verfahren_id: 8,  instanz_id: 13, anwalt_id: SB, erstellt_von: SB, titel: 'Berufungsbegründung Mietstreit',  beschreibung: 'Berufungsbegründung für LG Berlin erstellen',                       typ: 'schriftsatz', status: 'in_bearbeitung', prioritaet: 'kritisch', faellig_am: '2026-03-18' },
    { verfahren_id: 17, instanz_id: 25, anwalt_id: PW, erstellt_von: PW, titel: 'Klagebegründung IT-Vergütung',    beschreibung: 'Klagebegründung für ausstehende IT-Dienstleistungsvergütung',        typ: 'schriftsatz', status: 'in_bearbeitung', prioritaet: 'normal',   faellig_am: '2026-03-21' },
    { verfahren_id: 12, instanz_id: 18, anwalt_id: SB, erstellt_von: MK, titel: 'Widerklage analysieren',          beschreibung: 'Widerklage des Gegners auf Schadensersatz prüfen',                  typ: 'pruefung',    status: 'in_bearbeitung', prioritaet: 'hoch',     faellig_am: '2026-03-20' },
    { verfahren_id: 7,  instanz_id: 11, anwalt_id: MK, erstellt_von: MK, titel: 'Versicherungsbedingungen prüfen', beschreibung: 'AVB der Betriebsunterbrechungsversicherung analysieren',             typ: 'pruefung',    status: 'in_bearbeitung', prioritaet: 'hoch',     faellig_am: '2026-03-23' },

    // --- warten_gericht (5) ---
    { verfahren_id: 1,  instanz_id: 3,  anwalt_id: MK, erstellt_von: MK, titel: 'Terminbestimmung abwarten',    beschreibung: 'Gericht hat Beweisbeschluss angekündigt',                       typ: 'gericht', status: 'warten_gericht', prioritaet: 'normal', faellig_am: null },
    { verfahren_id: 9,  instanz_id: 14, anwalt_id: SB, erstellt_von: SB, titel: 'Gutachtenauftrag abwarten',    beschreibung: 'Gericht beauftragt Sachverständigen für Dachschaden',            typ: 'gericht', status: 'warten_gericht', prioritaet: 'normal', faellig_am: null },
    { verfahren_id: 10, instanz_id: 16, anwalt_id: SB, erstellt_von: SB, titel: 'Hinweisbeschluss abwarten',    beschreibung: 'LG Köln prüft Zulässigkeit der Klage',                          typ: 'gericht', status: 'warten_gericht', prioritaet: 'hoch',   faellig_am: null },
    { verfahren_id: 16, instanz_id: 23, anwalt_id: PW, erstellt_von: PW, titel: 'Terminsladung abwarten',       beschreibung: 'AG München setzt Termin zur mündlichen Verhandlung fest',        typ: 'gericht', status: 'warten_gericht', prioritaet: 'normal', faellig_am: null },
    { verfahren_id: 4,  instanz_id: 8,  anwalt_id: MK, erstellt_von: MK, titel: 'Beweisbeschluss Werkvertrag',  beschreibung: 'LG Frankfurt hat SV-Gutachten angeordnet',                      typ: 'gericht', status: 'warten_gericht', prioritaet: 'hoch',   faellig_am: null },

    // --- zur_pruefung (5) ---
    { verfahren_id: 2,  instanz_id: 5,  anwalt_id: MK, erstellt_von: SB, titel: 'Gegnerische Anlagekonvolute prüfen', beschreibung: '47 Seiten Anlagen zur Klageerwiderung sichten',                typ: 'pruefung', status: 'zur_pruefung', prioritaet: 'hoch',   faellig_am: '2026-03-19' },
    { verfahren_id: 15, instanz_id: 22, anwalt_id: PW, erstellt_von: PW, titel: 'Sachverständigengutachten prüfen',   beschreibung: 'Gerichtsgutachten Stromausfall/Schadenshöhe',                  typ: 'pruefung', status: 'zur_pruefung', prioritaet: 'hoch',   faellig_am: '2026-03-22' },
    { verfahren_id: 7,  instanz_id: 11, anwalt_id: MK, erstellt_von: MK, titel: 'Deckungszusage RSV prüfen',          beschreibung: 'Rechtsschutzversicherung hat eingeschränkte Deckung zugesagt', typ: 'pruefung', status: 'zur_pruefung', prioritaet: 'normal', faellig_am: '2026-03-25' },
    { verfahren_id: 12, instanz_id: 18, anwalt_id: SB, erstellt_von: SB, titel: 'Lizenzvertrag auf AGB prüfen',       beschreibung: 'AGB-Kontrolle des Softwarelizenzvertrags',                     typ: 'pruefung', status: 'zur_pruefung', prioritaet: 'normal', faellig_am: '2026-03-24' },
    { verfahren_id: 3,  instanz_id: 6,  anwalt_id: MK, erstellt_von: SB, titel: 'Kaufvertrag KFZ prüfen',             beschreibung: 'Gebrauchtwagen-Kaufvertrag auf Gewährleistungsausschluss prüfen', typ: 'pruefung', status: 'zur_pruefung', prioritaet: 'normal', faellig_am: '2026-03-26' },

    // --- erledigt (4) ---
    { verfahren_id: 5,  instanz_id: 9,  anwalt_id: MK, erstellt_von: MK, titel: 'Vergleichsprotokoll erstellen',  beschreibung: 'Vergleichsprotokoll für Arzthaftungsverfahren',              typ: 'schriftsatz', status: 'erledigt', prioritaet: 'normal',  faellig_am: '2025-11-15' },
    { verfahren_id: 11, instanz_id: 17, anwalt_id: SB, erstellt_von: SB, titel: 'Kostenfestsetzungsantrag',        beschreibung: 'KFA nach gewonnenem Verfahren Zahnersatz',                   typ: 'rvg',         status: 'erledigt', prioritaet: 'normal',  faellig_am: '2025-10-01' },
    { verfahren_id: 19, instanz_id: 27, anwalt_id: PW, erstellt_von: PW, titel: 'Vollstreckungstitel beantragen',  beschreibung: 'Vollstreckbare Ausfertigung beim AG Frankfurt beantragen',   typ: 'gericht',     status: 'erledigt', prioritaet: 'normal',  faellig_am: '2025-10-20' },
    { verfahren_id: 14, instanz_id: 20, anwalt_id: SB, erstellt_von: SB, titel: 'Akten archivieren',              beschreibung: 'Mietkautionsverfahren abgeschlossen – Akte schließen',        typ: 'allgemein',   status: 'erledigt', prioritaet: 'niedrig', faellig_am: '2025-07-15' },
  ];

  for (const a of aufgabenData) insertAufgabe.run(a);
  console.log(`${aufgabenData.length} Aufgaben eingefügt.`);

  // ------------------------------------------------------------------
  // 9. Gebührenpositionen (3 cases)
  // ------------------------------------------------------------------
  const insertGebuehr = db.prepare(`
    INSERT INTO gebuehrenpositionen
      (verfahren_id, instanz_id, rechnung_id, vv_nr, bezeichnung, streitwert,
       gebuehrenwert, satz, anrechnung, betrag_netto, ist_pkh, ist_anrechnung,
       entstanden_am, abgerechnet)
    VALUES
      (@verfahren_id, @instanz_id, @rechnung_id, @vv_nr, @bezeichnung, @streitwert,
       @gebuehrenwert, @satz, @anrechnung, @betrag_netto, @ist_pkh, @ist_anrechnung,
       @entstanden_am, @abgerechnet)
  `);

  const insertAuslage = db.prepare(`
    INSERT INTO auslagen
      (verfahren_id, instanz_id, rechnung_id, vv_nr, bezeichnung, betrag, datum, abgerechnet)
    VALUES
      (@verfahren_id, @instanz_id, @rechnung_id, @vv_nr, @bezeichnung, @betrag, @datum, @abgerechnet)
  `);

  // Case A: Verfahren 17 (Werkvertrag, Streitwert 10.000)
  // 1 Gebühr = 454.00
  // Instanzen: ID 24 (vorgerichtlich), ID 25 (instanz1)
  {
    const sw = 10000;
    const eg = getEineGebuehr(sw); // 454.00
    const vf = 17;
    const instVorg = 24; // vorgerichtlich
    const instKlage = 25; // instanz1

    // VV 2300 Geschäftsgebühr vorgerichtlich (1.3)
    const vv2300 = round2(eg * 1.3); // 590.20
    insertGebuehr.run({ verfahren_id: vf, instanz_id: instVorg, rechnung_id: null, vv_nr: 'VV 2300', bezeichnung: 'Geschäftsgebühr', streitwert: sw, gebuehrenwert: eg, satz: 1.3, anrechnung: 0, betrag_netto: vv2300, ist_pkh: 0, ist_anrechnung: 0, entstanden_am: '2025-03-01', abgerechnet: 0 });

    // VV 3100 Verfahrensgebühr (1.3)
    const vv3100 = round2(eg * 1.3); // 590.20
    insertGebuehr.run({ verfahren_id: vf, instanz_id: instKlage, rechnung_id: null, vv_nr: 'VV 3100', bezeichnung: 'Verfahrensgebühr', streitwert: sw, gebuehrenwert: eg, satz: 1.3, anrechnung: 0, betrag_netto: vv3100, ist_pkh: 0, ist_anrechnung: 0, entstanden_am: '2025-06-20', abgerechnet: 0 });

    // Anrechnung VV 2300 auf VV 3100 (max 0.75)
    const anr = round2(eg * 0.75); // 340.50
    insertGebuehr.run({ verfahren_id: vf, instanz_id: instKlage, rechnung_id: null, vv_nr: 'VV 2300 Anr.', bezeichnung: 'Anrechnung Geschäftsgebühr', streitwert: sw, gebuehrenwert: eg, satz: -0.75, anrechnung: anr, betrag_netto: round2(-anr), ist_pkh: 0, ist_anrechnung: 1, entstanden_am: '2025-06-20', abgerechnet: 0 });

    // VV 3104 Terminsgebühr (1.2)
    const vv3104 = round2(eg * 1.2); // 544.80
    insertGebuehr.run({ verfahren_id: vf, instanz_id: instKlage, rechnung_id: null, vv_nr: 'VV 3104', bezeichnung: 'Terminsgebühr', streitwert: sw, gebuehrenwert: eg, satz: 1.2, anrechnung: 0, betrag_netto: vv3104, ist_pkh: 0, ist_anrechnung: 0, entstanden_am: '2025-06-20', abgerechnet: 0 });

    // VV 7002 Pauschale
    insertAuslage.run({ verfahren_id: vf, instanz_id: instKlage, rechnung_id: null, vv_nr: 'VV 7002', bezeichnung: 'Pauschale für Entgelte für Post- und Telekommunikation', betrag: 20.00, datum: '2025-06-20', abgerechnet: 0 });
  }

  // Case B: Verfahren 1 (Schadensersatz, Streitwert 25.000)
  // 1 Gebühr = 778.00
  // Instanzen: ID 1 (vorgerichtlich), ID 3 (instanz1)
  {
    const sw = 25000;
    const eg = getEineGebuehr(sw); // 778.00
    const vf = 1;
    const instVorg = 1;  // vorgerichtlich
    const instKlage = 3; // instanz1

    // VV 2300 Geschäftsgebühr vorgerichtlich (1.3)
    const vv2300 = round2(eg * 1.3); // 1011.40
    insertGebuehr.run({ verfahren_id: vf, instanz_id: instVorg, rechnung_id: null, vv_nr: 'VV 2300', bezeichnung: 'Geschäftsgebühr', streitwert: sw, gebuehrenwert: eg, satz: 1.3, anrechnung: 0, betrag_netto: vv2300, ist_pkh: 0, ist_anrechnung: 0, entstanden_am: '2024-07-01', abgerechnet: 1 });

    // VV 3100 Verfahrensgebühr (1.3)
    const vv3100 = round2(eg * 1.3); // 1011.40
    insertGebuehr.run({ verfahren_id: vf, instanz_id: instKlage, rechnung_id: null, vv_nr: 'VV 3100', bezeichnung: 'Verfahrensgebühr', streitwert: sw, gebuehrenwert: eg, satz: 1.3, anrechnung: 0, betrag_netto: vv3100, ist_pkh: 0, ist_anrechnung: 0, entstanden_am: '2025-01-20', abgerechnet: 0 });

    // Anrechnung VV 2300
    const anr = round2(eg * 0.75); // 583.50
    insertGebuehr.run({ verfahren_id: vf, instanz_id: instKlage, rechnung_id: null, vv_nr: 'VV 2300 Anr.', bezeichnung: 'Anrechnung Geschäftsgebühr', streitwert: sw, gebuehrenwert: eg, satz: -0.75, anrechnung: anr, betrag_netto: round2(-anr), ist_pkh: 0, ist_anrechnung: 1, entstanden_am: '2025-01-20', abgerechnet: 0 });

    // VV 3104 Terminsgebühr (1.2)
    const vv3104 = round2(eg * 1.2); // 933.60
    insertGebuehr.run({ verfahren_id: vf, instanz_id: instKlage, rechnung_id: null, vv_nr: 'VV 3104', bezeichnung: 'Terminsgebühr', streitwert: sw, gebuehrenwert: eg, satz: 1.2, anrechnung: 0, betrag_netto: vv3104, ist_pkh: 0, ist_anrechnung: 0, entstanden_am: '2026-02-10', abgerechnet: 0 });

    // VV 7002 Pauschale
    insertAuslage.run({ verfahren_id: vf, instanz_id: instKlage, rechnung_id: null, vv_nr: 'VV 7002', bezeichnung: 'Pauschale für Entgelte für Post- und Telekommunikation', betrag: 20.00, datum: '2025-01-20', abgerechnet: 0 });
  }

  // Case C: Verfahren 10 (Versicherungsleistung, Streitwert 50.000)
  // 1 Gebühr = 1348.00
  // Instanzen: ID 15 (vorgerichtlich), ID 16 (instanz1)
  {
    const sw = 50000;
    const eg = getEineGebuehr(sw); // 1348.00
    const vf = 10;
    const instVorg = 15;  // vorgerichtlich
    const instKlage = 16; // instanz1

    // VV 2300 Geschäftsgebühr vorgerichtlich (1.3)
    const vv2300 = round2(eg * 1.3); // 1752.40
    insertGebuehr.run({ verfahren_id: vf, instanz_id: instVorg, rechnung_id: null, vv_nr: 'VV 2300', bezeichnung: 'Geschäftsgebühr', streitwert: sw, gebuehrenwert: eg, satz: 1.3, anrechnung: 0, betrag_netto: vv2300, ist_pkh: 0, ist_anrechnung: 0, entstanden_am: '2025-02-01', abgerechnet: 1 });

    // VV 3100 Verfahrensgebühr (1.3)
    const vv3100 = round2(eg * 1.3); // 1752.40
    insertGebuehr.run({ verfahren_id: vf, instanz_id: instKlage, rechnung_id: null, vv_nr: 'VV 3100', bezeichnung: 'Verfahrensgebühr', streitwert: sw, gebuehrenwert: eg, satz: 1.3, anrechnung: 0, betrag_netto: vv3100, ist_pkh: 0, ist_anrechnung: 0, entstanden_am: '2025-06-01', abgerechnet: 0 });

    // Anrechnung VV 2300
    const anr = round2(eg * 0.75); // 1011.00
    insertGebuehr.run({ verfahren_id: vf, instanz_id: instKlage, rechnung_id: null, vv_nr: 'VV 2300 Anr.', bezeichnung: 'Anrechnung Geschäftsgebühr', streitwert: sw, gebuehrenwert: eg, satz: -0.75, anrechnung: anr, betrag_netto: round2(-anr), ist_pkh: 0, ist_anrechnung: 1, entstanden_am: '2025-06-01', abgerechnet: 0 });

    // VV 3104 Terminsgebühr (1.2)
    const vv3104 = round2(eg * 1.2); // 1617.60
    insertGebuehr.run({ verfahren_id: vf, instanz_id: instKlage, rechnung_id: null, vv_nr: 'VV 3104', bezeichnung: 'Terminsgebühr', streitwert: sw, gebuehrenwert: eg, satz: 1.2, anrechnung: 0, betrag_netto: vv3104, ist_pkh: 0, ist_anrechnung: 0, entstanden_am: '2025-06-01', abgerechnet: 0 });

    // VV 7002 Pauschale
    insertAuslage.run({ verfahren_id: vf, instanz_id: instKlage, rechnung_id: null, vv_nr: 'VV 7002', bezeichnung: 'Pauschale für Entgelte für Post- und Telekommunikation', betrag: 20.00, datum: '2025-06-01', abgerechnet: 0 });
  }

  console.log('12 Gebührenpositionen und 3 Auslagen eingefügt.');

  // ------------------------------------------------------------------
  // 10. Benachrichtigungsregeln
  // ------------------------------------------------------------------
  const insertRegel = db.prepare(`
    INSERT INTO benachrichtigungsregeln (name, typ, aktiv, empfaenger, uhrzeit)
    VALUES (@name, @typ, @aktiv, @empfaenger, @uhrzeit)
  `);

  const regeln = [
    { name: 'Frist 7 Tage vorher', typ: 'frist_7tage', aktiv: 1, empfaenger: 'anwalt', uhrzeit: '07:00' },
    { name: 'Frist 3 Tage vorher', typ: 'frist_3tage', aktiv: 1, empfaenger: 'anwalt', uhrzeit: '07:00' },
    { name: 'Frist 1 Tag vorher',  typ: 'frist_1tag',  aktiv: 1, empfaenger: 'anwalt', uhrzeit: '07:00' },
    { name: 'Termin Vortag',       typ: 'termin_vortag', aktiv: 1, empfaenger: 'anwalt', uhrzeit: '18:00' },
  ];

  for (const r of regeln) insertRegel.run(r);
  console.log(`${regeln.length} Benachrichtigungsregeln eingefügt.`);
});

// Run the transaction
seed();

console.log('\nSeed abgeschlossen.');
console.log('  3 Anwälte');
console.log('  5 Mandanten');
console.log('  5 Gegner');
console.log('  20 Verfahren');
console.log('  28 Instanzen');
console.log('  25 Fristen');
console.log('  15 Termine');
console.log('  25 Aufgaben');
console.log('  12 Gebührenpositionen + 3 Auslagen');
console.log('  4 Benachrichtigungsregeln');
