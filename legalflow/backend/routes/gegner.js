const router = require('express').Router();
const db = require('../database');

// GET /api/gegner
router.get('/', (req, res) => {
  try {
    const gegner = db.prepare('SELECT * FROM gegner ORDER BY name ASC').all();
    res.json(gegner);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/gegner
router.post('/', (req, res) => {
  try {
    const { name, strasse, plz, ort, anwalt_gegner, email, notizen } = req.body;
    if (!name) return res.status(400).json({ error: 'Name ist erforderlich' });

    const result = db.prepare(`
      INSERT INTO gegner (name, strasse, plz, ort, anwalt_gegner, email, notizen)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(name, strasse || null, plz || null, ort || null, anwalt_gegner || null, email || null, notizen || null);

    const gegner = db.prepare('SELECT * FROM gegner WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(gegner);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
