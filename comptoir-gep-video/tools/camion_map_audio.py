#!/usr/bin/env python3
"""Audio « camion GEP – carte de Tunisie » : voix1 + nouvelle voix (de benzart à tataouine…) + musique 120 BPM + bruitages calés sur les pins."""
import numpy as np, subprocess, wave
R = "/home/user/faten/comptoir-gep-video"; O = "/tmp/foot/out"; SR = 44100
HORN = 1.0; V2_OFF = HORN + 4.506; VD = 10.109375; END = V2_OFF + VD + 0.4; TOTAL = round(END + 5, 2)
L1, L2, EXP0, EXP1 = HORN + 1.38, HORN + 2.5, HORN + 3.0, HORN + 3.85
V = lambda x: V2_OFF + x
T = dict(zag=V(0.2), pins=(V(0.9), V(4.4)), routesOff=V(4.55), rural=V(4.95), city=V(5.65), wherever=V(6.2), dim=V(7.05), line1=V(7.16), time=V(8.38), quality=V(9.16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", R + "/assets/camion_voix1.mp3", "-i", R + "/assets/camion_voix2_new.mp3", "-filter_complex",
  "[0:a]aresample=44100,adelay=1000|1000,apad=pad_dur=0.3[a];[1:a]aresample=44100[b];[a][b]concat=n=2:v=0:a=1[o]", "-map", "[o]", "-ac", "1", O + "/cmap_voice.wav"], check=True)
rng = np.random.default_rng(9); n = int(SR * TOTAL)
def buf(): return np.zeros(n)
def put(b, sig, t, g=1.0):
    i = int(t * SR)
    if 0 <= i < n: m = min(len(sig), n - i); b[i:i + m] += g * sig[:m]
def tt(d): return np.arange(int(SR * d)) / SR
def noise(d): return rng.standard_normal(int(SR * d))
def hp(x, fc): a = min(0.99, 2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0; 
def filt_lp(x, fc):
    a = min(0.99, 2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s += a * (v - s); y[i] = s
    return y
def filt_hp(x, fc): return x - filt_lp(x, fc)
def env(d, a=0.005, k=8): t = tt(d); return np.minimum(1, t / a) * np.exp(-t * k)
def kick(): t = tt(0.3); return np.sin(2 * np.pi * np.cumsum(48 + 110 * np.exp(-t * 28)) / SR) * np.exp(-t * 10)
def clap(): return filt_hp(noise(0.2), 900) * env(0.2, 0.002, 22) * 0.55
def hat(o=False): d = 0.14 if o else 0.045; return filt_hp(noise(d), 6000) * env(d, 0.001, 22 if o else 90) * 0.33
def pluck(f, d=0.32, a=0.3): t = tt(d); y = 0.6 * np.sin(2 * np.pi * f * t) + 0.3 * np.sign(np.sin(2 * np.pi * f * t)); return a * y * np.exp(-t * 9)
def bass(f, d=0.45): t = tt(d); return 0.6 * np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.005) * np.exp(-t * 4.5)
def bell(f, d=1.0, a=0.35): t = tt(d); return a * (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) + 0.3 * np.sin(2 * np.pi * f * 5.4 * t)) * np.exp(-t * 3.2)
def pop(f0=500, f1=1500, d=0.12, a=0.45): t = tt(d); return a * np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * t / d) / SR) * np.exp(-t * 20)
def whoosh(d=0.6):
    x = noise(d); t = tt(d); out = np.zeros_like(x); s = 0.0; fc = 250 + 5200 * (t / d) ** 1.6
    for i in range(len(x)): a = min(0.99, 2 * np.pi * fc[i] / SR); s += a * (x[i] - s); out[i] = x[i] - s
    return out * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2 * 0.5
