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
        "headline": "ClinixOS Derma & Laser : 29 900 DA Licence à vie",
        "description": "100% Hors-ligne | 3 PC inclus | Paiement à la livraison",
        "cta": "ORDER_NOW",
        "message": (
            "Docteur, gérez votre cabinet de dermatologie & laser sans abonnement et sans dépendre d'Internet.\n\n"
            "ClinixOS Derma & Laser — 29 900 DA seulement, licence à vie (au lieu de 50 000 DA).\n\n"
            "Un logiciel pensé pour le quotidien des dermatologues et centres laser en Algérie :\n\n"
            "• 100% hors-ligne — aucune connexion Internet nécessaire, conforme Loi 18-07\n"
            "• Photos Avant/Après par QR Wi-Fi local — chiffrées AES-256 sur votre PC Médecin, invisibles à la réception\n"
            "• Séances Laser & Injectables — rappel des fluences Candela / Alma / Deka, Phototype IV–VI et lots Botox en 1 clic\n"
            "• Forfaits & Caisse — alerte « Séance 4/6 · Reste à payer » au check-in + reçu A5 bilingue\n"
            "• Ordonnances A5 FR/AR en 15 sec — base ANPP, Trio de Kligman 1-clic, 78 dermocosmétiques & sécurité Roaccutane\n"
            "• 3 postes inclus — Bureau Médecin + Cabine Laser + Réception synchronisés en réseau local\n\n"
            "Une seule fois : 29 900 DA. Aucun abonnement mensuel.\n\n"
            "📦 Coffret Clé USB + installation à distance AnyDesk offerte + garantie 15 jours BaridiMob.\n\n"
            "🚚 Livraison 48h au cabinet (58 wilayas)\n"
            "💵 Paiement à la livraison\n\n"
            "👉 Commandez ClinixOS Derma & Laser : clinixospro.com/derma"
        ),
    },
    {
        "key": "optique",
        "campaign_id": "52624404471197",
        "adset_id": "52624404511397",
        "ad_name": "Optique_Photo01_ODOG_Atelier_14900DA",
        "image_hash": "fb26f093ad3a3dedb7fc4871fbaa07f5",
        "link": "https://clinixospro.com/optique/?utm_source=facebook&utm_medium=paid_social&utm_campaign=optique_photo_launch_14900&utm_content=photo01_odog_atelier_4x5",
        "headline": "ClinixOS Optique : 14 900 DA Licence à vie",
        "description": "100% Hors-ligne | 2 Postes LAN | Paiement à la livraison",
        "cta": "ORDER_NOW",
        "message": (
            "Opticien, gérez votre magasin d'optique sans abonnement et sans dépendre d'Internet.\n\n"
            "ClinixOS Optique — 14 900 DA seulement, licence à vie (au lieu de 35 000 DA).\n\n"
            "Un logiciel pensé pour le quotidien des magasins d'optique en Algérie :\n\n"
            "• 100% hors-ligne — aucune connexion Internet nécessaire, vos données restent sur votre PC\n"
            "• Ordonnances OD/OG en 15 sec — Sphère, Cylindre, Axe, Addition, EP, Hauteur & schéma de centrage\n"
            "• Suivi atelier & verriers — Commandé → Verres reçus → En montage → Prêt à livrer + bon d'atelier A5\n"
            "• Stock montures, solaires & lentilles — alertes stock bas et marge nette réelle en DA\n"
            "• Devis PDF, factures & caisse — acomptes et restes à percevoir suivis au dinar près (Espèces, CIB, Edahabia)\n"
            "• 2 postes inclus — Comptoir + Atelier synchronisés en réseau local LAN\n\n"
            "Une seule fois : 14 900 DA. Aucun abonnement mensuel.\n\n"
            "📦 Clé USB d'installation + carte licence + assistance WhatsApp offerte + garantie 7 jours.\n\n"
            "🚚 Livraison au magasin (58 wilayas · Yalidine / Maystro)\n"
            "💵 Paiement à la livraison après vérification du colis\n\n"
            "👉 Commandez ClinixOS Optique : clinixospro.com/optique"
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
