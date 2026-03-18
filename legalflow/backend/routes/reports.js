const router = require('express').Router();
const db = require('../database');

// GET /api/reports/dashboard — Dashboard statistics
router.get('/dashboard', (req, res) => {
  try {
    const gesamtVerfahren = db.prepare(
      'SELECT COUNT(*) AS count FROM verfahren'
    ).get();

    const laufendeVerfahren = db.prepare(
      "SELECT COUNT(*) AS count FROM verfahren WHERE status = 'laufend'"
    ).get();

    const kritischeFristen = db.prepare(`
      SELECT COUNT(*) AS count FROM fristen
      WHERE erledigt = 0
        AND faellig_am >= date('now')
        AND faellig_am <= date('now', '+7 days')
    `).get();

    const ueberfaelligeFristen = db.prepare(`
      SELECT COUNT(*) AS count FROM fristen
      WHERE erledigt = 0
        AND faellig_am < date('now')
    `).get();

    const termineHeute = db.prepare(
      "SELECT COUNT(*) AS count FROM termine WHERE datum = date('now')"
    ).get();

    const offeneAufgaben = db.prepare(
      "SELECT COUNT(*) AS count FROM aufgaben WHERE status != 'erledigt'"
    ).get();

    const gebuehrenVolumen = db.prepare(
      'SELECT COALESCE(SUM(betrag_netto), 0) AS summe FROM gebuehrenpositionen'
    ).get();

    const verfahrenNachStatus = db.prepare(
      'SELECT status, COUNT(*) AS count FROM verfahren GROUP BY status'
    ).all();

    const verfahrenNachAnwalt = db.prepare(`
      SELECT a.id, a.name, a.kuerzel, a.farbe, COUNT(v.id) AS count
      FROM anwaelte a
      LEFT JOIN verfahren v ON v.anwalt_id = a.id
      GROUP BY a.id
      ORDER BY count DESC
    `).all();

    const ergebnisVerteilung = db.prepare(
      'SELECT ergebnis, COUNT(*) AS count FROM verfahren WHERE ergebnis IS NOT NULL GROUP BY ergebnis'
    ).all();

    res.json({
      gesamt_verfahren: gesamtVerfahren.count,
      laufende_verfahren: laufendeVerfahren.count,
      kritische_fristen: kritischeFristen.count,
      ueberfaellige_fristen: ueberfaelligeFristen.count,
      termine_heute: termineHeute.count,
      offene_aufgaben: offeneAufgaben.count,
      gebuehren_volumen: gebuehrenVolumen.summe,
      verfahren_nach_status: verfahrenNachStatus,
      verfahren_nach_anwalt: verfahrenNachAnwalt,
      ergebnis_verteilung: ergebnisVerteilung
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/fristen — All open fristen ordered by faellig_am
router.get('/fristen', (req, res) => {
  try {
    const fristen = db.prepare(`
      SELECT f.*,
        CAST(julianday(f.faellig_am) - julianday('now') AS INTEGER) AS tage_verbleibend,
        v.az_intern,
        v.status AS verfahren_status,
        a.name AS anwalt_name,
        a.kuerzel AS anwalt_kuerzel,
        a.farbe AS anwalt_farbe
      FROM fristen f
      LEFT JOIN verfahren v ON f.verfahren_id = v.id
      LEFT JOIN anwaelte a ON COALESCE(f.anwalt_id, v.anwalt_id) = a.id
      WHERE f.erledigt = 0
      ORDER BY f.faellig_am ASC
    `).all();

    res.json(fristen);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/auslastung — Workload per anwalt
router.get('/auslastung', (req, res) => {
  try {
    const auslastung = db.prepare(`
      SELECT
        a.id,
        a.name,
        a.kuerzel,
        a.farbe,
        (SELECT COUNT(*) FROM verfahren v WHERE v.anwalt_id = a.id AND v.status = 'laufend') AS laufende_verfahren,
        (SELECT COUNT(*) FROM aufgaben au WHERE au.anwalt_id = a.id AND au.status != 'erledigt') AS offene_aufgaben,
        (SELECT COUNT(*) FROM fristen f WHERE (f.anwalt_id = a.id OR (f.anwalt_id IS NULL AND f.verfahren_id IN (SELECT v2.id FROM verfahren v2 WHERE v2.anwalt_id = a.id))) AND f.erledigt = 0) AS offene_fristen
      FROM anwaelte a
      ORDER BY a.name ASC
    `).all();

    res.json(auslastung);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
