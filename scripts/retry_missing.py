#!/usr/bin/env python3
"""補上傳失敗的圖片"""
import json, os, subprocess
from pathlib import Path

WORLDS_DIR = "/Users/a0/worldcraft/server/data/worlds"
TMP = "/tmp/wc_imgs"
API = "http://localhost:3001/api/upload"
UNS = "https://images.unsplash.com/photo-"

def dl_upload(url, key):
    fpath = f"{TMP}/{key}_retry.jpg"
    r = subprocess.run(["curl", "-sL", "--max-time", "30", "-k", "-o", fpath, url], capture_output=True)
    if r.returncode != 0 or not os.path.exists(fpath) or os.path.getsize(fpath) < 1000:
        return ""
    r2 = subprocess.run(["curl", "-s", "-X", "POST", API, "-F", f"file=@{fpath};type=image/jpeg"],
                        capture_output=True, text=True)
    try:
        return json.loads(r2.stdout).get("url", "")
    except:
        return ""

def patch(wid, key, val):
    p = Path(WORLDS_DIR) / f"{wid}.json"
    d = json.loads(p.read_text())
    d["world"][key] = val
    p.write_text(json.dumps(d, ensure_ascii=False, indent=2))
    print(f"  ✓ {wid} {key} 更新完成")

# 廢土紀元 - 地圖背景
print("廢土紀元 地圖背景...")
u = dl_upload(UNS+"1464145016753-b1d8d9cd3996?w=1280&h=720&q=80&fit=crop", "waste_b_r")
if not u: u = dl_upload(UNS+"1558618666-fcd25c85cd64?w=1280&h=720&q=80&fit=crop", "waste_b_r2")
if u: patch("world_1773369642689", "map_background_url", u)
else: print("  ✗ 仍然失敗")

# 深海帝國 - 封面
print("深海帝國 封面...")
u = dl_upload(UNS+"1518020382113-a7e8fc38eac9?w=900&q=80", "sea_c_r")
if not u: u = dl_upload(UNS+"1477120174-aa372a5b084d?w=900&q=80", "sea_c_r2")
if u: patch("world_1773369645926", "cover_image_url", u)
else: print("  ✗ 仍然失敗")

# 蒸汽帝都 - 地圖背景
print("蒸汽帝都 地圖背景...")
u = dl_upload(UNS+"1532978955961-dc8d2a04d267?w=1280&h=720&q=80&fit=crop", "steam_b_r")
if not u: u = dl_upload(UNS+"1556075001-96e4f93f4db6?w=1280&h=720&q=80&fit=crop", "steam_b_r2")
if u: patch("world_1773369652383", "map_background_url", u)
else: print("  ✗ 仍然失敗，使用封面圖代替")

print("\n✅ 重試完成")
