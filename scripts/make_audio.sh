#!/bin/bash
# usage: make_audio.sh <en|ar> "text" out.wav [seconds]  (needs piper-tts, voices in $VOICES)
set -e
L=$1; T=$2; OUT=$3; SEC=${4:-7}
V=${VOICES:-voices}
M=$V/en_US-lessac-medium.onnx; [ "$L" = ar ] && M=$V/ar_JO-kareem-medium.onnx
echo "$T" | python3 -m piper -m $M -f /tmp/_raw.wav
ffmpeg -y -loglevel error -i /tmp/_raw.wav -af "apad=whole_dur=$SEC" -t $SEC -ar 44100 -ac 1 $OUT
