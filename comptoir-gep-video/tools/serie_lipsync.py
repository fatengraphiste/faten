#!/usr/bin/env python3
"""Visèmes par image (30 fps) pour part1 + vid1/2/3 -> remotion/src/beto/serie_data.ts"""
import numpy as np, subprocess, json
R = "/home/user/faten/comptoir-gep-video"
def vis(path):
    raw = subprocess.check_output(["ffmpeg", "-nostdin", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", "44100", "-"])
    y = np.frombuffer(raw, dtype=np.float32); sr = 44100; fps = 30; dur = len(y) / sr; n = int(dur * fps) + 1
    r = np.array([np.sqrt(np.mean(y[int(i / fps * sr):int((i + 1) / fps * sr)] ** 2)) * 4 if len(y[int(i / fps * sr):int((i + 1) / fps * sr)]) else 0 for i in range(n)])
    rs = np.convolve(r, [0.25, 0.5, 0.25], mode="same")
    return dur, "".join("c" if v < 0.10 else "m" if v < 0.30 else "o" if v < 0.65 else "O" for v in rs)
out = "// généré par tools/serie_lipsync.py\n"
for k in ["part1_fast", "vid1", "vid2", "vid3", "vid4", "vid5", "vid6"]:
    d, v = vis(f"{R}/assets/serie/{k}.mp3"); print(k, round(d, 3), len(v))
    out += f'export const DUR_{k.upper().replace("_FAST","")} = {d:.3f};\nexport const VIS_{k.upper().replace("_FAST","")} = "{v}";\n'
open(R + "/remotion/src/beto/serie_data.ts", "w").write(out)
