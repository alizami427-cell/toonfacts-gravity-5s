#!/usr/bin/env bash
# Encode frames + mix -> 1080x1920 30fps MP4, then QA.  bash finish.sh "Maraton Olimpiade 1904"
set -e
T="${1:-Maraton-Olimpiade-1904}"
mkdir -p out
F="out/${T// /-}.mp4"

# Measure integrated loudness so we apply ONE linear gain to -14 LUFS + -1.5 dBFS limiter (preserves exact voice:music ratio!)
MEAS=$(ffmpeg -i mix_raw.wav -af "ebur128=peak=true" -f null - 2>&1 | grep -E "^\s+I:" | tail -1 | awk '{print $2}')
GAIN=$(python3 -c "print(f'{-14.0 - float(\"$MEAS\"):.2f}')")
echo "measured_I=${MEAS} LUFS -> linear_gain=${GAIN} dB + -1.5 dBFS limiter"
ffmpeg -v error -y -i mix_raw.wav -af "volume=${GAIN}dB,alimiter=limit=-1.5dB:attack=3:release=50:level=false" -ar 48000 -ac 2 mix.wav

ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg -i mix.wav \
  -map 0:v:0 -map 1:a:0 \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -shortest -movflags +faststart "$F"

ffprobe -v error -show_entries format=duration -show_entries stream=width,height,r_frame_rate -of compact "$F"
echo "--- QA (empty = no black/frozen spans)"
ffmpeg -i "$F" -vf "freezedetect=n=0.0005:d=0.4,blackdetect=d=0.05" -an -f null - 2>&1 | grep -E "freeze_start|black_start" || true
ffmpeg -i "$F" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
ffmpeg -v error -y -i "$F" -vf "fps=0.6,scale=180:-1,tile=8x5" -frames:v 1 out/qa_sheet.jpg
echo "$F"
