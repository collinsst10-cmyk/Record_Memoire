#!/usr/bin/env python3
"""CREW MARBLE — 우주맵 소리 굽기: 효과음 일곱 · 음악 세 곡. 모두 이 코드가 처음부터 만들어 내는 소리라 가져온 녹음도 남의 곡도 없음.
python3 scripts/marble/spacesound.py            → assets/marble/audio/sfx/space/*.mp3 · bgm/sp-*.mp3
주사위 · 건물 짓는 소리는 만들지 않음(사용자 「주사위 던지는거랑 건물지을때 소리는 이전이 나은데」 2026-12-28)."""
import os, subprocess, sys, wave
import numpy as np
SR = 44100; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/marble/audio"); rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
def env(d, a=.005, r=.2, k=0): t = T(d); return np.minimum(1, t / a) * np.minimum(1, np.maximum(0, d - t) / r) * np.exp(-k * t)
def lp(x, f):  # 부드러운 저역 통과(주파수 쪽에서)
    X = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (q / f) ** 4) ** .5, len(x))
def bp(x, lo, hi):
    X = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6; return np.fft.irfft(X / (1 + (q / hi) ** 4) ** .5 / (1 + (lo / q) ** 4) ** .5, len(x))
def bell(f, d=1.6, k=3.2, bright=1.0):  # 맑은 종(배음이 조금 어긋난 사인)
    t = T(d); x = sum(a * np.exp(-k * (1 + .7 * i) * t) * np.sin(2 * np.pi * f * m * t) for i, (m, a) in enumerate([(1, 1), (2.005, .42 * bright), (3.01, .2 * bright), (5.4, .09 * bright)])); return x * np.minimum(1, t / .003) * np.minimum(1, (d - t) / .05)
def pad(f, d, a=.6, r=.9, cut=1800, det=.004):
    t = T(d + r); y = np.zeros((len(t), 2)); e = np.minimum(1, t / a) * np.minimum(1, np.maximum(0, d + r - t) / r)
    for c, s in ((0, -1), (1, 1)):
        for j, k in enumerate((1 - det, 1, 1 + det * .8)):
            g = f * k * (1 + .0006 * s); ph = rng.random() * 6.28
            for h in range(1, 9):
                if g * h > cut * 2.4: break
                y[:, c] += np.sin(2 * np.pi * g * h * t + ph * h) / h ** 1.25 / (1 + (g * h / cut) ** 2)
    return y * e[:, None] / 3
def room(x, sec=2.2, wet=.25, seed=3):
    n = int(sec * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; out = np.zeros((len(x) + n, 2)); out[:len(x)] = x
    for c in range(2):
        ir = lp(r.standard_normal(n), 4200) * np.exp(-5.2 * t / sec) * np.minimum(1, t / .012); ir /= np.sqrt((ir ** 2).sum()); N = len(x) + n; out[:, c] += wet * np.fft.irfft(np.fft.rfft(x[:, c], N) * np.fft.rfft(ir, N), N)
    return out
class Mix:
    def __init__(s, d): s.y = np.zeros((int(d * SR), 2))
    def add(s, x, at=0, v=1, pan=0):
        i = int(at * SR); x = x if x.ndim == 2 else np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.2
        if i + len(x) > len(s.y): s.y = np.vstack([s.y, np.zeros((i + len(x) - len(s.y), 2))])
        s.y[i:i + len(x)] += x * v; return s
def save(name, y, rms, peak, rate):  # 평균 크기를 맞추되 꼭대기는 peak 를 넘지 않게(넘는 곳은 둥글게 누름)
    y = y - y.mean(0); g = 10 ** (rms / 20) / max(1e-9, np.sqrt((y ** 2).mean())); p = 10 ** (peak / 20); y = np.tanh(y * g / p) * p
    f = os.path.join(ROOT, name + ".mp3"); os.makedirs(os.path.dirname(f), exist_ok=True); w = "/tmp/_sp.wav"
    with wave.open(w, "wb") as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w, "-c:a", "libmp3lame", "-b:a", f"{rate}k", f], check=True); print(name, round(len(y) / SR, 2), os.path.getsize(f))

