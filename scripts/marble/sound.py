#!/usr/bin/env python3
"""CREW MARBLE 소리 굽기 — 실제 녹음(Kenney CC0 · 퍼블릭 도메인 연주)을 자르고 겹쳐 assets/marble/audio/ 에 mp3 로 저장
  python3 scripts/marble/sound.py <Kenney 묶음을 푼 폴더> [음악 원본 폴더]      (numpy · ffmpeg 필요)
  묶음 폴더 이름: casino-audio impact-sounds interface-sounds music-jingles rpg-audio sci-fi-sounds ui-audio voiceover-pack
새 효과음 = SFX 에 한 줄(겹마다 L(파일, 크기, 시작 초, 높이, …)), 새 곡 = MUSIC 에 한 줄. 출처는 assets/marble/audio/README.md 에 함께 적음
"""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np

SR = 44100
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "marble", "audio")
KENNEY = sys.argv[1] if len(sys.argv) > 1 else "."


def decode(path, ch=1, af=None):
    cmd = ["ffmpeg", "-v", "error", "-i", path] + (["-af", af] if af else []) + ["-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).reshape(-1, ch)


def encode(x, path, kbps):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", str(x.shape[1]), "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", f"{kbps}k", path], input=x.astype(np.float32).tobytes(), check=True)


def L(src, vol=1.0, at=0.0, rate=1.0, cut=None, fade=None, lp=0, hp=0):
    """한 겹. cut 원본에서 쓸 구간(초) · fade (들어올 때, 나갈 때) · lp/hp 높은/낮은 소리 깎기(Hz)"""
    return dict(src=src, vol=vol, at=at, rate=rate, cut=cut, fade=fade, lp=lp, hp=hp)


C, I, U, J, R, F = "casino-audio/Audio/", "impact-sounds/Audio/", "interface-sounds/Audio/", "music-jingles/Audio/", "rpg-audio/Audio/", "sci-fi-sounds/Audio/"
steel = lambda n: f"{J}Steel jingles/jingles_STEEL{n:02d}.ogg"      # 스틸 드럼 — 이 게임의 「목소리」. 10번 = 레 미 파# 솔
pizz = lambda n: f"{J}Pizzicato jingles/jingles_PIZZI{n:02d}.ogg"
RISE = 1.4983                                                        # 완전5도 위: 10번을 이어 붙이면 레 장음계가 끝까지 올라감
note = lambda vol, at, rate=1.0: L(steel(10), vol, at, rate, cut=(0, .13), fade=(0, .05))
boom = lambda at, v=1.0, r=1.0: [L(F + "lowFrequency_explosion_001.ogg", .55 * v, at, 1.5 * r, lp=1400), L(F + "explosionCrunch_002.ogg", .16 * v, at + .05, 1.35 * r, hp=1500, fade=(.01, .5))]  # 불꽃놀이
swell = lambda at, d, v: L(F + "thrusterFire_000.ogg", v, at, .8, cut=(.5, .5 + d * .8), fade=(d * .45, d * .5), lp=1500, hp=180)  # 파도 한 번

SFX = {
    # 조작 — 자주 나므로 짧고 작게
    "press": [L("ui-audio/Audio/mouseclick1.ogg", .8), L(I + "impactWood_light_001.ogg", .25, 0, 1.3)],
    "release": [L("ui-audio/Audio/mouserelease1.ogg", .7)],
    "tap": [L(U + "select_001.ogg", .6), L(I + "impactGeneric_light_001.ogg", .3)],
    "open": [L(R + "bookOpen.ogg", .8, 0, 1.15)],
    "close": [L(R + "bookClose.ogg", .6, 0, 1.2)],
    # 주사위 · 말
    "dice-1": [L(C + "dice-throw-1.ogg", 1), L(I + "impactWood_light_000.ogg", .4, .02)],
    "dice-2": [L(C + "dice-throw-3.ogg", 1), L(I + "impactWood_light_002.ogg", .4, .02)],
    "shake": [L(C + "dice-shake-1.ogg", .9)],
    "double": [L(steel(10), .7, 0, RISE, cut=(0, .13), fade=(0, .05)), L(steel(10), .9, .14, RISE, cut=(0, .13), fade=(0, .05)), L(C + "chips-collide-1.ogg", .3, .02)],
    "hit": [note(.7, 0, 1.26), note(.8, .09, RISE), note(.9, .18, 2), L(U + "glass_004.ogg", .22, .18)],
    "hop-1": [L(C + "chip-lay-1.ogg", .8), L(I + "impactWood_light_001.ogg", .45, 0, 1.1)],
    "hop-2": [L(C + "chip-lay-2.ogg", .8), L(I + "impactWood_light_003.ogg", .45, 0, 1.1)],
    "hop-3": [L(C + "chip-lay-3.ogg", .8), L(I + "impactWood_light_004.ogg", .45, 0, 1.1)],
    "arrive": [L(I + "impactWood_medium_001.ogg", .7), L(I + "impactSoft_medium_000.ogg", .7), L(pizz(8), .35, .03)],
    "turn": [L(pizz(8), .8, 0, RISE)],
    # 돈
    "coin-1": [L(R + "handleCoins.ogg", .9), L(C + "chips-stack-1.ogg", .4, .1)],
    "coin-2": [L(R + "handleCoins2.ogg", .9), L(C + "chips-stack-3.ogg", .4, .1)],
    "coin-big": [L(R + "handleCoins.ogg", .9), L(R + "handleCoins2.ogg", .8, .16), L(C + "chips-handle-6.ogg", .6, .2), L(C + "chips-stack-4.ogg", .6, .42), L(I + "impactPlate_light_000.ogg", .35, .02)],
    "pay": [L(C + "chips-handle-5.ogg", .9), L(C + "chips-collide-2.ogg", .4, .16)],
    "pay-big": [L(I + "impactSoft_heavy_000.ogg", .8), L(C + "chips-handle-5.ogg", .9, .04), L(R + "handleCoins2.ogg", .7, .18, .92), L(C + "chips-collide-4.ogg", .5, .4)],
    "salary": [L(steel(15), .55), L(R + "handleCoins.ogg", .7, .1), L(C + "chips-stack-1.ogg", .4, .3)],
    "tax": [L(R + "bookFlip2.ogg", .7), L(I + "impactPunch_medium_003.ogg", .9, .22), L(I + "impactWood_heavy_001.ogg", .5, .22), L(pizz(9), .4, .42, .8)],
    "refund": [L(steel(10), .6), L(steel(10), .7, .42, RISE), L(R + "handleCoins.ogg", .7, .2), L(R + "handleCoins2.ogg", .7, .5), L(C + "chips-handle-6.ogg", .5, .7)],
    # 땅 · 건물
    "buy": [L(R + "bookPlace2.ogg", .7), L(I + "impactPunch_medium_003.ogg", .8, .07), L(I + "impactWood_medium_000.ogg", .5, .07), L(steel(8), .4, .2)],
    "build": [L(I + "impactWood_heavy_000.ogg", .9), L(I + "impactWood_heavy_002.ogg", .85, .15, 1.06), L(I + "impactWood_heavy_001.ogg", .9, .3, .97), L(I + "impactPlank_medium_002.ogg", .45, .31), L(steel(8), .4, .46, RISE)],
    "landmark": [L(I + "impactWood_heavy_000.ogg", .8), L(I + "impactWood_heavy_002.ogg", .8, .14), L(F + "lowFrequency_explosion_001.ogg", .5, .3, .9, lp=500), L(steel(10), .75, .34), L(steel(10), .85, .76, RISE), note(.6, 1.18, 1.26), note(.6, 1.18, 2), L(U + "glass_004.ogg", .15, 1.18)] + boom(1.25, .7),
    "fall": [L(F + "explosionCrunch_000.ogg", .5, 0, .85, lp=2500), L(I + "impactPlank_medium_001.ogg", .7, .05, .85), L(I + "impactWood_heavy_003.ogg", .7, .2, .8), L(I + "impactMining_001.ogg", .4, .3)],
    "mono": [L(steel(10), .8), L(steel(10), .9, .36, RISE), L(pizz(10), .45, 0, 1), L(pizz(10), .5, .36, RISE), L(C + "chips-stack-5.ogg", .4, .8), note(.5, .78, 1.26), note(.6, .78, 2)],
    # 찬스카드
    "card-1": [L(C + "card-slide-1.ogg", .9)],
    "card-2": [L(C + "card-slide-5.ogg", .9)],
    "flip": [L(R + "bookFlip1.ogg", .5), L(C + "card-place-2.ogg", .9, .12)],
    "shuffle": [L(C + "card-shuffle.ogg", .9, cut=(0, 1.6), fade=(0, .3))],
    "good": [L(steel(8), .7, 0, RISE), L(U + "glass_004.ogg", .15, .1)],
    "bad": [L(steel(9), .7, 0, .84), L(I + "impactSoft_heavy_001.ogg", .7)],
    "gold": [L(C + "card-fan-1.ogg", .4), L(steel(10), .7, .05, RISE), L(steel(10), .8, .33, 2), L(pizz(10), .5, .05, RISE), L(U + "glass_004.ogg", .3, .1), L(U + "glass_004.ogg", .3, .45, 1.12), L(R + "handleCoins2.ogg", .35, .5)],
    "attack": [L(C + "card-shove-1.ogg", .8, 0, .9), L(I + "impactPunch_heavy_001.ogg", .9, .13), L(I + "impactMetal_heavy_001.ogg", .4, .13, .8), L(F + "lowFrequency_explosion_001.ogg", .35, .13, 1.2, lp=400)],
    "guard": [L(I + "impactPlate_heavy_001.ogg", .8), L(I + "impactMetal_medium_002.ogg", .5, .01), note(.6, .12, RISE), note(.7, .22, 2)],
    # 특별한 순간
    "levelup": [note(.7, 0), note(.75, .1, 1.26), note(.8, .2, RISE), L(steel(10), .8, .3, 2, cut=(0, .3), fade=(0, .15)), L(pizz(10), .4, 0, 2), L(U + "glass_004.ogg", .25, .3)],
    "alert": [L(I + "impactSoft_heavy_002.ogg", .9, 0, .7), L(pizz(3), .85), L(I + "impactSoft_heavy_002.ogg", .9, .48, .7), L(I + "impactSoft_heavy_002.ogg", 1, .96, .6), L(steel(3), .3)],
    "plane": [L(F + "thrusterFire_001.ogg", .9, 0, .75, cut=(0, 1.9), fade=(1.1, 1.3), lp=2600, hp=90), L(F + "spaceEngineLow_001.ogg", .35, 0, 1.25, cut=(0, 3.1), fade=(1, 1.4)), L(U + "glass_001.ogg", .16, .05, .52), L(U + "glass_001.ogg", .16, .4, .41)],  # 끝 두 줄: 기내 알림음 「딩 동」
    "waves": [swell(0, 1.7, .8), swell(1.2, 2, .6), L(steel(8), .22, .5)],
    "olympics": [L(F + "thrusterFire_002.ogg", .5, 0, 1.1, cut=(0, 1), fade=(.08, .8), lp=3000, hp=200), L(steel(10), .7, .3), L(steel(10), .8, .72, RISE), note(.6, 1.14, 1.26), note(.6, 1.14, 2)] + boom(1.15) + boom(1.62, .8, 1.15) + boom(2, .9, .92),
    "firework": boom(0) + boom(.42, .8, 1.15),
    "win": [L(steel(10), .8), L(steel(10), .9, .42, RISE), L(pizz(10), .5, 0), L(pizz(10), .5, .42, RISE), note(.8, .98), note(.7, .98, 1.26), note(.7, .98, RISE), note(.7, .98, 2), note(.7, 1.2, 2), L(steel(10), .8, 1.4, 2, cut=(0, .13), fade=(0, .06)), note(.8, 1.62), note(.8, 1.62, 1.26), note(.8, 1.62, RISE), note(.9, 1.62, 2), L(R + "handleCoins.ogg", .5, 1.65), L(C + "chips-handle-6.ogg", .5, 1.9)] + boom(1.62, .9) + boom(2.1, .7, 1.15) + boom(2.5, .8, .95),
    "lose": [L(steel(11), .8, 0, .89), L(steel(9), .6, .62, .75), L(I + "impactSoft_heavy_001.ogg", .4, .62)],
    "bankrupt": [L(C + "chips-handle-3.ogg", .7), L(C + "chips-collide-3.ogg", .5, .3), L(steel(11), .75, .15, .75), L(I + "impactSoft_heavy_000.ogg", .8, .8, .8)],
}

# 아나운서: 같은 성우가 녹음한 말만(없는 말은 넣지 않음)
VOICE = {"start": ["ready", "go"], "levelup": ["level_up"], "landmark": ["congratulations"], "gold": ["power_up"], "alert": ["hurry_up"], "final": ["final_round"], "over": ["game_over"], "win": ["you_win"], "lose": ["you_lose"], "tie": ["its_a_tie"]}

# 배경음악: start 부터 시작해 b 에 닿으면 a 로 돌아감(이음매는 이 코드가 겹쳐 구움). 파일 안의 되돌아갈 자리는 loops.json
MUSIC = {
    "tour": dict(src="figaro.mp3", start=0, a=6.86, b=117.18, comp=3),
    "compete": dict(src="salt.flac", start=0, a=8.70, b=100.00, comp=3),
    "final": dict(src="king.flac", start=84, a=105.44, b=143.42, comp=2.2),
}


def env(n, fade):
    e = np.ones(n, np.float32)
    if fade:
        i, o = int(fade[0] * SR), int(fade[1] * SR)
        if i: e[:min(i, n)] *= np.sin(np.linspace(0, np.pi / 2, i, dtype=np.float32))[:n]
        if o: e[-min(o, n):] *= np.cos(np.linspace(0, np.pi / 2, o, dtype=np.float32))[-n:]
    return e


def render(layers):
    out = np.zeros(int(SR * 6), np.float32); end = 0
    for l in layers:
        af = ",".join(([f"highpass=f={l['hp']}"] if l["hp"] else []) + ([f"lowpass=f={l['lp']}"] if l["lp"] else [])) or None
        x = decode(os.path.join(KENNEY, l["src"]), 1, af)[:, 0]; x = x / (np.abs(x).max() + 1e-9)
        if l["cut"]: x = x[int(l["cut"][0] * SR):int(l["cut"][1] * SR)]
        if l["rate"] != 1: x = np.interp(np.arange(0, len(x) - 1, l["rate"]), np.arange(len(x)), x).astype(np.float32)
        x = x * env(len(x), l["fade"]) * l["vol"]; k = int(l["at"] * SR); out[k:k + len(x)] += x; end = max(end, k + len(x))
    return finish(out[:end])


def finish(x, peak=.84):
    live = np.flatnonzero(np.abs(x) > .004 * np.abs(x).max()); x = x[max(0, live[0] - 40):live[-1] + 400].copy()   # 앞뒤 무음을 잘라 누른 순간 바로 나게
    x *= env(len(x), (.001, .02)); x = np.tanh(x / np.abs(x).max() * 1.15)
    return (x / np.abs(x).max() * peak)[:, None]


def music(name, m, folder):
    x = decode(os.path.join(folder, m["src"]), 2, f"acompressor=threshold=-30dB:ratio={m['comp']}:attack=60:release=900:makeup=1"); s = lambda t: int(t * SR)
    fade, tail, more = s(.45), s(.1), s(.3)                       # b 바로 앞 0.45초에 걸쳐 a 앞의 소리로 바뀜 → 되돌아가도 끊기지 않음. 뒤 0.3초는 mp3 여백용
    y = np.concatenate([x[s(m["start"]):s(m["b"])], x[s(m["a"]):s(m["a"]) + more]]).copy(); e = s(m["b"]) - s(m["start"])
    t = np.linspace(0, np.pi / 2, fade, dtype=np.float32)[:, None]; k = s(m["a"])
    y[e - tail - fade:e - tail] = y[e - tail - fade:e - tail] * np.cos(t) + x[k - tail - fade:k - tail] * np.sin(t); y[e - tail:e] = x[k - tail:k]
    if m["start"]: y[:s(1.5)] *= np.linspace(0, 1, s(1.5), dtype=np.float32)[:, None] ** 2
    r = subprocess.run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "ebur128=framelog=quiet", "-f", "null", "-"], input=y.tobytes(), capture_output=True).stderr.decode()
    gain = 10 ** ((-18 - float(r.rsplit("I:", 1)[1].split("LUFS")[0])) / 20); y *= gain; over = np.abs(y).max()
    if over > .9: y = np.where(np.abs(y) > .7, np.sign(y) * (.7 + .2 * np.tanh((np.abs(y) - .7) / .2)), y)
    encode(y, os.path.join(ROOT, "bgm", name + ".mp3"), 96); return name, round(m["a"] - m["start"], 3), round(m["b"] - m["start"], 3), round(float(over), 2)


def voice(k, parts, who):
    gap = np.zeros(int(.12 * SR), np.float32); a = []
    for p in parts: a += [finish(decode(os.path.join(KENNEY, "voiceover-pack", who, p + ".ogg"))[:, 0], 1)[:, 0], gap]
    encode(finish(np.concatenate(a[:-1])), os.path.join(ROOT, "voice", f"{k}.mp3" if who == "Female" else f"{k}-m.mp3"), 80)


if __name__ == "__main__":
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda kv: encode(render(kv[1]), os.path.join(ROOT, "sfx", kv[0] + ".mp3"), 96), SFX.items()))
        list(pool.map(lambda a: voice(*a), [(k, v, w) for k, v in VOICE.items() for w in ("Female", "Male")]))
        if len(sys.argv) > 2:
            for r in pool.map(lambda kv: music(*kv, sys.argv[2]), MUSIC.items()): print("곡", *r)
    print("효과음", len(SFX), "· 말", len(VOICE))
