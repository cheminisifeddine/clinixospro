// ─── ClinixOS Derma & Laser (Offre Lancement 29 900 DA) — Réception Commandes Isolée ─────────
// Feuille Google Sheet séparée : "ClinixOS Derma & Laser — Commandes"
// Idempotence stricte :
//   1. Verrou LockService (20s)
//   2. Déduplication par `submission_id`
//   3. Déduplication téléphone algérien normalisé (`213...`) sur fenêtre glissante 72h

var SHEET_NAME = 'ClinixOS Derma & Laser — Commandes';
var DEDUPE_WINDOW_MS = 72 * 60 * 60 * 1000;
var HEADERS = [
  'Date', 'Nom', 'Téléphone', 'Téléphone Normalisé (213)', 'Téléphone 2',
  'Wilaya', 'Commune', 'Adresse', 'Spécialité',
  'Produit', 'Formule', 'Prix (DA)', 'Paiement', 'Transporteur',
  'Code promo', 'UTM / fbclid', 'Statut', 'Submission ID'
];

function normDzPhone(raw) {
  var d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.indexOf('00213') === 0) d = d.slice(2);
  else if (d.indexOf('0') === 0 && d.length === 10) d = '213' + d.slice(1);
  else if (/^[5-7]\d{8}$/.test(d)) d = '213' + d;
  return /^213[5-7]\d{8}$/.test(d) ? d : d;
}

function getSheet() {
  var it = DriveApp.getFilesByName(SHEET_NAME);
  var ss = it.hasNext() ? SpreadsheetApp.open(it.next()) : SpreadsheetApp.create(SHEET_NAME);
  var sh = ss.getSheets()[0];
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
  }
  return sh;
}

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var p = (e && e.parameter) || {};
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = getSheet();
    var sid = String(p.submission_id || '').trim();
    var normPhone = normDzPhone(p.phone || '');
    var nowMs = Date.now();
    var last = sh.getLastRow();

    if (last > 1) {
      var rows = sh.getRange(2, 1, last - 1, 18).getValues();
      for (var i = rows.length - 1; i >= 0; i--) {
        var rowDate = rows[i][0] instanceof Date ? rows[i][0].getTime() : 0;
        var rowNormPhone = String(rows[i][3] || '').replace(/^'/, '');
        var rowSid = String(rows[i][17] || '');
        if (sid && rowSid === sid) {
          return json({ result: 'success', deduped: true, reason: 'submission_id' });
        }
        if (normPhone && rowNormPhone === normPhone && rowDate > 0 && (nowMs - rowDate) <= DEDUPE_WINDOW_MS) {
          return json({ result: 'success', deduped: true, reason: 'phone_72h' });
        }
      }
    }

    sh.appendRow([
      new Date(),
      p.name || '',
      p.phone ? "'" + p.phone : '',
      normPhone ? "'" + normPhone : '',
      p.phone2 ? "'" + p.phone2 : '',
      p.wilaya || '',
      p.city || '',
      p.address || '',
      p.specialty || 'Derma — Dermatologie & Laser Médical',
      'ClinixOS Derma & Laser v3.6.0',
      'Licence à vie — 3 PC LAN inclus (Offre Lancement 10 premiers cabinets)',
      '29900',
      p.payment || 'Paiement à la livraison (COD)',
      p.carrier || '48h Express (58 wilayas)',
      p.promo_code || '',
      p.tracking || '',
      'Nouveau',
      sid
    ]);
    return json({ result: 'success', deduped: false });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return json({ result: 'success', service: 'clinixos-derma-orders', price_da: 29900 });
}
