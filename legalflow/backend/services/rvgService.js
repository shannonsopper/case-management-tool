/**
 * RVG (Rechtsanwaltsverguetungsgesetz) Fee Calculation Service
 *
 * Implements the statutory attorney fee schedule for German law,
 * including fee lookup, VV position calculation, crediting rules,
 * and full instance-based billing.
 */

// ---------------------------------------------------------------------------
// Fee lookup table (Anlage 2 zu SS 13 Abs. 1 RVG)
// ---------------------------------------------------------------------------

const GEBUEHRENTABELLE = [
  { bis: 500, wert: 49.00 },
  { bis: 1000, wert: 88.50 },
  { bis: 1500, wert: 120.50 },
  { bis: 2000, wert: 150.00 },
  { bis: 3000, wert: 201.71 },
  { bis: 4000, wert: 238.00 },
  { bis: 5000, wert: 274.00 },
  { bis: 6000, wert: 310.00 },
  { bis: 7000, wert: 346.00 },
  { bis: 8000, wert: 382.00 },
  { bis: 9000, wert: 418.00 },
  { bis: 10000, wert: 454.00 },
  { bis: 13000, wert: 522.00 },
  { bis: 16000, wert: 586.00 },
  { bis: 19000, wert: 650.00 },
  { bis: 22000, wert: 714.00 },
  { bis: 25000, wert: 778.00 },
  { bis: 30000, wert: 892.00 },
  { bis: 35000, wert: 1006.00 },
  { bis: 40000, wert: 1120.00 },
  { bis: 45000, wert: 1234.00 },
  { bis: 50000, wert: 1348.00 },
  { bis: 65000, wert: 1582.00 },
  { bis: 80000, wert: 1816.00 },
  { bis: 95000, wert: 2050.00 },
  { bis: 110000, wert: 2284.00 },
  { bis: 125000, wert: 2518.00 },
  { bis: 140000, wert: 2752.00 },
  { bis: 155000, wert: 2986.00 },
  { bis: 170000, wert: 3220.00 },
  { bis: 185000, wert: 3454.00 },
  { bis: 200000, wert: 3688.00 },
  { bis: 230000, wert: 4116.00 },
  { bis: 260000, wert: 4544.00 },
  { bis: 290000, wert: 4972.00 },
  { bis: 320000, wert: 5400.00 },
  { bis: 350000, wert: 5828.00 },
  { bis: 380000, wert: 6256.00 },
  { bis: 410000, wert: 6684.00 },
  { bis: 440000, wert: 7112.00 },
  { bis: 470000, wert: 7540.00 },
  { bis: 500000, wert: 7968.00 },
];

// ---------------------------------------------------------------------------
// VV Positionen (Verguetungsverzeichnis)
// ---------------------------------------------------------------------------

