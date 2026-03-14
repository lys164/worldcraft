#!/bin/bash
# 用 curl 下載主題圖片並上傳到 API，再更新 world JSON 文件

set -e
WORLDS_DIR="/Users/a0/worldcraft/server/data/worlds"
TMP="/tmp/wc_imgs"
API="http://localhost:3001/api/upload"
mkdir -p "$TMP"

upload() {
  local url="$1"
  local fname="$2"
  local path="$TMP/$fname.jpg"
  # 下載
  curl -sL --max-time 30 -o "$path" "$url" 2>/dev/null
  if [ ! -s "$path" ]; then
    echo ""
    return
  fi
  # 上傳
  local res
  res=$(curl -s -X POST "$API" -F "file=@$path;type=image/jpeg" 2>/dev/null)
  echo "$res" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('url',''))" 2>/dev/null
}

patch_world() {
  local wid="$1"
  local cover="$2"
  local bg="$3"
  local path="$WORLDS_DIR/${wid}.json"
  python3 - "$path" "$cover" "$bg" <<'PY'
import sys, json
path, cover, bg = sys.argv[1], sys.argv[2], sys.argv[3]
with open(path) as f: d = json.load(f)
if cover: d['world']['cover_image_url'] = cover
if bg:    d['world']['map_background_url'] = bg
with open(path, 'w') as f: json.dump(d, f, ensure_ascii=False, indent=2)
print(f"  patched {path}")
PY
}

UNS="https://images.unsplash.com/photo-"

declare -A WORLDS=(
  ["world_1773369638927"]="xia"
  ["world_1773369642689"]="waste"
  ["world_1773369645926"]="sea"
  ["world_1773369649406"]="space"
  ["world_1773369652383"]="steam"
  ["world_1773369655533"]="sky"
  ["world_1773369659658"]="norse"
  ["world_1773369662715"]="sh"
  ["world_1773369665878"]="jungle"
  ["world_1773369669184"]="noir"
)

declare -A COVER=(
  ["xia"]="${UNS}1470071459604-3b5ec3a7fe05?w=900&q=80"
  ["waste"]="${UNS}1547623641-d2c56c03e2a7?w=900&q=80"
  ["sea"]="${UNS}1559827291-72ebba977661?w=900&q=80"
  ["space"]="${UNS}1446776811953-b23d57bd21aa?w=900&q=80"
  ["steam"]="${UNS}1518709268805-4e9042af9f23?w=900&q=80"
  ["sky"]="${UNS}1506905925346-21bda4d32df4?w=900&q=80"
  ["norse"]="${UNS}1531366936337-7c912a4589a7?w=900&q=80"
  ["sh"]="${UNS}1545569341-9eb8b30979d9?w=900&q=80"
  ["jungle"]="${UNS}1466442929976-97f336a657be?w=900&q=80"
  ["noir"]="${UNS}1477959858617-67f85cf4f1df?w=900&q=80"
)

declare -A BG=(
  ["xia"]="${UNS}1464822759023-fed622ff2c3b?w=1280&h=720&q=80&fit=crop"
  ["waste"]="${UNS}1516911770560-d6c5c9a48d0f?w=1280&h=720&q=80&fit=crop"
  ["sea"]="${UNS}1534447677768-be436bb09401?w=1280&h=720&q=80&fit=crop"
  ["space"]="${UNS}1444703686981-a3abbc4d4fe3?w=1280&h=720&q=80&fit=crop"
  ["steam"]="${UNS}1605918321859-c6d1e02fcac6?w=1280&h=720&q=80&fit=crop"
  ["sky"]="${UNS}1519681393784-d120267933ba?w=1280&h=720&q=80&fit=crop"
  ["norse"]="${UNS}1476514525535-07fb3b4ae5f1?w=1280&h=720&q=80&fit=crop"
  ["sh"]="${UNS}1544716278-ca5e3f4abd8c?w=1280&h=720&q=80&fit=crop"
  ["jungle"]="${UNS}1448375240586-882707db888b?w=1280&h=720&q=80&fit=crop"
  ["noir"]="${UNS}1493770348161-369560ae357d?w=1280&h=720&q=80&fit=crop"
)

i=1
for wid in "${!WORLDS[@]}"; do
  theme="${WORLDS[$wid]}"
  echo ""
  echo "[$i/10] $wid  ($theme)"

  echo "  ↓ 封面..."
  cover_url=$(upload "${COVER[$theme]}" "${theme}_cover")
  echo "  cover=$cover_url"

  echo "  ↓ 地圖背景..."
  bg_url=$(upload "${BG[$theme]}" "${theme}_bg")
  echo "  bg=$bg_url"

  patch_world "$wid" "$cover_url" "$bg_url"
  i=$((i+1))
done

echo ""
echo "✅ 圖片上傳完成"
