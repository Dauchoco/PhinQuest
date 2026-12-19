#!/usr/bin/env bash
# Sinh các file mẫu cho test. Chạy: bash tests/fixtures/make-fixtures.sh
set -euo pipefail
cd "$(dirname "$0")"
# Video 20 giây: hình màu + tiếng (tiếng xen kẽ hai cao độ cho giống hai người nói), H.264 + AAC
ffmpeg -y -loglevel error \
  -f lavfi -i "testsrc2=size=640x360:rate=25:duration=20" \
  -f lavfi -i "sine=frequency=220:duration=20" \
  -f lavfi -i "sine=frequency=330:duration=20" \
  -filter_complex "[1]volume='if(lt(mod(t,4),2),0.6,0)':eval=frame[a];[2]volume='if(gte(mod(t,4),2),0.6,0)':eval=frame[b];[a][b]amix=inputs=2:normalize=0[out]" \
  -map 0:v -map "[out]" -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest dialog.mp4
# Micro giả: tiếng to 3 giây
ffmpeg -y -loglevel error -f lavfi -i "sine=frequency=300:duration=3" -ar 48000 -ac 1 tone.wav
# Micro giả: im lặng 3 giây
ffmpeg -y -loglevel error -f lavfi -i "anullsrc=r=48000:cl=mono" -t 3 silence.wav
echo "Đã tạo dialog.mp4, tone.wav, silence.wav"
