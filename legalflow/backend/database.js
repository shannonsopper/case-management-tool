const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'legalflow.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create all tables
db.exec(`
  -- Anwälte / Benutzer
  CREATE TABLE IF NOT EXISTS anwaelte (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    kuerzel TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    rolle TEXT DEFAULT 'anwalt',
    farbe TEXT DEFAULT '#185FA5',
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Mandanten
  CREATE TABLE IF NOT EXISTS mandanten (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    strasse TEXT,
    plz TEXT,
    ort TEXT,
    email TEXT,
    telefon TEXT,
    notizen TEXT,
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Gegner
  CREATE TABLE IF NOT EXISTS gegner (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    strasse TEXT,
    plz TEXT,
    ort TEXT,
    anwalt_gegner TEXT,
    email TEXT,
    notizen TEXT
  );

  -- Verfahren (Kernentität)
  CREATE TABLE IF NOT EXISTS verfahren (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    az_intern TEXT NOT NULL UNIQUE,
    mandant_id INTEGER REFERENCES mandanten(id),
    gegner_id INTEGER REFERENCES gegner(id),
    anwalt_id INTEGER REFERENCES anwaelte(id),
    streitwert REAL DEFAULT 0,
    forderungsart TEXT,
    beschreibung TEXT,
    status TEXT DEFAULT 'laufend',
    ergebnis TEXT,
    ist_pkh BOOLEAN DEFAULT 0,
    prioritaet TEXT DEFAULT 'normal',
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP,
    aktualisiert_am DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Instanzen
  CREATE TABLE IF NOT EXISTS instanzen (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    verfahren_id INTEGER NOT NULL REFERENCES verfahren(id) ON DELETE CASCADE,
    typ TEXT NOT NULL,
    az_gericht TEXT,
    gericht TEXT,
    richter TEXT,
    anwalt_id INTEGER REFERENCES anwaelte(id),
    status TEXT DEFAULT 'offen',
    ergebnis TEXT,
    datum_einreichung DATE,
    datum_urteil DATE,
    streitwert_instanz REAL,
    notizen TEXT,
    reihenfolge INTEGER DEFAULT 0,
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Fristen
  CREATE TABLE IF NOT EXISTS fristen (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    verfahren_id INTEGER NOT NULL REFERENCES verfahren(id) ON DELETE CASCADE,
    instanz_id INTEGER REFERENCES instanzen(id),
    anwalt_id INTEGER REFERENCES anwaelte(id),
    titel TEXT NOT NULL,
    typ TEXT DEFAULT 'gesetzlich',
    faellig_am DATE NOT NULL,
    erledigt BOOLEAN DEFAULT 0,
    erledigt_am DATETIME,
    erinnerung_7tage BOOLEAN DEFAULT 1,
    erinnerung_3tage BOOLEAN DEFAULT 1,
    erinnerung_1tag BOOLEAN DEFAULT 1,
    notizen TEXT,
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Termine
  CREATE TABLE IF NOT EXISTS termine (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    verfahren_id INTEGER REFERENCES verfahren(id) ON DELETE CASCADE,
    instanz_id INTEGER REFERENCES instanzen(id),
    anwalt_id INTEGER REFERENCES anwaelte(id),
    titel TEXT NOT NULL,
    typ TEXT DEFAULT 'gerichtstermin',
    datum DATE NOT NULL,
    uhrzeit TIME,
    ort TEXT,
    erledigt BOOLEAN DEFAULT 0,
    notizen TEXT,
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Aufgaben
  CREATE TABLE IF NOT EXISTS aufgaben (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    verfahren_id INTEGER REFERENCES verfahren(id) ON DELETE CASCADE,
    instanz_id INTEGER REFERENCES instanzen(id),
    anwalt_id INTEGER REFERENCES anwaelte(id),
    erstellt_von INTEGER REFERENCES anwaelte(id),
    titel TEXT NOT NULL,
    beschreibung TEXT,
    typ TEXT DEFAULT 'allgemein',
    status TEXT DEFAULT 'offen',
    prioritaet TEXT DEFAULT 'normal',
    faellig_am DATE,
    erledigt_am DATETIME,
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Dokumente / Schriftsätze
  CREATE TABLE IF NOT EXISTS dokumente (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    verfahren_id INTEGER NOT NULL REFERENCES verfahren(id) ON DELETE CASCADE,
    instanz_id INTEGER REFERENCES instanzen(id),
    anwalt_id INTEGER REFERENCES anwaelte(id),
    dateiname TEXT NOT NULL,
    originaldateiname TEXT NOT NULL,
    dateipfad TEXT NOT NULL,
    dateityp TEXT,
    dateigroesse INTEGER,
    typ TEXT DEFAULT 'schriftsatz',
    version INTEGER DEFAULT 1,
    ist_aktuell BOOLEAN DEFAULT 1,
    vorgaenger_id INTEGER REFERENCES dokumente(id),
    notizen TEXT,
    hochgeladen_am DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Rechnungen (must be created before gebuehrenpositionen and auslagen)
  CREATE TABLE IF NOT EXISTS rechnungen (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    verfahren_id INTEGER NOT NULL REFERENCES verfahren(id),
    rechnungsnummer TEXT NOT NULL UNIQUE,
    rechnungsdatum DATE NOT NULL,
    faellig_am DATE,
    betrag_netto REAL NOT NULL,
    ust_betrag REAL DEFAULT 0,
    betrag_brutto REAL NOT NULL,
    ist_pkh BOOLEAN DEFAULT 0,
    status TEXT DEFAULT 'entwurf',
    bezahlt_am DATE,
    pdf_pfad TEXT,
    notizen TEXT,
    erstellt_von INTEGER REFERENCES anwaelte(id),
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- RVG Gebührenpositionen
  CREATE TABLE IF NOT EXISTS gebuehrenpositionen (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    verfahren_id INTEGER NOT NULL REFERENCES verfahren(id) ON DELETE CASCADE,
    instanz_id INTEGER NOT NULL REFERENCES instanzen(id),
    rechnung_id INTEGER REFERENCES rechnungen(id),
    vv_nr TEXT NOT NULL,
    bezeichnung TEXT NOT NULL,
    streitwert REAL NOT NULL,
    gebuehrenwert REAL NOT NULL,
    satz REAL NOT NULL,
    anrechnung REAL DEFAULT 0,
    betrag_netto REAL NOT NULL,
    ist_pkh BOOLEAN DEFAULT 0,
    ist_anrechnung BOOLEAN DEFAULT 0,
    entstanden_am DATE,
    abgerechnet BOOLEAN DEFAULT 0,
    notizen TEXT,
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Auslagen
  CREATE TABLE IF NOT EXISTS auslagen (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    verfahren_id INTEGER NOT NULL REFERENCES verfahren(id) ON DELETE CASCADE,
    instanz_id INTEGER REFERENCES instanzen(id),
    rechnung_id INTEGER REFERENCES rechnungen(id),
    vv_nr TEXT,
    bezeichnung TEXT NOT NULL,
    betrag REAL NOT NULL,
    beleg TEXT,
    datum DATE,
    abgerechnet BOOLEAN DEFAULT 0
  );

  -- E-Mail Log
  CREATE TABLE IF NOT EXISTS email_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    verfahren_id INTEGER REFERENCES verfahren(id),
    empfaenger TEXT NOT NULL,
    betreff TEXT NOT NULL,
    typ TEXT,
    status TEXT DEFAULT 'gesendet',
    gesendet_am DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Benachrichtigungsregeln
  CREATE TABLE IF NOT EXISTS benachrichtigungsregeln (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    typ TEXT NOT NULL,
    aktiv BOOLEAN DEFAULT 1,
    empfaenger TEXT NOT NULL,
    uhrzeit TEXT DEFAULT '07:00',
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Audit Log
  CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tabelle TEXT NOT NULL,
    datensatz_id INTEGER NOT NULL,
    aktion TEXT NOT NULL,
    anwalt_id INTEGER REFERENCES anwaelte(id),
    aenderungen TEXT,
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Create indexes for performance
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_verfahren_status ON verfahren(status);
  CREATE INDEX IF NOT EXISTS idx_verfahren_anwalt ON verfahren(anwalt_id);
  CREATE INDEX IF NOT EXISTS idx_verfahren_mandant ON verfahren(mandant_id);
  CREATE INDEX IF NOT EXISTS idx_instanzen_verfahren ON instanzen(verfahren_id);
  CREATE INDEX IF NOT EXISTS idx_fristen_faellig ON fristen(faellig_am);
  CREATE INDEX IF NOT EXISTS idx_fristen_erledigt ON fristen(erledigt);
  CREATE INDEX IF NOT EXISTS idx_fristen_verfahren ON fristen(verfahren_id);
  CREATE INDEX IF NOT EXISTS idx_termine_datum ON termine(datum);
  CREATE INDEX IF NOT EXISTS idx_termine_verfahren ON termine(verfahren_id);
  CREATE INDEX IF NOT EXISTS idx_aufgaben_status ON aufgaben(status);
  CREATE INDEX IF NOT EXISTS idx_aufgaben_anwalt ON aufgaben(anwalt_id);
  CREATE INDEX IF NOT EXISTS idx_aufgaben_verfahren ON aufgaben(verfahren_id);
  CREATE INDEX IF NOT EXISTS idx_dokumente_verfahren ON dokumente(verfahren_id);
  CREATE INDEX IF NOT EXISTS idx_gebuehrenpositionen_verfahren ON gebuehrenpositionen(verfahren_id);
  CREATE INDEX IF NOT EXISTS idx_rechnungen_verfahren ON rechnungen(verfahren_id);
  CREATE INDEX IF NOT EXISTS idx_audit_log_tabelle ON audit_log(tabelle, datensatz_id);
`);

module.exports = db;
