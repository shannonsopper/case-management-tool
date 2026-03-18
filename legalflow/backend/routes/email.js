const router = require('express').Router();
const db = require('../database');

// GET /api/email/log — List email_log
router.get('/log', (req, res) => {
  try {
    const { verfahren_id } = req.query;

    let sql = `
      SELECT el.*,
        v.az_intern
      FROM email_log el
      LEFT JOIN verfahren v ON el.verfahren_id = v.id
    `;

    const params = [];

    if (verfahren_id) {
      sql += ' WHERE el.verfahren_id = ?';
      params.push(verfahren_id);
    }

    sql += ' ORDER BY el.gesendet_am DESC';

    const logs = db.prepare(sql).all(...params);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/email/test — Send test email
router.post('/test', (req, res) => {
  try {
    const { empfaenger, betreff, inhalt } = req.body;

    if (!empfaenger) {
      return res.status(400).json({ error: 'Empfänger ist erforderlich' });
    }

    // Try to send via nodemailer
    try {
      const nodemailer = require('nodemailer');

      const smtpHost = process.env.SMTP_HOST;
      const smtpPort = process.env.SMTP_PORT;
      const smtpUser = process.env.SMTP_USER;
      const smtpPass = process.env.SMTP_PASS;

      if (!smtpHost) {
        // SMTP not configured, log and return success
        db.prepare(`
          INSERT INTO email_log (empfaenger, betreff, typ, status)
          VALUES (?, ?, 'test', 'simuliert')
        `).run(empfaenger, betreff || 'Test-E-Mail');

        return res.json({
          message: 'SMTP nicht konfiguriert. E-Mail wurde simuliert und geloggt.',
          simuliert: true
        });
      }

      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: parseInt(smtpPort || '587', 10),
        secure: smtpPort === '465',
        auth: smtpUser ? { user: smtpUser, pass: smtpPass } : undefined
      });

      transporter.sendMail({
        from: process.env.SMTP_FROM || smtpUser,
        to: empfaenger,
        subject: betreff || 'LegalFlow Test-E-Mail',
        text: inhalt || 'Dies ist eine Test-E-Mail von LegalFlow.'
      });

      // Log the email
      db.prepare(`
        INSERT INTO email_log (empfaenger, betreff, typ, status)
        VALUES (?, ?, 'test', 'gesendet')
      `).run(empfaenger, betreff || 'Test-E-Mail');

      res.json({ message: 'Test-E-Mail gesendet', simuliert: false });
    } catch (mailErr) {
      // Log failed attempt
      db.prepare(`
        INSERT INTO email_log (empfaenger, betreff, typ, status)
        VALUES (?, ?, 'test', 'fehler')
      `).run(empfaenger, betreff || 'Test-E-Mail');

      res.json({
        message: 'E-Mail konnte nicht gesendet werden: ' + mailErr.message,
        simuliert: true
      });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/email/regeln — List Benachrichtigungsregeln
router.get('/regeln', (req, res) => {
  try {
    const regeln = db.prepare(
      'SELECT * FROM benachrichtigungsregeln ORDER BY name ASC'
    ).all();
    res.json(regeln);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/email/regeln/:id — Update a Regel (toggle aktiv)
router.put('/regeln/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM benachrichtigungsregeln WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Regel nicht gefunden' });
    }

    const fields = ['name', 'typ', 'aktiv', 'empfaenger', 'uhrzeit'];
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
      UPDATE benachrichtigungsregeln SET ${updates.join(', ')} WHERE id = ?
    `).run(...params);

    const updated = db.prepare('SELECT * FROM benachrichtigungsregeln WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
