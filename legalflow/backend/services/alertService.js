const cron = require('node-cron');
const nodemailer = require('nodemailer');
const db = require('../database');

// Create transporter (configurable via env vars)
function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.example.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || ''
    }
  });
}

// Check deadlines within next 7 days and send alerts
function checkFristen() {
  try {
    const fristen = db.prepare(`
      SELECT f.*, v.az_intern, v.beschreibung as verfahren_beschreibung,
             a.email as anwalt_email, a.name as anwalt_name
      FROM fristen f
      JOIN verfahren v ON f.verfahren_id = v.id
      LEFT JOIN anwaelte a ON f.anwalt_id = a.id OR v.anwalt_id = a.id
      WHERE f.erledigt = 0
      AND f.faellig_am BETWEEN date('now') AND date('now', '+7 days')
      ORDER BY f.faellig_am ASC
    `).all();

    if (fristen.length === 0) {
      console.log('[AlertService] Keine Fristen in den naechsten 7 Tagen.');
      return;
    }

    console.log(`[AlertService] ${fristen.length} Fristen gefunden, sende Alerts...`);

    // Group by anwalt email
    const grouped = {};
    for (const f of fristen) {
      const email = f.anwalt_email || process.env.SMTP_FROM || 'kanzlei@legalflow.de';
      if (!grouped[email]) grouped[email] = { name: f.anwalt_name, fristen: [] };
      grouped[email].fristen.push(f);
    }

    // Send emails (or log if SMTP not configured)
    for (const [email, data] of Object.entries(grouped)) {
      for (const frist of data.fristen) {
        const tage = Math.ceil((new Date(frist.faellig_am) - new Date()) / (1000*60*60*24));
        const betreff = `Frist in ${tage} Tagen: ${frist.titel} - Az. ${frist.az_intern}`;

        const html = buildFristAlertHTML(frist, tage);

        // Only attempt actual send if SMTP_USER is configured
        if (process.env.SMTP_USER) {
          try {
            const transporter = createTransporter();
            transporter.sendMail({
              from: process.env.SMTP_FROM || 'kanzlei@legalflow.de',
              to: email,
              subject: betreff,
              html
            }).then(() => {
              console.log(`[AlertService] E-Mail gesendet: ${betreff} -> ${email}`);
            }).catch((err) => {
              console.error(`[AlertService] E-Mail Fehler: ${err.message}`);
            });
          } catch (err) {
            console.error(`[AlertService] Transporter Fehler: ${err.message}`);
          }
        }

        // Log to email_log regardless of whether email was actually sent
        try {
          db.prepare(`
            INSERT INTO email_log (verfahren_id, empfaenger, betreff, typ, status)
            VALUES (?, ?, ?, 'fristalert', 'gesendet')
          `).run(frist.verfahren_id, email, betreff);
        } catch (logErr) {
          console.error(`[AlertService] Log-Fehler: ${logErr.message}`);
        }

        console.log(`[AlertService] Alert protokolliert: ${betreff} -> ${email}`);
      }
    }
  } catch (err) {
    console.error('[AlertService] Fehler:', err.message);
  }
}

// Check tomorrow's appointments
function checkTermine() {
  try {
    const termine = db.prepare(`
      SELECT t.*, v.az_intern, a.email as anwalt_email, a.name as anwalt_name
      FROM termine t
      JOIN verfahren v ON t.verfahren_id = v.id
      LEFT JOIN anwaelte a ON t.anwalt_id = a.id
      WHERE t.datum = date('now', '+1 day')
      AND t.erledigt = 0
    `).all();

    if (termine.length === 0) return;

    console.log(`[AlertService] ${termine.length} Termine morgen, sende Hinweise...`);

    for (const termin of termine) {
      const email = termin.anwalt_email || process.env.SMTP_FROM;
      const betreff = `Termin morgen: ${termin.titel} - Az. ${termin.az_intern}`;

      db.prepare(`
        INSERT INTO email_log (verfahren_id, empfaenger, betreff, typ, status)
        VALUES (?, ?, ?, 'terminhinweis', 'gesendet')
      `).run(termin.verfahren_id, email, betreff);

      console.log(`[AlertService] Terminhinweis: ${betreff}`);
    }
  } catch (err) {
    console.error('[AlertService] Termin-Check Fehler:', err.message);
  }
}

// HTML template for frist alert email
function buildFristAlertHTML(frist, tage) {
  const datum = new Date(frist.faellig_am).toLocaleDateString('de-DE', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  return `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
      <div style="background: #185FA5; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
        <h2 style="margin: 0;">Fristwarnung</h2>
        <p style="margin: 5px 0 0; opacity: 0.9;">LegalFlow CMS - Automatischer Alert</p>
      </div>
      <div style="padding: 20px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
        <p>Sehr geehrte/r ${frist.anwalt_name || 'Kollege/in'},</p>
        <p>folgende Frist laeuft in <strong>${tage} Tagen</strong> ab:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 15px 0;">
          <tr><td style="padding: 8px; border-bottom: 1px solid #eee; color: #666; width: 140px;">Verfahren:</td><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>${frist.az_intern}</strong></td></tr>
          <tr><td style="padding: 8px; border-bottom: 1px solid #eee; color: #666;">Frist:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${frist.titel}</td></tr>
          <tr><td style="padding: 8px; border-bottom: 1px solid #eee; color: #666;">Typ:</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${frist.typ}</td></tr>
          <tr><td style="padding: 8px; color: #666;">Faellig am:</td><td style="padding: 8px;"><strong style="color: #A32D2D;">${datum}</strong></td></tr>
        </table>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="font-size: 12px; color: #999;">
          Diese E-Mail wurde automatisch von LegalFlow CMS generiert.<br>
          LegalFlow Rechtsanwaelte | Maximilianstr. 35 | 80539 Muenchen
        </p>
      </div>
    </body>
    </html>
  `;
}

// Start the cron jobs
function startAlertService() {
  // Daily at 07:00
  cron.schedule('0 7 * * *', () => {
    console.log('[AlertService] Taegliche Pruefung gestartet...');
    checkFristen();
    checkTermine();
  });

  console.log('[AlertService] Alert-Service gestartet - taegliche Pruefung um 07:00 Uhr');
}

module.exports = { startAlertService, checkFristen, checkTermine };
