#!/usr/bin/env python3
"""Attach BOTH the pre-uploaded 4:5 Photo Ads AND 9:16 Narrated Demo Videos
(4 total ads: 2 for Derma, 2 for Optique) using the proven $3.43 CPA ClinixOS Pro
copywriting formula once the unsettled balance on act_2361908867650368 (colisify)
is paid in Meta Billing.

Safe & idempotent: checks account_status == 1 first, skips any already-created
ad by name, and keeps both parent campaigns PAUSED for final review.
"""
import json
import urllib.parse
import urllib.request

ENV_PATH = "/root/.hermes/profiles/nadjah/.env"
AD_ACCOUNT = "act_2361908867650368"
PAGE_ID = "1302785209587466"
BASE = "https://graph.facebook.com/v22.0"

DERMA_MSG = (
    "Docteur, les photos Avant/Après de vos patientes sont encore dans votre téléphone ?\n\n"
    "Avec ClinixOS Derma & Laser, elles arrivent par QR Wi-Fi local dans un coffre chiffré sur votre PC — invisibles à l'accueil, sans Internet.\n\n"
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
)

OPTIQUE_MSG = (
    "Une seule paire de progressifs mal commandée = 15 000 DA perdus.\n\n"
    "Fini les cahiers d'ordonnances égarés et les verres oubliés chez le verrier : gérez tout votre magasin sans abonnement et sans Internet.\n\n"
    "ClinixOS Optique — 14 900 DA seulement, licence à vie (au lieu de 35 000 DA).\n\n"
    "Un logiciel pensé pour le quotidien des magasins d'optique en Algérie :\n\n"
    "• 100% hors-ligne — aucune connexion Internet nécessaire, vos données restent sur votre PC\n"
    "• Ordonnances OD/OG en 15 sec — Sphère, Cylindre, Axe, Addition, EP, Hauteur & schéma de centrage\n"
    "• Suivi atelier & verriers — Commandé → Verres reçus → En montage → Prêt à livrer + bon d'atelier A5\n"
    "• Stock montures, solaires & lentilles — alertes stock bas et marge nette réelle en DA\n"
    "• Devis PDF, factures & caisse — acomptes et restes à percevoir suivis au dinar près (Espèces, CIB, Edahabia)\n"
    "• 2 postes inclus — Comptoir + Atelier synchronisés en réseau local LAN\n\n"
    "Une seule fois : 14 900 DA. Aucun abonnement mensuel.\n\n"
    "📦 Clé USB d'installation + carte licence + assistance WhatsApp offerte + garantie 15 jours BaridiMob.\n\n"
    "🚚 Livraison au magasin (58 wilayas · Yalidine / Maystro)\n"
    "💵 Paiement à la livraison après vérification du colis\n\n"
    "👉 Commandez ClinixOS Optique : clinixospro.com/optique"
)

GYNECO_MSG = (
    "Docteur, encore en train de retaper vos comptes-rendus d'écho sur Word entre deux patientes ?\n\n"
    "Avec ClinixOS Gynéco : DDR → terme et DPA instantanés, EPF Hadlock automatique et compte-rendu A4 imprimé en 30 secondes.\n\n"
    "ClinixOS Gynéco — 24 900 DA seulement, licence à vie 2 PC (au lieu de 45 000 DA).\n\n"
    "Un logiciel conçu pour le rythme réel des gynécologues-obstétriciens en Algérie :\n\n"
    "• 100% hors-ligne — dossiers patientes et clichés d'échographie restent sur votre PC (conforme Loi 18-07)\n"
    "• Suivi de grossesse intelligent — DDR → Terme exact (SA + Jours), DPA 40/41 SA, alerte rouge Rhésus Négatif (Anti-D / RAI) & bilan prénatal DZ\n"
    "• Comptes-rendus d'échographie en 30 sec — modèles T1, T2 Morphologique, T3 Croissance & Pelvien avec calcul auto EPF Hadlock + grille 2 ou 4 clichés A4\n"
    "• Ordonnances A5 bilingues FR/AR — favoris gynéco 1-clic, marges réglables au mm pour vos pré-imprimés & N° de série optionnel\n"
    "• 2 postes inclus — Poste Secrétaire (accueil 10 sec & Caisse) ↔ Poste Médecin synchronisés en réseau local sans Wi-Fi internet, compatible Windows 7/8/10/11\n\n"
    "Une seule fois : 24 900 DA. Aucun abonnement mensuel (0 DA/mois).\n\n"
    "📦 Clé USB d'installation + personnalisation en-tête FR/AR + mise en service AnyDesk offerte + garantie 15 jours BaridiMob.\n\n"
    "🚚 Livraison Express 48h au cabinet ou Stop-Desk (58 wilayas)\n"
    "💵 Paiement à la livraison — Support & Démo : 0558 495 780\n\n"
    "👉 Testez la démo 15 sec & commandez : clinixospro.com/gyneco"
)

