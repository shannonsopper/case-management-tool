# LegalFlow CMS

Case Management System für Anwaltskanzleien – verwaltet Masseverfahren durch alle Instanzen bis zur Zwangsvollstreckung.

## Tech-Stack

| Bereich | Technologie |
|---------|-------------|
| Frontend | React 18, Vite, TailwindCSS, Recharts |
| Backend | Node.js, Express |
| Datenbank | SQLite (better-sqlite3) |
| PDF | pdfkit |
| E-Mail | nodemailer |
| Icons | lucide-react |
| Drag & Drop | @hello-pangea/dnd |

## Schnellstart

### 1. Repository klonen

```bash
git clone https://github.com/shannonsopper/case-management-tool.git
cd case-management-tool
```

### 2. Backend starten

```bash
cd legalflow/backend
npm install
npm run seed    # Testdaten laden (3 Anwälte, 20 Verfahren, etc.)
npm start       # Server auf Port 3001
```

### 3. Frontend starten (neues Terminal)

```bash
cd legalflow/frontend
npm install
npm run dev     # Vite Dev-Server auf Port 5173
```

### 4. App öffnen

```
http://localhost:5173
```

## Funktionen

### Verfahrensverwaltung
- Übersicht aller Verfahren mit Suche, Filter und KPI-Leiste
- Detailansicht mit Instanz-Timeline und 6 Tabs (Fristen, Termine, Aufgaben, Dokumente, RVG, E-Mail)
- Status-Tracking: laufend, erledigt, ruhend, ausgesetzt

### Fristenmanagement
- Farbcodierte Frist-Ampel (rot pulsierend < 3 Tage, rot < 7 Tage, amber < 14 Tage)
- Automatische E-Mail-Alerts via Cron-Job (täglich 07:00 Uhr)
- Kalenderansicht mit Monatsübersicht

### Aufgaben (Kanban)
- 5-Spalten-Board mit Drag & Drop
- Spalten: Offen → In Bearbeitung → Warten auf Gericht → Zur Prüfung → Erledigt
- Filter nach Anwalt und Aufgabentyp

### RVG-Abrechnung
- Vollständige Gebührentabelle (Anlage 1 RVG)
- Alle VV-Positionen (2300–7008)
- Anrechnungsregeln (Geschäftsgebühr auf Verfahrensgebühr)
- PDF-Rechnungsgenerierung

### Dokumentenverwaltung
- Upload mit Drag & Drop
- Kachel- und Listenansicht
- Versionierung und Typisierung

### Reports & Statistiken
- KPI-Dashboard
- Diagramme: Verfahren nach Status, nach Anwalt, Ergebnis-Verteilung
- Anwaltsauslastung mit Fortschrittsbalken

### E-Mail-Center
- Automatische Frist- und Terminwarnungen
- Konfigurierbare Benachrichtigungsregeln
- E-Mail-Verlauf pro Verfahren

## Projektstruktur

```
legalflow/
├── backend/
│   ├── server.js              # Express Entry-Point
│   ├── database.js            # SQLite Schema (15 Tabellen)
│   ├── seed.js                # Testdaten
│   ├── routes/
│   │   ├── verfahren.js       # Verfahren CRUD + Filter + Suche
│   │   ├── instanzen.js       # Instanzen pro Verfahren
│   │   ├── fristen.js         # Fristen mit Ampel-Berechnung
│   │   ├── termine.js         # Termine + Kalender-Query
│   │   ├── aufgaben.js        # Aufgaben + Kanban-Status
│   │   ├── dokumente.js       # Upload + Download (multer)
│   │   ├── rvg.js             # Gebührenberechnung + Rechnung
│   │   ├── reports.js         # Dashboard-KPIs + Statistiken
│   │   ├── anwaelte.js        # Anwälte CRUD
│   │   └── email.js           # E-Mail-Log + Regeln
│   ├── services/
│   │   ├── rvgService.js      # RVG-Berechnungsengine
│   │   ├── alertService.js    # Cron-basierte Fristwarnungen
│   │   └── pdfService.js      # PDF-Rechnungsgenerierung
│   └── uploads/               # Dokumenten-Speicher
└── frontend/
    └── src/
        ├── components/
        │   ├── Layout.jsx         # Icon-Rail + Content
        │   ├── Badge.jsx          # Status/Priorität/Instanz-Pills
        │   ├── AnwaltAvatar.jsx   # Farbiger Initialen-Kreis
        │   ├── FristPill.jsx      # Frist-Ampel-Anzeige
        │   ├── InstanzTimeline.jsx # Vertikale Timeline
        │   └── KPICard.jsx        # Metriken-Karte
        ├── pages/
        │   ├── VerfahrenListe.jsx  # Übersicht + Slide-in Panel
        │   ├── VerfahrenDetail.jsx # Detail mit 6 Tabs
        │   ├── Kalender.jsx       # Monats-Kalender
        │   ├── Aufgaben.jsx       # Kanban-Board
        │   ├── RVGAbrechnung.jsx  # Gebührenrechner
        │   ├── Dokumente.jsx      # Dokumentenverwaltung
        │   ├── Reports.jsx        # Dashboard + Charts
        │   ├── EmailCenter.jsx    # E-Mail-Verwaltung
        │   └── Einstellungen.jsx  # Systemeinstellungen
        └── hooks/
            └── useApi.js          # API-Hook + Helpers
```

## Datenbank

15 Tabellen: `anwaelte`, `mandanten`, `gegner`, `verfahren`, `instanzen`, `fristen`, `termine`, `aufgaben`, `dokumente`, `gebuehrenpositionen`, `auslagen`, `rechnungen`, `email_log`, `benachrichtigungsregeln`, `audit_log`

## Testdaten

| Entität | Anzahl |
|---------|--------|
| Anwälte | 3 (M. Klein, S. Bauer, P. Wolf) |
| Mandanten | 5 |
| Gegner | 5 |
| Verfahren | 20 |
| Instanzen | 28 |
| Fristen | 25 (davon 10 kritisch) |
| Termine | 15 |
| Aufgaben | 25 |
| Gebührenpositionen | 12 |

## SMTP-Konfiguration (optional)

Erstelle `legalflow/backend/.env`:

```env
PORT=3001
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=user@example.com
SMTP_PASS=password
SMTP_FROM=kanzlei@legalflow.de
```

Ohne SMTP-Konfiguration werden Alerts nur in der Datenbank protokolliert.

## Design-System

| Farbe | Hex | Verwendung |
|-------|-----|------------|
| Primär (Blau) | `#185FA5` | Navigation, aktive Elemente |
| Erfolg (Grün) | `#3B6D11` | Erledigt, Gewonnen |
| Warnung (Amber) | `#854F0B` | Mittlere Fristen, Ausgesetzt |
| Kritisch (Rot) | `#A32D2D` | Überfällig, Verloren |
| Neutral (Grau) | `#5F5E5A` | Ruhend, Inaktiv |
| Lila | `#534AB7` | Zwangsvollstreckung |
