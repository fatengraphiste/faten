#!/usr/bin/env python3
"""Audio série Béto : voix part1 (fixe) + voix de la vidéo, musique avec ducking, pops/whoosh/déclics aux scènes"""
import subprocess, numpy as np, wave, sys, math
ep = int(sys.argv[1]); VF = {5: 4, 6: 4, 7: 5, 8: 6}.get(ep, ep); R = "/home/user/faten/comptoir-gep-video"; O = "/tmp/serie"; SR = 44100; T0 = 4.85
DUR = {1: 10.606, 2: 13.793, 3: 13.322, 4: 12.121, 5: 12.121, 6: 12.121, 7: 16.771, 8: 15.308}[ep]
POPS = {1: [0.1, 2.8, 4.55, 6.4, 7.45, 8.45], 2: [0.1, 3.65, 5.0, 7.2, 8.4, 9.55, 12.3], 3: [0.1, 3.55, 4.7, 6.8, 8.75, 10.85], 4: [0.1, 3.2, 4.5, 5.9, 7.3, 8.85, 9.7, 10.9], 5: [0.1, 4.4, 8.8], 6: [0.1, 4.4, 8.8], 7: [1.3, 2.4, 3.7, 6.43, 10.43, 13.39], 8: [0.1, 3.87, 7.7, 12.0]}[ep]
THUD = {1: [1.75], 2: [4.55], 3: [4.7 + 1.65], 4: [], 5: [], 6: [], 7: [], 8: []}[ep]
CS = T0 + DUR + 0.1; CE = CS + 2.4; TOTAL = round(CE + 5, 2)
def pop(f0=500, f1=1400, d=0.13, amp=0.5):
    n = int(SR * d); t = np.arange(n) / SR; f = f0 + (f1 - f0) * (t / d); return amp * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 22)
def thud():
    n = int(SR * 0.25); t = np.arange(n) / SR; return 0.7 * np.sin(2 * np.pi * (90 - 40 * t) * t) * np.exp(-t * 14)
sfx = np.zeros(int(SR * (TOTAL + 1)))
def put(sig, t0):
    i = int(t0 * SR); sfx[i:i + len(sig)] += sig[:max(0, len(sfx) - i)]
for t in [0.04, 0.68, 1.2, 4.2]: put(pop(), t)
for t in POPS: put(pop(700, 1700, 0.1, 0.3), T0 + t - 0.02)
for t in THUD: put(thud(), T0 + t)
put(pop(900, 2200, 0.25, 0.4), CS)
with wave.open(f"{O}/sfx{ep}.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(sfx, -1, 1) * 32767).astype("<i2").tobytes())
V = lambda i, d: f"[{i}:a]aresample={SR},aformat=channel_layouts=stereo,adelay={int(d*1000)}|{int(d*1000)},apad,atrim=0:{TOTAL}"
fc = (f"{V(0,0)}[p1];{V(1,T0)}[p2];[p1][p2]amix=inputs=2:normalize=0,asplit[v1][v2];"
      f"[2:a]aresample={SR},aformat=channel_layouts=stereo,atrim=0:{TOTAL},volume=0.5[m1];"
      f"[m1][v1]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=400[md];"
      f"[3:a]aresample={SR},aformat=channel_layouts=stereo,atrim=0:{TOTAL}[sx];"
      f"[4:a]aresample={SR},aformat=channel_layouts=stereo,volume=0.7,asplit=2[wa][wb];[wa]adelay=0|0[wa2];[wb]adelay=4160|4160[wb2];"
      f"[v2][md][sx][wa2][wb2]amix=inputs=5:normalize=0:weights=1.6 1.1 0.8 0.5 0.5,afade=t=out:st={TOTAL-1.2}:d=1.2[a]")
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", f"{R}/assets/serie/part1_fast.mp3", "-i", f"{R}/assets/serie/vid{VF}.mp3", "-i", f"{R}/assets/music_eleven_edu.mp3", "-i", f"{O}/sfx{ep}.wav", "-i", f"{R}/assets/whoosh.wav", "-filter_complex", fc, "-map", "[a]", "-t", str(TOTAL), "-c:a", "aac", "-b:a", "192k", f"{O}/audio{ep}.m4a"], check=True)
print("ok", ep, TOTAL)
