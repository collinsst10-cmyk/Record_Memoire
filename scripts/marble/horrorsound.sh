#!/bin/bash
# 공포맵 음악 · 효과음 굽기. 재료는 심야 승강기(assets/elevator/audio)의 CC0 녹음. 사용: bash horrorsound.sh (저장소 맨 위에서, ffmpeg 필요)
# 음악은 한 바퀴를 3초 겹쳐 이어 붙임 → 되돌아가는 자리(sound.js 의 BGM): a = 4, b = 한 바퀴 − 3 + 4
set -e; I=assets/elevator/audio; O=assets/marble/audio; T=$(mktemp -d)
ffmpeg -v error -y -stream_loop 1 -i $I/b_box.mp3 -stream_loop 3 -i $I/drone.mp3 -filter_complex "[1]volume=-10dB[d];[0][d]amix=inputs=2:duration=first:normalize=0,atrim=0:80" $T/tour.wav
ffmpeg -v error -y -stream_loop 1 -i $I/b_cello.mp3 -stream_loop 3 -i $I/b_deep.mp3 -filter_complex "[1]volume=-3dB[d];[0][d]amix=inputs=2:duration=first:normalize=0,atrim=0:100" $T/compete.wav
ffmpeg -v error -y -stream_loop 1 -i $I/b_bow.mp3 -stream_loop 2 -i $I/b_deep.mp3 -stream_loop 6 -i $I/n_hum.mp3 -filter_complex "[1]volume=2dB[d];[0][d][2]amix=inputs=3:duration=first:normalize=0,atrim=0:62" $T/final.wav
for x in tour:-20 compete:-19 final:-18; do f=${x%:*}; ffmpeg -v error -y -i $T/$f.wav -t 8 -i $T/$f.wav -filter_complex "[0][1]acrossfade=d=3:c1=qsin:c2=qsin,loudnorm=I=${x#*:}:TP=-3,aresample=44100" -ac 2 -b:a 64k $O/bgm/hz-$f.mp3; done
s() { local st=$(python3 -c "print('%.2f'%($3-.25))"); ffmpeg -v error -y -t 0$3 -i $I/$2.mp3 -af "apad=whole_dur=3.5,loudnorm=I=$4:TP=-3,atrim=0:0$3,afade=t=out:st=$st:d=0.25" -ac 1 -ar 44100 -b:a 80k $O/sfx/hz-$1.mp3; } # 이름 · 원본 · 길이(초) · 크기
s whisper whisper 2.8 -22; s door open 1.7 -21; s handle handle 0.86 -24; s doll rattle1 0.73 -24; s lamp buzz 1.6 -25; s breath breath 2.6 -22; s knock knock1 1.7 -22; s far far 2.4 -23; s slam slam1 1.6 -18; s note note 3.4 -22
# 강령술에서 귀신이 나오는 순간(사용자 2027-01-03 「귀신을 더 무섭게」): 부딪는 소리 + 찢는 현 + 비명 + 바닥을 울리는 낮은 소리를 한 박에 겹침
m() { local n=$1 len=$2 lufs=$3 g=$4; shift 4; local a=(); for f in "$@"; do a+=(-i $I/$f.mp3); done; ffmpeg -v error -y "${a[@]}" -f lavfi -i "aevalsrc=exp(-3.2*t)*sin(2*PI*(38*t+9*(1-exp(-6*t)))):d=2:s=44100" -filter_complex "$g,apad=whole_dur=3.5,loudnorm=I=$lufs:TP=-1.5,atrim=0:0$len,afade=t=out:st=$(python3 -c "print('%.2f'%($len-.35))"):d=0.35[o]" -map "[o]" -ac 1 -ar 44100 -b:a 96k $O/sfx/hz-$n.mp3; }
m ghost 2.4 -14 "[0]volume=1dB[a];[1]highpass=f=260,volume=-5dB[b];[2]volume=3dB[c];[3]volume=1dB[d];[a][b][c][d]amix=inputs=4:normalize=0,alimiter=limit=.9" sting scream bang
m blow .9 -21 "[0]volume=2dB[a];[1]highpass=f=500,volume=4dB[b];[2]volume=-60dB[c];[a][b][c]amix=inputs=3:normalize=0" cut s_breath
m behind .8 -22 "[0]volume=6dB[a];[1]volume=-60dB[b];[a][b]amix=inputs=2:normalize=0" neck
m crack .9 -22 "[0]volume=3dB[a];[1]adelay=260:all=1,volume=5dB[b];[2]volume=-60dB[c];[a][b][c]amix=inputs=3:normalize=0" neck1 neck2
m feet 1 -20 "[0]volume=2dB[a];[1]adelay=330:all=1,volume=6dB[b];[2]adelay=600:all=1,volume=9dB[c];[3]volume=-60dB[d];[a][b][c][d]amix=inputs=4:normalize=0" r_bare1 r_bare2 r_bare3
