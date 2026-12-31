#!/usr/bin/env python3
"""Audio vœux 2027 : musique + sons natifs des clips + tick d'année, chime message, whooshes, riser/éclat final"""
import subprocess, numpy as np, wave
R = "/home/user/faten/comptoir-gep-video"; U = "/root/.claude/uploads/52174de5-6caf-55ef-ac28-58080d10148d"; SR = 44100; TOTAL = 20.5
rng = np.random.default_rng(7)
sfx = np.zeros(int(SR * (TOTAL + 1)))
def put(sig, t0):
    i = int(t0 * SR); sfx[i:i + len(sig)] += sig[:max(0, len(sfx) - i)]
def tone(f, d, amp, dec=9):
    t = np.arange(int(SR * d)) / SR; return amp * np.sin(2 * np.pi * f * t) * np.exp(-t * dec)
def tick(big=False):
    out = np.zeros(int(SR * 0.4))
    for sg in [tone(1800, 0.08, 0.5, 40), tone(900, 0.12, 0.35, 28)] + ([tone(110, 0.35, 0.8, 8)] if big else []):
        out[:len(sg)] += sg
    return out
def whoosh(d=0.45, amp=0.35):
    n = int(SR * d); t = np.arange(n) / SR; x = rng.normal(0, 1, n)
    k = int(SR / 900); x = np.convolve(x, np.ones(k) / k, mode="same") * 3
    return amp * x * np.sin(np.pi * t / d) ** 2
def chime():
    a = tone(1318.5, 0.5, 0.45, 7) + tone(2637, 0.5, 0.15, 9); b = tone(1760, 0.7, 0.45, 6) + tone(3520, 0.7, 0.15, 8)
    out = np.zeros(int(SR * 1.3)); out[:len(a)] += a; out[int(0.16 * SR):int(0.16 * SR) + len(b)] += b; return out
def riser(d=1.0):
    n = int(SR * d); t = np.arange(n) / SR; f = 300 + 2500 * (t / d) ** 2; return 0.3 * np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / d)
def sparkle():
    out = np.zeros(int(SR * 1.2))
    for k, f in enumerate([1568, 1976, 2349, 2637, 3136, 3951]):
        s = tone(f, 0.5, 0.22, 7); i = int(k * 0.07 * SR); out[i:i + len(s)] += s
    return out
put(tick(), 0.30); put(tick(), 6.0); put(tick(True), 13.3); put(chime(), 13.32)
for t in [2.8, 5.8, 8.8, 11.8]: put(whoosh(), t)
put(riser(), 14.0); put(whoosh(0.5, 0.45), 14.9); put(sparkle(), 15.5); put(sparkle(), 17.0)
with wave.open("/tmp/ny/sfx.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(sfx, -1, 1) * 32767).astype("<i2").tobytes())
# sons natifs des clips (concaténés 5 x 3 s)
names = ["03b5dcc4-Contractor_working_on_laptop_2b5cbff8", "52b797d3-Man_knocks_on_blue_door_e56c4064", "2ec195b5-Woman_knocking_on_blue_door_cb03d0ce_1", "1a727a1c-Man_knocks_on_blue_door_3c213fa4", "1b2f26ff-Man_sending_WhatsApp_message_9c8c63e0"]
ins = []
for n in names: ins += ["-i", f"{U}/{n}.mp4"]
fc = "".join(f"[{i}:a]atrim=0:3,asetpts=PTS-STARTPTS,aresample={SR},aformat=channel_layouts=stereo[c{i}];" for i in range(5)) + "[c0][c1][c2][c3][c4]concat=n=5:v=0:a=1,volume=0.55,apad,atrim=0:%s[cl];" % TOTAL
fc += f"[5:a]aresample={SR},aformat=channel_layouts=stereo,volume=0.9,apad,atrim=0:{TOTAL}[m];[6:a]aresample={SR},aformat=channel_layouts=stereo,atrim=0:{TOTAL}[s];"
fc += f"[cl][m][s]amix=inputs=3:normalize=0:weights=1 1 1.1,afade=t=out:st={TOTAL-1.2}:d=1.2[a]"
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y"] + ins + ["-i", f"{R}/assets/music_newyear.mp3", "-i", "/tmp/ny/sfx.wav", "-filter_complex", fc, "-map", "[a]", "-c:a", "aac", "-b:a", "192k", "/tmp/ny/audio.m4a"], check=True)
print("ok")
