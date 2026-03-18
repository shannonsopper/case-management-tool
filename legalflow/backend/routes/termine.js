const router = require('express').Router();
const db = require('../database');

// GET /api/termine — List termine with filters
router.get('/', (req, res) => {
  try {
    const { verfahren_id, anwalt_id, datum_von, datum_bis, monat } = req.query;

    let sql = `
      SELECT t.*,
        v.az_intern,
        a.name AS anwalt_name,
        a.kuerzel AS anwalt_kuerzel,
        a.farbe AS anwalt_farbe
      FROM termine t
      LEFT JOIN verfahren v ON t.verfahren_id = v.id
      LEFT JOIN anwaelte a ON COALESCE(t.anwalt_id, v.anwalt_id) = a.id
    `;

    const conditions = [];
    const params = [];

    if (verfahren_id) {
      conditions.push('t.verfahren_id = ?');
      params.push(verfahren_id);
    }

    if (anwalt_id) {
      conditions.push('COALESCE(t.anwalt_id, v.anwalt_id) = ?');
      params.push(anwalt_id);
    }

    if (datum_von) {
      conditions.push('t.datum >= ?');
      params.push(datum_von);
    }

    if (datum_bis) {
      conditions.push('t.datum <= ?');
      params.push(datum_bis);
    }

    if (monat) {
      // monat format: '2026-03'
      conditions.push("strftime('%Y-%m', t.datum) = ?");
      params.push(monat);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY t.datum ASC, t.uhrzeit ASC';

    const termine = db.prepare(sql).all(...params);
    res.json(termine);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/termine — Create termin
router.post('/', (req, res) => {
  try {
    const {
      verfahren_id, instanz_id, anwalt_id, titel, typ,
      datum, uhrzeit, ort, erledigt, notizen
    } = req.body;

    const result = db.prepare(`
      INSERT INTO termine (verfahren_id, instanz_id, anwalt_id, titel, typ,
        datum, uhrzeit, ort, erledigt, notizen)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      verfahren_id || null, instanz_id || null, anwalt_id || null,
      titel, typ || 'gerichtstermin', datum, uhrzeit || null,
      ort || null, erledigt ? 1 : 0, notizen || null
    );

    const termin = db.prepare('SELECT * FROM termine WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(termin);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/termine/:id — Update termin
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM termine WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Termin nicht gefunden' });
    }

    const fields = [
      'verfahren_id', 'instanz_id', 'anwalt_id', 'titel', 'typ',
      'datum', 'uhrzeit', 'ort', 'erledigt', 'notizen'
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

    params.push(req.params.id);

    db.prepare(`
      UPDATE termine SET ${updates.join(', ')} WHERE id = ?
    `).run(...params);

    const updated = db.prepare('SELECT * FROM termine WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/termine/:id — Delete termin
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM termine WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Termin nicht gefunden' });
    }

    db.prepare('DELETE FROM termine WHERE id = ?').run(req.params.id);
    res.json({ message: 'Termin gelöscht', id: Number(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
