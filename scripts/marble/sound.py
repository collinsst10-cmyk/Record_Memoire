#!/usr/bin/env python3
"""CREW MARBLE 소리 굽기 — 실제 녹음(Kenney · Freesound 의 CC0 · 퍼블릭 도메인 연주)을 자르고 겹쳐 assets/marble/audio/ 에 mp3 로 저장
  python3 scripts/marble/sound.py <Kenney 묶음을 푼 폴더> [음악 원본 폴더]      (numpy · ffmpeg 필요)
  python3 scripts/marble/sound.py mix      이미 구운 효과음을 겹쳐 만드는 것(MIX)만 — 원본 묶음 없이도 됨
  묶음 폴더 이름: casino-audio impact-sounds interface-sounds music-jingles rpg-audio sci-fi-sounds ui-audio voiceover-pack · freesound(README 의 번호.mp3)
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
FS = lambda n, *a, **k: L(f"freesound/{n}.mp3", *a, **k)              # Freesound 의 실제 녹음(번호는 README)
low = lambda vol, at, rate=1.0: L(pizz(8), vol, at, rate)              # 피치카토 한 음
boom = lambda at, v=1.0, r=1.0: [FS(588198, .8 * v, at, r, cut=(0, .55), fade=(0, .2)), L(F + "lowFrequency_explosion_001.ogg", .4 * v, at, 1.5 * r, lp=1400)]  # 불꽃놀이 한 발
pops = lambda at, v=1.0: FS(588198, v, at, 1, cut=(.6, 2.6), fade=(.02, .8))                                       # 이어지는 불꽃
crowd = lambda at, v, d=2.2: FS(182571, v, at, 1, cut=(.55, .55 + d), fade=(.12, d * .6))                            # 환호
impact = lambda at, v=1.0: [FS(559529, .9 * v, at, 1.1, cut=(0, 1.5), fade=(0, 1)), FS(513694, .9 * v, at, 1, cut=(.08, .7), fade=(0, .3)), FS(703247, .4 * v, at + .03, 1.1, cut=(.04, 1.4), fade=(.01, 1))]  # 큰 것이 떨어져 박힘

SFX = {
    # 조작 — 자주 나므로 짧고 작게
    "press": [L("ui-audio/Audio/mouseclick1.ogg", .8), L(I + "impactWood_light_001.ogg", .25, 0, 1.3)],
    "release": [L("ui-audio/Audio/mouserelease1.ogg", .7)],
    "tap": [L(U + "select_001.ogg", .6), L(I + "impactGeneric_light_001.ogg", .3)],
    "open": [L(R + "bookOpen.ogg", .8, 0, 1.15)],
    "close": [L(R + "bookClose.ogg", .6, 0, 1.2)],
    # 주사위 · 말
    "double": [L(steel(10), .7, 0, RISE, cut=(0, .13), fade=(0, .05)), L(steel(10), .9, .14, RISE, cut=(0, .13), fade=(0, .05)), L(C + "chips-collide-1.ogg", .3, .02)],
    "hit": [note(.7, 0, 1.26), note(.8, .09, RISE), note(.9, .18, 2), L(U + "glass_004.ogg", .22, .18)],
    "hop-1": [L(C + "chip-lay-1.ogg", .8), L(I + "impactWood_light_001.ogg", .45, 0, 1.1)],
    "hop-2": [L(C + "chip-lay-2.ogg", .8), L(I + "impactWood_light_003.ogg", .45, 0, 1.1)],
    "hop-3": [L(C + "chip-lay-3.ogg", .8), L(I + "impactWood_light_004.ogg", .45, 0, 1.1)],
    "arrive": [L(I + "impactWood_medium_001.ogg", .7), L(I + "impactSoft_medium_000.ogg", .7), L(pizz(8), .35, .03)],
    "turn": [L(pizz(8), .8, 0, RISE)],
    # 헬스 404 — 들 때마다 나므로 짧게, 쇠와 쇠가 부딪히는 소리
    "lift-1": [L(I + "impactMetal_medium_001.ogg", .7), L(I + "impactSoft_medium_000.ogg", .5), L(I + "impactMetal_light_000.ogg", .22, .01, cut=(0, .12), fade=(0, .08))],
    "lift-2": [L(I + "impactMetal_medium_002.ogg", .7), L(I + "impactSoft_medium_001.ogg", .5), L(I + "impactMetal_light_001.ogg", .22, .01, cut=(0, .12), fade=(0, .08))],
    "lift-3": [L(I + "impactMetal_heavy_002.ogg", .7), L(I + "impactSoft_medium_002.ogg", .5), L(I + "impactMetal_light_002.ogg", .22, .01, cut=(0, .12), fade=(0, .08))],
    "clang-1": [L(I + "impactPlate_heavy_000.ogg", .9, 0, .82), L(I + "impactMetal_heavy_001.ogg", .6, .004, .8), L(I + "impactPlate_medium_000.ogg", .35, .05, .9)],
    "clang-2": [L(I + "impactPlate_heavy_002.ogg", .9, 0, .8), L(I + "impactMetal_heavy_000.ogg", .7, .004, .8), L(I + "impactPlate_medium_002.ogg", .35, .06, .88)],
    "plate": [L(R + "metalLatch.ogg", .45, 0, .9), L(I + "impactPlate_heavy_001.ogg", 1, .08, .78), L(I + "impactBell_heavy_000.ogg", .28, .08, .8, cut=(0, .9), fade=(0, .7)), L(I + "impactSoft_heavy_000.ogg", .6, .08)],
    # 돈
    "coin-1": [L(R + "handleCoins.ogg", .9), L(C + "chips-stack-1.ogg", .4, .1)],
    "coin-2": [L(R + "handleCoins2.ogg", .9), L(C + "chips-stack-3.ogg", .4, .1)],
    "coin-big": [FS(334969, .9, 0, 1.05, cut=(1.05, 2.5), fade=(.03, .8)), FS(842173, .7, 0, 1, cut=(.47, .9), fade=(0, .1)), L(R + "handleCoins2.ogg", .6, .16), L(C + "chips-stack-4.ogg", .4, .42)],
    "pay": [L(C + "chips-handle-5.ogg", .9), L(C + "chips-collide-2.ogg", .4, .16)],
    "pay-big": [L(I + "impactSoft_heavy_000.ogg", .8), L(C + "chips-handle-5.ogg", .9, .04), L(R + "handleCoins2.ogg", .7, .18, .92), L(C + "chips-collide-4.ogg", .5, .4)],
    "salary": [L(steel(15), .5), FS(209578, .7, .12, 1.05, cut=(0, .9), fade=(0, .4)), L(R + "handleCoins.ogg", .5, .35)],
    "tax": [FS(18623, .35, 0, 1.2, cut=(.75, 1.3), fade=(.02, .1)), FS(470710, .9, .42, 1, cut=(.62, 1), fade=(0, .1)), L(I + "impactWood_heavy_001.ogg", .5, .46), low(.5, .75, .8), low(.55, .93, .67)],
    "refund": [FS(209578, .8, 0, 1, cut=(0, 1.1), fade=(0, .4)), L(steel(10), .5, .2), L(steel(10), .6, .62, RISE), FS(334969, .45, .5, 1, cut=(1.05, 2.4), fade=(.05, .7))],
    # 땅 · 건물
    "buy": [FS(362624, .9, 0, 1, cut=(0, .18), fade=(0, .05)), L(I + "impactWood_medium_000.ogg", .5), FS(209578, .55, .14, 1.12, cut=(0, .8), fade=(0, .4)), L(steel(8), .3, .24)],
    "fall": [FS(222521, .8, 0, 1.05, cut=(.45, 2.7), fade=(.05, 1.1)), FS(567249, .6, .25, 1, cut=(0, 2), fade=(.05, 1)), L(F + "lowFrequency_explosion_001.ogg", .5, 0, 1.1)],
    "mono": [L(steel(10), .8), L(steel(10), .9, .36, RISE), L(pizz(10), .45, 0, 1), L(pizz(10), .5, .36, RISE), L(C + "chips-stack-5.ogg", .4, .8), note(.5, .78, 1.26), note(.6, .78, 2)],
    # 찬스카드
    "card-1": [L(C + "card-slide-1.ogg", .9)],
    "card-2": [L(C + "card-slide-5.ogg", .9)],
    "flip": [L(R + "bookFlip1.ogg", .5), L(C + "card-place-2.ogg", .9, .12)],
    "shuffle": [L(C + "card-shuffle.ogg", .9, cut=(0, 1.6), fade=(0, .3))],
    "good": [L(steel(8), .7, 0, RISE), L(U + "glass_004.ogg", .15, .1)],
    "bad": [L(steel(9), .7, 0, .84), L(I + "impactSoft_heavy_001.ogg", .7)],
    "gold": [L(C + "card-fan-1.ogg", .4), L(steel(10), .7, .05, RISE), L(steel(10), .8, .33, 2), L(pizz(10), .5, .05, RISE), L(U + "glass_004.ogg", .3, .1), L(U + "glass_004.ogg", .3, .45, 1.12), L(R + "handleCoins2.ogg", .35, .5)],
    "attack": [FS(719636, .6, 0, .9), L(I + "impactPunch_heavy_001.ogg", .8, .15), L(I + "impactMetal_heavy_001.ogg", .3, .15, .8), FS(486140, .8, .15, .85, cut=(0, 1), fade=(0, .6))],
    "guard": [L(I + "impactPlate_heavy_001.ogg", .8), L(I + "impactMetal_medium_002.ogg", .5, .01), note(.6, .12, RISE), note(.7, .22, 2)],
    # 부딪힘 · 도장 — 가락 없이 무게만
    "thud": [FS(513694, .8, 0, .95, cut=(.08, .6), fade=(0, .25)), FS(486140, .7, 0, .9, cut=(0, .7), fade=(0, .4)), L(I + "impactSoft_heavy_000.ogg", .6)],
    "slam": impact(0),
    "stamp": [FS(470710, .9, 0, 1, cut=(.67, 1), fade=(0, .1)), L(I + "impactPunch_medium_003.ogg", .6), L(I + "impactWood_medium_000.ogg", .4)],
    "heart": [FS(22440, .8, 0, 1.25), FS(22440, .4, 0, 1.9), L(I + "impactSoft_medium_000.ogg", .45, 0, 1.2)],
    "whoosh": [FS(877978, .9, 0, 1.1, cut=(.1, .8), fade=(.05, .3))],
    "flag": [FS(244982, .8, 0, 1, cut=(.07, .35), fade=(0, .1)), FS(507466, .6, .03, .9, cut=(.25, .7), fade=(.02, .15))],
    # 알림
    "myturn": [FS(879808, .55, 0, 1, cut=(0, 1), fade=(0, .6)), low(.6, .0, RISE), low(.7, .13, 2)],
    "nope": [low(.7, 0, .84), low(.75, .13, .67), L(I + "impactGeneric_light_001.ogg", .3)],
    # 미니게임 손맛(사용자 2027-01-02 「미니게임에서 손 맛을 살려줘」): 앞은 딱, 바로 뒤에 묵직하게
    "tile-1": [L(I + "impactPlate_heavy_001.ogg", .9, 0, .9), L(I + "impactMining_001.ogg", .8, 0, 1.1), L(I + "impactGlass_medium_001.ogg", .25, .01, .6)],
    "tile-2": [L(I + "impactPlate_heavy_003.ogg", .9, 0, .9), L(I + "impactMining_003.ogg", .8, 0, 1.1), L(I + "impactGlass_medium_003.ogg", .25, .01, .6)],
    "crumble": [L(I + "impactMining_000.ogg", 1, 0, .7), L(I + "impactPunch_heavy_002.ogg", 1, 0, .8)] + [L(I + f"impact{k}_00{n}.ogg", v, t, r) for k, n, v, t, r in [("Plate_heavy", 0, .8, .02, .8), ("Mining", 2, .6, .09, .9), ("Plate_medium", 1, .5, .15, 1), ("Plate_light", 2, .4, .24, .9), ("Mining", 4, .3, .31, 1.2), ("Plate_light", 4, .25, .42, 1.1)]] + [FS(513694, .8, 0, .95, cut=(.08, .6), fade=(0, .25))],
    "bash": [L(I + "impactPunch_heavy_000.ogg", 1, 0, .85), L(I + "impactPunch_medium_003.ogg", .7, 0, 1.3), L(I + "impactSoft_heavy_002.ogg", .7, .01, .8), FS(513694, .8, .01, 1, cut=(.08, .6), fade=(0, .3)), L(I + "impactTin_medium_002.ogg", .18, .05, .7)],
    "bat": [L(I + "impactWood_heavy_001.ogg", 1, 0, 1.5), L(I + "impactPlank_medium_002.ogg", .9, 0, 1.7), L(I + "impactWood_light_002.ogg", .6, 0, 2), L(I + "impactPunch_medium_001.ogg", .5, 0, 1.1)],
    "swing": [FS(877978, .9, 0, 1.9, cut=(.1, .8), fade=(.03, .25))],
    "slash": [FS(877978, .9, 0, 2.3, cut=(.1, .8), fade=(.01, .2), hp=500), L(I + "impactMetal_light_003.ogg", .5, .03, 2.1), L(I + "impactBell_heavy_002.ogg", .16, .04, 2.6, fade=(0, .5))],
    "knock": [FS(265003, .9, 0, 1, cut=(.28, .79), fade=(0, .05))],
    "rise": [low(.5, 0, 1), low(.55, .07, 1.26), low(.6, .14, RISE)],
    "free": [FS(879808, .6, 0, 1.1, cut=(0, 1.2), fade=(0, .7)), note(.5, .1, RISE), note(.6, .2, 2)],
    "boarding": [FS(244583, .9, 0, 1, cut=(0, 2.6), fade=(0, .5))],
    "whistle": [FS(538422, .9)],
    "count": [FS(668355, .8), L(I + "impactWood_light_000.ogg", .5, 0, 1.6)],
    "unlock": [FS(873133, .7, 0, 1.1, cut=(.45, .75), fade=(0, .05)), FS(873133, .9, .2, 1.1, cut=(1.15, 1.5), fade=(0, .1)), note(.5, .42, RISE), note(.6, .52, 2), FS(878614, .25, .5, 1, cut=(0, 1.1), fade=(0, .6))],
    # 순위 · 따라잡기 · 후반전 · 인기 여행지
    "crown": [FS(397355, .75), FS(878614, .3, .1, 1.1, cut=(0, 1.4), fade=(0, .8))],
    "catch": [FS(719636, .6, 0, 1.1), L(I + "impactPunch_heavy_001.ogg", .8, .12), FS(842173, .7, .2, 1, cut=(.47, .97), fade=(0, .1)), note(.45, .2, RISE), note(.55, .3, 2)],
    "miss": [FS(507466, .8, 0, .9, cut=(.27, .7), fade=(.02, .2)), low(.5, .2, 1), low(.5, .33, .75)],
    "half": [FS(486140, .8, 0, 1, cut=(0, .4), fade=(0, .1)), FS(486140, .85, .22, 1, cut=(0, .4), fade=(0, .1)), FS(486140, 1, .44, .9, cut=(0, 1.2), fade=(0, .7)), L(steel(10), .55, .44, RISE), L(steel(10), .65, .8, 2), L(C + "card-fan-1.ogg", .4, .5), crowd(.55, .55)],
    "hot": [FS(683179, .8, 0, 1, cut=(0, 1.3), fade=(.03, .7)), L(steel(10), .5, .12, RISE), note(.5, .54, 2)],
    "home": [FS(209578, .6, 0, 1, cut=(0, 1), fade=(0, .4)), L(steel(10), .55, .08, RISE), note(.5, .5, 2), crowd(.2, .4, 1.6)],
    "cure": [FS(462095, .7, 0, 1.1, cut=(0, 1.6), fade=(.01, .9)), note(.35, .05, RISE), note(.4, .15, 2)],
    # 찬스카드 공격마다 다른 소리
    "omen": [L(steel(9), .5, 0, .67), FS(486140, .7, 0, .75, cut=(0, 1.2), fade=(0, .8))],
    "zap": [L(F + "forceField_001.ogg", .4, 0, 1, fade=(0, .2)), FS(395378, .9, .06, 1.1, fade=(.02, .5)), L(I + "impactMetal_heavy_001.ogg", .3, 0, .7)],
    "wind": [FS(146932, .9, 0, 1.15, cut=(1.2, 4.4), fade=(.6, 1.6))],
    "germ": [FS(539823, .9, 0, .9, cut=(.9, 2.9), fade=(.05, .8)), low(.4, .1, .75), low(.4, .3, .71)],
    "quake": [FS(222521, .9, 0, 1.3, cut=(.5, 2.1), fade=(.12, .6), hp=180), FS(567249, .5, .1, .8, cut=(0, 1), fade=(.2, .5)), L(F + "lowFrequency_explosion_001.ogg", .25, 0, .8, fade=(.3, .5))],  # 무너지기(fall) 전에 땅이 흔들리는 동안
    "ufo": [FS(51751, .8, 0, .8, cut=(0, 1.1), fade=(.35, .5)), L(F + "spaceEngineLow_001.ogg", .5, 0, 1.2, cut=(0, 1.6), fade=(.3, .8))],
    "ufo-off": [FS(51751, .8, 0, 1.3, cut=(0, 1.3), fade=(.05, .8)), L(F + "spaceEngineSmall_001.ogg", .35, 0, 1.5, cut=(0, 1.2), fade=(.05, .7))],
    "beam": [FS(83482, .9, 0, 1, fade=(.02, .4)), FS(51751, .35, 0, .85, fade=(.02, .4))],
    # 마카오: 1단계 → 2단계 → 잭팟으로 갈수록 크게, 지면 칩이 쓸려 나감
    "step": [L(steel(8), .5, 0, RISE), FS(842173, .8, .05, 1, cut=(.47, .97), fade=(0, .1)), L(C + "chips-stack-1.ogg", .5, .15)],
    "step2": [FS(361346, .5, 0, 1.05, cut=(0, 1.3), fade=(.02, .7)), L(steel(10), .5, 0, RISE), L(steel(10), .6, .3, 2), L(C + "chips-handle-6.ogg", .5, .3)],
    "jackpot": [FS(361346, .75, 0, 1, cut=(0, 3.4), fade=(.02, 1.2)), L(steel(10), .5), L(steel(10), .6, .42, RISE), note(.5, .9, 2), crowd(.5, .6, 2.8), FS(334969, .6, .4, 1, cut=(1.05, 3.6), fade=(.1, 1.2))],
    "sweep": [L(C + "chips-handle-5.ogg", .9), L(C + "card-shove-1.ogg", .6, .05, .8), FS(619007, .55, .25, 1, cut=(.45, 2), fade=(.1, .8)), low(.4, .15, .75)],
    # 특별한 순간
    "levelup": [note(.7, 0), note(.75, .1, 1.26), note(.8, .2, RISE), L(steel(10), .8, .3, 2, cut=(0, .3), fade=(0, .15)), L(pizz(10), .4, 0, 2), L(U + "glass_004.ogg", .25, .3)],
    "alert": [L(I + "impactSoft_heavy_002.ogg", .9, 0, .7), L(pizz(3), .85), L(I + "impactSoft_heavy_002.ogg", .9, .48, .7), L(I + "impactSoft_heavy_002.ogg", 1, .96, .6), L(steel(3), .3)],
    # 나키메의 「띵」: 일본에서 녹음한 고토 한 줄을 비파 높이로 낮추고, 뜯는 순간의 딱딱한 소리를 한 겹 더(사용자 「'띵' 하는 소리도 살려주라」 2027-01-02)
    "pluck": [FS(364807, 1, 0, .56, cut=(14.49, 15.9), fade=(.002, .8), hp=90), FS(364807, .5, 0, 1.12, cut=(14.49, 14.7), fade=(.002, .15), hp=700), FS(364807, .35, .012, .28, cut=(14.49, 15.2), fade=(.002, .5), hp=60)],
    "bus": [L("opengameart/engine_start_up_01.wav", .9, 0, .74, fade=(.02, .5), lp=3200)],
    "plane": [FS(805169, .9, 0, 1, cut=(.6, 4), fade=(.35, 1.8))],
    "waves": [FS(442944, .9, 0, 1.15, cut=(1.3, 4.4), fade=(.5, 1.6)), low(.35, .1, 1), low(.4, .32, .84)],
    "olympics": [FS(538422, .4, 0, 1), L(steel(10), .55, .12), L(steel(10), .65, .54, RISE), note(.5, .96, 1.26), note(.5, .96, 2), crowd(.55, .5, 2.6)] + boom(.96) + boom(1.45, .8, 1.12),  # 0.96초 = 컷신(js/cut.js 의 HIT.oly)에서 불꽃이 터지는 때
    "firework": boom(0) + [pops(.35, .8)],
    "win": [L(steel(10), .6), L(steel(10), .7, .42, RISE), L(pizz(10), .4, 0), L(pizz(10), .4, .42, RISE), note(.6, .98), note(.5, .98, 1.26), note(.5, .98, RISE), note(.5, .98, 2), note(.5, 1.2, 2), L(steel(10), .6, 1.4, 2, cut=(0, .13), fade=(0, .06)), note(.6, 1.62), note(.6, 1.62, 1.26), note(.6, 1.62, RISE), note(.7, 1.62, 2), FS(182571, .9, .9, 1, cut=(.55, 3.6), fade=(.3, 1.6)), FS(361557, .5, 1.2, 1, cut=(.2, 3.6), fade=(.4, 1.8)), pops(2.2, .5)] + boom(1.62, .9),
    "lose": [L(steel(11), .45, 0, .89), low(.5, .62, .84), low(.55, .8, .67), FS(619007, .7, .15, 1, cut=(.45, 2.4), fade=(.1, .9))],
    "bankrupt": [FS(703247, .6, 0, 1, cut=(0, 1.8), fade=(0, 1.2)), L(C + "chips-collide-3.ogg", .5, .1), L(C + "chips-handle-3.ogg", .4, .25), L(steel(11), .5, .25, .75), FS(619007, .55, .45, .95, cut=(.45, 2.4), fade=(.1, .9)), L(I + "impactSoft_heavy_000.ogg", .7, 0, .8)],
}

# 예전 소리 그대로 쓰는 것(사용자 「주사위 던지는거랑 건물지을때 소리는 이전이 나은데」 2026-12-28): 겹치는 법도 굽는 법(finish, even 아님)도 처음 것. drop · pop 은 랜드마크 장면의 바람 소리와 불꽃
boom0 = lambda at, v=1.0, r=1.0: [L(F + "lowFrequency_explosion_001.ogg", .55 * v, at, 1.5 * r, lp=1400), L(F + "explosionCrunch_002.ogg", .16 * v, at + .05, 1.35 * r, hp=1500, fade=(.01, .5))]
AS_IS = {
    "dice-1": [L(C + "dice-throw-1.ogg", 1), L(I + "impactWood_light_000.ogg", .4, .02)],
    "dice-2": [L(C + "dice-throw-3.ogg", 1), L(I + "impactWood_light_002.ogg", .4, .02)],
    "shake": [L(C + "dice-shake-1.ogg", .9)],
    "build": [L(I + "impactWood_heavy_000.ogg", .9), L(I + "impactWood_heavy_002.ogg", .85, .15, 1.06), L(I + "impactWood_heavy_001.ogg", .9, .3, .97), L(I + "impactPlank_medium_002.ogg", .45, .31), L(steel(8), .4, .46, RISE)],
    "landmark": [L(I + "impactWood_heavy_000.ogg", .8), L(I + "impactWood_heavy_002.ogg", .8, .14), L(F + "lowFrequency_explosion_001.ogg", .5, .3, .9, lp=500), L(steel(10), .75, .34), L(steel(10), .85, .76, RISE), note(.6, 1.18, 1.26), note(.6, 1.18, 2), L(U + "glass_004.ogg", .15, 1.18)] + boom0(1.25, .7),
    "drop": [L(F + "thrusterFire_001.ogg", .9, 0, .75, cut=(0, 1.9), fade=(1.1, 1.3), lp=2600, hp=90), L(F + "spaceEngineLow_001.ogg", .35, 0, 1.25, cut=(0, 3.1), fade=(1, 1.4)), L(U + "glass_001.ogg", .16, .05, .52), L(U + "glass_001.ogg", .16, .4, .41)],
    "pop": boom0(0) + boom0(.42, .8, 1.15),
}

# 이미 구운 효과음(위의 SFX)을 다시 겹쳐 만드는 것. 새 녹음을 쓰지 않으므로 사용권은 겹친 소리와 같음(CC0)
B = lambda n, *a, **k: L(os.path.join(ROOT, "sfx", n + ".mp3"), *a, **k)
MIX = {
    # 추격전 · 올인
    "chase": [B("thud", .55, 0, .92), B("whoosh", .4, .16, 1.0), B("thud", .8, .37, .98), B("whoosh", .4, .48, 1.08), B("thud", .85, .69, 1.04), B("whoosh", .45, .76, .9), B("thud", 1, 1, .85), B("whistle", .5, 1.06, 1.04), B("rise", .4, 1.1, 1.12), B("omen", .35, 1, 1.1)],  # 쿵 셋 = 컷신(js/cut.js 의 HIT.chase)에서 1등 · 쫓는 사람들 · 도장이 닿는 때
    "chase-end": [B("whoosh", .45, 0, .85), B("free", .7, .1, .94), B("thud", .3, .1, 1.1)],
    "allin": [B("pay", .7, 0, .88), B("coin-big", .75, .1, .95), B("pay-big", .6, .22, 1.05), B("coin-1", .5, .4, .9), B("thud", 1, .62, .85), B("heart", .5, .98, .95), B("heart", .45, 1.42, .95)],
    "bounty": [B("stamp", .8), B("pay-big", .8, .06), B("coin-big", .6, .24, 1.04), B("coin-1", .5, .5, 1.1), B("rise", .3, .4)],
    "catch-top": [B("whoosh", .5, 0, 1.1), B("catch", .95, .08), B("coin-big", .55, .34), B("crown", .5, .42, 1.06, cut=(0, 1.3), fade=(0, .6))],
    # 결과 화면: 숫자가 올라가는 소리 · 이름표가 붙는 소리
    "tally": [B("coin-1" if i % 3 else "coin-2", .3 + i * .035, i * .085, .92 + i * .026, cut=(0, .16), fade=(0, .08)) for i in range(13)] + [B("coin-big", .7, 1.12, 1.05), B("hit", .35, 1.12)],
    "badge": [B("stamp", .7), B("rise", .4, .03, 1.12), B("cure", .22, .05, 1.2, cut=(0, .7), fade=(0, .4))],
    # 대기실 · 신호
    "join": [B("open", .5, 0, 1.1), B("myturn", .45, .06, 1.06), B("rise", .35, .1, 1.12)],
    "leave": [B("close", .7, 0, .92), B("miss", .35, .05, .95)],
    "ready": [B("stamp", .5, 0, 1.12), B("good", .6, .05, 1.06)],
    "signal": [B("tap", .5, 0, 1.2), B("turn", .6, 0, 1.33), B("turn", .7, .1, 1.78)],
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


def render(layers, last=None):
    out = np.zeros(int(SR * 6), np.float32); end = 0
    for l in layers:
        af = ",".join(([f"highpass=f={l['hp']}"] if l["hp"] else []) + ([f"lowpass=f={l['lp']}"] if l["lp"] else [])) or None
        x = decode(os.path.join(KENNEY, l["src"]), 1, af)[:, 0]; x = x / (np.abs(x).max() + 1e-9)
        if l["cut"]: x = x[int(l["cut"][0] * SR):int(l["cut"][1] * SR)]
        if l["rate"] != 1: x = np.interp(np.arange(0, len(x) - 1, l["rate"]), np.arange(len(x)), x).astype(np.float32)
        x = x * env(len(x), l["fade"]) * l["vol"]; k = int(l["at"] * SR); out[k:k + len(x)] += x; end = max(end, k + len(x))
    return (last or even)(out[:end])


def finish(x, peak=.84):
    live = np.flatnonzero(np.abs(x) > .004 * np.abs(x).max()); x = x[max(0, live[0] - 40):live[-1] + 400].copy()   # 앞뒤 무음을 잘라 누른 순간 바로 나게
    x *= env(len(x), (.001, .02)); x = np.tanh(x / np.abs(x).max() * 1.15)
    return (x / np.abs(x).max() * peak)[:, None]


def level(x):
    """휴대폰 스피커로 들리는 크기(dB): 귀(A 가중)와 작은 스피커가 못 내는 낮은 소리(350Hz 아래)를 셈한 뒤 가장 큰 0.08초"""
    f = np.fft.rfftfreq(len(x), 1 / SR); a = 1.2589 * 12194 ** 2 * f ** 4 / ((f ** 2 + 20.6 ** 2) * np.sqrt((f ** 2 + 107.7 ** 2) * (f ** 2 + 737.9 ** 2)) * (f ** 2 + 12194 ** 2) + 1e-9)
    y = np.fft.irfft(np.fft.rfft(x) * a / np.sqrt(1 + (350 / np.maximum(f, 1)) ** 6), len(x)); w = min(int(.08 * SR), len(x)); c = np.cumsum(np.r_[0, y ** 2])
    return 10 * np.log10((c[w:] - c[:-w]).max() / w + 1e-12)


def even(x, want=-18, peak=.9):
    """효과음은 모두 같은 크기로 들리게(크고 작음은 js/sound.js 의 SFX 표에서만 정함). 봉우리가 뾰족한 소리는 살짝 눌러서 맞춤"""
    x = finish(x)[:, 0]; g = 1.0
    for _ in range(12):
        y = np.tanh(x * g / peak) * peak; d = want - level(y)
        if abs(d) < .3 or g > 4: break
        g = min(4.01, g * 10 ** (d / 20))
    return y[:, None]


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
    mix = lambda: [encode(render(v), os.path.join(ROOT, "sfx", k + ".mp3"), 96) for k, v in MIX.items()]
    if KENNEY == "mix": mix(); print("겹친 효과음", len(MIX)); sys.exit()
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda kv: encode(render(kv[1]), os.path.join(ROOT, "sfx", kv[0] + ".mp3"), 96), SFX.items()))
        list(pool.map(lambda kv: encode(render(kv[1], finish), os.path.join(ROOT, "sfx", kv[0] + ".mp3"), 96), AS_IS.items()))
        list(pool.map(lambda a: voice(*a), [(k, v, w) for k, v in VOICE.items() for w in ("Female", "Male")])); mix()
        if len(sys.argv) > 2:
            for r in pool.map(lambda kv: music(*kv, sys.argv[2]), MUSIC.items()): print("곡", *r)
    print("효과음", len(SFX) + len(AS_IS) + len(MIX), "· 말", len(VOICE))
