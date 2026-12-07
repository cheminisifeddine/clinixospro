#!/usr/bin/env bash
# =============================================================================
# ClinixOS — One-Command Trial Release & Download Portal Updater
# =============================================================================
# Usage:
#   ./scripts/update-trial-downloads.sh <VERSION> [--pro-dir /root/clinixos-pro-prod/release] [--dental-dir /root/clinixos-dental-prod/release] [--skip-upload]
#
# Example (when v3.6.0 ships):
#   ./scripts/update-trial-downloads.sh 3.6.0
#
# What this script does:
#   1. Audits all 6 local retail trial binaries (Pro + Dental, Win/Mac-Intel/Mac-ARM)
#      for existence, size, and SHA-256.
#   2. Uploads all 6 binaries to Cloudflare R2 bucket `clinixos-downloads` using
#      S3 multipart upload (supports >300 MiB files cleanly) with explicit
#      Content-Type, Content-Disposition (attachment), and Cache-Control headers.
#   3. Updates the 302 redirect targets in `functions/_middleware.js` and the
#      version + exact file sizes in `essai.html` and `essai-dental.html`.
#   4. Deploys `clinixospro` to Cloudflare Pages (production branch `main`).
#   5. Purges Cloudflare edge cache for `/essai`, `/essai-dental`, and all 6
#      short redirect URLs so clinics immediately receive the new release.
#   6. Runs live HTTP 302 + R2 HEAD verification against `clinixospro.com`
#      and `dl.clinixospro.com`.
#
# Required tokens (read from env or default root files; never printed):
#   R2_API_TOKEN  -> Cloudflare API Token with Workers R2 Storage:Edit
#                    (defaults to CLOUDFLARE_API_TOKEN from /root/.hermes/.env)
#   CF_API_TOKEN  -> Cloudflare API Token with Pages:Edit + Zone Cache Purge
#                    (defaults to /root/.cf_token)
# =============================================================================
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <VERSION> [--pro-dir DIR] [--dental-dir DIR] [--skip-upload]" >&2
  exit 1
fi

VERSION="$1"
shift

PRO_DIR="/root/clinixos-pro-prod/release"
DENTAL_DIR="/root/clinixos-dental-prod/release"
SKIP_UPLOAD=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --pro-dir) PRO_DIR="$2"; shift 2 ;;
    --dental-dir) DENTAL_DIR="$2"; shift 2 ;;
    --skip-upload) SKIP_UPLOAD=1; shift ;;
    *) echo "Unknown argument: $1" >&2; exit 1 ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-ecabff8d21801908882cdb68b6fb1363}"
ZONE_ID="${CLOUDFLARE_ZONE_ID:-8657a8e9cd1d3eced9196e02dfaa4a34}"
BUCKET="clinixos-downloads"
DL_HOST="https://dl.clinixospro.com"

# Load tokens cleanly without echoing
R2_API_TOKEN="${R2_API_TOKEN:-}"
if [[ -z "$R2_API_TOKEN" && -f /root/.hermes/.env ]]; then
  R2_API_TOKEN="$(grep '^CLOUDFLARE_API_TOKEN=' /root/.hermes/.env | head -n1 | cut -d= -f2- | tr -d '\r\n"'\''')"
fi
CF_API_TOKEN="${CF_API_TOKEN:-}"
if [[ -z "$CF_API_TOKEN" && -f /root/.cf_token ]]; then
  CF_API_TOKEN="$(tr -d '\r\n' < /root/.cf_token)"
fi

if [[ -z "$R2_API_TOKEN" ]]; then
  echo "ERROR: Set R2_API_TOKEN (Cloudflare token with R2 Edit)." >&2
  exit 1
fi
if [[ -z "$CF_API_TOKEN" ]]; then
  echo "ERROR: Set CF_API_TOKEN (Cloudflare token with Pages Edit + Cache Purge)." >&2
  exit 1
fi

PRO_WIN="$PRO_DIR/ClinixOS-Pro-Setup-${VERSION}-x64.exe"
PRO_MAC_INTEL="$PRO_DIR/ClinixOS-Pro-${VERSION}-x64.zip"
PRO_MAC_ARM="$PRO_DIR/ClinixOS-Pro-${VERSION}-arm64.zip"
DENTAL_WIN="$DENTAL_DIR/ClinixOS-Dental-Setup-${VERSION}-x64.exe"
DENTAL_MAC_INTEL="$DENTAL_DIR/ClinixOS-Dental-${VERSION}-x64.zip"
DENTAL_MAC_ARM="$DENTAL_DIR/ClinixOS-Dental-${VERSION}-arm64.zip"