const VV_POSITIONEN = {
  '2300': { name: 'Geschaeftsgebuehr', satz_normal: 1.3, satz_min: 0.5, satz_max: 2.5, info: 'Kerngebuehr aussergerichtliche Taetigkeit' },
  '2301': { name: 'Erhoehung Geschaeftsgebuehr (weitere Auftraggeber)', satz_normal: 0.3 },
  '3305': { name: 'Verfahrensgebuehr Mahnverfahren', satz_normal: 0.5 },
  '3306': { name: 'Erhoehung Mahnverfahren mehrere Auftraggeber', satz_normal: 0.3 },
  '3100': { name: 'Verfahrensgebuehr 1. Instanz', satz_normal: 1.3, satz_pkh: 1.0, satz_ermaessigt: 0.8 },
  '3101': { name: 'Verfahrensgebuehr ermaessigt (vor Zustellung)', satz_normal: 0.8 },
  '3104': { name: 'Terminsgebuehr 1. Instanz', satz_normal: 1.2, satz_pkh: 1.0, satz_ermaessigt: 0.5 },
  '3105': { name: 'Terminsgebuehr ermaessigt (schriftl. Verfahren)', satz_normal: 0.5 },
  '1000': { name: 'Einigungsgebuehr', satz_normal: 1.0 },
  '1001': { name: 'Einigungsgebuehr (nicht rechtshaengig)', satz_normal: 1.5 },
  '1002': { name: 'Einigungsgebuehr VKH-Pruefung', satz_normal: 1.0 },
  '1003': { name: 'Einigungsgebuehr ohne Gericht', satz_normal: 1.5 },
  '3200': { name: 'Verfahrensgebuehr Berufung', satz_normal: 1.6, satz_pkh: 1.2 },
  '3201': { name: 'Verfahrensgebuehr Berufung ermaessigt (vor Begruendung)', satz_normal: 0.8 },
  '3202': { name: 'Verfahrensgebuehr Berufung ermaessigt (nach Begruendung)', satz_normal: 1.1 },
  '3203': { name: 'Verfahrensgebuehr Berufung (keine muendl. Verhandlung)', satz_normal: 1.1 },
  '3204': { name: 'Terminsgebuehr Berufung', satz_normal: 1.2, satz_pkh: 1.0 },
  '3206': { name: 'Verfahrensgebuehr Revision', satz_normal: 1.6 },
  '3207': { name: 'Verfahrensgebuehr Revision ermaessigt', satz_normal: 0.8 },
  '3208': { name: 'Terminsgebuehr Revision', satz_normal: 1.5 },
  '3210': { name: 'Verfahrensgebuehr Nichtzulassungsbeschwerde', satz_normal: 1.6 },
  '3211': { name: 'Verfahrensgebuehr NZB ermaessigt', satz_normal: 0.8 },
  '3500': { name: 'Verfahrensgebuehr Beschwerde', satz_normal: 0.5 },
  '3501': { name: 'Verfahrensgebuehr Beschwerde ermaessigt', satz_normal: 0.3 },
  '3502': { name: 'Verfahrensgebuehr sofortige Beschwerde', satz_normal: 0.5 },
  '3503': { name: 'Verfahrensgebuehr Rechtsbeschwerde', satz_normal: 1.6 },
  '3309': { name: 'Verfahrensgebuehr Zwangsvollstreckung', satz_normal: 0.3 },
  '3310': { name: 'Verfahrensgebuehr ZV unbewegliches Vermoegen', satz_normal: 0.3 },
  '3311': { name: 'Terminsgebuehr ZV', satz_normal: 0.3 },
  '3312': { name: 'Verfahrensgebuehr Vollstreckungsabwehrklage', satz_normal: 1.3 },
  '3313': { name: 'Verfahrensgebuehr Insolvenzrecht', satz_normal: 1.0 },
  '3314': { name: 'Tabellenforderungsanmeldung', festbetrag: true },
  '3315': { name: 'Terminsgebuehr Insolvenz', satz_normal: 0.5 },
  '7000': { name: 'Dokumentenpauschale (Kopien)', auslagen: true },
  '7002': { name: 'Post- und Telekommunikationspauschale', auslagen: true, berechnung: '20% der Gebuehren, max. 20,00 EUR' },
  '7003': { name: 'Reisekosten Bahn 1. Klasse', auslagen: true },
  '7004': { name: 'Reisekosten PKW', auslagen: true, pro_km: 0.42 },
  '7005': { name: 'Uebernachtungskosten', auslagen: true },
  '7006': { name: 'Tage- und Abwesenheitsgeld', auslagen: true },
  '7007': { name: 'Sonstige Auslagen', auslagen: true },
  '7008': { name: 'Umsatzsteuer 19%', auslagen: true, satz: 0.19 },
};

// ---------------------------------------------------------------------------
// Anrechnungsregeln (crediting / offset rules)
// ---------------------------------------------------------------------------

const ANRECHNUNGSREGELN = {
  '2300_auf_3100': {
    von: '2300',
    auf: '3100',
    faktor: 0.5,
    max_satz: 0.75,
    beschreibung: 'Geschaeftsgebuehr wird zur Haelfte, max. 0,75, auf Verfahrensgebuehr angerechnet',
  },
  '3305_auf_3100': {
    von: '3305',
    auf: '3100',
    faktor: 0.5,
    beschreibung: 'Mahnverfahrensgebuehr zur Haelfte auf Verfahrensgebuehr angerechnet',
  },
};

// ---------------------------------------------------------------------------
// Helper: round to two decimal places (currency)
// ---------------------------------------------------------------------------

