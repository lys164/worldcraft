#!/usr/bin/env python3
"""用 curl 下載圖片並上傳到 API，再更新 world JSON"""

import json, os, subprocess
from pathlib import Path

WORLDS_DIR = "/Users/a0/worldcraft/server/data/worlds"
TMP = "/tmp/wc_imgs"
API = "http://localhost:3001/api/upload"
os.makedirs(TMP, exist_ok=True)

UNS = "https://images.unsplash.com/photo-"

WORLD_MAP = {
    "world_1773369638927": "xia",
    "world_1773369642689": "waste",
    "world_1773369645926": "sea",
    "world_1773369649406": "space",
    "world_1773369652383": "steam",
    "world_1773369655533": "sky",
    "world_1773369659658": "norse",
    "world_1773369662715": "sh",
    "world_1773369665878": "jungle",
    "world_1773369669184": "noir",
}

COVER = {
    "xia":   UNS+"1470071459604-3b5ec3a7fe05?w=900&q=80",
    "waste": UNS+"1547623641-d2c56c03e2a7?w=900&q=80",
    "sea":   UNS+"1559827291-72ebba977661?w=900&q=80",
    "space": UNS+"1446776811953-b23d57bd21aa?w=900&q=80",
    "steam": UNS+"1518709268805-4e9042af9f23?w=900&q=80",
    "sky":   UNS+"1506905925346-21bda4d32df4?w=900&q=80",
    "norse": UNS+"1531366936337-7c912a4589a7?w=900&q=80",
    "sh":    UNS+"1545569341-9eb8b30979d9?w=900&q=80",
    "jungle":UNS+"1466442929976-97f336a657be?w=900&q=80",
    "noir":  UNS+"1477959858617-67f85cf4f1df?w=900&q=80",
}

BG = {
    "xia":   UNS+"1464822759023-fed622ff2c3b?w=1280&h=720&q=80&fit=crop",
    "waste": UNS+"1516911770560-d6c5c9a48d0f?w=1280&h=720&q=80&fit=crop",
    "sea":   UNS+"1534447677768-be436bb09401?w=1280&h=720&q=80&fit=crop",
    "space": UNS+"1444703686981-a3abbc4d4fe3?w=1280&h=720&q=80&fit=crop",
    "steam": UNS+"1605918321859-c6d1e02fcac6?w=1280&h=720&q=80&fit=crop",
    "sky":   UNS+"1519681393784-d120267933ba?w=1280&h=720&q=80&fit=crop",
    "norse": UNS+"1476514525535-07fb3b4ae5f1?w=1280&h=720&q=80&fit=crop",
    "sh":    UNS+"1544716278-ca5e3f4abd8c?w=1280&h=720&q=80&fit=crop",
    "jungle":UNS+"1448375240586-882707db888b?w=1280&h=720&q=80&fit=crop",
    "noir":  UNS+"1493770348161-369560ae357d?w=1280&h=720&q=80&fit=crop",
}

def dl_upload(url, key):
    fpath = f"{TMP}/{key}.jpg"
    # 用 curl 下載（自動跟重定向，忽略SSL錯誤）
    r = subprocess.run(
        ["curl", "-sL", "--max-time", "30", "-k", "-o", fpath, url],
        capture_output=True)
    if r.returncode != 0 or not os.path.exists(fpath) or os.path.getsize(fpath) < 1000:
        print(f"  ✗ 下載失敗: {url}")
        return ""
    # 上傳
    r2 = subprocess.run(
        ["curl", "-s", "-X", "POST", API, "-F", f"file=@{fpath};type=image/jpeg"],
        capture_output=True, text=True)
    try:
        return json.loads(r2.stdout).get("url", "")
    except:
        return ""

def patch(wid, cover, bg):
    p = Path(WORLDS_DIR) / f"{wid}.json"
    if not p.exists():
        print(f"  ✗ 找不到 {p}")
        return
    d = json.loads(p.read_text())
    if cover: d["world"]["cover_image_url"] = cover
    if bg:    d["world"]["map_background_url"] = bg
    p.write_text(json.dumps(d, ensure_ascii=False, indent=2))

for i, (wid, theme) in enumerate(WORLD_MAP.items(), 1):
    name = json.loads((Path(WORLDS_DIR)/f"{wid}.json").read_text())["world"]["world_name"]
    print(f"\n[{i}/10] {name}")

    print("  ↓ 封面...")
    c = dl_upload(COVER[theme], f"{theme}_c")
    print(f"  → {c or '(失敗)'}")

    print("  ↓ 地圖背景...")
    b = dl_upload(BG[theme], f"{theme}_b")
    print(f"  → {b or '(失敗)'}")

    patch(wid, c, b)
    print("  ✓ JSON 更新完成")

print("\n✅ 全部圖片上傳完畢")