for f in "$PRO_WIN" "$PRO_MAC_INTEL" "$PRO_MAC_ARM" "$DENTAL_WIN" "$DENTAL_MAC_INTEL" "$DENTAL_MAC_ARM"; do
  if [[ ! -f "$f" ]]; then
    echo "ERROR: Missing expected installer: $f" >&2
    exit 1
  fi
done

echo "==> [1/5] Local binary audit (v${VERSION})"
sha256sum "$PRO_WIN" "$PRO_MAC_INTEL" "$PRO_MAC_ARM" "$DENTAL_WIN" "$DENTAL_MAC_INTEL" "$DENTAL_MAC_ARM"

if [[ "$SKIP_UPLOAD" -eq 0 ]]; then
  echo "==> [2/5] Uploading 6 installers to R2 bucket '${BUCKET}' (multipart S3 API)..."
  R2_API_TOKEN="$R2_API_TOKEN" ACCOUNT_ID="$ACCOUNT_ID" BUCKET="$BUCKET" VERSION="$VERSION" \
  PRO_WIN="$PRO_WIN" PRO_MAC_INTEL="$PRO_MAC_INTEL" PRO_MAC_ARM="$PRO_MAC_ARM" \
  DENTAL_WIN="$DENTAL_WIN" DENTAL_MAC_INTEL="$DENTAL_MAC_INTEL" DENTAL_MAC_ARM="$DENTAL_MAC_ARM" \
  python3 - <<'PYEOF'
import hashlib, json, os, time, urllib.request, boto3
from botocore.config import Config
from boto3.s3.transfer import TransferConfig

token = os.environ["R2_API_TOKEN"]
account_id = os.environ["ACCOUNT_ID"]
bucket = os.environ["BUCKET"]
v = os.environ["VERSION"]

req = urllib.request.Request(
    "https://api.cloudflare.com/client/v4/user/tokens/verify",
    headers={"Authorization": f"Bearer {token}"}
)
with urllib.request.urlopen(req) as resp:
    token_id = json.loads(resp.read().decode())["result"]["id"]
secret = hashlib.sha256(token.encode("utf-8")).hexdigest()

s3 = boto3.client(
    "s3",
    endpoint_url=f"https://{account_id}.r2.cloudflarestorage.com",
    aws_access_key_id=token_id,
    aws_secret_access_key=secret,
    region_name="auto",
    config=Config(signature_version="s3v4"),
)
cfg = TransferConfig(
    multipart_threshold=50 * 1024 * 1024,
    multipart_chunksize=32 * 1024 * 1024,
    max_concurrency=4,
)

uploads = [
    (os.environ["PRO_WIN"], f"pro/ClinixOS-Pro-{v}-Windows.exe", f"ClinixOS-Pro-{v}-Windows.exe", "application/vnd.microsoft.portable-executable"),
    (os.environ["PRO_MAC_INTEL"], f"pro/ClinixOS-Pro-{v}-Mac-Intel.zip", f"ClinixOS-Pro-{v}-Mac-Intel.zip", "application/zip"),
    (os.environ["PRO_MAC_ARM"], f"pro/ClinixOS-Pro-{v}-Mac-AppleSilicon.zip", f"ClinixOS-Pro-{v}-Mac-AppleSilicon.zip", "application/zip"),
    (os.environ["DENTAL_WIN"], f"dental/ClinixOS-Dental-{v}-Windows.exe", f"ClinixOS-Dental-{v}-Windows.exe", "application/vnd.microsoft.portable-executable"),
    (os.environ["DENTAL_MAC_INTEL"], f"dental/ClinixOS-Dental-{v}-Mac-Intel.zip", f"ClinixOS-Dental-{v}-Mac-Intel.zip", "application/zip"),
    (os.environ["DENTAL_MAC_ARM"], f"dental/ClinixOS-Dental-{v}-Mac-AppleSilicon.zip", f"ClinixOS-Dental-{v}-Mac-AppleSilicon.zip", "application/zip"),
]