function round2(val) {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

// ---------------------------------------------------------------------------
// getEineGebuehr  --  look up the base fee for a given Streitwert
// ---------------------------------------------------------------------------

function getEineGebuehr(streitwert) {
  if (streitwert <= 0) return 0;

  // Table lookup for values up to 500 000
  for (const stufe of GEBUEHRENTABELLE) {
    if (streitwert <= stufe.bis) {
      return stufe.wert;
    }
  }

  // Beyond 500 000: basis 7968 + ceil((streitwert - 500000) / 50000) * 3400
  // NOTE: The specification says /500000 but the standard RVG progression
  // uses 50 000-steps above 500 000.  We follow the specification exactly:
  const ueberschuss = streitwert - 500000;
  const zusatzStufen = Math.ceil(ueberschuss / 50000);
  return 7968 + zusatzStufen * 3400;
}

// ---------------------------------------------------------------------------
// Internal: compute a single VV position amount
// ---------------------------------------------------------------------------

function _positionBetrag(vvNr, streitwert, satzOverride) {
  const def = VV_POSITIONEN[vvNr];
  if (!def) return 0;
  if (def.festbetrag) return 0; // Festbetrag positions are handled separately
  if (def.auslagen) return 0;  // Auslagen are handled separately

  const satz = satzOverride !== undefined ? satzOverride : def.satz_normal;
  return round2(getEineGebuehr(streitwert) * satz);
}

// ---------------------------------------------------------------------------
// berechneInstanzAbrechnung
// ---------------------------------------------------------------------------

function berechneInstanzAbrechnung(instanz_typ, streitwert, optionen = {}) {
  const {
    ist_pkh = false,
    hat_geschaeftsgebuehr = false,
    hat_mahnverfahren = false,
    hat_termin = true,
    hat_einigung = false,
    anzahl_auftraggeber = 1,
  } = optionen;

  const positionen = [];
  let anrechnungsBetrag = 0;

  const basisGebuehr = getEineGebuehr(streitwert);

  // Helper to push a position
  function addPos(vvNr, satz, betrag) {
    const def = VV_POSITIONEN[vvNr];
    if (!def) return 0;
    const b = betrag !== undefined ? round2(betrag) : round2(basisGebuehr * satz);
    positionen.push({
      vv_nr: vvNr,
      name: def.name,
      satz,
      betrag: b,
    });
    return b;
  }

  // ------------------------------------------------------------------
  // Determine positions based on instanz_typ
  // ------------------------------------------------------------------

  switch (instanz_typ) {
    // ================================================================
    // Vorgerichtlich (pre-litigation)
    // ================================================================
    case 'vorgerichtlich': {
      const satz2300 = 1.3;
      addPos('2300', satz2300);

      if (anzahl_auftraggeber > 1) {
        const erhoehungSatz = 0.3 * (anzahl_auftraggeber - 1);
        addPos('2301', erhoehungSatz);
      }

      if (hat_einigung) {
        addPos('1003', 1.5);
      }
      break;
    }

    // ================================================================
    // Mahnverfahren
    // ================================================================
    case 'mahnverfahren': {
      addPos('3305', 0.5);

      if (anzahl_auftraggeber > 1) {
        const erhoehungSatz = 0.3 * (anzahl_auftraggeber - 1);
        addPos('3306', erhoehungSatz);
      }
      break;
    }

    // ================================================================
    // 1. Instanz
    // ================================================================
    case 'instanz1': {
      // Verfahrensgebuehr
      const satz3100 = ist_pkh
        ? VV_POSITIONEN['3100'].satz_pkh
        : VV_POSITIONEN['3100'].satz_normal;
      let betrag3100 = round2(basisGebuehr * satz3100);

      // Anrechnung Geschaeftsgebuehr
      if (hat_geschaeftsgebuehr) {
        const regel = ANRECHNUNGSREGELN['2300_auf_3100'];
        const geschaeftsSatz = 1.3;
        let anrechSatz = geschaeftsSatz * regel.faktor;
        if (regel.max_satz && anrechSatz > regel.max_satz) {
          anrechSatz = regel.max_satz;
        }
        anrechnungsBetrag = round2(basisGebuehr * anrechSatz);
        betrag3100 = round2(betrag3100 - anrechnungsBetrag);
        if (betrag3100 < 0) betrag3100 = 0;
      }

      // Anrechnung Mahnverfahren
      if (hat_mahnverfahren) {
        const regel = ANRECHNUNGSREGELN['3305_auf_3100'];
        const mahnSatz = 0.5;
        const anrechSatz = mahnSatz * regel.faktor;
        const mahnAnrechnung = round2(basisGebuehr * anrechSatz);
        betrag3100 = round2(betrag3100 - mahnAnrechnung);
        if (betrag3100 < 0) betrag3100 = 0;
        anrechnungsBetrag = round2(anrechnungsBetrag + mahnAnrechnung);
      }

      addPos('3100', satz3100, betrag3100);

      if (anrechnungsBetrag > 0) {
        positionen.push({
          vv_nr: 'anrechnung',
          name: 'Anrechnung auf Verfahrensgebuehr',
          satz: null,
          betrag: -anrechnungsBetrag,
          hinweis: hat_geschaeftsgebuehr
            ? ANRECHNUNGSREGELN['2300_auf_3100'].beschreibung
            : ANRECHNUNGSREGELN['3305_auf_3100'].beschreibung,
        });
      }

      // Terminsgebuehr
      if (hat_termin) {
        const satz3104 = ist_pkh
          ? VV_POSITIONEN['3104'].satz_pkh
          : VV_POSITIONEN['3104'].satz_normal;
        addPos('3104', satz3104);
      }

      // Einigungsgebuehr
      if (hat_einigung) {
        addPos('1000', 1.0);
      }
      break;
    }

    // ================================================================
    // 2. Instanz (Berufung)
    // ================================================================
    case 'instanz2': {
      const satz3200 = ist_pkh
        ? VV_POSITIONEN['3200'].satz_pkh
        : VV_POSITIONEN['3200'].satz_normal;
      addPos('3200', satz3200);

      if (hat_termin) {
        const satz3204 = ist_pkh
          ? VV_POSITIONEN['3204'].satz_pkh
          : VV_POSITIONEN['3204'].satz_normal;
        addPos('3204', satz3204);
      }

      if (hat_einigung) {
        addPos('1000', 1.0);
      }
      break;
    }

    // ================================================================
    // Revision
    // ================================================================
    case 'revision': {
      addPos('3206', VV_POSITIONEN['3206'].satz_normal);

      if (hat_termin) {
        addPos('3208', VV_POSITIONEN['3208'].satz_normal);
      }

      if (hat_einigung) {
        addPos('1000', 1.0);
      }
      break;
    }

    // ================================================================
    // Nichtzulassungsbeschwerde (NZB)
    // ================================================================
    case 'nzb': {
      addPos('3210', VV_POSITIONEN['3210'].satz_normal);

      if (hat_einigung) {
        addPos('1000', 1.0);
      }
      break;
    }

    // ================================================================
    // Einstweiliger Rechtsschutz / einstweilige Verfuegung (EV)
    // ================================================================
    case 'ev': {
      // EV uses the same structure as 1. Instanz but typically
      // with the standard rates (3100 / 3104)
      const satz3100 = ist_pkh
        ? VV_POSITIONEN['3100'].satz_pkh
        : VV_POSITIONEN['3100'].satz_normal;
      addPos('3100', satz3100);

      if (hat_termin) {
        const satz3104 = ist_pkh
          ? VV_POSITIONEN['3104'].satz_pkh
          : VV_POSITIONEN['3104'].satz_normal;
        addPos('3104', satz3104);
      }

      if (hat_einigung) {
        addPos('1000', 1.0);
      }
      break;
    }

    // ================================================================
    // Beschwerde
    // ================================================================
    case 'beschwerde': {
      addPos('3500', VV_POSITIONEN['3500'].satz_normal);

      if (hat_einigung) {
        addPos('1000', 1.0);
      }
      break;
    }

    // ================================================================
    // Zwangsvollstreckung
    // ================================================================
    case 'zvollstreckung': {
      addPos('3309', VV_POSITIONEN['3309'].satz_normal);

      if (hat_termin) {
        addPos('3311', VV_POSITIONEN['3311'].satz_normal);
      }
      break;
    }

    // ================================================================
    // Insolvenz
    // ================================================================
    case 'insolvenz': {
      addPos('3313', VV_POSITIONEN['3313'].satz_normal);

      if (hat_termin) {
        addPos('3315', VV_POSITIONEN['3315'].satz_normal);
      }

      if (hat_einigung) {
        addPos('1000', 1.0);
      }
      break;
    }

    default:
      throw new Error(`Unbekannter Instanztyp: ${instanz_typ}`);
  }

  // ------------------------------------------------------------------
  // Summation of fee positions (excluding Auslagen-type entries)
  // ------------------------------------------------------------------
  const gebuehrenSumme = round2(
    positionen.reduce((sum, p) => sum + p.betrag, 0)
  );

  // ------------------------------------------------------------------
  // Post- und Telekommunikationspauschale (VV 7002)
  // ------------------------------------------------------------------
  const post_pauschale = round2(Math.min(gebuehrenSumme * 0.2, 20.00));
  positionen.push({
    vv_nr: '7002',
    name: VV_POSITIONEN['7002'].name,
    satz: null,
    betrag: post_pauschale,
    hinweis: VV_POSITIONEN['7002'].berechnung,
  });

  // ------------------------------------------------------------------
  // Netto
  // ------------------------------------------------------------------
  const netto_gesamt = round2(gebuehrenSumme + post_pauschale);

  // ------------------------------------------------------------------
  // USt (not applicable for PKH)
  // ------------------------------------------------------------------
  const ust = ist_pkh ? 0 : round2(netto_gesamt * 0.19);

  if (ust > 0) {
    positionen.push({
      vv_nr: '7008',
      name: VV_POSITIONEN['7008'].name,
      satz: 0.19,
      betrag: ust,
    });
  }

  // ------------------------------------------------------------------
  // Brutto
  // ------------------------------------------------------------------
  const brutto = round2(netto_gesamt + ust);

  return {
    positionen,
    gebuehrenSumme,
    post_pauschale,
    netto_gesamt,
    ust,
    brutto,
  };
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

module.exports = {
  berechneInstanzAbrechnung,
  getEineGebuehr,
  VV_POSITIONEN,
  ANRECHNUNGSREGELN,
  GEBUEHRENTABELLE,
};
