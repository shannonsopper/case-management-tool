const router = require('express').Router();
const db = require('../database');

// GET /api/verfahren/stats — Dashboard KPIs (must be before /:id)
router.get('/stats', (req, res) => {
  try {
    const laufend = db.prepare(`
      SELECT COUNT(*) as count FROM verfahren WHERE status = 'laufend'
    `).get();

    const kritischeFristen = db.prepare(`
      SELECT COUNT(*) as count FROM fristen
      WHERE erledigt = 0
        AND faellig_am >= date('now')
        AND faellig_am <= date('now', '+7 days')
    `).get();

    const termineHeute = db.prepare(`
      SELECT COUNT(*) as count FROM termine WHERE datum = date('now')
    `).get();

    const streitwertSumme = db.prepare(`
      SELECT COALESCE(SUM(streitwert), 0) as summe FROM verfahren WHERE status = 'laufend'
    `).get();

    res.json({
      laufend: laufend.count,
      kritische_fristen: kritischeFristen.count,
      termine_heute: termineHeute.count,
      streitwert_summe: streitwertSumme.summe
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/verfahren — List verfahren with filters
router.get('/', (req, res) => {
  try {
    const { status, anwalt_id, suche } = req.query;

    let sql = `
      SELECT v.*,
        m.name AS mandant_name,
        g.name AS gegner_name,
        a.name AS anwalt_name,
        a.kuerzel AS anwalt_kuerzel,
        a.farbe AS anwalt_farbe,
        (
          SELECT faellig_am FROM fristen f
          WHERE f.verfahren_id = v.id
            AND f.erledigt = 0
            AND f.faellig_am >= date('now')
          ORDER BY f.faellig_am ASC
          LIMIT 1
        ) AS naechste_frist,
        (
          SELECT i.typ FROM instanzen i
          WHERE i.verfahren_id = v.id
          ORDER BY i.reihenfolge DESC
          LIMIT 1
        ) AS aktuelle_instanz_typ,
        (
          SELECT i.gericht FROM instanzen i
          WHERE i.verfahren_id = v.id
          ORDER BY i.reihenfolge DESC
          LIMIT 1
        ) AS aktuelle_instanz_gericht,
        (
          SELECT i.status FROM instanzen i
          WHERE i.verfahren_id = v.id
          ORDER BY i.reihenfolge DESC
          LIMIT 1
        ) AS aktuelle_instanz_status
      FROM verfahren v
      LEFT JOIN mandanten m ON v.mandant_id = m.id
      LEFT JOIN gegner g ON v.gegner_id = g.id
      LEFT JOIN anwaelte a ON v.anwalt_id = a.id
    `;

    const conditions = [];
    const params = [];

    if (status) {
      conditions.push('v.status = ?');
      params.push(status);
    }

    if (anwalt_id) {
      conditions.push('v.anwalt_id = ?');
      params.push(anwalt_id);
    }

    if (suche) {
      conditions.push(`(
        v.az_intern LIKE ?
        OR m.name LIKE ?
        OR g.name LIKE ?
      )`);
      const suchBegriff = `%${suche}%`;
      params.push(suchBegriff, suchBegriff, suchBegriff);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY v.aktualisiert_am DESC';

    const verfahren = db.prepare(sql).all(...params);
    res.json(verfahren);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/verfahren/:id — Single verfahren with full detail
router.get('/:id', (req, res) => {
  try {
    const verfahren = db.prepare(`
      SELECT v.*,
        m.name AS mandant_name, m.email AS mandant_email, m.telefon AS mandant_telefon,
        m.strasse AS mandant_strasse, m.plz AS mandant_plz, m.ort AS mandant_ort,
        g.name AS gegner_name, g.anwalt_gegner, g.email AS gegner_email,
        g.strasse AS gegner_strasse, g.plz AS gegner_plz, g.ort AS gegner_ort,
        a.name AS anwalt_name, a.kuerzel AS anwalt_kuerzel, a.email AS anwalt_email, a.farbe AS anwalt_farbe
      FROM verfahren v
      LEFT JOIN mandanten m ON v.mandant_id = m.id
      LEFT JOIN gegner g ON v.gegner_id = g.id
      LEFT JOIN anwaelte a ON v.anwalt_id = a.id
      WHERE v.id = ?
    `).get(req.params.id);

    if (!verfahren) {
      return res.status(404).json({ error: 'Verfahren nicht gefunden' });
    }

    const instanzen = db.prepare(`
      SELECT * FROM instanzen WHERE verfahren_id = ? ORDER BY reihenfolge ASC
    `).all(req.params.id);

    const fristen = db.prepare(`
      SELECT *,
        CAST(julianday(faellig_am) - julianday('now') AS INTEGER) AS tage_verbleibend
      FROM fristen WHERE verfahren_id = ? ORDER BY faellig_am ASC
    `).all(req.params.id);

    const termine = db.prepare(`
      SELECT * FROM termine WHERE verfahren_id = ? ORDER BY datum ASC, uhrzeit ASC
    `).all(req.params.id);

    const aufgaben = db.prepare(`
      SELECT * FROM aufgaben WHERE verfahren_id = ? ORDER BY status, faellig_am ASC
    `).all(req.params.id);

    res.json({
      ...verfahren,
      instanzen,
      fristen,
      termine,
      aufgaben
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/verfahren — Create verfahren
router.post('/', (req, res) => {
  try {
    const {
      az_intern, mandant_id, gegner_id, anwalt_id, streitwert,
      forderungsart, beschreibung, status, ergebnis, ist_pkh, prioritaet
    } = req.body;

    const result = db.prepare(`
      INSERT INTO verfahren (az_intern, mandant_id, gegner_id, anwalt_id, streitwert,
        forderungsart, beschreibung, status, ergebnis, ist_pkh, prioritaet)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      az_intern, mandant_id || null, gegner_id || null, anwalt_id || null,
      streitwert || 0, forderungsart || null, beschreibung || null,
      status || 'laufend', ergebnis || null, ist_pkh ? 1 : 0, prioritaet || 'normal'
    );

    const verfahren = db.prepare('SELECT * FROM verfahren WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(verfahren);
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Aktenzeichen existiert bereits' });
    }
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/verfahren/:id — Update verfahren (partial update)
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM verfahren WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Verfahren nicht gefunden' });
    }

    const fields = [
      'az_intern', 'mandant_id', 'gegner_id', 'anwalt_id', 'streitwert',
      'forderungsart', 'beschreibung', 'status', 'ergebnis', 'ist_pkh', 'prioritaet'
    ];

    const updates = [];
    const params = [];

    for (const field of fields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Keine Felder zum Aktualisieren' });
    }

    updates.push('aktualisiert_am = CURRENT_TIMESTAMP');
    params.push(req.params.id);

    db.prepare(`
      UPDATE verfahren SET ${updates.join(', ')} WHERE id = ?
    `).run(...params);

    const updated = db.prepare('SELECT * FROM verfahren WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Aktenzeichen existiert bereits' });
    }
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/verfahren/:id — Delete verfahren
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM verfahren WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Verfahren nicht gefunden' });
    }

    db.prepare('DELETE FROM verfahren WHERE id = ?').run(req.params.id);
    res.json({ message: 'Verfahren gelöscht', id: Number(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
