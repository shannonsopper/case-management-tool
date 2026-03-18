const router = require('express').Router();
const db = require('../database');

// GET /api/fristen — List fristen with filters
router.get('/', (req, res) => {
  try {
    const { verfahren_id, anwalt_id, erledigt, faellig_bis } = req.query;

    let sql = `
      SELECT f.*,
        CAST(julianday(f.faellig_am) - julianday('now') AS INTEGER) AS tage_verbleibend,
        v.az_intern,
        v.anwalt_id AS verfahren_anwalt_id,
        a.name AS anwalt_name,
        a.kuerzel AS anwalt_kuerzel
      FROM fristen f
      LEFT JOIN verfahren v ON f.verfahren_id = v.id
      LEFT JOIN anwaelte a ON COALESCE(f.anwalt_id, v.anwalt_id) = a.id
    `;

    const conditions = [];
    const params = [];

    if (verfahren_id) {
      conditions.push('f.verfahren_id = ?');
      params.push(verfahren_id);
    }

    if (anwalt_id) {
      conditions.push('COALESCE(f.anwalt_id, v.anwalt_id) = ?');
      params.push(anwalt_id);
    }

    if (erledigt !== undefined) {
      conditions.push('f.erledigt = ?');
      params.push(Number(erledigt));
    }

    if (faellig_bis) {
      conditions.push('f.faellig_am <= ?');
      params.push(faellig_bis);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY f.faellig_am ASC';

    const fristen = db.prepare(sql).all(...params);
    res.json(fristen);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/fristen — Create frist
router.post('/', (req, res) => {
  try {
    const {
      verfahren_id, instanz_id, anwalt_id, titel, typ, faellig_am,
      erinnerung_7tage, erinnerung_3tage, erinnerung_1tag, notizen
    } = req.body;

    const result = db.prepare(`
      INSERT INTO fristen (verfahren_id, instanz_id, anwalt_id, titel, typ, faellig_am,
        erinnerung_7tage, erinnerung_3tage, erinnerung_1tag, notizen)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      verfahren_id, instanz_id || null, anwalt_id || null, titel,
      typ || 'gesetzlich', faellig_am,
      erinnerung_7tage !== undefined ? (erinnerung_7tage ? 1 : 0) : 1,
      erinnerung_3tage !== undefined ? (erinnerung_3tage ? 1 : 0) : 1,
      erinnerung_1tag !== undefined ? (erinnerung_1tag ? 1 : 0) : 1,
      notizen || null
    );

    const frist = db.prepare('SELECT * FROM fristen WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(frist);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/fristen/:id — Update frist
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM fristen WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Frist nicht gefunden' });
    }

    const fields = [
      'verfahren_id', 'instanz_id', 'anwalt_id', 'titel', 'typ', 'faellig_am',
      'erledigt', 'erinnerung_7tage', 'erinnerung_3tage', 'erinnerung_1tag', 'notizen'
    ];

    const updates = [];
    const params = [];

    for (const field of fields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    }

    // If marking as erledigt, set erledigt_am
    if (req.body.erledigt === 1 || req.body.erledigt === true) {
      if (!existing.erledigt) {
        updates.push('erledigt_am = CURRENT_TIMESTAMP');
      }
    } else if (req.body.erledigt === 0 || req.body.erledigt === false) {
      updates.push('erledigt_am = NULL');
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Keine Felder zum Aktualisieren' });
    }

    params.push(req.params.id);

    db.prepare(`
      UPDATE fristen SET ${updates.join(', ')} WHERE id = ?
    `).run(...params);

    const updated = db.prepare(`
      SELECT *,
        CAST(julianday(faellig_am) - julianday('now') AS INTEGER) AS tage_verbleibend
      FROM fristen WHERE id = ?
    `).get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/fristen/:id — Delete frist
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM fristen WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Frist nicht gefunden' });
    }

    db.prepare('DELETE FROM fristen WHERE id = ?').run(req.params.id);
    res.json({ message: 'Frist gelöscht', id: Number(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
