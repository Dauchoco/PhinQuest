#!/usr/bin/env bash
# Video minh hoạ cho ảnh chụp trong hướng dẫn: hai nhân vật Tom và Lily, người đang nói được tô viền,
# phụ đề in sẵn ở dưới (để minh hoạ ô che phụ đề). Lời trùng thời gian với samplePhrases (bắt đầu từ giây 2).
# Chạy: bash tests/fixtures/make-guide-video.sh
set -euo pipefail
cd "$(dirname "$0")"
F=/usr/share/fonts/opentype/inter/Inter-SemiBold.otf
B=/usr/share/fonts/opentype/inter/Inter-Bold.otf
sub() { echo "drawtext=fontfile=$F:text='$1':fontsize=40:fontcolor=white:x=(w-text_w)/2:y=h-92:enable='between(t,$2,$3)'"; }
TOM="between(t,2,4)+between(t,7,8.5)"
LILY="between(t,4.5,6.5)+between(t,9,10.5)+between(t,11,13)"
VF="drawbox=x=0:y=470:w=1280:h=250:color=0xe8d7bd:t=fill,drawbox=x=0:y=455:w=1280:h=18:color=0xc9a97c:t=fill,\
drawbox=x=530:y=70:w=220:h=140:color=0xffffff:t=fill,drawbox=x=530:y=70:w=220:h=140:color=0x9c7b55:t=8,\
drawtext=fontfile=$B:text='At home':fontsize=30:fontcolor=0x6b5a45:x=583:y=122,\
drawbox=x=240:y=170:w=230:h=300:color=0xf4b740:t=fill:enable='$TOM',\
drawbox=x=260:y=190:w=190:h=150:color=0xf6d2b0:t=fill,drawbox=x=255:y=340:w=200:h=200:color=0x3f7cc8:t=fill,\
drawbox=x=300:y=245:w=22:h=22:color=0x2b2b2b:t=fill,drawbox=x=388:y=245:w=22:h=22:color=0x2b2b2b:t=fill,drawbox=x=325:y=295:w=60:h=10:color=0xb5523b:t=fill,\
drawbox=x=780:y=170:w=230:h=300:color=0xf4b740:t=fill:enable='$LILY',\
drawbox=x=800:y=190:w=190:h=150:color=0xf3cba6:t=fill,drawbox=x=790:y=175:w=210:h=40:color=0x6b3e26:t=fill,drawbox=x=795:y=340:w=200:h=200:color=0xe0567a:t=fill,\
drawbox=x=840:y=245:w=22:h=22:color=0x2b2b2b:t=fill,drawbox=x=928:y=245:w=22:h=22:color=0x2b2b2b:t=fill,drawbox=x=865:y=295:w=60:h=10:color=0xb5523b:t=fill,\
drawtext=fontfile=$B:text='Tom':fontsize=34:fontcolor=0x3b2f22:x=320:y=120,drawtext=fontfile=$B:text='Lily':fontsize=34:fontcolor=0x3b2f22:x=862:y=120,\
drawbox=x=0:y=628:w=1280:h=92:color=black@0.72:t=fill:enable='between(t,2,13)',\
$(sub 'Tom\: Do you have a pet?' 2 4),$(sub 'Lily\: Yes, I have a dog.' 4.5 6.5),$(sub 'Tom\: What is its name?' 7 8.5),\
$(sub 'Lily\: Its name is Max.' 9 10.5),$(sub 'Lily\: He is three years old.' 11 13)"
ffmpeg -y -loglevel error -f lavfi -i "color=c=0xfaf1e4:size=1280x720:rate=25:duration=20" \
  -f lavfi -i "sine=frequency=220:duration=20" -f lavfi -i "sine=frequency=330:duration=20" \
  -filter_complex "[0]$VF[v];[1]volume='if($TOM,0.6,0)':eval=frame[a];[2]volume='if($LILY,0.6,0)':eval=frame[b];[a][b]amix=inputs=2:normalize=0[out]" \
  -map "[v]" -map "[out]" -c:v libx264 -pix_fmt yuv420p -crf 30 -c:a aac -shortest guide-dialog.mp4
echo "Đã tạo guide-dialog.mp4"
