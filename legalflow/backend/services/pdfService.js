const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

function generateInvoicePDF(rechnungData) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const fileName = `rechnung-${rechnungData.rechnungsnummer}.pdf`;
    const filePath = path.join(__dirname, '..', 'uploads', fileName);
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // --- HEADER ---
    doc.fontSize(20).font('Helvetica-Bold').text('LegalFlow Rechtsanwaelte', 50, 50);
    doc.fontSize(9).font('Helvetica')
       .text('Maximilianstr. 35 · 80539 Muenchen', 50, 75)
       .text('Tel: 089 12345-0 · Fax: 089 12345-99', 50, 87)
       .text('kanzlei@legalflow.de · www.legalflow.de', 50, 99);

    // Rechnungsnummer rechts
    doc.fontSize(12).font('Helvetica-Bold').text('RECHNUNG', 400, 50, { align: 'right' });
    doc.fontSize(10).font('Helvetica')
       .text(`Nr.: ${rechnungData.rechnungsnummer}`, 400, 68, { align: 'right' })
       .text(`Datum: ${formatDate(rechnungData.rechnungsdatum)}`, 400, 82, { align: 'right' });

    // Horizontal line
    doc.moveTo(50, 120).lineTo(545, 120).stroke('#185FA5');

    // --- EMPFAENGER ---
    let y = 140;
    if (rechnungData.mandant) {
      doc.fontSize(10).font('Helvetica')
         .text(rechnungData.mandant.name, 50, y)
         .text(rechnungData.mandant.strasse || '', 50, y + 14)
         .text(`${rechnungData.mandant.plz || ''} ${rechnungData.mandant.ort || ''}`, 50, y + 28);
    }

    // --- VERFAHREN INFO ---
    y = 210;
    doc.fontSize(10).font('Helvetica-Bold').text('Verfahren:', 50, y);
    doc.font('Helvetica')
       .text(`Az.: ${rechnungData.az_intern}`, 130, y)
       .text(rechnungData.beschreibung || '', 130, y + 14);
    doc.font('Helvetica-Bold').text('Streitwert:', 50, y + 32);
    doc.font('Helvetica').text(formatCurrency(rechnungData.streitwert), 130, y + 32);

    // --- POSITIONEN TABELLE ---
    y = 280;
    // Table header
    const colX = { vv: 50, bez: 110, satz: 330, gw: 390, betrag: 470 };
    doc.rect(50, y, 495, 20).fill('#E6F1FB');
    doc.fillColor('#185FA5').fontSize(9).font('Helvetica-Bold')
       .text('VV-Nr.', colX.vv, y + 5)
       .text('Bezeichnung', colX.bez, y + 5)
       .text('Satz', colX.satz, y + 5)
       .text('Geb.wert', colX.gw, y + 5)
       .text('Betrag', colX.betrag, y + 5, { align: 'right', width: 75 });

    y += 25;
    doc.fillColor('#333');

    // Position rows
    if (rechnungData.positionen) {
      for (const pos of rechnungData.positionen) {
        if (y > 700) { doc.addPage(); y = 50; }

        const isAnrechnung = pos.ist_anrechnung || pos.anrechnung > 0;
        doc.fillColor(isAnrechnung ? '#A32D2D' : '#333');

        doc.fontSize(9).font('Helvetica')
           .text(pos.vv_nr || '', colX.vv, y)
           .text(pos.bezeichnung || '', colX.bez, y, { width: 210 })
           .text(pos.satz ? pos.satz.toFixed(1) : '', colX.satz, y)
           .text(pos.gebuehrenwert ? formatCurrency(pos.gebuehrenwert) : '', colX.gw, y)
           .text(formatCurrency(pos.betrag_netto), colX.betrag, y, { align: 'right', width: 75 });

        y += 18;
        doc.fillColor('#333');
      }
    }

    // Auslagen
    if (rechnungData.auslagen && rechnungData.auslagen.length > 0) {
      y += 5;
      doc.moveTo(50, y).lineTo(545, y).stroke('#ddd');
      y += 8;
      doc.fontSize(9).font('Helvetica-Bold').text('Auslagen', 50, y);
      y += 15;
      for (const a of rechnungData.auslagen) {
        doc.font('Helvetica')
           .text(a.vv_nr || '', colX.vv, y)
           .text(a.bezeichnung, colX.bez, y)
           .text(formatCurrency(a.betrag), colX.betrag, y, { align: 'right', width: 75 });
        y += 18;
      }
    }

    // --- SUMMENBLOCK ---
    y += 10;
    doc.moveTo(350, y).lineTo(545, y).stroke('#185FA5');
    y += 8;

    const sumX = 350;
    const sumVX = 470;
    doc.fontSize(10).font('Helvetica')
       .text('Netto:', sumX, y)
       .text(formatCurrency(rechnungData.betrag_netto), sumVX, y, { align: 'right', width: 75 });
    y += 18;
    doc.text(`19% USt:`, sumX, y)
       .text(formatCurrency(rechnungData.ust_betrag), sumVX, y, { align: 'right', width: 75 });
    y += 18;
    doc.moveTo(350, y).lineTo(545, y).stroke('#185FA5');
    y += 8;
    doc.font('Helvetica-Bold')
       .text('Brutto:', sumX, y)
       .text(formatCurrency(rechnungData.betrag_brutto), sumVX, y, { align: 'right', width: 75 });

    // --- FOOTER ---
    y = 720;
    if (rechnungData.faellig_am) {
      doc.fontSize(9).font('Helvetica')
         .text(`Zahlbar bis: ${formatDate(rechnungData.faellig_am)}`, 50, y);
    }

    y = 750;
    doc.moveTo(50, y).lineTo(545, y).stroke('#ddd');
    y += 8;
    doc.fontSize(8).font('Helvetica').fillColor('#999')
       .text('Bankverbindung: Deutsche Bank AG · IBAN: DE89 3704 0044 0532 0130 00 · BIC: COBADEFFXXX', 50, y)
       .text('USt-IdNr.: DE 123 456 789 · Steuernummer: 143/123/12345 · Amtsgericht Muenchen', 50, y + 12);

    doc.end();

    stream.on('finish', () => resolve(filePath));
    stream.on('error', reject);
  });
}

function formatCurrency(value) {
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(value || 0);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

module.exports = { generateInvoicePDF };