def tick(): t = tt(0.05); return np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 90) * 0.35
# ── musique ──
mus = buf(); B = 0.5; OFF = (T["pins"][0]) % B
ROOTS = [130.81, 110.0, 87.31, 98.0]; CH = [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]]
K, C_, H, HO = kick(), clap(), hat(), hat(True)
for b in range(int((TOTAL - OFF) / B) + 1):
    t = OFF + b * B; bar = (b // 4) % 4; bi = b % 4
    if t < 0: continue
    put(mus, K, t, 0.9); put(mus, H, t + B / 2, 0.8)
    if bi in (1, 3): put(mus, C_, t, 0.8)
    if bi == 3: put(mus, HO, t + B / 2, 0.8)
    put(mus, bass(ROOTS[bar]), t, 0.85); put(mus, pluck(CH[bar][b % 3] * 2, 0.3, 0.2), t + B / 2, 0.8)
r = filt_hp(noise(1.0), 1500) * (tt(1.0) / 1.0) ** 2 * 0.5; put(mus, r, V2_OFF - 0.95, 0.7)
imp = np.sin(2 * np.pi * np.cumsum(70 + 90 * np.exp(-tt(0.7) * 6)) / SR) * np.exp(-tt(0.7) * 4); put(mus, imp, V2_OFF + 0.05, 1.0); put(mus, imp, L1, 0.8); put(mus, imp, END, 1.0)
mus *= np.minimum(1, np.arange(n) / (SR * 0.2)) * np.minimum(1, (n - np.arange(n)) / (SR * 1.5)); mus = mus / (np.abs(mus).max() + 1e-9) * 0.8
# ── bruitages ──
sfx = buf()
# klaxon de camion « piiiip » (deux avertisseurs accordés en tierce, saturation douce, souffle d'air)
def horn(d=0.9):
    t = tt(d); vib = 1 + 0.004 * np.sin(2 * np.pi * 6 * t)
    y = sum(np.sign(np.sin(2 * np.pi * f * vib * t)) * 0.45 + np.sin(2 * np.pi * f * vib * t) * 0.55 for f in (349.2, 440.0)) / 2
    y = np.tanh(2.2 * y) * 0.7 + filt_hp(noise(d), 2000) * 0.04
    return y * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.08)
put(sfx, horn(0.9), 0.05, 1.0)
put(sfx, pop(700, 1700, 0.12, 0.35), L1, 0.9); put(sfx, pop(700, 1700, 0.12, 0.35), L2, 0.9)
put(sfx, whoosh(0.9), EXP0 - 0.15, 0.9)                                  # le couvercle bleu glisse vers le haut
th = np.sin(2 * np.pi * np.cumsum(70 + 80 * np.exp(-tt(0.4) * 25)) / SR) * np.exp(-tt(0.4) * 9); put(sfx, th, EXP0 + 0.7, 0.9)   # la planète se pose
put(sfx, whoosh(0.8), EXP0 + 0.3, 0.6); put(sfx, pop(600, 1800), EXP1, 0.7)                                # le camion arrive, logo
put(sfx, bell(1046.5, 1.0, 0.4), T["zag"] + 0.1, 0.9)                 # usine de Zaghouan
def zip_():
    x = filt_hp(filt_lp(noise(0.22), 4500), 1200); t = tt(0.22); return x * np.sin(np.pi * np.clip(t / 0.22, 0, 1)) * 0.35
N = 24; PT = [T["pins"][0] + (T["pins"][1] - T["pins"][0]) * k / (N - 1) for k in range(N)]
for tp in PT: put(sfx, zip_(), tp - 0.4, 0.8)                          # départ de chaque trajet
SC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.7, 1318.5]
for k, tp in enumerate(PT): put(sfx, pop(SC[k % 8] * (1 + 0.5 * (k // 8)), SC[k % 8] * 2.4, 0.1, 0.4), tp, 0.8)
for t0 in (T["rural"], T["city"], T["wherever"]): put(sfx, pop(500, 1500), t0, 0.8)
put(sfx, whoosh(0.7), T["routesOff"] - 0.05, 0.4)
for k in range(8): put(sfx, tick(), T["time"] + 0.1 + 0.09 * k, 0.6)                                      # tic-tac de l'horloge
put(sfx, pop(700, 1700), T["line1"], 0.7); put(sfx, pop(700, 1700), T["time"], 0.8)
put(sfx, bell(880, 1.0, 0.4), T["quality"] + 0.1, 0.9); put(sfx, bell(1760, 0.8, 0.3), T["quality"] + 0.45, 0.8)
put(sfx, whoosh(0.7), END - 0.4, 0.7)
sfx = sfx / (np.abs(sfx).max() + 1e-9) * 0.95
for nm, arr in [("music", mus), ("sfx", sfx)]:
    with wave.open(f"{O}/cmap_{nm}.wav", "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(arr, -1, 1) * 32767).astype("<i2").tobytes())
fc = (f"[0:a]aresample={SR},aformat=channel_layouts=stereo,apad,atrim=0:{TOTAL},asplit[v1][v2];"
      f"[1:a]aresample={SR},aformat=channel_layouts=stereo,atrim=0:{TOTAL},volume=0.5[m1];[m1][v1]sidechaincompress=threshold=0.03:ratio=5:attack=10:release=250[md];"
      f"[2:a]aresample={SR},aformat=channel_layouts=stereo,atrim=0:{TOTAL}[sx];"
      f"[v2][md][sx]amix=inputs=3:normalize=0:weights=1.6 1.1 0.8,afade=t=out:st={TOTAL-1.2}:d=1.2[a]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", O + "/cmap_voice.wav", "-i", O + "/cmap_music.wav", "-i", O + "/cmap_sfx.wav", "-filter_complex", fc, "-map", "[a]", "-t", str(TOTAL), "-c:a", "aac", "-b:a", "192k", O + "/cmap_audio.m4a"], check=True)
print("ok", TOTAL)
