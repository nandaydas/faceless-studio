#!/bin/bash
# tools/master.sh <in> <out>: -14 LUFS, true peak under -1.5; the picture is copied untouched
G=$(ffmpeg -hide_banner -i "$1" -af ebur128 -f null - 2>&1 | grep "I:" | tail -1 | awk '{print -14-$2}')
ffmpeg -y -v error -i "$1" -c:v copy -af "volume=${G}dB,aresample=192000,alimiter=limit=0.8:level=0:attack=3:release=60,aresample=48000" -c:a aac -b:a 256k -movflags +faststart "$2"
