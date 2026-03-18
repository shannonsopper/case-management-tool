const router = require('express').Router();
const db = require('../database');

// GET /api/instanzen/:verfahren_id — List instanzen for a verfahren
router.get('/:verfahren_id', (req, res) => {
  try {
    const instanzen = db.prepare(`
      SELECT i.*, a.name AS anwalt_name, a.kuerzel AS anwalt_kuerzel
      FROM instanzen i
      LEFT JOIN anwaelte a ON i.anwalt_id = a.id
      WHERE i.verfahren_id = ?
      ORDER BY i.reihenfolge ASC
    `).all(req.params.verfahren_id);

    res.json(instanzen);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/instanzen — Create instanz
router.post('/', (req, res) => {
  try {
    const {
      verfahren_id, typ, az_gericht, gericht, richter, anwalt_id,
      status, ergebnis, datum_einreichung, datum_urteil,
      streitwert_instanz, notizen, reihenfolge
    } = req.body;

    const result = db.prepare(`
      INSERT INTO instanzen (verfahren_id, typ, az_gericht, gericht, richter, anwalt_id,
        status, ergebnis, datum_einreichung, datum_urteil, streitwert_instanz, notizen, reihenfolge)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      verfahren_id, typ, az_gericht || null, gericht || null, richter || null,
      anwalt_id || null, status || 'offen', ergebnis || null,
      datum_einreichung || null, datum_urteil || null,
      streitwert_instanz || null, notizen || null, reihenfolge || 0
    );

    const instanz = db.prepare('SELECT * FROM instanzen WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(instanz);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/instanzen/:id — Update instanz
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM instanzen WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Instanz nicht gefunden' });
    }

    const fields = [
      'typ', 'az_gericht', 'gericht', 'richter', 'anwalt_id',
      'status', 'ergebnis', 'datum_einreichung', 'datum_urteil',
      'streitwert_instanz', 'notizen', 'reihenfolge'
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
      UPDATE instanzen SET ${updates.join(', ')} WHERE id = ?
    `).run(...params);

    const updated = db.prepare('SELECT * FROM instanzen WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
