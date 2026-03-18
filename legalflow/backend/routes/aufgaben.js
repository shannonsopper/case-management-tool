const router = require('express').Router();
const db = require('../database');

// GET /api/aufgaben — List aufgaben with filters
router.get('/', (req, res) => {
  try {
    const { status, anwalt_id, verfahren_id, typ } = req.query;

    let sql = `
      SELECT au.*,
        v.az_intern,
        a.name AS anwalt_name,
        a.kuerzel AS anwalt_kuerzel,
        a.farbe AS anwalt_farbe,
        ersteller.name AS erstellt_von_name
      FROM aufgaben au
      LEFT JOIN verfahren v ON au.verfahren_id = v.id
      LEFT JOIN anwaelte a ON au.anwalt_id = a.id
      LEFT JOIN anwaelte ersteller ON au.erstellt_von = ersteller.id
    `;

    const conditions = [];
    const params = [];

    if (status) {
      conditions.push('au.status = ?');
      params.push(status);
    }

    if (anwalt_id) {
      conditions.push('au.anwalt_id = ?');
      params.push(anwalt_id);
    }

    if (verfahren_id) {
      conditions.push('au.verfahren_id = ?');
      params.push(verfahren_id);
    }

    if (typ) {
      conditions.push('au.typ = ?');
      params.push(typ);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY au.status ASC, au.faellig_am ASC';

    const aufgaben = db.prepare(sql).all(...params);
    res.json(aufgaben);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/aufgaben — Create aufgabe
router.post('/', (req, res) => {
  try {
    const {
      verfahren_id, instanz_id, anwalt_id, erstellt_von, titel,
      beschreibung, typ, status, prioritaet, faellig_am
    } = req.body;

    const result = db.prepare(`
      INSERT INTO aufgaben (verfahren_id, instanz_id, anwalt_id, erstellt_von, titel,
        beschreibung, typ, status, prioritaet, faellig_am)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      verfahren_id || null, instanz_id || null, anwalt_id || null,
      erstellt_von || null, titel, beschreibung || null,
      typ || 'allgemein', status || 'offen', prioritaet || 'normal',
      faellig_am || null
    );

    const aufgabe = db.prepare('SELECT * FROM aufgaben WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(aufgabe);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/aufgaben/:id — Update aufgabe (including Kanban drag & drop status change)
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM aufgaben WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Aufgabe nicht gefunden' });
    }

    const fields = [
      'verfahren_id', 'instanz_id', 'anwalt_id', 'erstellt_von', 'titel',
      'beschreibung', 'typ', 'status', 'prioritaet', 'faellig_am'
    ];

    const updates = [];
    const params = [];

    for (const field of fields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    }

    // If status changes to 'erledigt', set erledigt_am
    if (req.body.status === 'erledigt' && existing.status !== 'erledigt') {
      updates.push('erledigt_am = CURRENT_TIMESTAMP');
    } else if (req.body.status && req.body.status !== 'erledigt' && existing.status === 'erledigt') {
      updates.push('erledigt_am = NULL');
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Keine Felder zum Aktualisieren' });
    }

    params.push(req.params.id);

    db.prepare(`
      UPDATE aufgaben SET ${updates.join(', ')} WHERE id = ?
    `).run(...params);

    const updated = db.prepare('SELECT * FROM aufgaben WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/aufgaben/:id — Delete aufgabe
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM aufgaben WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Aufgabe nicht gefunden' });
    }

    db.prepare('DELETE FROM aufgaben WHERE id = ?').run(req.params.id);
    res.json({ message: 'Aufgabe gelöscht', id: Number(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
