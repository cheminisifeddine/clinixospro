/* ClinixOS Gynéco — Moteur Clinique Obstétrical, Hadlock EPF & 5 Cas Algériens
 * Miroir mathématique exact de src/shared/gyneco.ts (100 % autonome hors-ligne)
 */
(function (root) {
  'use strict';

  var MS_PER_DAY = 86400000;

  function parseIsoUtc(iso) {
    if (!iso || typeof iso !== 'string') return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
    if (!m) return null;
    var y = Number(m[1]);
    var mo = Number(m[2]);
    var d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var ts = Date.UTC(y, mo - 1, d);
    var check = new Date(ts);
    if (
      check.getUTCFullYear() !== y ||
      check.getUTCMonth() !== mo - 1 ||
      check.getUTCDate() !== d
    ) {
      return null;
    }
    return ts;
  }

  function formatIsoUtc(ts) {
    var dt = new Date(ts);
    var y = dt.getUTCFullYear();
    var m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    var d = String(dt.getUTCDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function formatDateFr(iso) {
    var ts = parseIsoUtc(iso);
    if (ts === null) return iso || '—';
    var dt = new Date(ts);
    var d = String(dt.getUTCDate()).padStart(2, '0');
    var m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    var y = dt.getUTCFullYear();
    return d + '/' + m + '/' + y;
  }

  function addDaysUtc(iso, days) {
    var ts = parseIsoUtc(iso);
    if (ts === null) return iso;
    return formatIsoUtc(ts + Math.round(days) * MS_PER_DAY);
  }

  /**
   * Miroir exact de calculatePregnancyTerms dans src/shared/gyneco.ts
   */
  function calculatePregnancyTerms(input) {
    if (!input) return null;
    var dpaWeeks = Number(input.dpaWeeks) === 41 ? 41 : 40;
    var todayStr =
      input.today && parseIsoUtc(input.today) !== null
        ? input.today.trim()
        : formatIsoUtc(Date.now());
    var todayTs = parseIsoUtc(todayStr);
    if (todayTs === null) return null;

    var ddrTs = null;
    var ddgTs = null;

    if (input.ddr && String(input.ddr).trim()) {
      ddrTs = parseIsoUtc(String(input.ddr));
      if (ddrTs === null) return null;
      ddgTs = ddrTs + 14 * MS_PER_DAY;
    } else if (input.ddg && String(input.ddg).trim()) {
      ddgTs = parseIsoUtc(String(input.ddg));
      if (ddgTs === null) return null;
      ddrTs = ddgTs - 14 * MS_PER_DAY;
    } else {
      return null;
    }

    var totalDays = Math.max(0, Math.round((todayTs - ddrTs) / MS_PER_DAY));
    var sa = Math.floor(totalDays / 7);
    var jours = totalDays % 7;
    var dpaTs = ddrTs + dpaWeeks * 7 * MS_PER_DAY;

    var trimestre = 'T1';
    if (sa >= 28) {
      trimestre = 'T3';
    } else if (sa >= 15) {
      trimestre = 'T2';
    }

    return {
      ddr: formatIsoUtc(ddrTs),
      ddg: formatIsoUtc(ddgTs),
      dpa: formatIsoUtc(dpaTs),
      dpaWeeks: dpaWeeks,
      totalDays: totalDays,
      sa: sa,
      jours: jours,
      termeLabel: sa + ' SA + ' + jours + ' j',
      trimestre: trimestre,
    };
  }

  function formatObstetricFormula(g, p, a, c) {
    var gg = Math.max(0, Number(g) || 0);
    var pp = Math.max(0, Number(p) || 0);
    var aa = Math.max(0, Number(a) || 0);
    var cc = Math.max(0, Number(c) || 0);
    return 'G' + gg + ' P' + pp + ' A' + aa + ' C' + cc;
  }

  /**
   * Miroir exact de isRhesusNegatif dans src/shared/gyneco.ts
   */
  function isRhesusNegatif(groupeSanguin) {
    if (!groupeSanguin) return false;
    var norm = String(groupeSanguin).trim().toUpperCase().replace(/\s+/g, '');
    return (
      norm === 'A-' ||
      norm === 'B-' ||
      norm === 'AB-' ||
      norm === 'O-' ||
      norm.endsWith('NEG') ||
      norm.endsWith('NEGATIF') ||
      norm.endsWith('NÉGATIF')
    );
  }

  /**
   * Miroir exact de isHypertensionAlert dans src/shared/gyneco.ts
   */
  function isHypertensionAlert(taSys, taDia) {
    var sys = typeof taSys === 'number' && isFinite(taSys) ? taSys : 0;
    var dia = typeof taDia === 'number' && isFinite(taDia) ? taDia : 0;
    return sys >= 140 || dia >= 90;
  }

  /**
   * Miroir exact de calculateHadlockEpfGrams dans src/shared/gyneco.ts
   */
  function calculateHadlockEpfGrams(bio) {
    if (!bio) return null;
    function valid(v) {
      return typeof v === 'number' && isFinite(v) && v > 5 && v < 600;
    }

    var paMm = Number(bio.paMm);
    var lfMm = Number(bio.lfMm);
    var bipMm = bio.bipMm === '' || bio.bipMm == null ? NaN : Number(bio.bipMm);
    var pcMm = bio.pcMm === '' || bio.pcMm == null ? NaN : Number(bio.pcMm);

    if (!valid(paMm) || !valid(lfMm)) {
      return null;
    }

    var ac = paMm / 10;
    var fl = lfMm / 10;
    var hasBpd = valid(bipMm);
    var hasHc = valid(pcMm);

    var log10Efw;
    if (hasBpd && hasHc) {
      var bpd = bipMm / 10;
      var hc = pcMm / 10;
      log10Efw =
        1.3596 -
        0.00386 * ac * fl +
        0.0064 * hc +
        0.00061 * bpd * ac +
        0.0424 * ac +
        0.174 * fl;
    } else if (hasBpd) {
      var bpdOnly = bipMm / 10;
      log10Efw =
        1.335 -
        0.0034 * ac * fl +
        0.0316 * bpdOnly +
        0.0457 * ac +
        0.1623 * fl;
    } else if (hasHc) {
      var hcOnly = pcMm / 10;
      log10Efw =
        1.326 -
        0.00326 * ac * fl +
        0.0107 * hcOnly +
        0.0438 * ac +
        0.158 * fl;
    } else {
      log10Efw = 1.304 + 0.05281 * ac + 0.1938 * fl - 0.004 * ac * fl;
    }

    var grams = Math.round(Math.pow(10, log10Efw));
    if (!isFinite(grams) || grams < 10 || grams > 8000) return null;
    return grams;
  }

  function formatOrdonnanceSerial(prefix, seqNumber, year) {
    var yr = year || 2026;
    var cleanPrefix = (prefix || 'N°').trim();
    var padded = String(Math.max(1, Math.floor(Number(seqNumber) || 1))).padStart(4, '0');
    return cleanPrefix + ' ' + padded + '/' + yr;
  }

  var BILAN_PRENATAL_ITEMS = [
    { key: 'groupage_rh', label: 'Groupage / Rhésus & RAI', hint: 'Obligatoire T1' },
    { key: 'fns_ferritine', label: 'FNS / Ferritine', hint: 'Dépistage anémie' },
    { key: 'glycemie_hgpo', label: 'Glycémie à jeun / HGPO 75g', hint: 'Diabète gestationnel' },
    { key: 'toxoplasmose', label: 'Toxoplasmose (IgG / IgM)', hint: 'Mensuel si IgG négative' },
    { key: 'rubeole', label: 'Rubéole (IgG / IgM)', hint: 'Immunité T1' },
    { key: 'serologies', label: 'HBsAg · HCV · HIV · TPHA-VDRL', hint: 'Sérologies standards' },
    { key: 'ecbu', label: 'ECBU / Chimie des urines', hint: 'Infection urinaire' },
  ];

  var DEFAULT_MORPHOLOGY_NORMAL = {
    crane: 'Contours réguliers, ligne médiane en place, ventricules latéraux normaux',
    coeur4Cavites: '4 cavités équilibrées, croisements des gros vaisseaux vus, rythme régulier',
    rachis: 'Continu sur toute sa hauteur en coupes longitudinale et transversale',
    estomac: 'Présent en position normale sous-diaphragmatique gauche',
    reins: 'Deux loges rénales individualisées sans dilatation pyélique',
    vessie: 'Présente en position pelvienne médiane',
    membres: 'Trois segments présents aux quatre membres, mouvements actifs',
  };

  var GYNECO_FAVORITE_PRESCRIPTIONS = [
    {
      id: 'folique',
      shortLabel: '+ Acide folique 5 mg',
      nom: 'ACIDE FOLIQUE 5 mg (Zanitra / Folacine)',
      posologie: '1 comprimé par jour le matin',
      duree: '3 mois',
    },
    {
      id: 'fer',
      shortLabel: '+ Fer (Tardyferon B9)',
      nom: 'FER + ACIDE FOLIQUE (Tardyferon B9 / Fumafer)',
      posologie: '1 comprimé par jour avant le déjeuner',
      duree: '2 mois',
    },
    {
      id: 'utrogestan',
      shortLabel: '+ Utrogestan 200 mg',
      nom: 'PROGESTÉRONE NATURELLE 200 mg (Utrogestan)',
      posologie: '1 capsule le soir au coucher (voie vaginale/orale)',
      duree: '15 jours',
    },
    {
      id: 'spasfon',
      shortLabel: '+ Spasfon 80 mg',
      nom: 'PHLOROGLUCINOL 80 mg (Spasfon)',
      posologie: '2 comprimés en cas de douleurs / contractions (max 6/j)',
      duree: 'Si besoin',
    },
    {
      id: 'gestarelle',
      shortLabel: '+ Gestarelle G',
      nom: 'COMPLEXE VITAMINES PRÉNATALES (Gestarelle G / Gynefam)',
      posologie: '1 capsule par jour au milieu du repas',
      duree: '1 mois',
    },
  ];

  var GYNECO_QUICK_ACTES = [
    { code: 'GYN-CONSULT', label: 'Consultation', defaultPriceDa: 2500 },
    { code: 'GYN-CONSULT-ECHO', label: 'Consultation + Écho', defaultPriceDa: 4000 },
    { code: 'GYN-ECHO-OBS', label: 'Écho Obstétricale (T1/T2/T3)', defaultPriceDa: 4500 },
    { code: 'GYN-ECHO-PELV', label: 'Écho Pelvienne', defaultPriceDa: 3500 },
    { code: 'GYN-FCV', label: 'Frottis (FCV)', defaultPriceDa: 3000 },
    { code: 'GYN-DIU', label: 'Pose / Retrait DIU', defaultPriceDa: 5000 },
  ];

  /**
   * Génère un cliché échographique vectoriel SVG médical 100 % hors-ligne (0 requête réseau)
   */
  function renderUltrasoundSvg(captionLeft, captionRight, measureLabel, variant) {
    var isDoppler = variant === 'heart';
    var ellipseSvg = isDoppler
      ? '<path d="M85 112 Q115 92 145 112 T205 112 T245 112" fill="none" stroke="#F43F5E" stroke-width="2.2"/>' +
        '<path d="M90 124 L98 92 L106 130 L116 118 L128 118 L136 88 L145 132 L154 118 L172 118 L180 90 L189 130 L198 118 L225 118" fill="none" stroke="#38BDF8" stroke-width="1.8"/>'
      : '<ellipse cx="160" cy="106" rx="54" ry="37" fill="rgba(226,232,240,0.09)" stroke="#CBD5E1" stroke-width="1.6" stroke-dasharray="5 3"/>' +
        '<ellipse cx="156" cy="105" rx="34" ry="21" fill="rgba(148,163,184,0.12)" stroke="#94A3B8" stroke-width="1"/>' +
        '<line x1="106" y1="106" x2="214" y2="106" stroke="#FACC15" stroke-width="1.3" stroke-dasharray="3 3"/>' +
        '<text x="101" y="110" fill="#FACC15" font-size="11" font-family="monospace">+</text>' +
        '<text x="212" y="110" fill="#FACC15" font-size="11" font-family="monospace">+</text>';

    return (
      '<svg viewBox="0 0 320 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cliché échographique ' +
      captionLeft +
      '" style="width:100%;height:auto;display:block;border-radius:8px;background:#090D16;">' +
      '<defs>' +
      '<radialGradient id="beam_' +
      variant +
      '" cx="50%" cy="10%" r="88%">' +
      '<stop offset="0%" stop-color="#334155" stop-opacity="0.55"/>' +
      '<stop offset="65%" stop-color="#1E293B" stop-opacity="0.32"/>' +
      '<stop offset="100%" stop-color="#090D16" stop-opacity="0.95"/>' +
      '</radialGradient>' +
      '</defs>' +
      '<rect width="320" height="190" fill="#090D16"/>' +
      '<path d="M128 20 L192 20 L286 168 Q160 186 34 168 Z" fill="url(#beam_' +
      variant +
      ')" stroke="#1E293B" stroke-width="1"/>' +
      '<g stroke="#334155" stroke-width="1">' +
      '<line x1="304" y1="34" x2="310" y2="34"/><line x1="304" y1="58" x2="310" y2="58"/>' +
      '<line x1="304" y1="82" x2="310" y2="82"/><line x1="304" y1="106" x2="310" y2="106"/>' +
      '<line x1="304" y1="130" x2="310" y2="130"/><line x1="304" y1="154" x2="310" y2="154"/>' +
      '</g>' +
      ellipseSvg +
      '<text x="12" y="18" fill="#E2E8F0" font-size="10" font-family="ui-monospace,monospace" font-weight="600">' +
      captionLeft +
      '</text>' +
      '<text x="308" y="18" text-anchor="end" fill="#94A3B8" font-size="9.5" font-family="ui-monospace,monospace">' +
      captionRight +
      '</text>' +
      '<rect x="10" y="162" width="175" height="20" rx="4" fill="rgba(15,23,42,0.85)"/>' +
      '<text x="16" y="176" fill="#FACC15" font-size="10.5" font-family="ui-monospace,monospace" font-weight="700">' +
      measureLabel +
      '</text>' +
      '</svg>'
    );
  }

  function createInitialPatients() {
    var todayIso = formatIsoUtc(Date.now());

    return [
      {
        id: 1,
        nom: 'Mme Amrani Meriem',
        age: 28,
        telephone: '0551 42 88 19',
        wilaya: 'Alger',
        groupeSanguin: 'O-',
        motifBadge: '22 SA + 3 j · Écho T2',
        defaultTab: 'grossesse',
        hasPregnancy: true,
        pregnancy: {
          ddr: addDaysUtc(todayIso, -(22 * 7 + 3)),
          dpaWeeks: 40,
          gestite: 2,
          parite: 1,
          avortements: 0,
          cesariennes: 0,
          bilan: {
            groupage_rh: 'a_surveiller',
            fns_ferritine: 'normal',
            glycemie_hgpo: 'normal',
            toxoplasmose: 'a_surveiller',
            rubeole: 'normal',
            serologies: 'normal',
            ecbu: 'normal',
          },
          visits: [
            {
              date: formatDateFr(addDaysUtc(todayIso, -44)),
              sa: '16 SA + 1 j',
              poidsKg: 63.5,
              taSys: 115,
              taDia: 72,
              huCm: 16,
              bcfBpm: 150,
              albuminurie: 'Négative',
              notes: 'RAI négatives · Supplémentation martiale débutée',
            },
            {
              date: formatDateFr(todayIso),
              sa: '22 SA + 3 j',
              poidsKg: 66.2,
              taSys: 118,
              taDia: 74,
              huCm: 21,
              bcfBpm: 146,
              albuminurie: 'Négative',
              notes: 'Écho T2 morphologique normale · Prévoir RAI + Anti-D 28 SA',
            },
          ],
        },
        echo: {
          templateType: 'T2',
          bipMm: 54,
          pcMm: 198,
          paMm: 176,
          lfMm: 39,
          lccMm: 60,
          clarteNucaleMm: 1.3,
          activiteCardiaqueBpm: 146,
          presentation: 'Céphalique',
          placenta: 'Antérieur haut inséré, grade I de Grannum',
          liquideAmniotique: 'Quantité normale (grande citerne 48 mm)',
          colUterinMm: 39,
          morphoNormal: true,
          showImagesGrid: true,
          voie: 'Sus-pubienne',
          uterusPosition: 'Gravide',
          uterusDimensionsMm: '—',
          endometreMm: null,
          ovaireDroit: 'Non visualisé (utérus gravide)',
          ovaireGauche: 'Non visualisé (utérus gravide)',
          culDeSacDouglas: 'Libre',
          conclusion:
            'Grossesse monofœtale évolutive de 22 SA + 3 j. Biométrie fœtale eutrophe au 52e percentile et examen morphologique T2 sans anomalie décelable ce jour. Patiente Rhésus négatif (O-) : contrôle RAI et prophylaxie Anti-D à programmer à 28 SA.',
        },
        gyneco: {
          contraceptionMode: 'Aucune (Grossesse en cours)',
          diuPoseDate: '—',
          diuRetraitDate: '—',
          fcvBethesda: 'Normal (NILM)',
          fcvLastDate: '12/05/2025',
          follicular: null,
        },
        ordonnance: [
          {
            nom: 'FER + ACIDE FOLIQUE (Tardyferon B9 / Fumafer)',
            posologie: '1 comprimé par jour avant le déjeuner',
            duree: '2 mois',
          },
          {
            nom: 'MAGNÉSIUM VITAMINE B6 (Magné B6)',
            posologie: '1 comprimé matin et soir',
            duree: '1 mois',
          },
        ],
        caisse: {
          acte: 'Écho Obstétricale (T1/T2/T3)',
          totalDa: 4500,
          payeDa: 4500,
        },
        privateNotes:
          'ATCD accouchement voie basse eutocique en 2023 (garçon 3 450 g, Rh+) avec injection Rophylac post-partum documentée. Bien vérifier RAI avant prophylaxie Anti-D 300 µg à 28 SA.',
      },
      {
        id: 2,
        nom: 'Mme Boudiaf Sara',
        age: 33,
        telephone: '0662 18 74 05',
        wilaya: 'Constantine',
        groupeSanguin: 'A+',
        motifBadge: '33 SA + 1 j · Écho T3 + HTA',
        defaultTab: 'grossesse',
        hasPregnancy: true,
        pregnancy: {
          ddr: addDaysUtc(todayIso, -(33 * 7 + 1)),
          dpaWeeks: 40,
          gestite: 3,
          parite: 2,
          avortements: 0,
          cesariennes: 1,
          bilan: {
            groupage_rh: 'normal',
            fns_ferritine: 'normal',
            glycemie_hgpo: 'normal',
            toxoplasmose: 'normal',
            rubeole: 'normal',
            serologies: 'normal',
            ecbu: 'a_surveiller',
          },
          visits: [
            {
              date: formatDateFr(addDaysUtc(todayIso, -28)),
              sa: '29 SA + 1 j',
              poidsKg: 75.8,
              taSys: 126,
              taDia: 80,
              huCm: 27,
              bcfBpm: 142,
              albuminurie: 'Négative',
              notes: 'Croissance régulière · Utérus cicatriciel souple',
            },
            {
              date: formatDateFr(todayIso),
              sa: '33 SA + 1 j',
              poidsKg: 78.4,
              taSys: 144,
              taDia: 92,
              huCm: 30,
              bcfBpm: 140,
              albuminurie: 'Traces (+)',
              notes: 'Alerte TA 144/92 mmHg · Repos + bilan pré-éclampsie + automesure',
            },
          ],
        },
        echo: {
          templateType: 'T3',
          bipMm: 83,
          pcMm: 302,
          paMm: 290,
          lfMm: 64,
          lccMm: 62,
          clarteNucaleMm: 1.2,
          activiteCardiaqueBpm: 140,
          presentation: 'Céphalique',
          placenta: 'Fundique postérieur grade II, à distance de la cicatrice',
          liquideAmniotique: 'Normal (index amniotique 13 cm)',
          colUterinMm: 34,
          morphoNormal: true,
          showImagesGrid: true,
          voie: 'Sus-pubienne',
          uterusPosition: 'Gravide cicatriciel',
          uterusDimensionsMm: '—',
          endometreMm: null,
          ovaireDroit: '—',
          ovaireGauche: '—',
          culDeSacDouglas: 'Libre',
          conclusion:
            'Grossesse monofœtale évolutive de 33 SA + 1 j en présentation céphalique. Croissance fœtale harmonieuse (Doppler ombilical normal, Manning 8/8). Surveillance tensionnelle rapprochée devant TA à 144/92 mmHg.',
        },
        gyneco: {
          contraceptionMode: 'Aucune (Grossesse T3)',
          diuPoseDate: '—',
          diuRetraitDate: '—',
          fcvBethesda: 'Normal (NILM)',
          fcvLastDate: '04/11/2024',
          follicular: null,
        },
        ordonnance: [
          {
            nom: 'PHLOROGLUCINOL 80 mg (Spasfon)',
            posologie: '2 comprimés en cas de contractions (max 6/j)',
            duree: '15 jours',
          },
          {
            nom: 'FER + ACIDE FOLIQUE (Tardyferon B9 / Fumafer)',
            posologie: '1 comprimé par jour avant le déjeuner',
            duree: '1 mois',
          },
        ],
        caisse: {
          acte: 'Consultation + Écho',
          totalDa: 4000,
          payeDa: 4000,
        },
        privateNotes:
          'ATCD césarienne segmentaire transversale en 2021 (présentation du siège). HTA gravidique modérée découverte ce jour à 144/92 mmHg : protéinurie des 24h, bilan vasculo-rénal et contrôle à 48h.',
      },
      {
        id: 3,
        nom: 'Mme Khelifi Nadia',
        age: 35,
        telephone: '0771 93 20 44',
        wilaya: 'Oran',
        groupeSanguin: 'B+',
        motifBadge: 'Écho Pelvienne · DIU & FCV',
        defaultTab: 'echo',
        hasPregnancy: false,
        pregnancy: {
          ddr: addDaysUtc(todayIso, -14),
          dpaWeeks: 40,
          gestite: 2,
          parite: 2,
          avortements: 0,
          cesariennes: 0,
          bilan: {
            groupage_rh: 'normal',
            fns_ferritine: 'normal',
            glycemie_hgpo: 'a_faire',
            toxoplasmose: 'a_faire',
            rubeole: 'normal',
            serologies: 'normal',
            ecbu: 'normal',
          },
          visits: [],
        },
        echo: {
          templateType: 'PELVIENNE',
          bipMm: null,
          pcMm: null,
          paMm: null,
          lfMm: null,
          lccMm: null,
          clarteNucaleMm: null,
          activiteCardiaqueBpm: null,
          presentation: 'Céphalique',
          placenta: '—',
          liquideAmniotique: '—',
          colUterinMm: null,
          morphoNormal: true,
          showImagesGrid: true,
          voie: 'Sus-pubienne + Endovaginale',
          uterusPosition: 'Antéversé, antéfléchi, contours réguliers',
          uterusDimensionsMm: '74 × 42 × 36 mm',
          endometreMm: 7.5,
          ovaireDroit: '31 × 19 mm, aspect multifolliculaire normal',
          ovaireGauche: '29 × 18 mm, sans image kystique suspecte',
          culDeSacDouglas: 'Libre, absence d’épanchement',
          conclusion:
            'Échographie pelvienne normale : utérus antéversé de dimensions normales (74 × 42 × 36 mm), endomètre à 7.5 mm et DIU au cuivre parfaitement en place au fond cavitaire (distance fond-DIU 14 mm). Frottis FCV Bethesda Normal (NILM).',
        },
        gyneco: {
          contraceptionMode: 'DIU Cuivre T380A (en place)',
          diuPoseDate: '14/05/2025',
          diuRetraitDate: '14/05/2030',
          fcvBethesda: 'Normal (NILM)',
          fcvLastDate: '18/02/2026',
          follicular: null,
        },
        ordonnance: [
          {
            nom: 'PHLOROGLUCINOL 80 mg (Spasfon)',
            posologie: '2 comprimés en cas de dysménorrhées',
            duree: 'Si besoin',
          },
        ],
        caisse: {
          acte: 'Écho Pelvienne + Suivi DIU / FCV',
          totalDa: 6500,
          payeDa: 5000,
        },
        privateNotes:
          'Contrôle annuel DIU Cuivre bien toléré, fils vus au spéculum à 2 cm. FCV Bethesda Normal (NILM), prochain dépistage dans 3 ans. Examen sénologique bilatéral normal.',
      },
      {
        id: 4,
        nom: 'Mme Mansouri Amel',
        age: 25,
        telephone: '0554 67 11 82',
        wilaya: 'Sétif',
        groupeSanguin: 'AB-',
        motifBadge: '12 SA + 4 j (T1) · Rh- AB-',
        defaultTab: 'grossesse',
        hasPregnancy: true,
        pregnancy: {
          ddr: addDaysUtc(todayIso, -(12 * 7 + 4)),
          dpaWeeks: 40,
          gestite: 1,
          parite: 0,
          avortements: 0,
          cesariennes: 0,
          bilan: {
            groupage_rh: 'a_surveiller',
            fns_ferritine: 'normal',
            glycemie_hgpo: 'normal',
            toxoplasmose: 'a_faire',
            rubeole: 'a_faire',
            serologies: 'a_faire',
            ecbu: 'normal',
          },
          visits: [
            {
              date: formatDateFr(todayIso),
              sa: '12 SA + 4 j',
              poidsKg: 57.0,
              taSys: 110,
              taDia: 68,
              huCm: 10,
              bcfBpm: 162,
              albuminurie: 'Négative',
              notes: 'Écho T1 datation · Bilan prénatal T1 & RAI prescrits',
            },
          ],
        },
        echo: {
          templateType: 'T1',
          bipMm: 21,
          pcMm: 78,
          paMm: 62,
          lfMm: 9,
          lccMm: 61,
          clarteNucaleMm: 1.3,
          activiteCardiaqueBpm: 162,
          presentation: 'Mobile',
          placenta: 'Trophoblaste postérieur couvrant non décollé',
          liquideAmniotique: 'Normal pour le terme',
          colUterinMm: 41,
          morphoNormal: true,
          showImagesGrid: true,
          voie: 'Sus-pubienne',
          uterusPosition: 'Gravide T1',
          uterusDimensionsMm: '—',
          endometreMm: null,
          ovaireDroit: 'Corps jaune gravidique 22 mm',
          ovaireGauche: 'Normal',
          culDeSacDouglas: 'Libre',
          conclusion:
            'Échographie du 1er trimestre : grossesse monofœtale évolutive de 12 SA + 4 j (LCC 61 mm, activité cardiaque 162 bpm, Clarté Nucale fine à 1.3 mm). Patiente Rhésus négatif (AB-) : RAI et bilan prénatal complet à contrôler.',
        },
        gyneco: {
          contraceptionMode: 'Aucune (Primigeste T1)',
          diuPoseDate: '—',
          diuRetraitDate: '—',
          fcvBethesda: 'Normal (NILM)',
          fcvLastDate: '09/01/2026',
          follicular: null,
        },
        ordonnance: [
          {
            nom: 'ACIDE FOLIQUE 5 mg (Zanitra / Folacine)',
            posologie: '1 comprimé par jour le matin',
            duree: '3 mois',
          },
          {
            nom: 'COMPLEXE VITAMINES PRÉNATALES (Gestarelle G / Gynefam)',
            posologie: '1 capsule par jour au milieu du repas',
            duree: '1 mois',
          },
        ],
        caisse: {
          acte: 'Écho Obstétricale (T1/T2/T3)',
          totalDa: 4500,
          payeDa: 4500,
        },
        privateNotes:
          'Primigeste 25 ans, groupe AB- (conjoint O+). Remise du certificat de déclaration de grossesse et prescription RAI + sérologies T1 (Toxoplasmose, Rubéole, HBsAg).',
      },
      {
        id: 5,
        nom: 'Mme Benali Yasmine',
        age: 29,
        telephone: '0661 30 59 77',
        wilaya: 'Blida',
        groupeSanguin: 'O+',
        motifBadge: 'Fertilité · Monitorage J13',
        defaultTab: 'echo',
        hasPregnancy: false,
        pregnancy: {
          ddr: addDaysUtc(todayIso, -12),
          dpaWeeks: 40,
          gestite: 0,
          parite: 0,
          avortements: 0,
          cesariennes: 0,
          bilan: {
            groupage_rh: 'normal',
            fns_ferritine: 'normal',
            glycemie_hgpo: 'normal',
            toxoplasmose: 'normal',
            rubeole: 'normal',
            serologies: 'normal',
            ecbu: 'normal',
          },
          visits: [],
        },
        echo: {
          templateType: 'PELVIENNE',
          bipMm: null,
          pcMm: null,
          paMm: null,
          lfMm: null,
          lccMm: null,
          clarteNucaleMm: null,
          activiteCardiaqueBpm: null,
          presentation: 'Céphalique',
          placenta: '—',
          liquideAmniotique: '—',
          colUterinMm: null,
          morphoNormal: true,
          showImagesGrid: true,
          voie: 'Endovaginale',
          uterusPosition: 'Antéversé médian régulier',
          uterusDimensionsMm: '70 × 39 × 34 mm',
          endometreMm: 9.4,
          ovaireDroit: 'Follicule dominant mature 19.5 mm',
          ovaireGauche: '3 petits follicules < 8 mm',
          culDeSacDouglas: 'Libre',
          conclusion:
            'Suivi folliculaire à J13 : endomètre optimal à 9.4 mm en triple ligne et follicule dominant pré-ovulatoire à l’ovaire droit de 19.5 mm (OG : 3 petits follicules < 8 mm). CAT : déclenchement de l’ovulation ce soir et soutien lutéal.',
        },
        gyneco: {
          contraceptionMode: 'Désir de grossesse (Monitorage J13)',
          diuPoseDate: '—',
          diuRetraitDate: '—',
          fcvBethesda: 'Normal (NILM)',
          fcvLastDate: '22/09/2025',
          follicular: {
            cycleDay: 'J13',
            endometre: '9.4 mm triple ligne',
            od: 'Follicule dominant 19.5 mm',
            og: '3 petits follicules < 8 mm',
            cat: 'Déclenchement Ovitrelle 250 µg ce soir 21h + Utrogestan 200 mg dès J16',
          },
        },
        ordonnance: [
          {
            nom: 'PROGESTÉRONE NATURELLE 200 mg (Utrogestan)',
            posologie: '1 capsule le soir au coucher à partir de J16',
            duree: '15 jours',
          },
          {
            nom: 'ACIDE FOLIQUE 5 mg (Zanitra / Folacine)',
            posologie: '1 comprimé par jour le matin',
            duree: '3 mois',
          },
        ],
        caisse: {
          acte: 'Consultation + Écho Monitorage Folliculaire',
          totalDa: 4000,
          payeDa: 4000,
        },
        privateNotes:
          'Infertilité primaire 18 mois, spermogramme conjoint normal. Cycle stimulé par Letrozole 2.5 mg (J3–J7). Belle réponse monofolliculaire OD 19.5 mm + endomètre 9.4 mm triple ligne.',
      },
    ];
  }

  root.CLINIX_GYNECO_CLINICAL = {
    parseIsoUtc: parseIsoUtc,
    formatIsoUtc: formatIsoUtc,
    formatDateFr: formatDateFr,
    addDaysUtc: addDaysUtc,
    calculatePregnancyTerms: calculatePregnancyTerms,
    formatObstetricFormula: formatObstetricFormula,
    isRhesusNegatif: isRhesusNegatif,
    isHypertensionAlert: isHypertensionAlert,
    calculateHadlockEpfGrams: calculateHadlockEpfGrams,
    formatOrdonnanceSerial: formatOrdonnanceSerial,
    BILAN_PRENATAL_ITEMS: BILAN_PRENATAL_ITEMS,
    DEFAULT_MORPHOLOGY_NORMAL: DEFAULT_MORPHOLOGY_NORMAL,
    GYNECO_FAVORITE_PRESCRIPTIONS: GYNECO_FAVORITE_PRESCRIPTIONS,
    GYNECO_QUICK_ACTES: GYNECO_QUICK_ACTES,
    renderUltrasoundSvg: renderUltrasoundSvg,
    createInitialPatients: createInitialPatients,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
