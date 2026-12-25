"""Cue sheet -> sfx.wav. Frames at 30 fps. Voice and effects only: there is no music anywhere in this file.
usage: python audio.py work/sfx.wav"""
import sys, wave, numpy as np
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import synth as s
from synth import SR, filt, norm
import synth2 as q
# --- settings picked by scoring variations with an audio model (CLAP) against plain-English labels
_fit = lambda x, d: s.fade(x[:int(d * SR)], .001, min(.03, d / 4)) if d and len(x) > d * SR else x
s.wood = lambda f=210, d=.24, seed=35, hard=1.: _fit(q.wood3(f, d, seed), d)
s.slam = lambda seed=49, f=150: q.slam3(dict(f=f), seed)
s.stone = lambda size=1., seed=53: q.stone3(size, seed)
s.thud = lambda size=1., seed=31: q.thud3(size, seed)
s.punch = lambda seed=47: q.punch3(seed)
s.subhit = lambda d=1.1, seed=105: q.boom3(d, seed)
s.wind = q.wind3
s.boing = lambda d=.42, seed=101: q.boing3(d, seed)
s.chisel = lambda seed=41, f=2500: q.chisel2(dict(f=f * 1.09, a=8.5, b=.004, g=.87, m=.33), seed)
s.crack = lambda seed=57: q.crackopen(dict(n=16, sp=.002, f=866, lo=.35), seed)
s.eggcrack = lambda seed=59: q.egg(dict(n=9.5, f=1449), seed)
s.rattle = lambda d=.5, seed=51, n=9, f=420: q.planks(dict(d=d, n=max(3, n * 1.3), f=f * .95, a=30), seed)
s.creak = lambda d=.6, seed=71, f0=38, f1=95: q.creak2(dict(d=d, f0=118 * f0 / 42, f1=294 * f1 / 95, r1=489, st=13.8), seed)
s.bleat = lambda d=.8, seed=93, f0=340: q.bleat2(dict(d=max(.6, d), f0=577 * f0 / 340, rate=9.2, fm=.08, am=.9, F1=700, F2=2070), seed)
s.step = lambda seed=79, k=1.: q.sandstep(dict(n=184, w=.03, lo=947, b=1.28), seed)
s.sand = lambda size=1., seed=33: q.sand3(size, seed)
s.scribble = lambda d=.35, seed=77: q.chalk(dict(d=d, st=4.9, lo=2000, hi=4700), seed)
s.whistle = lambda d=.13, seed=99: q.ref(dict(d=max(d, .12), f=2970, am=.29, tr=37, n=.12), seed)
s.thunder = lambda d=3., seed=13: q.thunder2(dict(d=d, hi=318, dk=1.54, n=25, cr=10, c=.8, mid=.31), seed)
s.pour = lambda d=.6, seed=25: q.pour2(dict(d=d, f0=277, rise=2.16, bub=39, b=1.4), seed)
s.slurp = lambda d=.5, seed=27: q.slurp2(dict(d=d, rt=39.8, f0=483), seed)
N = 2157; DUR = 71.889; n = int(DUR * SR); bus = np.zeros((n + SR * 5, 2))
def put(f, x, g=.5, pan=0., lp=None):
    if lp: x = norm(filt(x, None, lp))
    i = int(round(f / 30 * SR)); a = (pan + 1) * np.pi / 4; j = max(0, -i); i = max(0, i); x = x[j:]; bus[i:i + len(x), 0] += x * g * np.cos(a) * 1.2; bus[i:i + len(x), 1] += x * g * np.sin(a) * 1.2
