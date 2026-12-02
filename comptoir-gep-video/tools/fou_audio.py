#!/usr/bin/env python3
"""Audio du reel « Dalle mixte – Mosquée à Fouchana » : musique rythmique 120 BPM (coupes sur les temps forts toutes les 2 s) + bruitages."""
import numpy as np, wave, subprocess
O = "/tmp/foot/out"; SR = 44100; SCENE = 2.0; NS = 11; END = SCENE * NS; TOTAL = END + 5.0
rng = np.random.default_rng(31); n = int(SR * TOTAL)
def buf(): return np.zeros(n)
def put(b, sig, t, g=1.0):
    i = int(t * SR)
    if 0 <= i < n: m = min(len(sig), n - i); b[i:i + m] += g * sig[:m]
def tt(d): return np.arange(int(SR * d)) / SR
def noise(d): return rng.standard_normal(int(SR * d))
def lp(x, fc):
    a = min(0.99, 2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s += a * (v - s); y[i] = s
    return y
def hp(x, fc): return x - lp(x, fc)
def env(d, a=0.005, k=8): t = tt(d); return np.minimum(1, t / a) * np.exp(-t * k)
def kick(): t = tt(0.3); return np.sin(2 * np.pi * np.cumsum(48 + 110 * np.exp(-t * 28)) / SR) * np.exp(-t * 10)
def clap(): return hp(noise(0.2), 900) * env(0.2, 0.002, 22) * 0.55
def hat(o=False): d = 0.14 if o else 0.045; return hp(noise(d), 6000) * env(d, 0.001, 22 if o else 90) * 0.33
def pluck(f, d=0.3, a=0.3): t = tt(d); y = 0.6 * np.sin(2 * np.pi * f * t) + 0.3 * np.sign(np.sin(2 * np.pi * f * t)); return a * y * np.exp(-t * 9)
def bass(f, d=0.45): t = tt(d); return 0.6 * np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.005) * np.exp(-t * 4.5)
def bell(f, d=1.0, a=0.35): t = tt(d); return a * (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) + 0.3 * np.sin(2 * np.pi * f * 5.4 * t)) * np.exp(-t * 3.2)
def pop(f0=500, f1=1500, d=0.12, a=0.45): t = tt(d); return a * np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * t / d) / SR) * np.exp(-t * 20)
def pad(freqs, d=2.0, a=0.12): t = tt(d); y = sum(np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t) for f in freqs); return a * y * np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.4) / len(freqs)
def whoosh(d=0.5):
    x = noise(d); t = tt(d); out = np.zeros_like(x); s = 0.0; fc = 250 + 5200 * (t / d) ** 1.6
    for i in range(len(x)): a = min(0.99, 2 * np.pi * fc[i] / SR); s += a * (x[i] - s); out[i] = x[i] - s
    return out * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2 * 0.55
def thud(): t = tt(0.35); return np.sin(2 * np.pi * np.cumsum(60 + 80 * np.exp(-t * 25)) / SR) * np.exp(-t * 9) * 0.9
mus = buf(); B = 0.5
ROOTS = [130.81, 110.0, 87.31, 98.0]; CH = [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]]
K, C_, H, HO = kick(), clap(), hat(), hat(True)
for b in range(int(END / B) + 1):
    t = b * B; bar = (b // 4) % 4; bi = b % 4; sc = int(t // SCENE)
    put(mus, K, t, 0.95); put(mus, H, t + B / 2, 0.85)
    if sc >= 1: put(mus, bass(ROOTS[bar]), t, 0.9)
    if sc >= 2 and bi in (1, 3): put(mus, C_, t, 0.85)
    if sc >= 2: put(mus, pluck(CH[bar][b % 3] * 2, 0.3, 0.2), t + B / 2, 0.9)
    if sc >= 4 and bi == 0: put(mus, pad(CH[bar], 2.0, 0.15), t, 1.0)
    if 7 <= sc <= 9: put(mus, H, t + B / 4, 0.5); put(mus, H, t + B * 0.75, 0.5)
    if bi == 3: put(mus, HO, t + B / 2, 0.8)
put(mus, pad([261.63, 329.63, 392.0, 523.25], 4.8, 0.22), END, 1.0)
for k in range(8): put(mus, bell(1046.5 * (1.0 + 0.25 * (k % 3)), 0.9, 0.15), END + 0.5 + 0.35 * k, 0.8)
fade = np.minimum(1, np.arange(n) / (SR * 0.15)) * np.minimum(1, (n - np.arange(n)) / (SR * 1.6)); mus *= fade
mus = mus / (np.abs(mus).max() + 1e-9) * 0.85
sfx = buf()
for i in range(1, NS + 1): put(sfx, whoosh(0.5), i * SCENE - 0.3, 0.7); put(sfx, clap() * 1.2, i * SCENE, 0.5)   # coupe sur le temps fort
put(sfx, pop(700, 1700), 0.15, 0.8)                                  # pastille « Mosquée à Fouchana »
for sc, t0 in [(0, 0.35), (2, 0.3), (4, 0.3), (6, 0.3), (8, 0.3), (10, 0.3)]: put(sfx, pop(500, 1500), sc * SCENE + t0, 0.85)
put(sfx, thud(), 0.35, 0.9)
put(sfx, bell(880, 1.0, 0.4), 8 * SCENE + 0.4, 0.9); put(sfx, bell(1318.5, 0.9, 0.3), 8 * SCENE + 0.6, 0.8)   # 266 m²
put(sfx, bell(1046.5, 1.0, 0.4), 10 * SCENE + 0.4, 0.9)              # devis
sfx = sfx / (np.abs(sfx).max() + 1e-9) * 0.95
mix = mus * 0.7 + sfx * 0.8; mix = mix / max(1.0, np.abs(mix).max() / 0.94)
with wave.open(O + "/fou_mix.wav", "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes())
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", O + "/fou_mix.wav", "-af", "aformat=channel_layouts=stereo", "-c:a", "aac", "-b:a", "192k", O + "/fou_audio.m4a"], check=True)
print("ok", TOTAL)
