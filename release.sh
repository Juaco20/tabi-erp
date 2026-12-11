#!/usr/bin/env bash
# Empaqueta el plugin y actualiza update.json con la versión del encabezado de tabi-erp.php.
# Uso: ./release.sh "Qué cambió en esta versión"
set -euo pipefail
cd "$(dirname "$0")"
VER=$(grep -m1 -E '^\s*\* Version:' tabi-erp/tabi-erp.php | sed -E 's/.*Version:\s*//')
grep -q "TABI_ERP_VERSION', '$VER'" tabi-erp/tabi-erp.php || { echo "La constante TABI_ERP_VERSION no coincide con $VER"; exit 1; }
php -l tabi-erp/tabi-erp.php >/dev/null
rm -f dist/tabi-erp.zip
zip -rqX dist/tabi-erp.zip tabi-erp
NOTE="${1:-Versión $VER}"
python3 - "$VER" "$NOTE" <<'PY'
import json, sys, datetime
ver, note = sys.argv[1], sys.argv[2]
try:
    old = json.load(open('update.json'))
except Exception:
    old = {}
log = old.get('log', [])
if not log or log[0]['version'] != ver:
    log.insert(0, {'version': ver, 'fecha': datetime.date.today().isoformat(), 'cambios': note})
html = ''.join(f"<h4>{e['version']} — {e['fecha']}</h4><p>{e['cambios']}</p>" for e in log[:15])
json.dump({'version': ver,
           'download_url': f'https://raw.githubusercontent.com/Juaco20/tabi-erp/main/dist/tabi-erp.zip?v={ver}',
           'requires_php': '7.4', 'changelog': html, 'log': log},
          open('update.json', 'w'), ensure_ascii=False, indent=2)
PY
echo "Listo: versión $VER empaquetada en dist/tabi-erp.zip"
