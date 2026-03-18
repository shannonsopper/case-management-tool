const router = require('express').Router();
const db = require('../database');

// GET /api/anwaelte — List all anwaelte
router.get('/', (req, res) => {
  try {
    const anwaelte = db.prepare('SELECT * FROM anwaelte ORDER BY name ASC').all();
    res.json(anwaelte);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/anwaelte — Create anwalt
router.post('/', (req, res) => {
  try {
    const { name, kuerzel, email, rolle, farbe } = req.body;

    const result = db.prepare(`
      INSERT INTO anwaelte (name, kuerzel, email, rolle, farbe)
      VALUES (?, ?, ?, ?, ?)
    `).run(name, kuerzel, email, rolle || 'anwalt', farbe || '#185FA5');

    const anwalt = db.prepare('SELECT * FROM anwaelte WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(anwalt);
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'E-Mail-Adresse existiert bereits' });
    }
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/anwaelte/:id — Update anwalt
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM anwaelte WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Anwalt nicht gefunden' });
    }

    const fields = ['name', 'kuerzel', 'email', 'rolle', 'farbe'];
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
      UPDATE anwaelte SET ${updates.join(', ')} WHERE id = ?
    `).run(...params);

    const updated = db.prepare('SELECT * FROM anwaelte WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'E-Mail-Adresse existiert bereits' });
    }
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/anwaelte/:id — Delete anwalt (only if no cases assigned)
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM anwaelte WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Anwalt nicht gefunden' });
    }

    // Check if anwalt has assigned cases
    const assignedCases = db.prepare(
      'SELECT COUNT(*) AS count FROM verfahren WHERE anwalt_id = ?'
    ).get(req.params.id);

    if (assignedCases.count > 0) {
      return res.status(409).json({
        error: `Anwalt kann nicht gelöscht werden, da ${assignedCases.count} Verfahren zugeordnet sind`
      });
    }

    db.prepare('DELETE FROM anwaelte WHERE id = ?').run(req.params.id);
    res.json({ message: 'Anwalt gelöscht', id: Number(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
