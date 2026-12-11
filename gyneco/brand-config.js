/* ClinixOS Gynéco — Configuration centrale Web (Landing Page & Démo Interactive)
 * Miroir exact 1:1 de src/config/brand.ts
 */
(function (root) {
  'use strict';

  var PRODUCT_NAME = 'ClinixOS Gynéco';
  var PRODUCT_EDITION = 'Gynécologie-Obstétrique';
  var PRODUCT_VERSION = '3.6.0';

  var SUPPORT_PHONE = '0558 495 780';
  var SUPPORT_PHONE_INTL = '+213 558 495 780';
  var SUPPORT_PHONE_E164 = '+213558495780';
  var SUPPORT_WHATSAPP_DIGITS = '213558495780';
  var WHATSAPP_URL = 'https://wa.me/213558495780';

  var PRICE_DA = 24900;
  var PRICE_OLD_DA = 45000;
  var CURRENCY_LABEL = 'DA';

  var SEATS_COUNT = 2;
  var SEATS_LABEL = '1 Poste Médecin + 1 Poste Secrétaire';
  var LICENSE_POLICY_LABEL =
    'Licence à vie 2 PC (1 Poste Médecin + 1 Poste Secrétaire en réseau local, 0 DA/mois)';
  var SHIPPING_LABEL =
    'Livraison Clé USB 48h Express (Paiement à la livraison)';
  var GUARANTEE_LABEL =
    'Garantie Satisfait ou Remboursé 15 jours (remboursement rapide via BaridiMob / CCP)';

  var ORDER_ENDPOINT =
    'https://script.google.com/macros/s/AKfycbzvjQ9Yjm-oIrKqz1Ii1-XiCvNATamySYDrSEk1Pc0XEcdCBSXVmcVzgD-YoykESeS35w/exec';

  function formatPriceDA(amount) {
    var num = typeof amount === 'number' && isFinite(amount) ? amount : PRICE_DA;
    var clean = Math.round(num)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return clean + ' ' + CURRENCY_LABEL;
  }

  function buildWhatsAppUrl(customMessage) {
    var msg =
      customMessage ||
      'Bonjour, je suis médecin gynécologue et je souhaite commander ' +
        PRODUCT_NAME +
        ' (' +
        formatPriceDA(PRICE_DA) +
        ' — Licence à vie 2 PC sur Clé USB).';
    return WHATSAPP_URL + '?text=' + encodeURIComponent(msg);
  }

  var brand = {
    productName: PRODUCT_NAME,
    edition: PRODUCT_EDITION,
    version: PRODUCT_VERSION,
    priceDa: PRICE_DA,
    priceOldDa: PRICE_OLD_DA,
    currencyLabel: CURRENCY_LABEL,
    priceFormatted: formatPriceDA(PRICE_DA),
    priceOldFormatted: formatPriceDA(PRICE_OLD_DA),
    supportPhone: SUPPORT_PHONE,
    supportPhoneIntl: SUPPORT_PHONE_INTL,
    supportPhoneE164: SUPPORT_PHONE_E164,
    whatsappDigits: SUPPORT_WHATSAPP_DIGITS,
    whatsappUrl: WHATSAPP_URL,
    orderEndpoint: ORDER_ENDPOINT,
    seatsCount: SEATS_COUNT,
    seatsLabel: SEATS_LABEL,
    licensePolicyLabel: LICENSE_POLICY_LABEL,
    shippingLabel: SHIPPING_LABEL,
    guaranteeLabel: GUARANTEE_LABEL,
    formatPriceDA: formatPriceDA,
    buildWhatsAppUrl: buildWhatsAppUrl,
    hydrateDom: hydrateDom,
  };

  function hydrateDom(scope) {
    if (typeof document === 'undefined') return;
    var container = scope || document;

    var textNodes = container.querySelectorAll('[data-brand]');
    for (var i = 0; i < textNodes.length; i++) {
      var el = textNodes[i];
      var key = el.getAttribute('data-brand');
      if (key && Object.prototype.hasOwnProperty.call(brand, key)) {
        var val = brand[key];
        if (typeof val === 'string' || typeof val === 'number') {
          el.textContent = String(val);
        }
      }
    }

    var telLinks = container.querySelectorAll('[data-brand-tel]');
    for (var j = 0; j < telLinks.length; j++) {
      telLinks[j].setAttribute('href', 'tel:' + brand.supportPhoneE164);
    }

    var waLinks = container.querySelectorAll('[data-brand-whatsapp]');
    for (var k = 0; k < waLinks.length; k++) {
      var customMsg = waLinks[k].getAttribute('data-whatsapp-msg') || '';
      waLinks[k].setAttribute('href', buildWhatsAppUrl(customMsg || undefined));
    }
  }

  root.CLINIX_GYNECO_BRAND = brand;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = brand;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        hydrateDom(document);
      });
    } else {
      hydrateDom(document);
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