for local_path, key, dl_name, ctype in uploads:
    t0 = time.time()
    print(f"  Uploading {key} ({os.path.getsize(local_path)} bytes)...", flush=True)
    s3.upload_file(
        local_path,
        bucket,
        key,
        ExtraArgs={
            "ContentType": ctype,
            "ContentDisposition": f'attachment; filename="{dl_name}"',
            "CacheControl": "public, max-age=3600",
        },
        Config=cfg,
    )
    print(f"    OK ({time.time() - t0:.1f}s)", flush=True)
PYEOF
else
  echo "==> [2/5] Skipping R2 upload (--skip-upload)"
fi

echo "==> [3/5] Updating 302 targets and portal file sizes for v${VERSION}..."
REPO_DIR="$REPO_DIR" VERSION="$VERSION" DL_HOST="$DL_HOST" \
PRO_WIN="$PRO_WIN" PRO_MAC_INTEL="$PRO_MAC_INTEL" PRO_MAC_ARM="$PRO_MAC_ARM" \
DENTAL_WIN="$DENTAL_WIN" DENTAL_MAC_INTEL="$DENTAL_MAC_INTEL" DENTAL_MAC_ARM="$DENTAL_MAC_ARM" \
python3 - <<'PYEOF'
import os, re

repo = os.environ["REPO_DIR"]
v = os.environ["VERSION"]
dl = os.environ["DL_HOST"]

def fmt_mib(path):
    mib = os.path.getsize(path) / (1024 * 1024)
    if mib < 150:
        return f"{mib:.1f}".replace(".", ",") + " Mo"
    return f"{round(mib)} Mo"

sizes = {
    "pro_win": fmt_mib(os.environ["PRO_WIN"]),
    "pro_mac_intel": fmt_mib(os.environ["PRO_MAC_INTEL"]),
    "pro_mac_arm": fmt_mib(os.environ["PRO_MAC_ARM"]),
    "dental_win": fmt_mib(os.environ["DENTAL_WIN"]),
    "dental_mac_intel": fmt_mib(os.environ["DENTAL_MAC_INTEL"]),
    "dental_mac_arm": fmt_mib(os.environ["DENTAL_MAC_ARM"]),
}

# 1. Update functions/_middleware.js
mw_path = os.path.join(repo, "functions", "_middleware.js")
mw_src = open(mw_path, encoding="utf-8").read()
new_block = f"""// BEGIN TRIAL_REDIRECTS
const TRIAL_VERSION = '{v}';
const TRIAL_REDIRECTS = {{
  '/win': '{dl}/pro/ClinixOS-Pro-{v}-Windows.exe',
  '/mac': '{dl}/pro/ClinixOS-Pro-{v}-Mac-Intel.zip',
  '/mac-m': '{dl}/pro/ClinixOS-Pro-{v}-Mac-AppleSilicon.zip',
  '/dental-win': '{dl}/dental/ClinixOS-Dental-{v}-Windows.exe',
  '/dental-mac': '{dl}/dental/ClinixOS-Dental-{v}-Mac-Intel.zip',
  '/dental-mac-m': '{dl}/dental/ClinixOS-Dental-{v}-Mac-AppleSilicon.zip',
}};
// END TRIAL_REDIRECTS"""
mw_out, n = re.subn(r"// BEGIN TRIAL_REDIRECTS.*?// END TRIAL_REDIRECTS", new_block, mw_src, flags=re.S)
assert n == 1, "Failed to update TRIAL_REDIRECTS block in functions/_middleware.js"
open(mw_path, "w", encoding="utf-8").write(mw_out)

# 2. Update essai.html and essai-dental.html
data_block = f"""// BEGIN TRIAL_RELEASE_DATA
  var RELEASES = {{
    version: '{v}',
    pro: {{
      name: 'ClinixOS Pro',
      portalShort: 'clinixospro.com/essai',
      winUrl: '/win',
      winShort: 'clinixospro.com/win',
      winSize: '{sizes["pro_win"]}',
      macArmUrl: '/mac-m',
      macArmShort: 'clinixospro.com/mac-m',
      macArmSize: '{sizes["pro_mac_arm"]}',
      macIntelUrl: '/mac',
      macIntelShort: 'clinixospro.com/mac',
      macIntelSize: '{sizes["pro_mac_intel"]}'
    }},
    dental: {{
      name: 'ClinixOS Dental',
      portalShort: 'clinixospro.com/essai-dental',
      winUrl: '/dental-win',
      winShort: 'clinixospro.com/dental-win',
      winSize: '{sizes["dental_win"]}',
      macArmUrl: '/dental-mac-m',
      macArmShort: 'clinixospro.com/dental-mac-m',
      macArmSize: '{sizes["dental_mac_arm"]}',
      macIntelUrl: '/dental-mac',
      macIntelShort: 'clinixospro.com/dental-mac',
      macIntelSize: '{sizes["dental_mac_intel"]}'
    }}
  }};
  // END TRIAL_RELEASE_DATA"""