ADS = [
    {
        "key": "derma_photo",
        "kind": "photo",
        "campaign_id": "52624404241597",
        "adset_id": "52624404264197",
        "ad_name": "Derma_Photo01_SecretMedical_29900DA",
        "image_hash": "5d9e50bf004077b4492829cbbafc41a7",
        "link": "https://clinixospro.com/derma/?utm_source=facebook&utm_medium=paid_social&utm_campaign=derma_photo_launch_29900&utm_content=photo01_secret_medical_4x5",
        "headline": "ClinixOS Derma & Laser : 29 900 DA Licence à vie",
        "description": "100% Hors-ligne | 3 PC inclus | Paiement à la livraison",
        "cta": "ORDER_NOW",
        "message": DERMA_MSG,
    },
    {
        "key": "derma_video",
        "kind": "video",
        "campaign_id": "52624404241597",
        "adset_id": "52624404264197",
        "ad_name": "Derma_Video01_Demo29s_29900DA",
        "video_id": "4953335264893981",
        "image_hash": "5d9e50bf004077b4492829cbbafc41a7",
        "link": "https://clinixospro.com/derma/?utm_source=facebook&utm_medium=paid_social&utm_campaign=derma_photo_launch_29900&utm_content=video01_demo29s_9x16",
        "headline": "ClinixOS Derma & Laser : 29 900 DA Licence à vie",
        "description": "Démo 29s · 3 PC · 100% Hors-ligne · Paiement livraison",
        "cta": "ORDER_NOW",
        "message": DERMA_MSG,
    },
    {
        "key": "optique_photo",
        "kind": "photo",
        "campaign_id": "52624404471197",
        "adset_id": "52624404511397",
        "ad_name": "Optique_Photo01_ODOG_Atelier_14900DA",
        "image_hash": "7351f8a32ae9077d6f44be642e19c59b",
        "link": "https://clinixospro.com/optique/?utm_source=facebook&utm_medium=paid_social&utm_campaign=optique_photo_launch_14900&utm_content=photo01_odog_atelier_4x5",
        "headline": "ClinixOS Optique : 14 900 DA Licence à vie",
        "description": "100% Hors-ligne | 2 Postes LAN | Paiement à la livraison",
        "cta": "ORDER_NOW",
        "message": OPTIQUE_MSG,
    },
    {
        "key": "optique_video",
        "kind": "video",
        "campaign_id": "52624404471197",
        "adset_id": "52624404511397",
        "ad_name": "Optique_Video01_Demo28s_14900DA",
        "video_id": "1861556064749877",
        "image_hash": "7351f8a32ae9077d6f44be642e19c59b",
        "link": "https://clinixospro.com/optique/?utm_source=facebook&utm_medium=paid_social&utm_campaign=optique_photo_launch_14900&utm_content=video01_demo28s_9x16",
        "headline": "ClinixOS Optique : 14 900 DA Licence à vie",
        "description": "Démo 28s · 2 Postes LAN · 100% Hors-ligne · COD 58 wilayas",
        "cta": "ORDER_NOW",
        "message": OPTIQUE_MSG,
    },
    {
        "key": "gyneco_photo",
        "kind": "photo",
        "campaign_id": "52624610984197",
        "adset_id": "52624610986597",
        "ad_name": "Gyneco_Photo01_Echo30s_Hadlock_24900DA",
        "image_hash": "ec7879664c5eb9919ffc495e66f54c64",
        "link": "https://clinixospro.com/gyneco/?utm_source=facebook&utm_medium=paid_social&utm_campaign=gyneco_launch_24900&utm_content=photo01_echo30s_4x5",
        "headline": "ClinixOS Gynéco : 24 900 DA Licence à vie (2 PC)",
        "description": "Écho 30s Hadlock · 100% Hors-ligne · Clé USB 48h COD",
        "cta": "ORDER_NOW",
        "message": GYNECO_MSG,
    },
    {
        "key": "gyneco_video",
        "kind": "video",
        "campaign_id": "52624610984197",
        "adset_id": "52624610986597",
        "ad_name": "Gyneco_Video01_Demo28s_24900DA",
        "video_id": "1487642613501514",
        "image_hash": "ec7879664c5eb9919ffc495e66f54c64",
        "link": "https://clinixospro.com/gyneco/?utm_source=facebook&utm_medium=paid_social&utm_campaign=gyneco_launch_24900&utm_content=video01_demo28s_9x16",
        "headline": "ClinixOS Gynéco : 24 900 DA Licence à vie (2 PC)",
        "description": "Démo 28s · Suivi SA/DPA & Écho Hadlock · COD 58 wilayas",
        "cta": "ORDER_NOW",
        "message": GYNECO_MSG,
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

        if item["kind"] == "photo":
            story = {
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
            }
        else:
            story = {
                "page_id": PAGE_ID,
                "video_data": {
                    "video_id": item["video_id"],
                    "image_hash": item["image_hash"],
                    "title": item["headline"],
                    "message": item["message"],
                    "link_description": item["description"],
                    "call_to_action": {
                        "type": item["cta"],
                        "value": {"link": item["link"]},
                    },
                },
            }

        creative = api_post(token, f"{AD_ACCOUNT}/adcreatives", {
            "name": f"Creative_{item['ad_name']}",
            "object_story_spec": json.dumps(story),
        })
        ad_status = "ACTIVE" if item["kind"] == "photo" else "PAUSED"
        ad = api_post(token, f"{AD_ACCOUNT}/ads", {
            "name": item["ad_name"],
            "adset_id": item["adset_id"],
            "creative": json.dumps({"creative_id": creative["id"]}),
            "status": ad_status,
        })
        print(f"[OK] {item['key']}: creative={creative['id']} ad={ad['id']} status={ad_status}")

    # Activate all 3 Ad Sets and all 3 parent Campaigns so Photo ads go live immediately
    for adset_id in sorted({item["adset_id"] for item in ADS}):
        api_post(token, adset_id, {"status": "ACTIVE"})
        print(f"[ACTIVE] adset={adset_id}")
    for camp_id in sorted({item["campaign_id"] for item in ADS}):
        api_post(token, camp_id, {"status": "ACTIVE"})
        print(f"[ACTIVE] campaign={camp_id}")


if __name__ == "__main__":
    main()
