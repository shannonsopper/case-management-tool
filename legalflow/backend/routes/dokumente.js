const router = require('express').Router();
const db = require('../database');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (req, file, cb) => {
    cb(null, `${uuidv4()}-${file.originalname}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } });

// GET /api/dokumente — List dokumente with filters
router.get('/', (req, res) => {
  try {
    const { verfahren_id, typ } = req.query;

    let sql = `
      SELECT d.*,
        v.az_intern,
        a.name AS anwalt_name
      FROM dokumente d
      LEFT JOIN verfahren v ON d.verfahren_id = v.id
      LEFT JOIN anwaelte a ON d.anwalt_id = a.id
    `;

    const conditions = [];
    const params = [];

    if (verfahren_id) {
      conditions.push('d.verfahren_id = ?');
      params.push(verfahren_id);
    }

    if (typ) {
      conditions.push('d.typ = ?');
      params.push(typ);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY d.hochgeladen_am DESC';

    const dokumente = db.prepare(sql).all(...params);
    res.json(dokumente);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/dokumente/upload — Upload file
router.post('/upload', upload.single('datei'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Keine Datei hochgeladen' });
    }

    const {
      verfahren_id, instanz_id, anwalt_id, typ, notizen, vorgaenger_id
    } = req.body;

    if (!verfahren_id) {
      // Clean up uploaded file if no verfahren_id
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'verfahren_id ist erforderlich' });
    }

    // Determine version number
    let version = 1;
    if (vorgaenger_id) {
      const vorgaenger = db.prepare('SELECT version FROM dokumente WHERE id = ?').get(vorgaenger_id);
      if (vorgaenger) {
        version = vorgaenger.version + 1;
        // Mark old version as not current
        db.prepare('UPDATE dokumente SET ist_aktuell = 0 WHERE id = ?').run(vorgaenger_id);
      }
    }

    const result = db.prepare(`
      INSERT INTO dokumente (verfahren_id, instanz_id, anwalt_id, dateiname, originaldateiname,
        dateipfad, dateityp, dateigroesse, typ, version, ist_aktuell, vorgaenger_id, notizen)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(
      verfahren_id, instanz_id || null, anwalt_id || null,
      req.file.filename, req.file.originalname,
      req.file.path, req.file.mimetype, req.file.size,
      typ || 'schriftsatz', version, vorgaenger_id || null, notizen || null
    );

    const dokument = db.prepare('SELECT * FROM dokumente WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(dokument);
  } catch (err) {
    // Clean up uploaded file on error
    if (req.file && req.file.path) {
      try { fs.unlinkSync(req.file.path); } catch (_) { /* ignore */ }
    }
    res.status(500).json({ error: err.message });
  }
});

// GET /api/dokumente/:id/download — Download file
router.get('/:id/download', (req, res) => {
  try {
    const dokument = db.prepare('SELECT * FROM dokumente WHERE id = ?').get(req.params.id);
    if (!dokument) {
      return res.status(404).json({ error: 'Dokument nicht gefunden' });
    }

    if (!fs.existsSync(dokument.dateipfad)) {
      return res.status(404).json({ error: 'Datei nicht gefunden' });
    }

    res.download(dokument.dateipfad, dokument.originaldateiname);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/dokumente/:id — Delete document record and file from disk
router.delete('/:id', (req, res) => {
  try {
    const dokument = db.prepare('SELECT * FROM dokumente WHERE id = ?').get(req.params.id);
    if (!dokument) {
      return res.status(404).json({ error: 'Dokument nicht gefunden' });
    }

    // Delete file from disk
    if (dokument.dateipfad && fs.existsSync(dokument.dateipfad)) {
      fs.unlinkSync(dokument.dateipfad);
    }

    // Delete database record
    db.prepare('DELETE FROM dokumente WHERE id = ?').run(req.params.id);
    res.json({ message: 'Dokument gelöscht', id: Number(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