def bed(f0, f1, fn, g, fin=12, fout=12, pan=0., **k):
    d = (f1 - f0) / 30; x = fn(d, **k); e = np.ones(len(x)); a, b = int(fin / 30 * SR), int(fout / 30 * SR); a = min(a, len(x) // 2); b = min(b, len(x) // 2); e[:a] = np.linspace(0, 1, a) ** 1.5; e[-b:] *= np.linspace(1, 0, b) ** 1.5; put(f0, x * e, g, pan)
def steps(fr, g=.22, k=1.): [put(f, s.step(200 + i, k), g * (1 if i % 2 else .85), -.12 if i % 2 else .12) for i, f in enumerate(fr)]

# ---------- places
bed(0, 270, s.surf, .15, 1, 14, seed=3); bed(448, 585, s.surf, .11, 6, 14, seed=4); bed(636, 872, s.surf, .11, 10, 10, seed=6); bed(912, 950, s.surf, .10, 6, 6, seed=8); bed(1112, 1202, s.surf, .11, 12, 14, seed=9, rate=3.4); bed(1702, 1790, s.surf, .13, 14, 16, seed=10); bed(2036, 2157, s.surf, .13, 10, 2, seed=12)
bed(206, 266, s.wind, .17, 20, 16, seed=7); bed(372, 456, s.wind, .10, 14, 12, seed=17); bed(1478, 1562, s.wind, .16, 24, 12, seed=27); bed(1870, 2004, s.wind, .12, 14, 8, seed=37)
bed(884, 917, s.falls, .27, 7, 7); bed(1783, 1880, s.crickets, .045, 14, 18); bed(1783, 1866, s.crackle, .10, 12, 24)
bed(1204, 1292, s.rain, .075, 18, 10); bed(1210, 1292, s.wind, .095, 12, 12, seed=47, lo=300, hi=980, gust=.55)
# ---------- 1 wave, headplant, island
put(0, s.whoosh(1.35, 130, 900, True, 5, 1.0, .85), .40); put(29, s.crash(1.8), .40); put(31, s.slam(49, 170), .30); put(32, s.whoosh(.25, 500, 2200), .20); put(39, s.sand(1.2), .80); put(41, s.whoosh(.36, 400, 2600, True, 66), .34, .3); put(47, s.sand(.4, 34), .42, .3); put(57, s.gull(91, 3), .30, .35); put(66, s.gull(92, 2), .16, -.4)
# ---------- 2 phone
put(89.5, s.pop(430), .55, .25); put(92, s.clack(55, 1700), .75, .1); put(92, s.punch(48), .34); put(94, s.boing(.42), .36); put(101, s.rattle(.25, 52, 5, 900), .16)
# ---------- 3 food crate
put(110, s.creak(.22, 71), .26); [put(f, s.wood(260 + 20 * i, .16, 60 + i), .34, (-1) ** i * .15) for i, f in enumerate([119, 121.6, 124, 126.6, 129, 131.4])]; put(135, s.clack(56, 1900), .60); put(135, s.bonk(880, 38), .34); put(141, s.clack(57, 1500), .18)
# ---------- 4 bottle
put(157, s.cloth(.25, 74), .16); put(165, s.whoosh(.32, 420, 3200), .52, .2); put(183, s.plop(19, 360), .22, .3, 2600); put(189.5, s.whoosh(.28, 500, 3600, True, 70), .46, -.2); put(197, s.bonk(600), .44); put(197, s.tink(1900, .22, 40), .13); put(201, s.dizzy(.65), .13); put(206, s.sand(.9, 36), .48, -.2); put(209, s.tink(1500, .25, 42), .16, .3); put(205, s.whoosh(1.7, 160, 1000, True, 72, 1.4, .45), .22); put(236, s.gull(93, 3), .17, -.3)
# ---------- 5 tally cliff
put(265, s.chisel(41), .62, -.15); put(273, s.chisel(42, 2650), .62, -.15); [put(f, s.chisel(43 + i, 2400 + 60 * i), .22, -.2 + .05 * i) for i, f in enumerate([313, 317, 321, 325, 329, 332])]; [put(f, s.clack(80 + i, 2300), .14, -.3 + .06 * i) for i, f in enumerate(range(336, 352, 2))]; put(368, s.whoosh(1.4, 150, 800, True, 75, 1.2, .6), .18); [put(f, s.stone(1.25 - i * .06, 53 + i), .34 + .02 * i, (-1) ** i * .1) for i, f in enumerate([376, 381, 386, 391, 396, 401, 406])]; put(411, s.stone(1.5, 62), .60); put(411, s.subhit(1.0), .28); put(427, s.tink(2500, .35, 44), .30, -.15); put(431, s.tink(2700, .2, 45), .12, -.1)
# ---------- 6 alone
put(447, s.swish_in(.22), .28); put(487, s.poof(69), .42, .2); put(488, s.sand(.35, 37), .30, .2); put(504, s.clack(58, 1800), .42, .2); put(507, s.clack(59, 1950), .46, .25)
# ---------- 7 boxing
put(509, s.bell_ding(1180, .8), .40, .3); put(515, s.bell_ding(1180, .55, 44), .24, .3); steps([513, 520, 528, 535], .10); put(524, s.whoosh(.16, 400, 1600), .15, -.1); put(536.5, s.whoosh(.14, 400, 2400, True, 76), .20, .1); put(540, s.punch(), .74); put(542, s.whoosh(.38, 2600, 500, False, 77), .30, -.2); put(554, s.sand(1.15, 38), .62, -.2); put(554, s.slam(50, 120), .16, -.2); put(557, s.gull(94, 4), .28, .4); put(563, s.thud(.3, 32), .34); put(568, s.gull(95, 3), .22, -.4)
# ---------- 8 chalk houses
steps([580, 587, 595, 602, 615, 622, 629], .17); put(585, s.scribble(.46), .28); put(606.5, s.poof(70), .62, -.1); put(613, s.scribble(.40, 78), .26, .15); put(630.5, s.poof(71), .62, .15)
# ---------- 9 waiting
put(645, s.cloth(.36, 75, 15), .30, .2); put(656, s.pop(300, 68), .22); put(658, s.rustle(.25, 76), .18); put(664, s.cloth(.34, 76, 15), .24, -.25); put(671, s.pop(640, 69), .24); put(684, s.eggcrack(), .40); put(692, s.eggcrack(60), .44); put(696.5, s.peep(), .34)
# ---------- 10 idea
put(709, s.pop(360, 70), .34); put(709, s.rustle(.3, 77), .24); put(715, s.ting(), .40, .15); steps([728, 736, 743, 752, 760, 768], .24); put(733, s.sand(.3, 39), .20, -.3); put(733, s.peep(96, 1), .22, -.3); put(745, s.whoosh(.42, 500, 2200, True, 78, 1.6, .5), .34, .1); put(761, s.cloth(.14, 77), .38); put(761, s.thud(.15, 35), .22)
# ---------- 11 crew
steps([781, 790, 798, 807, 816, 825, 833], .24); [(put(f - 1, s.whoosh(.12, 900, 3800, True, 79 + i), .24, p), put(f + 2, s.cloth(.09, 78 + i), .32, p)) for i, (f, p) in enumerate([(789, -.2), (807, .1), (825, .2)])]; put(841, s.bonk(980, 39), .38, .25); put(842, s.creak(.38, 72, 26, 50), .24, -.2); put(858, s.scuttle(.16, 82), .14, .3)
# ---------- 12 waterfall
put(867, s.rustle(.55, 78), .46); put(876, s.rustle(.3, 79), .34); put(882, s.whoosh(.42, 300, 2200, True, 80), .42); steps([898, 901], .22); put(902, s.whoosh(.28, 500, 2000), .22); put(911, s.splash(1.0), .72)
# ---------- 13 coconuts
put(915, s.whoosh(.16, 500, 2600, True, 81), .32); put(919, s.wood(130, .32, 36), .80); put(919, s.rustle(.45, 80), .32, .2); put(922, s.whoosh(.24, 2400, 700, False, 82), .22); put(929, s.bonk(520), .85); [put(f, s.sand(.28, 40 + i), .30, p) for i, (f, p) in enumerate([(931, .4), (934, -.4), (936, .3), (938, -.2), (940, .5), (942, .1), (944, -.5), (945, .4)])]; put(932, s.dizzy(.4, 104), .10)
# ---------- 14 hut
put(945, s.whoosh(.22, 400, 2000, True, 83), .22); [put(f, s.wood(200 + 24 * i, .22, 70 + i), .52, p) for i, (f, p) in enumerate([(951, -.4), (953, .4), (955, -.3), (957, .3)])]; put(957, s.slam(51, 160), .42); put(961, s.wood(170, .3, 75), .52, -.4); put(964, s.wood(185, .3, 76), .52, .4); [put(f, s.wood(230 + 30 * i, .2, 77 + i), .46, p) for i, (f, p) in enumerate([(967, -.2), (969, .2), (971, 0)])]; put(974, s.slam(52, 210), .60); put(984, s.wood(280, .2, 81), .56, .25); put(984, s.tink(1500, .3, 46), .26, .25); put(990, s.whoosh(.25, 500, 1800), .24); put(997, s.cloth(.32, 79, 9), .52); put(997, s.thud(.6, 41), .40); put(1005, s.wood(330, .2, 82), .60); put(1010, s.tink(2200, .3, 47), .20, -.3); put(1013, s.stone(.8, 54), .24, .4); put(1013, s.tink(900, .4, 48), .15, .4); put(1016, s.wood(120, .3, 83), .28, -.4); put(1020, s.cloth(.25, 80, 16), .34); put(1029, s.creak(.25, 73, 40, 70), .26, .3); put(1035, s.creak(.24, 74, 50, 120), .40); put(1042, s.slam(53, 110), .95); put(1042.5, s.poof(72, .5), .40); put(1049, s.rattle(.12, 53, 2, 700), .10)
# ---------- 15 door
put(1051, s.creak(.22, 75), .36); put(1061, s.bleat(.62), .42, .35); put(1072, s.slam(54, 150), .52); put(1073.5, s.creak(.13, 76, 60, 120), .28); put(1075, s.scuttle(.24, 83, 34), .16); [put(f, s.clack(90 + i, 1700 + 70 * i), .12, p) for i, (f, p) in enumerate([(1075, -.5), (1077, .4), (1078, -.1), (1080, .5), (1081, -.3)])]; put(1083, s.slam(55, 155), .46); put(1084, s.creak(.15, 77, 55, 110), .28); put(1084, s.whoosh(.32, 160, 1400, True, 84, 1.2, .95), .30); put(1092, s.crash(1.5, 6), .44); put(1105, s.splash(.6, 19), .22); put(1099, s.splash(.12, 18), .24); put(1100, s.creak(.4, 78, 24, 44), .16); [put(f, s.drip(0, h), .22, p) for f, h, p in [(1103, 1100, -.3), (1107, 1350, .2), (1111, 980, 0), (1115, 1240, .3)]]
# ---------- 16 fishing
put(1139, s.splash(.8, 20), .30, -.4, 5200); put(1142, s.whoosh(.75, 160, 900, True, 85, 1.4, .5), .36, .1); put(1163, s.splash(1.2, 21), .24, .35); put(1165, s.whoosh(.12, 700, 3800, True, 86), .16); put(1168, s.splash(.35, 22), .20); put(1174, s.ting(3300, .4, 46), .14, .2); put(1178, s.splash(1.0, 23), .46); put(1181, s.cloth(.2, 81, 16), .26, .4); put(1186, s.clack(60, 1500), .40, .2); put(1187, s.gull(96, 2), .32, -.1); [put(f, s.drip(0, h), .22) for f, h in [(1186, 1050), (1190, 1280)]]
# ---------- 17 storm
put(1206, s.drip(0, 900), .70); put(1210, s.thunder(1.6, 14), .24, -.3, 380); put(1211, s.thunder(.9, 13), .36); bed(1224, 1258, s.cloth, .10, 6, 8, .15, seed=82, rate=13); [put(f, s.rattle(.2, 54 + i, 4, 300), .08, p) for i, (f, p) in enumerate([(1230, -.3), (1238, .1), (1247, -.2), (1256, .2)])]; put(1244.5, s.thunder(.8, 15), .24, .3); put(1246, s.bleat(.62, 94, 370), .17, -.1); [put(f, s.wood(110 + 12 * i, .3, 84 + i), .12, p) for i, (f, p) in enumerate([(1280, .1), (1284, .4)])]; put(1271.5, s.crack(57), .26); put(1272, s.slam(57, 105), .28); put(1272, s.rattle(.6, 60, 12, 260), .20, .2); put(1279, s.thunder(.62, 16), .62); put(1279, s.slam(66, 90), .34); put(1279, s.rattle(.35, 65, 7, 260), .24, .3); put(1278, s.whoosh(.45, 300, 2400, True, 87, 1.4, .4), .22, .4)
# ---------- 18 never gives up
[put(f, s.drip(0, h), .18, p) for f, h, p in [(1292, 1000, -.3), (1297, 1300, .3), (1303, 1120, 0)]]; put(1291, s.roll(.42, 87, 12, 240), .28, -.4); put(1302, s.rattle(.2, 61, 5, 320), .24); put(1308, s.slam(58, 140), .46); put(1308, s.rattle(.4, 62, 8, 330), .22); put(1313, s.wood(150, .3, 88), .12, -.4); put(1318, s.wood(260, .2, 89), .10, .3); put(1324, s.scuttle(.2, 84), .08, .4); [(put(f - 2.5, s.whoosh(.09, 700, 3000, True, 88 + i), .18), put(f, s.wood(310, .22, 90 + i), .62, .15), put(f, s.tink(2100, .22, 49 + i), .34, .15)) for i, f in enumerate([1335, 1342, 1349])]
# ---------- 19 time-lapse
[put(f - 2, s.whoosh(.30 - .018 * i, 500, 3000, True, 90 + i, 1.8, .5), .30, (-1) ** i * .4) for i, f in enumerate([1366, 1376, 1385, 1394, 1401, 1408, 1414, 1419, 1424, 1428, 1432, 1436, 1440, 1443])]; put(1378, s.poof(73), .34, .3); put(1379, s.wood(240, .2, 93), .46, .3); put(1400, s.poof(74), .09); put(1409, s.slam(59, 170), .22); put(1408, s.rattle(.25, 63, 5, 360), .12); put(1422, s.wood(200, .25, 94), .50, .4); put(1423, s.creak(.3, 79, 40, 80), .18, .4); put(1432, s.wood(170, .25, 95), .50, -.4); put(1438, s.ting(2400, .5, 47), .16); put(1445, s.wood(230, .2, 96), .30, .3)
# ---------- 20 isolated
put(1458, s.creak(.35, 80, 22, 40), .13, .4); put(1468, s.bleat(.5, 95), .13, .3, 3000); put(1476, s.whoosh(2.2, 150, 900, True, 91, 1.3, .5), .20); put(1543, s.gull(97, 3), .13, -.3); bed(1478, 1562, s.wind, .05, 20, 12, seed=28)
# ---------- 21 adapted
steps([1561, 1570, 1580, 1589], .22); put(1565, s.whoosh(.28, 1500, 500, False, 92), .10, .2); put(1575, s.bonk(480, 40), .22, .2); put(1575, s.cloth(.08, 83), .20, .2); put(1579, s.pop(700, 71), .36, .15); put(1585, s.slurp(.36), .30)
# ---------- 22 routines
[put(f, s.whistle(d), .26, .2) for f, d in [(1599, .12), (1605, .12), (1611, .12), (1617, .12), (1623, .22)]]; [put(f + 1, s.whoosh(.14, 500, 1900, True, 93 + i), .18) for i, f in enumerate([1599, 1605, 1617])]; put(1612, s.step(210), .34); put(1629, s.thud(.7, 42), .60); put(1630, s.sand(.4, 43), .28)
# ---------- 23 coconut machine
put(1639, s.clack(61, 1600), .40, -.3); put(1640, s.roll(.36), .42, -.1); put(1650.5, s.wood(420, .16, 97), .46, .3); put(1652, s.roll(.24, 88, 19), .40, .1); put(1660, s.wood(230, .2, 98), .26, -.1); put(1661, s.whoosh(.20, 220, 1000, True, 94, 1.8, .9), .20); put(1667, s.crack(58), .52); put(1667, s.tink(780, .5, 50), .20); put(1667, s.thud(.8, 44), .30); put(1669, s.pour(.32, 26), .20); put(1676, s.pour(.56), .34, .2); put(1684, s.creak(.4, 81, 18, 32), .12, .2); put(1691, s.slurp(.46, 28), .36)
# ---------- 24 chess
put(1726, s.clack(62, 1250), .52, -.1); put(1743, s.scuttle(.28, 85, 26), .16, .2); put(1754, s.clack(63, 1150), .44, .05); put(1757.5, s.subhit(), .40); put(1762, s.clack(64, 1350), .42); put(1765, s.clack(65, 1500), .16); put(1767, s.roll(.22, 89, 26, 600), .10)
# ---------- 25 dinner
put(1786, s.tink(2700, .3, 51), .16, .1); put(1829, s.creak(.24, 82, 30, 60), .22, -.2); put(1842, s.bonk(430, 41), .20, -.2); put(1842, s.wood(240, .2, 45), .14, -.2); put(1843, s.roll(.95, 90, 9, 260), .20, -.1); put(1858, s.scuttle(.16, 86, 24), .07, .2)
# ---------- 26 eight years
put(1874, s.whoosh(.95, 200, 1500, True, 95, 1.5, .6), .30); put(1899, s.chisel(47), .55); put(1905, s.chisel(48, 2700), .66); put(1913, s.creak(.35, 83, 20, 36), .14)
# ---------- 27 a sail
put(1922, s.pop(560, 72), .24, -.2); put(1926, s.pop(620, 73), .26, -.2); put(1937, s.whoosh(.26, 400, 3000, True, 96), .42); put(1943, s.bell_ding(760, 1.2, 45), .19, .1); put(1950, s.bell_ding(760, 1.0, 46), .10, .1); put(1957, s.whoosh(.16, 1800, 400, False, 97), .14); put(1985, s.tink(2300, .4, 52), .12, 0, 5000); put(1986, s.zipp(), .72, .3); put(1988, s.poof(75, .35), .32); put(1998, s.cloth(.12, 84), .18)
# ---------- 28 gunpowder
put(2003, s.whoosh(.45, 260, 1900, True, 98, 1.5, .4), .56, .3); put(2004, s.cloth(.4, 85, 10), .44, .3); put(2010, s.wood(140, .3, 99), .22); put(2016, s.whoosh(.3, 300, 1500, True, 99), .28, .3); bed(2019, 2043, s.fuse, .40, 2, 1, .1); put(2025, s.scuttle(.14, 87), .14, -.3); _x = s.explosion(3.4); _t = s.T(3.4); _e = np.interp(_t, [0, .03, .22, .62, .80, 1.0, 1.35, 3.4], [1, 1, .34, .24, .75, .55, .16, 0]); put(2043, _x * _e, .85); put(2047, s.whoosh(.55, 300, 2600, True, 100, 1.3, .25), .20); put(2050, s.cloth(.4, 86, 14), .13); put(2064, s.poof(76, .3), .16, -.2)
# ---------- 29 everybody in
put(2070, s.splash(.18, 24), .14, -.4); put(2077, s.splash(.18, 25), .16, -.2); put(2087, s.wood(120, .35, 100), .58); put(2088, s.creak(.35, 84, 24, 46), .24)
w = s.T(.36); u = w / .36; put(2096, norm(np.sin(2 * np.pi * np.cumsum(1500 + 900 * np.sin(np.pi * np.minimum(1, u * 1.25)) ** 1.2) / SR) * s.bell(len(w), .5, .3) + filt(s.noise(.36, 8), 1500, 3600)[:len(w)] * s.bell(len(w), .6) * .12), .15, -.05)
put(2104, s.bleat(.5, 96), .34, -.3); put(2113, s.wood(105, .4, 101), .42, -.15); put(2113, s.splash(.3, 26), .13); [(put(f, s.bonk(h, 42 + i), .19, p), put(f, s.wood(200, .2, 102 + i), .10, p)) for i, (f, h, p) in enumerate([(2117, 430, -.3), (2120, 480, .3), (2123, 530, -.1), (2126, 580, .15)])]; put(2114, s.cloth(.3, 87, 15), .22, .3); put(2121, s.gull(99, 2), .20, -.4); put(2131, s.bonk(700, 47), .20); put(2131, s.clack(66, 1700), .09); put(2141, s.glub(), .46); put(2141, s.splash(.55, 27), .22); put(2146, s.creak(.35, 85, 20, 38), .14); put(2142, s.clack(67, 1900), .26, .1)
out = bus[:n]; k = int(.05 * SR); out[-k:] *= np.linspace(1, 0, k)[:, None]
pk = np.max(np.abs(out)); np.save(str(Path(sys.argv[1]).with_suffix(".npy")), (out / pk).astype(np.float32))
with wave.open(sys.argv[1], "wb") as w_: w_.setnchannels(2); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes((np.clip(out / pk, -1, 1) * 32000).astype("<i2").tobytes())
print("sfx.wav written, %.3f s, raw peak %.2f" % (n / SR, pk))