def noise(d): return rng.standard_normal(int(d * SR))
def sweepnoise(d, f0, f1, q=.5):  # 지나가는 바람: 잡음의 가운데 높이가 f0 → f1
    n = int(d * SR); out = np.zeros(n); N = 2048; win = np.hanning(N); x = noise(d + .1)
    for i in range(0, n - N, N // 4):
        f = f0 * (f1 / f0) ** (i / n); X = np.fft.rfft(x[i:i + N] * win); qf = np.fft.rfftfreq(N, 1 / SR) + 1; out[i:i + N] += np.fft.irfft(X * np.exp(-(np.log(qf / f) / q) ** 2), N) * win
    return out
def effects():
    m = Mix(.1)  # 월급: 햇빛이 반짝 — 올라가는 종 넷에 잔빛
    for i, n in enumerate((76, 80, 83, 88)): m.add(bell(hz(n), 1.1, 4), i * .075, .8, -.4 + i * .27)
    for i in range(7): m.add(bell(hz(95 + (0, 4, 7, 12)[i % 4]), .4, 9), .32 + i * .055, .16, rng.uniform(-.8, .8))
    save("sfx/space/salary", room(m.y, .9, .2)[:int(1.35 * SR)] * env(1.35, .001, .3)[:, None], -20.5, -6, 96)
    d = 2.6; t = T(d); up = np.minimum(1, t / .35) * np.minimum(1, (d - t) / 1.3) ** 1.5; f = 60 + 70 * (t / d) ** 1.5; rum = np.sin(2 * np.pi * np.cumsum(f) / SR) * .5  # 날아가기: 로켓
    body = bp(noise(d), 70, 900) * 1.2 + bp(noise(d), 900, 5000) * .35 * (t / d); m = Mix(d).add((body + rum) * up, 0, 1); m.add(sweepnoise(1.5, 400, 3800) * env(1.5, .5, .8), .15, .8, .2); save("sfx/space/plane", m.y, -21, -7, 96)
    d = .8; w = sweepnoise(d, 500, 6500, .45) * np.sin(np.pi * np.minimum(1, T(d) / d)) ** 1.4; m = Mix(.1)  # 화면 바뀜: 별 사이로 휙
    p = np.linspace(-1, 1, len(w)); m.add(np.stack([w * np.sqrt((1 - p) / 2), w * np.sqrt((1 + p) / 2)], 1), 0, 1.3)
    for i in range(6): m.add(bell(hz(88 + (0, 2, 4, 7, 9, 12)[i]), .4, 9), .1 + i * .07, .07, -.8 + i * .32)
    save("sfx/space/whoosh", m.y[:int(.95 * SR)], -24, -8, 96)
    m = Mix(.1)  # 발견: 맑은 종 둘과 여운
    m.add(bell(hz(79), 1.8, 2.6), 0, .8, -.15).add(bell(hz(86), 1.8, 2.4), .13, 1, .15).add(pad(hz(67), .5, .05, .9, 1400), 0, .12); save("sfx/space/found", room(m.y, 1.4, .3)[:int(1.9 * SR)] * env(1.9, .001, .6)[:, None], -21, -7, 96)
    m = Mix(.1); d = .22; t = T(d); th = np.sin(2 * np.pi * np.cumsum(190 * np.exp(-t * 16) + 62) / SR) * np.exp(-t * 17) + bp(noise(d), 500, 2600) * np.exp(-t * 45) * .5  # 땅 사기: 깃발을 꽂음(톡) + 밝은 두 음
    m.add(th, 0, 1.4).add(bp(noise(.25), 1500, 5200) * env(.25, .02, .2, 9), .06, .18).add(bell(hz(83), .8, 5), .12, .5, -.2).add(bell(hz(88), .9, 5), .22, .6, .2); save("sfx/space/buy", room(m.y, .6, .12)[:int(1.1 * SR)] * env(1.1, .001, .3)[:, None], -21, -4, 96)
    def beep(f, d=.085): return (np.sin(2 * np.pi * f * T(d)) + .25 * np.sin(4 * np.pi * f * T(d))) * env(d, .006, .03)  # 차례: 통신 신호
    save("sfx/space/turn", room(Mix(.1).add(beep(hz(81)), 0, 1).add(beep(hz(86), .11), .11, 1).y, .35, .1)[:int(.45 * SR)], -19.5, -9, 96)
    save("sfx/space/myturn", room(Mix(.1).add(beep(hz(81)), 0, .9).add(beep(hz(86)), .11, .9).add(bell(hz(93), .7, 5), .22, 1).add(bell(hz(88), .7, 5), .22, .5).y, .5, .15)[:int(1 * SR)] * env(1, .001, .3)[:, None], -22.5, -9, 96)

# 음악: chords = 마디마다 [밑음, 화음…]. 끝 여운을 처음에 겹쳐 이음매 없이 돎(되돌아가는 자리는 js/sound.js 의 BGM)
def song(name, bpm, chords, tune, style, rate=96):
    b = 60 / bpm; bar = 4 * b; L = bar * len(chords); m = Mix(L); dry = Mix(L)
    for i, (root, *ch) in enumerate(chords):
        t0 = i * bar; part = i / len(chords)
        for j, n in enumerate(ch): m.add(pad(hz(n), bar, .5 if style != "final" else .12, .9, 1500 if style == "tour" else 2000), t0, .17, 0)
        if style == "tour":
            dry.add(lp(pad(hz(root), bar * .95, .08, .4, 500)[:, 0], 420), t0, .5); arp = [ch[k % len(ch)] + 12 * (1 + k // len(ch)) for k in (0, 1, 2, 3, 4, 3, 2, 1)]
            for k, n in enumerate(arp): m.add(bell(hz(n), 1.3, 4, .6), t0 + k * b / 2, .13 if k % 4 else .18, np.sin(i * 1.3 + k) * .6)
        else:
            fast = style == "final"
            for k in range(8):
                n = root + (12 if k % 2 and not fast else 0) + (0 if k < 6 or not fast else (7, 10)[k - 6]); d = b * .42; x = sum(np.sin(2 * np.pi * hz(n) * h * T(d)) / h ** 1.3 for h in range(1, 7)) * env(d, .006, .08, 3); dry.add(lp(x, 900), t0 + k * b / 2, .34 if k % 2 else .44)
            pat = (0, 2, 1, 3, 2, 4, 3, 1, 0, 2, 1, 3, 4, 3, 2, 1)
            for k in range(16):
                n = ch[pat[k] % len(ch)] + 12 * (1 + pat[k] // len(ch)); m.add(bell(hz(n), .5, 9, .8), t0 + k * b / 4, .09 if k % 4 else .15, .6 * np.sin(k * .8 + i))
            kick = T(.22); kd = np.sin(2 * np.pi * np.cumsum(95 * np.exp(-kick * 26) + 44) / SR) * np.exp(-kick * 15)
            for k in range(4): dry.add(kd, t0 + k * b, .5 if fast or k % 2 == 0 else .3)
            hat = bp(noise(.06), 6000, 12000) * env(.06, .001, .03, 40); sn = bp(noise(.16), 900, 5200) * env(.16, .001, .08, 20)
            for k in range(8): dry.add(hat, t0 + k * b / 2, .1 if k % 2 else .05, .3)
            for k in (1, 3): dry.add(sn, t0 + k * b, .16 if fast else .1)
    at = 0
    for n, d in tune:  # 가락: 부드러운 피리 같은 소리
        if n:
            s = d * b; t = T(s + .25); vib = 1 + .0035 * np.sin(2 * np.pi * 5.1 * t) * np.minimum(1, t / .4); ph = 2 * np.pi * np.cumsum(hz(n) * vib) / SR; x = (np.sin(ph) + .28 * np.sin(2 * ph) + .1 * np.sin(3 * ph)) * np.minimum(1, t / .05) * np.minimum(1, (s + .25 - t) / .25); m.add(x, at * b, .2, .1).add(x, at * b + b * .75, .05, -.5)
        at += d
    assert abs(at - 4 * len(chords)) < 1e-6, (name, at)
    y = room(m.y, 2.8, .34); n = max(len(y), len(dry.y)); z = np.zeros((n, 2)); z[:len(y)] += y; z[:len(dry.y)] += dry.y; N = int(round(L * SR)); out = z[:N].copy(); rest = z[N:]
    while len(rest): k = min(N, len(rest)); out[:k] += rest[:k]; rest = rest[k:]
    save("bgm/" + name, np.vstack([out, out[:SR]]), -21.5, -3, rate); print("  a .3  b", round(.3 + N / SR, 4))
def music():
    C = dict(C=(36, 60, 64, 67, 71), G=(43, 59, 62, 67, 69), Am=(45, 60, 64, 67, 69), F=(41, 60, 65, 67, 69), Em=(40, 59, 62, 64, 67), Dm=(38, 60, 62, 65, 69), D=(38, 62, 66, 69, 73), Bm=(47, 62, 66, 69, 71), A=(45, 61, 64, 69, 71), E7=(40, 59, 62, 64, 68), Gm=(43, 58, 62, 67, 70), Eb=(39, 58, 63, 67, 70), Cm=(36, 60, 63, 67, 70), Bb=(46, 58, 62, 65, 70), Dmi=(38, 57, 62, 65, 69), A7=(45, 57, 61, 64, 67))
    g = lambda s: [C[x] for x in s.split()]
    song("sp-tour", 88, g("C Em F G Am Em F G C Em F G Am F Dm G F G Em Am F G C C"), [(76, 3), (79, 1), (83, 2), (79, 2), (81, 3), (79, 1), (74, 4), (76, 3), (72, 1), (71, 2), (74, 2), (72, 3), (69, 1), (74, 4),
        (79, 3), (76, 1), (83, 2), (86, 2), (84, 3), (81, 1), (79, 4), (76, 2), (79, 2), (81, 3), (79, 1), (77, 2), (74, 2), (74, 4), (0, 1), (81, 1), (84, 2), (83, 3), (79, 1), (79, 2), (83, 2), (84, 2), (81, 2), (77, 2), (81, 2), (79, 3), (74, 1), (76, 4), (0, 4)], "tour")
    song("sp-compete", 116, g("Am F C G Am F Dm E7 Am F C G F G Am Am F G Em Am F G C C Dm Am F G Dm Am E7 E7"), [(69, 1.5), (72, .5), (76, 2), (77, 1.5), (76, .5), (72, 2), (79, 1.5), (76, .5), (72, 2), (74, 4), (76, 1.5), (74, .5), (72, 2), (69, 1.5), (72, .5), (77, 2), (77, 1), (76, 1), (74, 2), (71, 4),
        (69, 1.5), (72, .5), (76, 2), (77, 1.5), (76, .5), (72, 2), (79, 1.5), (76, .5), (84, 2), (83, 4), (81, 2), (77, 2), (79, 2), (74, 2), (76, 4), (0, 4), (81, 1), (79, 1), (77, 2), (79, 1), (77, 1), (74, 2), (79, 2), (76, 2), (76, 4), (81, 1), (79, 1), (77, 2), (79, 1), (81, 1), (83, 2), (84, 4), (0, 4),
        (77, 2), (74, 2), (76, 2), (72, 2), (69, 2), (72, 2), (74, 4), (77, 2), (74, 2), (76, 2), (72, 2), (71, 4), (0, 4)], "compete")
    song("sp-final", 138, g("Dmi Dmi Bb C Dmi Dmi Gm A7 Dmi F Bb C Gm Dmi A7 A7 Bb C Dmi Dmi Gm Gm A7 A7"), [(0, 4), (74, 1), (77, 1), (81, 2), (82, 2), (81, 1), (77, 1), (79, 4), (0, 4), (74, 1), (77, 1), (81, 2), (82, 2), (79, 2), (76, 4),
        (77, 3), (76, 1), (72, 2), (77, 2), (74, 2), (77, 2), (79, 4), (82, 2), (79, 2), (81, 2), (77, 2), (76, 4), (0, 4), (82, 3), (81, 1), (79, 3), (77, 1), (77, 4), (0, 4), (82, 1), (81, 1), (79, 2), (79, 1), (77, 1), (74, 2), (73, 4), (0, 4)], "final")
if __name__ == "__main__":
    w = sys.argv[1:] or ["fx", "music"]; "fx" in w and effects(); "music" in w and music()
