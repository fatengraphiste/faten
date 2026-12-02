#!/usr/bin/env python3
"""Audio du reel Fouchana v2 : musique ElevenLabs (143,6 BPM) montée en 3 morceaux calés sur les mesures + bruitages synchronisés (coupes, héros, textes)."""
import numpy as np, wave, subprocess
O = "/tmp/foot/out"; M = "/tmp/fou/music2.mp3"; SR = 44100
BPM = 143.6; BEAT = 60 / BPM; PLAN = 12 * BEAT; HOOK = 8 * BEAT; NP = 8; END = HOOK + NP * PLAN; TOTAL = END + 5.0
DROP = 26.70; BAR = 4 * BEAT
A0 = DROP - HOOK; A1 = DROP + 16 * BAR; B0 = DROP + 8 * BAR     # A : 2 mesures de montée + 16 mesures de drop ; B : on rejoue les 8 dernières mesures
fc = (f"[0:a]atrim={A0}:{A1},asetpts=PTS-STARTPTS[a];[0:a]atrim={B0}:{A1},asetpts=PTS-STARTPTS[b];[0:a]atrim={A1}:{A1+5.6},asetpts=PTS-STARTPTS,afade=t=out:st=3.6:d=2[c];"
      f"[a][b]acrossfade=d=0.03:c1=tri:c2=tri[ab];[ab][c]concat=n=2:v=0:a=1[o]")
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", M, "-filter_complex", fc, "-map", "[o]", "-ar", str(SR), "-ac", "2", O + "/fou2_music.wav"], check=True)
with wave.open(O + "/fou2_music.wav") as w: mus = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").reshape(-1, 2) / 32768.0
n = int(SR * TOTAL); mus = mus[:n] if len(mus) >= n else np.vstack([mus, np.zeros((n - len(mus), 2))])
rng = np.random.default_rng(3)
def tt(d): return np.arange(int(SR * d)) / SR
def lp(x, fc_):
    a = min(0.99, 2 * np.pi * fc_ / SR); y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s += a * (v - s); y[i] = s
    return y
def whoosh(d=0.5):
    x = rng.standard_normal(int(SR * d)); t = tt(d); out = np.zeros_like(x); s = 0.0; f = 250 + 5200 * (t / d) ** 1.6
    for i in range(len(x)): a = min(0.99, 2 * np.pi * f[i] / SR); s += a * (x[i] - s); out[i] = x[i] - s
    return out * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2 * 0.5
def thud(): t = tt(0.3); return np.sin(2 * np.pi * np.cumsum(55 + 70 * np.exp(-t * 25)) / SR) * np.exp(-t * 10) * 0.8
def pop(f0=500, f1=1500, d=0.12, a=0.4): t = tt(d); return a * np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * t / d) / SR) * np.exp(-t * 20)
def bell(f, d=1.0, a=0.3): t = tt(d); return a * (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) + 0.3 * np.sin(2 * np.pi * f * 5.4 * t)) * np.exp(-t * 3.2)
sfx = np.zeros(n)
def put(sig, t, g=1.0):
    i = int(t * SR)
    if 0 <= i < n: m = min(len(sig), n - i); sfx[i:i + m] += g * sig[:m]
Wh, Th = whoosh(), thud()
put(pop(700, 1700), 0.2, 0.9)                                          # pastille Mosquée à Fouchana
for k in range(4): put(Th, k * 2 * BEAT, 0.7)                          # flashs du hook
put(pop(500, 1500), 2 * BEAT + 0.3, 0.8)                               # texte « notre intervention »
for k in range(NP):
    T = HOOK + k * PLAN
    put(Wh, T + 4 * BEAT - 0.35, 0.6)                                  # les médias partent, le héros s'agrandit
    put(Th, T, 0.6)                                                    # liaison : le héros rétrécit dans la grille
    for i in range(1, 4): put(pop(500 + 120 * i, 1300 + 200 * i, 0.08, 0.25), T + i * 0.5 * BEAT + 0.3, 0.6)   # cellules qui arrivent
    if k in (0, 1, 2, 7): put(pop(500, 1500), T + 6 * BEAT, 0.8)         # texte du plan
put(bell(1046.5, 1.2, 0.4), END + 0.4, 0.9); put(bell(1318.5, 1.0, 0.3), END + 0.8, 0.8)    # outro
sfx = sfx / (np.abs(sfx).max() + 1e-9) * 0.9
mix = mus * 0.95 + sfx[:, None] * 0.35
mix = mix / max(1.0, np.abs(mix).max() / 0.94)
with wave.open(O + "/fou2_mix.wav", "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes())
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", O + "/fou2_mix.wav", "-c:a", "aac", "-b:a", "192k", O + "/fou2_audio.m4a"], check=True)
print("ok", round(TOTAL, 2), "END", round(END, 2))
