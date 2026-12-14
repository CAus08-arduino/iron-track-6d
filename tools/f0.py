#!/usr/bin/env python3
"""Estima el tono fundamental medio (Hz) de un audio. Voz masculina grave ≈ 80-140 Hz, femenina ≈ 170-250 Hz."""
import subprocess, sys, numpy as np
def f0(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, dtype=np.float32)
    n = 640; hop = 320; vals = []
    lo, hi = 16000 // 400, 16000 // 70
    for i in range(0, len(x) - n, hop):
        fr = x[i:i + n] * np.hanning(n)
        if np.sqrt(np.mean(fr ** 2)) < 0.02: continue
        ac = np.correlate(fr, fr, 'full')[n - 1:]
        if ac[0] <= 0: continue
        seg = ac[lo:hi]; k = seg.argmax()
        if seg[k] / ac[0] > 0.4: vals.append(16000 / (k + lo))
    return float(np.median(vals)) if len(vals) > 5 else 0.0
if __name__ == '__main__':
    for p in sys.argv[1:]: print(round(f0(p)), p.split('/')[-1])
