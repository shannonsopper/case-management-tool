const router = require('express').Router();
const db = require('../database');
const rvgService = require('../services/rvgService');

// GET /api/rvg/gebuehrenwert/:streitwert — Returns 1 Gebührenwert for given streitwert
router.get('/gebuehrenwert/:streitwert', (req, res) => {
  try {
    const streitwert = parseFloat(req.params.streitwert);
    if (isNaN(streitwert) || streitwert < 0) {
      return res.status(400).json({ error: 'Ungültiger Streitwert' });
    }

    const gebuehrenwert = rvgService.getEineGebuehr(streitwert);
    res.json({ streitwert, gebuehrenwert });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/rvg/positionen/:verfahren_id — List all Gebührenpositionen + Auslagen for a Verfahren
router.get('/positionen/:verfahren_id', (req, res) => {
  try {
    const positionen = db.prepare(`
      SELECT gp.*,
        i.typ AS instanz_typ,
        i.gericht AS instanz_gericht
      FROM gebuehrenpositionen gp
      LEFT JOIN instanzen i ON gp.instanz_id = i.id
      WHERE gp.verfahren_id = ?
      ORDER BY gp.erstellt_am ASC
    `).all(req.params.verfahren_id);

    const auslagen = db.prepare(`
      SELECT * FROM auslagen WHERE verfahren_id = ?
      ORDER BY datum ASC
    `).all(req.params.verfahren_id);

    // Compute totals
    const netto = positionen.reduce((sum, p) => sum + (p.betrag_netto || 0), 0);
    const auslagenSumme = auslagen.reduce((sum, a) => sum + (a.betrag || 0), 0);
    const nettoGesamt = Math.round((netto + auslagenSumme) * 100) / 100;
    const ust = Math.round(nettoGesamt * 0.19 * 100) / 100;
    const brutto = Math.round((nettoGesamt + ust) * 100) / 100;

    res.json({
      positionen,
      auslagen,
      zusammenfassung: {
        gebuehren_netto: Math.round(netto * 100) / 100,
        auslagen_summe: Math.round(auslagenSumme * 100) / 100,
        netto_gesamt: nettoGesamt,
        ust,
        brutto
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/rvg/positionen — Add a Gebührenposition
router.post('/positionen', (req, res) => {
  try {
    const {
      verfahren_id, instanz_id, rechnung_id, vv_nr, bezeichnung,
      streitwert, gebuehrenwert, satz, anrechnung, betrag_netto,
      ist_pkh, ist_anrechnung, entstanden_am, notizen
    } = req.body;

    const result = db.prepare(`
      INSERT INTO gebuehrenpositionen (verfahren_id, instanz_id, rechnung_id, vv_nr, bezeichnung,
        streitwert, gebuehrenwert, satz, anrechnung, betrag_netto,
        ist_pkh, ist_anrechnung, entstanden_am, notizen)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      verfahren_id, instanz_id, rechnung_id || null, vv_nr, bezeichnung,
      streitwert, gebuehrenwert, satz, anrechnung || 0, betrag_netto,
      ist_pkh ? 1 : 0, ist_anrechnung ? 1 : 0, entstanden_am || null, notizen || null
    );

    const position = db.prepare('SELECT * FROM gebuehrenpositionen WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(position);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/rvg/positionen/:id — Delete a Gebührenposition
router.delete('/positionen/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM gebuehrenpositionen WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Gebührenposition nicht gefunden' });
    }

    db.prepare('DELETE FROM gebuehrenpositionen WHERE id = ?').run(req.params.id);
    res.json({ message: 'Gebührenposition gelöscht', id: Number(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/rvg/rechnung/:verfahren_id — Generate invoice
router.post('/rechnung/:verfahren_id', (req, res) => {
  try {
    const verfahren_id = req.params.verfahren_id;

    const verfahren = db.prepare('SELECT * FROM verfahren WHERE id = ?').get(verfahren_id);
    if (!verfahren) {
      return res.status(404).json({ error: 'Verfahren nicht gefunden' });
    }

    // Get all unbilled positionen
    const positionen = db.prepare(`
      SELECT * FROM gebuehrenpositionen
      WHERE verfahren_id = ? AND abgerechnet = 0
    `).all(verfahren_id);

    const auslagen = db.prepare(`
      SELECT * FROM auslagen
      WHERE verfahren_id = ? AND abgerechnet = 0
    `).all(verfahren_id);

    if (positionen.length === 0 && auslagen.length === 0) {
      return res.status(400).json({ error: 'Keine offenen Positionen zum Abrechnen' });
    }

    // Compute totals
    const netto = positionen.reduce((sum, p) => sum + (p.betrag_netto || 0), 0);
    const auslagenSumme = auslagen.reduce((sum, a) => sum + (a.betrag || 0), 0);
    const nettoGesamt = Math.round((netto + auslagenSumme) * 100) / 100;
    const istPkh = verfahren.ist_pkh ? true : false;
    const ust = istPkh ? 0 : Math.round(nettoGesamt * 0.19 * 100) / 100;
    const brutto = Math.round((nettoGesamt + ust) * 100) / 100;

    // Generate Rechnungsnummer
    const jahr = new Date().getFullYear();
    const lastRechnung = db.prepare(`
      SELECT rechnungsnummer FROM rechnungen
      WHERE rechnungsnummer LIKE ?
      ORDER BY id DESC LIMIT 1
    `).get(`RE-${jahr}-%`);

    let laufendeNr = 1;
    if (lastRechnung) {
      const parts = lastRechnung.rechnungsnummer.split('-');
      laufendeNr = parseInt(parts[2], 10) + 1;
    }
    const rechnungsnummer = `RE-${jahr}-${String(laufendeNr).padStart(4, '0')}`;

    // Create Rechnungen record
    const rechnungResult = db.prepare(`
      INSERT INTO rechnungen (verfahren_id, rechnungsnummer, rechnungsdatum, faellig_am,
        betrag_netto, ust_betrag, betrag_brutto, ist_pkh, status, erstellt_von)
      VALUES (?, ?, date('now'), date('now', '+30 days'), ?, ?, ?, ?, 'entwurf', ?)
    `).run(
      verfahren_id, rechnungsnummer, nettoGesamt, ust, brutto,
      istPkh ? 1 : 0, req.body.erstellt_von || null
    );

    const rechnungId = rechnungResult.lastInsertRowid;

    // Mark positionen as abgerechnet and link to rechnung
    for (const pos of positionen) {
      db.prepare(`
        UPDATE gebuehrenpositionen SET abgerechnet = 1, rechnung_id = ? WHERE id = ?
      `).run(rechnungId, pos.id);
    }

    for (const auslage of auslagen) {
      db.prepare(`
        UPDATE auslagen SET abgerechnet = 1, rechnung_id = ? WHERE id = ?
      `).run(rechnungId, auslage.id);
    }

    // Try to generate PDF via pdfService (skip if not available)
    try {
      const pdfService = require('../services/pdfService');
      if (pdfService && typeof pdfService.generateRechnung === 'function') {
        const pdfPath = pdfService.generateRechnung(rechnungId);
        if (pdfPath) {
          db.prepare('UPDATE rechnungen SET pdf_pfad = ? WHERE id = ?').run(pdfPath, rechnungId);
        }
      }
    } catch (_) {
      // pdfService not ready yet, skip PDF generation
    }

    const rechnung = db.prepare('SELECT * FROM rechnungen WHERE id = ?').get(rechnungId);
    res.status(201).json(rechnung);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
