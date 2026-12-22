/**
 * Cloudflare Pages Middleware for clinixospro.com
 *
 * 1. Handles ultra-short, case-insensitive 302 Found trial installer redirects
 *    (backed by Cloudflare R2 at dl.clinixospro.com). Always uses 302 (never 301)
 *    so clinic browsers do not permanently cache versioned installer filenames.
 * 2. Passes all other routes untouched to static marketing pages / API functions.
 */

// BEGIN TRIAL_REDIRECTS
const TRIAL_VERSION = '3.5.3';
const TRIAL_REDIRECTS = {
  '/win': 'https://dl.clinixospro.com/pro/ClinixOS-Pro-Essai-7Jours-3.5.3-Universal-Win7-11.exe',
  '/mac': 'https://dl.clinixospro.com/pro/ClinixOS-Pro-3.5.3-Mac-Intel.zip',
  '/mac-m': 'https://dl.clinixospro.com/pro/ClinixOS-Pro-3.5.3-Mac-AppleSilicon.zip',
  '/dental-win': 'https://dl.clinixospro.com/dental/ClinixOS-Dental-3.5.3-Windows.exe',
  '/dental-mac': 'https://dl.clinixospro.com/dental/ClinixOS-Dental-3.5.3-Mac-Intel.zip',
  '/dental-mac-m': 'https://dl.clinixospro.com/dental/ClinixOS-Dental-3.5.3-Mac-AppleSilicon.zip',
};
// END TRIAL_REDIRECTS

// Pure lifetime & specialty edition installers hosted on isolated R2 prefixes
const LIFETIME_REDIRECTS = {
  '/lifetime': 'https://dl.clinixospro.com/pro/ClinixOS-Pro-Lifetime-3.5.3-Windows.exe',
  '/pro-win': 'https://dl.clinixospro.com/pro/ClinixOS-Pro-Lifetime-3.5.3-Windows.exe',
  '/win7': 'https://dl.clinixospro.com/pro/ClinixOS-Pro-Lifetime-3.5.3-Win7.exe',
  '/lifetime-win7': 'https://dl.clinixospro.com/pro/ClinixOS-Pro-Lifetime-3.5.3-Win7.exe',
  '/universal': 'https://dl.clinixospro.com/pro/ClinixOS-Pro-Lifetime-3.5.3-Win7.exe',
  '/test': 'https://dl.clinixospro.com/pro/ClinixOS-Pro-Essai-7Jours-3.5.3-Universal-Win7-11.exe',
  '/essai-win': 'https://dl.clinixospro.com/pro/ClinixOS-Pro-Essai-7Jours-3.5.3-Universal-Win7-11.exe',
  '/universal-essai': 'https://dl.clinixospro.com/pro/ClinixOS-Pro-Essai-7Jours-3.5.3-Universal-Win7-11.exe',
  '/gyneco-win': 'https://dl.clinixospro.com/gyneco/ClinixOS-Gyneco-3.6.0-Windows.exe',
  '/gyneco-essai': 'https://dl.clinixospro.com/gyneco/ClinixOS-Gyneco-Trial-3.6.0-Windows.exe',
  '/optique-win': 'https://dl.clinixospro.com/optique/ClinixOS-Optique-3.6.0-Windows.exe',
  '/optique-essai': 'https://dl.clinixospro.com/optique/ClinixOS-Optique-Trial-3.6.0-Windows.exe',
  '/derma-win': 'https://dl.clinixospro.com/derma/ClinixOS-Derma-Laser-Setup-3.6.3-Windows.exe',
  '/derma-mac': 'https://dl.clinixospro.com/derma/ClinixOS-Derma-Laser-3.6.3-Mac-M1.dmg',
  '/derma-mac-m': 'https://dl.clinixospro.com/derma/ClinixOS-Derma-Laser-3.6.3-Mac-M1.dmg',
  '/derma-mac-zip': 'https://dl.clinixospro.com/derma/ClinixOS-Derma-Laser-3.6.3-Mac-M1.zip',
};

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const normalizedPath = url.pathname.toLowerCase().replace(/\/+$/, '') || '/';

  const target = TRIAL_REDIRECTS[normalizedPath] || LIFETIME_REDIRECTS[normalizedPath];
  if (target) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: target,
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        'CDN-Cache-Control': 'no-store',
        'Surrogate-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
        'X-ClinixOS-Release': TRIAL_VERSION,
      },
    });
  }

  return context.next();
}
