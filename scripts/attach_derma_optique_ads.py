#!/usr/bin/env python3
"""Attach the already-uploaded 4:5 Derma & Optique photo creatives and ads
to the created Meta Ad Sets once the $26.82 unsettled balance on
act_2361908867650368 (colisify) is paid in Meta Billing.

Safe to run once billing is settled: checks account_status == 1 first,
then creates both Ad Creatives + Ads (campaigns remain PAUSED for review).
"""
import json
import urllib.parse
import urllib.request

ENV_PATH = "/root/.hermes/profiles/nadjah/.env"
AD_ACCOUNT = "act_2361908867650368"
PAGE_ID = "1302785209587466"
BASE = "https://graph.facebook.com/v22.0"

ADS = [
    {
        "key": "derma",
        "campaign_id": "52624404241597",
        "adset_id": "52624404264197",
        "ad_name": "Derma_Photo01_SecretMedical_29900DA",
        "image_hash": "b49d4d9719df8c05b9a0efb8d81d17e7",
        "link": "https://clinixospro.com/derma/?utm_source=facebook&utm_medium=paid_social&utm_campaign=derma_photo_launch_29900&utm_content=photo01_secret_medical_4x5",
        "headline": "29 900 DA à vie · 3 PC · 100 % Hors-Ligne",
        "description": "Photos AES-256 · Livraison 48h COD · Garantie 15j",
        "cta": "ORDER_NOW",
        "message": (
            "Vous gardez encore les photos Avant/Après de vos patientes dans la galerie de votre téléphone ?\n\n"
            "Un cahier laser raturé, une photo égarée ou un seul versement de forfait oublié à l’accueil (30 000 DA) coûte déjà plus cher qu’un logiciel complet.\n\n"
            "Avec ClinixOS Derma & Laser (100 % hors-ligne · Conforme Loi 18-07) :\n"
            "✓ Photos Avant/Après par QR Wi-Fi local (sans Internet) : chiffrées AES-256 sur votre PC Médecin, strictement invisibles à la Réception.\n"
            "✓ Fluences Laser Candela / Alma / Deka & lots Botox retrouvés en 1 clic (sécurité Phototype IV–VI).\n"
            "✓ Zéro tranche de forfait oubliée : alerte « Séance 4/6 · Reste à payer » au check-in + reçu bilingue A5.\n"
            "✓ Ordonnances A5 FR/AR en 15 secondes : base ANPP, Trio de Kligman 1-clic & 78 dermocosmétiques Algérie.\n\n"
            "🎁 Offre Lancement (10 premiers cabinets) : 29 900 DA une seule fois à vie (au lieu de 50 000 DA · 0 DA/mois · 3 PC inclus : Médecin + Cabine + Réception).\n"
            "📦 Coffret Clé USB livré en 48h (58 wilayas) · Paiement à la livraison · Installation AnyDesk offerte · Garantie 15j BaridiMob.\n\n"
            "👇 Voir la démo en ligne ou commander sans avance :"
        ),
    },
    {
        "key": "optique",
        "campaign_id": "52624404471197",
        "adset_id": "52624404511397",
        "ad_name": "Optique_Photo01_ODOG_Atelier_14900DA",
        "image_hash": "fb26f093ad3a3dedb7fc4871fbaa07f5",
        "link": "https://clinixospro.com/optique/?utm_source=facebook&utm_medium=paid_social&utm_campaign=optique_photo_launch_14900&utm_content=photo01_odog_atelier_4x5",
        "headline": "14 900 DA à vie · Logiciel Optique Hors-Ligne",
        "description": "2 Postes LAN · Livraison 58 wilayas COD · 0 DA/mois",
        "cta": "ORDER_NOW",
        "message": (
            "Vous gérez un magasin d'optique en Algérie ? 👓\n\n"
            "Une seule paire de verres progressifs mal commandée chez le verrier = 15 000 DA perdus. Un solde client oublié sur un cahier = votre marge qui fond.\n\n"
            "Avec ClinixOS Optique (100 % hors-ligne · 0 DA/mois) :\n"
            "✓ Ordonnances OD/OG complètes en 15 sec (Sphère, Cylindre, Axe, Add, EP, Hauteur + schéma de centrage & bon d'atelier A5).\n"
            "✓ Suivi atelier & verriers en 5 étapes : Commandé → Verres reçus → En montage → Prêt à livrer → Livré.\n"
            "✓ Stock montures, solaires, lentilles & marge nette réelle en DA.\n"
            "✓ Devis PDF, factures, caisse (Espèces, CIB, Edahabia), acomptes & restes à percevoir au dinar près.\n\n"
            "💰 Offre Lancement : 14 900 DA licence définitive à vie (au lieu de 35 000 DA · 2 postes LAN inclus : Comptoir + Atelier).\n"
            "📦 Livraison Clé USB 58 wilayas (Yalidine / Maystro) · Paiement à la livraison après vérification du colis · Garantie 7 jours.\n\n"
            "👇 Testez la démo interactive ou commandez sans avance :"
        ),
    },
]


def load_token():
    with open(ENV_PATH, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                if k.strip() == "META_ACCESS_TOKEN":
                    return v.strip().strip('"').strip("'")
    raise RuntimeError("META_ACCESS_TOKEN not found")


def api_get(token, path, params=None):
    p = dict(params or {})
    p["access_token"] = token
    url = f"{BASE}/{path.lstrip('/')}?{urllib.parse.urlencode(p)}"
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def api_post(token, path, data):
    payload = dict(data)
    payload["access_token"] = token
    encoded = urllib.parse.urlencode(payload).encode("utf-8")
    req = urllib.request.Request(f"{BASE}/{path.lstrip('/')}", data=encoded, method="POST")
    with urllib.request.urlopen(req, timeout=45) as r:
        return json.loads(r.read().decode("utf-8"))


def main():
    token = load_token()
    acct = api_get(token, AD_ACCOUNT, {"fields": "account_status,balance,currency"})
    if acct.get("account_status") != 1:
        bal = int(acct.get("balance", "0")) / 100.0
        raise SystemExit(
            f"Ad account {AD_ACCOUNT} status is {acct.get('account_status')} "
            f"(balance ${bal:.2f} {acct.get('currency')}). Settle billing first, then re-run."
        )

    for item in ADS:
        existing = api_get(token, f"{item['adset_id']}/ads", {"fields": "id,name"})
        if any(a["name"] == item["ad_name"] for a in existing.get("data", [])):
            print(f"[SKIP] {item['ad_name']} already exists on adset {item['adset_id']}")
            continue

        creative = api_post(token, f"{AD_ACCOUNT}/adcreatives", {
            "name": f"Creative_{item['ad_name']}",
            "object_story_spec": json.dumps({
                "page_id": PAGE_ID,
                "link_data": {
                    "link": item["link"],
                    "message": item["message"],
                    "name": item["headline"],
                    "description": item["description"],
                    "image_hash": item["image_hash"],
                    "call_to_action": {
                        "type": item["cta"],
                        "value": {"link": item["link"]},
                    },
                },
            }),
        })
        ad = api_post(token, f"{AD_ACCOUNT}/ads", {
            "name": item["ad_name"],
            "adset_id": item["adset_id"],
            "creative": json.dumps({"creative_id": creative["id"]}),
            "status": "ACTIVE",
        })
        print(f"[OK] {item['key']}: creative={creative['id']} ad={ad['id']} (campaign {item['campaign_id']} still PAUSED)")


if __name__ == "__main__":
    main()
