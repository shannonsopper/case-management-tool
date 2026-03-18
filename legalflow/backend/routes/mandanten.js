const router = require('express').Router();
const db = require('../database');

// GET /api/mandanten
router.get('/', (req, res) => {
  try {
    const mandanten = db.prepare('SELECT * FROM mandanten ORDER BY name ASC').all();
    res.json(mandanten);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/mandanten
router.post('/', (req, res) => {
  try {
    const { name, strasse, plz, ort, email, telefon, notizen } = req.body;
    if (!name) return res.status(400).json({ error: 'Name ist erforderlich' });

    const result = db.prepare(`
      INSERT INTO mandanten (name, strasse, plz, ort, email, telefon, notizen)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(name, strasse || null, plz || null, ort || null, email || null, telefon || null, notizen || null);

    const mandant = db.prepare('SELECT * FROM mandanten WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(mandant);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
