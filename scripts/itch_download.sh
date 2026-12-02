#!/bin/bash
# usage: itch_download.sh <creator> <game-slug> <out.zip> [name-substring]
# Downloads a free (CC0) itch.io file without login.
set -e
C=$1; G=$2; OUT=$3; PAT=${4:-}
B=https://$C.itch.io/$G; J=$(mktemp)
curl -s -c $J -o $J.html $B
CS=$(grep -o 'csrf_token" value="[^"]*' $J.html | head -1 | sed 's/.*value="//')
U=$(curl -s -b $J -X POST --data-urlencode "csrf_token=$CS" $B/download_url | python3 -c "import json,sys;print(json.load(sys.stdin)['url'])")
K=${U##*/download/}
curl -s -b $J "$U" -o $J.dl
ID=$(python3 - "$PAT" $J.dl <<'PY'
import re,sys
pat,h=sys.argv[1],open(sys.argv[2]).read()
for m in re.finditer(r'data-upload_id="(\d+)".{0,400}?title="([^"]*)"',h,re.S):
    if pat in m.group(2): print(m.group(1)); break
PY
)
FU=$(curl -s -b $J -X POST --data-urlencode "csrf_token=$CS" "$B/file/$ID?source=game_download&as_props=1&after_download_lightbox=true&download_token=$K" | python3 -c "import json,sys;print(json.load(sys.stdin)['url'])")
curl -sL "$FU" -o "$OUT"
