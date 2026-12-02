#!/bin/bash
# Downloads CC0 assets (Quaternius) and tools (Rhubarb, Piper voices). No login needed.
set -e
cd "$(dirname "$0")/.."
mkdir -p assets/char tools voices /tmp/_dl
bash scripts/itch_download.sh quaternius universal-base-characters /tmp/_dl/ubc.zip Standard
unzip -qo /tmp/_dl/ubc.zip -d /tmp/_dl/ubc
B="/tmp/_dl/ubc/Universal Base Characters[Standard]"
cp "$B/Base Characters/Godot - UE/"* assets/char/
cp "$B/Hairstyles/Origin at 0/glTF (Godot)/"{Hair_SimpleParted,Eyebrows_Regular}.* assets/char/
cp assets/char/T_Eye_Normal.png assets/char/T_Eye_Normal_png.png
cp assets/char/T_Hair_1_Normal.png assets/char/T_Hair_1_Normal_png.png
bash scripts/itch_download.sh quaternius universal-animation-library /tmp/_dl/ual.zip Standard
unzip -qo /tmp/_dl/ual.zip -d /tmp/_dl/ual
cp /tmp/_dl/ual/*/Unreal-Godot/UAL1_Standard.glb assets/
curl -sL -o tools/rhubarb.zip https://github.com/DanielSWolf/rhubarb-lip-sync/releases/download/v1.14.0/Rhubarb-Lip-Sync-1.14.0-Linux.zip
unzip -qo tools/rhubarb.zip -d tools
H=https://huggingface.co/rhasspy/piper-voices/resolve/main
for v in en/en_US/lessac/medium/en_US-lessac-medium ar/ar_JO/kareem/medium/ar_JO-kareem-medium; do
  curl -sL -o voices/$(basename $v).onnx $H/$v.onnx; curl -sL -o voices/$(basename $v).onnx.json $H/$v.onnx.json; done
echo done