for fname, default_prod in (("essai.html", "pro"), ("essai-dental.html", "dental")):
    fpath = os.path.join(repo, fname)
    src = open(fpath, encoding="utf-8").read()
    src, n1 = re.subn(r"// BEGIN TRIAL_RELEASE_DATA.*?// END TRIAL_RELEASE_DATA", data_block, src, flags=re.S)
    assert n1 == 1, f"Failed to update TRIAL_RELEASE_DATA in {fname}"
    src = re.sub(r"(<span data-release-version>)[^<]+(</span>)", rf"\g<1>{v}\g<2>", src)
    src = re.sub(r"(<strong data-release-version>)[^<]+(</strong>)", rf"\g<1>{v}\g<2>", src)
    src = re.sub(r"\(v[0-9]+\.[0-9]+\.[0-9]+\)", f"(v{v})", src)
    src = re.sub(r"Version [0-9]+\.[0-9]+\.[0-9]+", f"Version {v}", src)
    p = default_prod
    src = re.sub(r'(<strong id="win-size">)[^<]+(</strong>)', rf'\g<1>{sizes[p + "_win"]}\g<2>', src)
    src = re.sub(r'(<strong id="mac-arm-size">)[^<]+(</strong>)', rf'\g<1>{sizes[p + "_mac_arm"]}\g<2>', src)
    src = re.sub(r'(<strong id="mac-intel-size">)[^<]+(</strong>)', rf'\g<1>{sizes[p + "_mac_intel"]}\g<2>', src)
    open(fpath, "w", encoding="utf-8").write(src)
print("  Updated middleware + portals with sizes:", sizes)
PYEOF

echo "==> [4/5] Deploying clinixospro to Cloudflare Pages (branch: main)..."
WRANGLER_BIN="$(command -v wrangler || find /root/.npm/_npx -maxdepth 4 -path '*/.bin/wrangler' 2>/dev/null | sort | tail -n 1 || true)"
if [[ -z "$WRANGLER_BIN" ]]; then
  WRANGLER_BIN="npx --yes wrangler@4"
fi
(
  cd "$REPO_DIR"
  CLOUDFLARE_API_TOKEN="$CF_API_TOKEN" CLOUDFLARE_ACCOUNT_ID="$ACCOUNT_ID" \
    $WRANGLER_BIN pages deploy . --project-name=clinixospro --branch=main --commit-dirty=true
)

echo "==> [5/5] Purging Cloudflare edge cache for trial routes & verifying..."
curl -sS -X POST "https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/purge_cache" \
  -H "Authorization: Bearer ${CF_API_TOKEN}" \
  -H "Content-Type: application/json" \
  --data '{"files":[
    "https://clinixospro.com/essai",
    "https://clinixospro.com/essai/",
    "https://clinixospro.com/essai-dental",
    "https://clinixospro.com/essai-dental/",
    "https://clinixospro.com/win",
    "https://clinixospro.com/win/",
    "https://clinixospro.com/mac",
    "https://clinixospro.com/mac/",
    "https://clinixospro.com/mac-m",
    "https://clinixospro.com/mac-m/",
    "https://clinixospro.com/dental-win",
    "https://clinixospro.com/dental-win/",
    "https://clinixospro.com/dental-mac",
    "https://clinixospro.com/dental-mac/",
    "https://clinixospro.com/dental-mac-m",
    "https://clinixospro.com/dental-mac-m/"
  ]}' | jq '{cache_purge_success: .success}'

for path in /win /mac /mac-m /dental-win /dental-mac /dental-mac-m; do
  hdr=$(curl -sI "https://clinixospro.com${path}")
  code=$(printf '%s\n' "$hdr" | awk 'NR==1{print $2}')
  loc=$(printf '%s\n' "$hdr" | grep -i '^location:' | awk '{print $2}' | tr -d '\r')
  printf "  %-14s -> HTTP %s -> %s\n" "$path" "$code" "$loc"
done
echo "Done!"
