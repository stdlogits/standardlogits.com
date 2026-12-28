#!/bin/zsh
# sheet.sh out.png cols cellw img...   — a contact sheet
out=$1; cols=$2; cw=$3; shift 3
n=$#; args=(); f=""; lay=""; i=0
for m in "$@"; do args+=(-i "$m"); f+="[$i:v]scale=${cw}:-2,setsar=1[v$i];"; i=$((i+1)); done
for ((k=0;k<n;k++)); do c=$((k%cols)); r=$((k/cols)); x="0"; for ((q=0;q<c;q++)); do x+="+w0"; done; y="0"; for ((q=0;q<r;q++)); do y+="+h0"; done; lay+="${lay:+|}${x}_${y}"; done
s=""; for ((k=0;k<n;k++)); do s+="[v$k]"; done
if [ $n -eq 1 ]; then ffmpeg -v error -y "${args[@]}" -vf "scale=${cw}:-2" "$out"; else ffmpeg -v error -y "${args[@]}" -filter_complex "${f}${s}xstack=inputs=${n}:layout=${lay}:fill=black" -frames:v 1 "$out"; fi
