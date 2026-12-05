#!/usr/bin/env python3
"""귀여운 오리지널 캐릭터 SVG 생성기.  python3 tools/gen_art.py
themes/<id>/art/*.svg 를 만들고 theme.json 의 sprite 를 'img:art/xxx.svg' 로 연결한다.
(직접 그린 그림으로 바꾸고 싶으면 art/ 안의 파일만 교체하면 된다.)"""
import json, os

OUT = "#4a3a3a"            # 외곽선 색
def S(w=3): return f'stroke="{OUT}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'
def svg(inner): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">{inner}</svg>'

# ---------- 공통 부품 ----------
def eyes(cx=64, cy=58, dx=14, r=7, color="#2b2233"):
    o = ""
    for s in (-1, 1):
        x = cx + s * dx
        o += f'<ellipse cx="{x}" cy="{cy}" rx="{r}" ry="{r*1.25}" fill="{color}"/>'
        o += f'<circle cx="{x-r*.3}" cy="{cy-r*.5}" r="{r*.42}" fill="#fff"/><circle cx="{x+r*.35}" cy="{cy+r*.4}" r="{r*.2}" fill="#fff"/>'
    return o
def blush(cx=64, cy=70, dx=24, rx=7): return "".join(f'<ellipse cx="{cx+s*dx}" cy="{cy}" rx="{rx}" ry="{rx*.6}" fill="#ff8fa3" opacity=".6"/>' for s in (-1, 1))
def smile(cx=64, cy=72, w=8, d=7): return f'<path d="M{cx-w} {cy} Q{cx} {cy+d} {cx+w} {cy}" fill="none" {S(2.5)}/>'
def brows(cx=64, cy=44, dx=14, angry=True):
    return "".join(f'<path d="M{cx+s*dx-s*8} {cy-(4 if angry else 0)*(-1)*0 + (0)} L{cx+s*dx+s*8} {cy+(5 if angry else -2)}" fill="none" {S(3.5)}/>' for s in (-1, 1)) if angry else ""
def star(cx, cy, r, fill):
    import math
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5; rr = r if i % 2 == 0 else r * .45
        pts.append(f"{cx+rr*math.cos(a):.1f},{cy+rr*math.sin(a):.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="{fill}" {S(1.5)}/>'
def heart(cx, cy, s, fill): return f'<path d="M{cx} {cy+s*.9} C{cx-s*1.6} {cy-s*.2} {cx-s*.6} {cy-s*1.1} {cx} {cy-s*.3} C{cx+s*.6} {cy-s*1.1} {cx+s*1.6} {cy-s*.2} {cx} {cy+s*.9}Z" fill="{fill}" {S(2)}/>'

# ---------- 용사 ----------
def hero(job, th, p):
    skin = p["skin"]; suit = p["suit"][job]; acc = p["acc"][job]; hair = p["hair"][job]
    o = ""
    # 뒤쪽 소품
    if th == "fairytale" and job in ("archer", "healer", "mage"):
        o += f'<path d="M44 84 Q4 52 18 96 Q30 100 46 96Z" fill="#fff" opacity=".85" {S(2.5)}/><path d="M84 84 Q124 52 110 96 Q98 100 82 96Z" fill="#fff" opacity=".85" {S(2.5)}/>'
    if job == "archer" and th != "space": o += f'<rect x="78" y="76" width="16" height="30" rx="5" fill="#a8743f" {S(2.5)} transform="rotate(18 86 90)"/><path d="M84 74 l-3 -8 M90 76 l1 -9" {S(2.5)}/>'
    if job == "healer" and th != "space": o += f'<path d="M42 82 Q64 74 86 82 L92 112 Q64 120 36 112Z" fill="{acc}" {S(2.5)}/>'
    # 다리/몸/팔
    o += f'<rect x="48" y="102" width="13" height="16" rx="6" fill="{p["legs"]}" {S()}/><rect x="67" y="102" width="13" height="16" rx="6" fill="{p["legs"]}" {S()}/>'
    o += f'<rect x="42" y="78" width="44" height="32" rx="14" fill="{suit}" {S()}/><rect x="42" y="96" width="44" height="7" fill="{acc}" opacity=".9"/>'
    o += f'<ellipse cx="38" cy="92" rx="8" ry="10" fill="{suit}" {S()}/><ellipse cx="90" cy="92" rx="8" ry="10" fill="{suit}" {S()}/>'
    # 머리
    o += f'<circle cx="64" cy="56" r="34" fill="{skin}" {S()}/>'
    if th != "space" or job in ("mage",):
        o += f'<path d="M30 56 Q28 22 64 22 Q100 22 98 56 Q92 40 76 38 Q66 46 50 38 Q36 42 30 56Z" fill="{hair}" {S(2.5)}/>'
    # 머리 장식
    o += headgear(job, th, p, acc)
    # 얼굴
    o += eyes(64, 60, 13, 6.5) + blush(64, 71, 23) + smile(64, 72, 7, 6)
    # 손에 든 것
    o += handitem(job, th, p, acc)
    return svg(o)

def headgear(job, th, p, acc):
    if th == "space":
        o = f'<circle cx="64" cy="56" r="38" fill="#bfeaff" opacity=".22" stroke="#e8f8ff" stroke-width="4"/><path d="M36 38 Q44 26 58 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>'
        o += f'<rect x="62" y="12" width="4" height="12" fill="{OUT}"/><circle cx="64" cy="11" r="5" fill="{acc}" {S(2)}/>'
        return o
    if job == "warrior":
        if th == "fairytale":   # 왕관
            return f'<path d="M36 34 L40 12 L52 26 L64 8 L76 26 L88 12 L92 34Z" fill="#ffd54a" {S(2.5)}/><circle cx="64" cy="22" r="4" fill="#ff6fa5"/><circle cx="44" cy="26" r="3" fill="#7fd4ff"/><circle cx="84" cy="26" r="3" fill="#7fd4ff"/>'
        return f'<path d="M28 54 Q26 14 64 14 Q102 14 100 54 L96 50 Q64 38 32 50Z" fill="#b9c3d1" {S()}/><path d="M64 14 Q58 -2 80 2 Q70 8 70 16Z" fill="#e5484d" {S(2.5)}/><rect x="60" y="30" width="8" height="12" rx="3" fill="#8f9bab" {S(2)}/>'
    if job == "archer":
        if th == "fairytale":   # 꽃 화관
            return "".join(f'<circle cx="{x}" cy="{y}" r="7" fill="{c}" {S(2)}/><circle cx="{x}" cy="{y}" r="2.5" fill="#ffd54a"/>' for x, y, c in [(38, 38, "#ff9ec7"), (52, 28, "#fff"), (66, 24, "#ff9ec7"), (80, 28, "#fff"), (92, 38, "#ff9ec7")])
        return f'<path d="M26 58 Q22 12 64 12 Q106 12 102 58 Q92 34 64 34 Q36 34 26 58Z" fill="#3e9b5c" {S()}/><path d="M92 26 Q116 4 118 30 Q104 34 94 34Z" fill="#ffd54a" {S(2.5)}/>'
    if job == "mage":
        hatc = "#d65db1" if th == "fairytale" else "#6c4bd1"
        return f'<ellipse cx="64" cy="38" rx="44" ry="11" fill="{hatc}" {S()}/><path d="M38 38 L66 4 Q72 -2 76 6 L90 38Z" fill="{hatc}" {S()}/><rect x="42" y="31" width="44" height="7" fill="#ffd54a" {S(2)}/>' + star(78, 20, 7, "#ffe27a")
    if job == "rogue":
        if th == "fairytale":   # 고양이 귀 두건
            return f'<path d="M28 54 Q26 18 64 18 Q102 18 100 54 Q64 38 28 54Z" fill="{acc}" {S()}/><path d="M34 30 L36 6 L52 22Z M94 30 L92 6 L76 22Z" fill="{acc}" {S(2.5)}/><path d="M38 26 L39 13 L47 22Z M90 26 L89 13 L81 22Z" fill="#ffb3d9"/>'
        return f'<path d="M28 54 Q26 14 64 14 Q102 14 100 54 Q64 40 28 54Z" fill="#33333f" {S()}/><rect x="30" y="38" width="68" height="9" rx="4" fill="{acc}" {S(2.5)}/><path d="M98 42 L116 34 M98 44 L114 52" fill="none" stroke="{acc}" stroke-width="5" stroke-linecap="round"/>'
    if job == "bard":
        return f'<ellipse cx="64" cy="36" rx="42" ry="10" fill="{acc}" {S()}/><path d="M40 36 Q42 12 64 12 Q88 12 88 36Z" fill="{acc}" {S()}/><path d="M80 18 Q108 -6 118 22 Q100 16 88 30Z" fill="#fff" {S(2.5)}/><rect x="40" y="30" width="48" height="6" fill="#fff" opacity=".7"/>'
    if job == "healer":
        if th == "fairytale":   # 티아라
            return f'<path d="M42 34 L46 18 L56 28 L64 14 L72 28 L82 18 L86 34Z" fill="#ffe27a" {S(2.5)}/><circle cx="64" cy="24" r="3.5" fill="#ff6fa5"/>'
        return f'<path d="M30 52 Q28 18 64 18 Q100 18 98 52 Q64 36 30 52Z" fill="#fff" {S()}/>' + heart(64, 28, 6, "#ff5a7a")
    return ""

def handitem(job, th, p, acc):
    o = ""
    if th == "space":
        if job == "warrior":   # 에너지 검
            o += f'<g transform="rotate(20 102 90)"><rect x="98" y="42" width="8" height="48" rx="4" fill="#7fe8ff" stroke="#fff" stroke-width="2"/><rect x="94" y="88" width="16" height="6" rx="2" fill="#555" {S(2)}/><rect x="98" y="94" width="8" height="12" rx="3" fill="#777" {S(2)}/></g>'
            o += f'<circle cx="26" cy="92" r="14" fill="{acc}" {S()}/>' + star(26, 92, 7, "#fff")
        if job == "archer":    # 광선총
            o += f'<rect x="88" y="86" width="30" height="13" rx="5" fill="#4a5a8a" {S()}/><rect x="112" y="89" width="12" height="7" rx="3" fill="#7fe8ff" {S(2)}/><rect x="92" y="96" width="8" height="12" rx="3" fill="#333" {S(2)}/>'
        if job == "mage":      # 에너지볼
            o += f'<circle cx="104" cy="86" r="13" fill="#c58cff" opacity=".9" stroke="#fff" stroke-width="2.5"/><circle cx="100" cy="82" r="4" fill="#fff" opacity=".8"/>'
        if job == "rogue":     # 광선 단검
            o += f'<g transform="rotate(24 102 90)"><rect x="98" y="58" width="7" height="32" rx="3" fill="#7fe8ff" stroke="#fff" stroke-width="2"/><rect x="94" y="88" width="15" height="5" rx="2" fill="#555" {S(2)}/></g>'
        if job == "bard":      # 음표 구슬
            o += f'<circle cx="104" cy="84" r="14" fill="#ffd54a" opacity=".95" stroke="#fff" stroke-width="2.5"/><path d="M100 90 L100 76 L110 74 L110 88" fill="none" {S(2.5)}/><circle cx="98" cy="91" r="3.5" fill="{OUT}"/><circle cx="108" cy="89" r="3.5" fill="{OUT}"/>'
        if job == "healer":    # 구급 상자
            o += f'<rect x="88" y="84" width="26" height="22" rx="5" fill="#fff" {S()}/><rect x="98" y="88" width="6" height="14" fill="#e5484d"/><rect x="94" y="92" width="14" height="6" fill="#e5484d"/>'
        return o
    if job == "warrior":
        o += f'<g transform="rotate(22 100 94)"><rect x="97" y="44" width="8" height="46" rx="3" fill="#e6edf5" {S(2.5)}/><rect x="91" y="88" width="20" height="6" rx="2" fill="#c78b3b" {S(2)}/><rect x="96" y="94" width="10" height="11" rx="3" fill="#8a5a2b" {S(2)}/></g>'
        o += f'<circle cx="28" cy="94" r="15" fill="{acc}" {S()}/>' + star(28, 94, 8, "#ffe27a")
    if job == "archer":
        o += f'<path d="M100 56 Q122 92 100 124" fill="none" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/><path d="M100 58 L100 122" stroke="#fff" stroke-width="1.5"/>'
    if job == "mage":
        o += f'<rect x="20" y="62" width="6" height="52" rx="3" fill="#8a5a2b" {S(2)}/><circle cx="23" cy="58" r="11" fill="#7fd4ff" {S(2.5)}/><circle cx="19" cy="54" r="3.5" fill="#fff" opacity=".9"/>'
    if job == "rogue":
        o += f'<g transform="rotate(26 100 94)"><path d="M99 52 L106 92 L92 92Z" fill="#e6edf5" {S(2.5)}/><rect x="93" y="90" width="14" height="5" rx="2" fill="#c78b3b" {S(2)}/><rect x="97" y="95" width="6" height="10" rx="3" fill="#8a5a2b" {S(2)}/></g>'
        o += f'<g transform="rotate(-26 28 94)"><path d="M28 56 L35 92 L21 92Z" fill="#e6edf5" {S(2.5)}/><rect x="22" y="90" width="14" height="5" rx="2" fill="#c78b3b" {S(2)}/></g>'
    if job == "bard":
        o += f'<ellipse cx="98" cy="96" rx="15" ry="19" fill="#c78b3b" {S(2.5)}/><circle cx="98" cy="98" r="5" fill="#5a3a1f"/><rect x="95" y="52" width="6" height="34" rx="3" fill="#8a5a2b" {S(2)}/><path d="M92 90 L104 90 M92 104 L104 104" stroke="#fff" stroke-width="1.5"/>'
    if job == "healer":
        o += f'<rect x="100" y="60" width="6" height="52" rx="3" fill="#c78b3b" {S(2)}/>' + heart(103, 54, 9, "#ff5a7a")
    return o

HERO_PAL = {
 "fantasy": dict(skin="#ffd9b8", legs="#7a5a3a", suit=dict(warrior="#4f7fd1", archer="#5aa469", mage="#7a52c9", healer="#f3f0e8", rogue="#3a3f55", bard="#e6893a"), acc=dict(warrior="#e5484d", archer="#a8743f", mage="#ffd54a", healer="#f08fb0", rogue="#e5484d", bard="#7a3fc9"),
                 hair=dict(warrior="#a8561f", archer="#d9a441", mage="#e9e9f2", healer="#f4a6c0", rogue="#2b2430", bard="#8a5a2b")),
 "space": dict(skin="#ffe0c2", legs="#5a6a9a", suit=dict(warrior="#e5484d", archer="#3fa2f0", mage="#8e5bd6", healer="#f4f7fb", rogue="#2f3550", bard="#ff9f43"), acc=dict(warrior="#ffd54a", archer="#7fe8ff", mage="#ff6fd8", healer="#3fcf8e", rogue="#7fe8ff", bard="#ff6fd8"),
                 hair=dict(warrior="#3b2f2f", archer="#2f3b52", mage="#f4a6c0", healer="#5a4a3a", rogue="#1f1f2b", bard="#c58cff")),
 "fairytale": dict(skin="#ffe3cf", legs="#c78bd6", suit=dict(warrior="#ff8fb5", archer="#7fd4a6", mage="#c58cff", healer="#ffd1e6", rogue="#8a7fd6", bard="#ffb703"), acc=dict(warrior="#7fd4ff", archer="#ffd54a", mage="#ff6fa5", healer="#ffb703", rogue="#6b5bb5", bard="#ff6fa5"),
                 hair=dict(warrior="#7a4a2b", archer="#f4c542", mage="#4a3a6a", healer="#ffb3d9", rogue="#4a3a6a", bard="#7a4a2b")),
}

# ---------- 괴물 ----------
def face_cute(cx, cy, dx=12, r=6.5, mouth=True, color="#2b2233"):
    return eyes(cx, cy, dx, r, color) + blush(cx, cy + 11, dx + 10, 6) + (smile(cx, cy + 13, 6, 5) if mouth else "")

def wolf(c, style):
    fur, belly, ear = c["main"], c["light"], c["acc"]
    o = ""
    if style == "boss":
        o += f'<path d="M92 92 Q124 84 118 108 Q104 104 90 106Z" fill="{fur}" {S()}/>'
        o += f'<ellipse cx="64" cy="92" rx="38" ry="28" fill="{fur}" {S()}/><ellipse cx="64" cy="98" rx="22" ry="18" fill="{belly}"/>'
        o += f'<path d="M30 56 L26 14 L58 34Z M98 56 L102 14 L70 34Z" fill="{fur}" {S()}/><path d="M34 46 L33 24 L50 36Z M94 46 L95 24 L78 36Z" fill="{ear}"/>'
        o += f'<circle cx="64" cy="58" r="36" fill="{fur}" {S()}/><ellipse cx="64" cy="72" rx="20" ry="15" fill="{belly}" {S(2.5)}/><ellipse cx="64" cy="66" rx="7" ry="5" fill="#2b2233"/>'
        o += eyes(64, 54, 15, 6.5, "#2b2233") + f'<path d="M44 42 L58 48 M84 42 L70 48" fill="none" {S(3.5)}/>'
        o += f'<path d="M54 77 Q64 83 74 77" fill="none" {S(2.5)}/><path d="M57 78 l2 6 l3 -5 M71 78 l-2 6 l-3 -5" fill="#fff" {S(1.5)}/>'
        o += f'<path d="M70 38 l8 12" stroke="#e5484d" stroke-width="3" stroke-linecap="round"/>'
    else:
        o += f'<path d="M88 100 Q118 96 112 114 Q100 112 86 110Z" fill="{fur}" {S()}/>'
        o += f'<ellipse cx="64" cy="98" rx="28" ry="20" fill="{fur}" {S()}/><ellipse cx="64" cy="102" rx="15" ry="12" fill="{belly}"/>'
        o += f'<ellipse cx="34" cy="50" rx="11" ry="20" fill="{ear}" {S()} transform="rotate(20 34 50)"/><ellipse cx="94" cy="50" rx="11" ry="20" fill="{ear}" {S()} transform="rotate(-20 94 50)"/>'
        o += f'<circle cx="64" cy="58" r="32" fill="{fur}" {S()}/><ellipse cx="64" cy="70" rx="17" ry="12" fill="{belly}" {S(2.5)}/><ellipse cx="64" cy="65" rx="6" ry="4.5" fill="#2b2233"/>'
        o += eyes(64, 54, 13, 6.5) + blush(64, 68, 25, 6) + f'<path d="M58 75 Q64 80 70 75" fill="none" {S(2.5)}/><path d="M61 77 Q64 88 67 77Z" fill="#ff8fa3" {S(1.5)}/>'
    return o

def skull(c, style):
    bone, dark, acc = c["main"], c["shade"], c["acc"]
    o = f'<rect x="46" y="84" width="36" height="28" rx="10" fill="{bone}" {S()}/><path d="M52 94 H76 M52 102 H76" stroke="{dark}" stroke-width="3" stroke-linecap="round"/>'
    if style == "boss": o = f'<path d="M30 84 Q64 72 98 84 L104 120 Q64 112 24 120Z" fill="{acc}" {S()}/>' + o
    o += f'<ellipse cx="38" cy="96" rx="7" ry="9" fill="{bone}" {S()}/><ellipse cx="90" cy="96" rx="7" ry="9" fill="{bone}" {S()}/>'
    o += f'<path d="M30 58 Q30 20 64 20 Q98 20 98 58 Q98 78 84 82 L84 90 L44 90 L44 82 Q30 78 30 58Z" fill="{bone}" {S()}/>'
    o += f'<ellipse cx="48" cy="58" rx="12" ry="14" fill="#2b2233"/><ellipse cx="80" cy="58" rx="12" ry="14" fill="#2b2233"/>'
    o += f'<circle cx="45" cy="54" r="4.5" fill="#fff"/><circle cx="77" cy="54" r="4.5" fill="#fff"/><circle cx="50" cy="62" r="2" fill="#fff"/><circle cx="82" cy="62" r="2" fill="#fff"/>'
    o += heart(64, 72, 4, "#ff8fa3") + f'<path d="M48 84 H80 M56 82 V90 M64 82 V90 M72 82 V90" stroke="{dark}" stroke-width="2.5"/>'
    if style == "boss": o += f'<path d="M36 28 L40 6 L52 20 L64 2 L76 20 L88 6 L92 28Z" fill="#ffd54a" {S(2.5)}/><circle cx="64" cy="14" r="4" fill="#e5484d"/>'
    else: o += f'<path d="M34 34 Q64 4 94 34 L90 36 Q64 16 38 36Z" fill="{acc}" {S(2.5)}/>'
    return o

def ghost(c, style):
    w, sh = c["main"], c["shade"]
    o = f'<path d="M26 64 Q26 18 64 18 Q102 18 102 64 L102 112 Q94 102 86 112 Q78 102 70 112 Q62 102 54 112 Q46 102 38 112 Q32 102 26 112Z" fill="{w}" opacity=".93" {S()}/>'
    o += f'<ellipse cx="22" cy="80" rx="8" ry="12" fill="{w}" {S()} transform="rotate(20 22 80)"/><ellipse cx="106" cy="80" rx="8" ry="12" fill="{w}" {S()} transform="rotate(-20 106 80)"/>'
    o += eyes(64, 58, 15, 7.5) + blush(64, 72, 26, 7) + f'<ellipse cx="64" cy="78" rx="6" ry="7" fill="#2b2233"/>'
    if style == "boss": o += f'<path d="M36 28 L40 6 L52 20 L64 2 L76 20 L88 6 L92 28Z" fill="#ffd54a" {S(2.5)}/><circle cx="64" cy="14" r="4" fill="#7fd4ff"/>'
    else: o += f'<path d="M50 24 Q64 8 78 24" fill="none" stroke="{sh}" stroke-width="5" stroke-linecap="round"/>'
    return o

def golem(c, style):
    rock, dark, moss = c["main"], c["shade"], c["acc"]
    o = f'<circle cx="26" cy="86" r="16" fill="{rock}" {S()}/><circle cx="102" cy="86" r="16" fill="{rock}" {S()}/>'
    o += f'<path d="M30 112 Q22 70 40 40 Q64 18 88 40 Q106 70 98 112Z" fill="{rock}" {S()}/>'
    o += f'<path d="M36 48 Q64 24 92 48 Q80 40 64 44 Q48 40 36 48Z" fill="{moss}" {S(2)}/><path d="M50 36 q-4 -8 2 -10 q4 4 0 10 M80 38 q4 -8 -2 -10" fill="{moss}" stroke="{OUT}" stroke-width="2"/>'
    o += f'<path d="M44 96 l8 -10 l-3 -10 M86 90 l-8 -8" fill="none" stroke="{dark}" stroke-width="3" stroke-linecap="round"/>'
    o += eyes(64, 62, 14, 7, "#2b2233") + blush(64, 74, 25, 6) + smile(64, 76, 8, 6)
    if style == "boss": o += f'<path d="M44 48 L40 34 L52 42Z M84 48 L88 34 L76 42Z" fill="#e8dfd0" {S(2)}/><path d="M44 52 L56 56 M84 52 L72 56" fill="none" {S(3.5)}/>'
    return o

def witch(c, style):
    skin, robe, hat = c["main"], c["shade"], c["acc"]
    o = f'<path d="M34 112 Q30 78 64 78 Q98 78 94 112Z" fill="{robe}" {S()}/><ellipse cx="38" cy="92" rx="7" ry="9" fill="{robe}" {S()}/><ellipse cx="90" cy="92" rx="7" ry="9" fill="{robe}" {S()}/>'
    o += f'<path d="M26 56 Q22 80 34 88 Q38 70 36 56Z M102 56 Q106 80 94 88 Q90 70 92 56Z" fill="#ff9f43" {S(2.5)}/>'
    o += f'<circle cx="64" cy="58" r="32" fill="{skin}" {S()}/>'
    o += f'<path d="M64 62 L58 74 L66 72Z" fill="{skin}" {S(2)}/><circle cx="48" cy="72" r="2.5" fill="#6b8e23"/>'
    o += eyes(64, 54, 13, 6.5) + f'<path d="M48 44 L58 48 M80 44 L70 48" fill="none" {S(3)}/>' + f'<path d="M50 78 Q64 90 78 78" fill="#fff" {S(2.5)}/><path d="M56 80 v4 M64 83 v4 M72 80 v4" stroke="{OUT}" stroke-width="2"/>'
    o += f'<ellipse cx="64" cy="34" rx="46" ry="11" fill="{hat}" {S()}/><path d="M42 34 L68 6 Q76 2 80 10 L86 34Z" fill="{hat}" {S()}/><rect x="46" y="26" width="40" height="8" fill="#ffd54a" {S(2)}/>'
    return o

def bat(c, style):
    body, wing, ear = c["main"], c["shade"], c["acc"]
    o = f'<path d="M40 70 Q6 40 4 86 Q22 78 30 98 Q36 84 46 90Z" fill="{wing}" {S()}/><path d="M88 70 Q122 40 124 86 Q106 78 98 98 Q92 84 82 90Z" fill="{wing}" {S()}/>'
    o += f'<path d="M38 48 L34 14 L58 34Z M90 48 L94 14 L70 34Z" fill="{body}" {S()}/><path d="M40 42 L39 24 L52 34Z M88 42 L89 24 L76 34Z" fill="{ear}"/>'
    o += f'<ellipse cx="64" cy="76" rx="32" ry="34" fill="{body}" {S()}/><ellipse cx="64" cy="88" rx="18" ry="18" fill="{ear}" opacity=".5"/>'
    o += eyes(64, 64, 13, 7.5) + blush(64, 76, 25, 6) + f'<path d="M56 80 Q64 86 72 80" fill="none" {S(2.5)}/><path d="M58 81 l2 7 l3 -6 M70 81 l-2 7 l-3 -6" fill="#fff" {S(1.5)}/>'
    return o

def dragon(c, style):
    g, belly, wing = c["main"], c["light"], c["acc"]
    o = f'<path d="M36 74 Q-4 40 6 90 Q22 86 40 96Z" fill="{wing}" {S()}/><path d="M92 74 Q132 40 122 90 Q106 86 88 96Z" fill="{wing}" {S()}/>'
    o += f'<path d="M92 100 Q126 96 118 120 Q104 114 88 112Z" fill="{g}" {S()}/>'
    o += f'<ellipse cx="64" cy="92" rx="34" ry="28" fill="{g}" {S()}/><ellipse cx="64" cy="98" rx="20" ry="20" fill="{belly}"/>'
    o += f'<path d="M44 34 L38 8 L60 26Z M84 34 L90 8 L68 26Z" fill="#fff3c4" {S()}/>'
    o += f'<circle cx="64" cy="58" r="34" fill="{g}" {S()}/><ellipse cx="64" cy="72" rx="22" ry="15" fill="{belly}" {S(2.5)}/><circle cx="56" cy="70" r="2.8" fill="{OUT}"/><circle cx="72" cy="70" r="2.8" fill="{OUT}"/>'
    o += eyes(64, 52, 14, 7) + f'<path d="M44 40 L58 46 M84 40 L70 46" fill="none" {S(3.5)}/>' + f'<path d="M54 80 Q64 86 74 80" fill="none" {S(2.5)}/>'
    o += "".join(f'<path d="M{x} 26 l4 -9 l4 9Z" fill="{wing}" {S(2)}/>' for x in (56, 64, 72) if False)
    return o

def bug(c, style):
    body, wing, acc = c["main"], c["shade"], c["acc"]
    o = f'<ellipse cx="30" cy="62" rx="22" ry="12" fill="#e8f8ff" opacity=".6" stroke="{OUT}" stroke-width="2.5" transform="rotate(-25 30 62)"/><ellipse cx="98" cy="62" rx="22" ry="12" fill="#e8f8ff" opacity=".6" stroke="{OUT}" stroke-width="2.5" transform="rotate(25 98 62)"/>'
    o += "".join(f'<path d="M{x} 96 l{d*14} 12" {S(4)}/>' for x, d in [(44, -1), (64, 0), (84, 1)])
    o += f'<ellipse cx="64" cy="88" rx="32" ry="26" fill="{body}" {S()}/><path d="M44 80 Q64 90 84 80 M42 94 Q64 104 86 94" fill="none" stroke="{wing}" stroke-width="4" stroke-linecap="round"/>'
    o += f'<path d="M48 30 Q40 6 28 10 M80 30 Q88 6 100 10" fill="none" {S(3.5)}/><circle cx="28" cy="10" r="5" fill="{acc}" {S(2)}/><circle cx="100" cy="10" r="5" fill="{acc}" {S(2)}/>'
    o += f'<circle cx="64" cy="54" r="30" fill="{body}" {S()}/>' + eyes(64, 52, 13, 7.5) + blush(64, 66, 24, 6) + smile(64, 68, 6, 5)
    if style == "boss": o += f'<path d="M42 28 L45 10 L54 22 L64 6 L74 22 L83 10 L86 28Z" fill="#ffd54a" {S(2.5)}/>'
    return o

def robot(c, style):
    m, dark, acc = c["main"], c["shade"], c["acc"]
    o = f'<rect x="36" y="76" width="56" height="36" rx="10" fill="{m}" {S()}/><circle cx="64" cy="94" r="7" fill="{acc}" {S(2)}/><rect x="20" y="82" width="14" height="22" rx="7" fill="{dark}" {S()}/><rect x="94" y="82" width="14" height="22" rx="7" fill="{dark}" {S()}/>'
    o += f'<rect x="38" y="108" width="16" height="12" rx="4" fill="{dark}" {S()}/><rect x="74" y="108" width="16" height="12" rx="4" fill="{dark}" {S()}/>'
    o += f'<rect x="62" y="6" width="4" height="14" fill="{OUT}"/><circle cx="64" cy="6" r="6" fill="{acc}" {S(2)}/>'
    o += f'<rect x="26" y="20" width="76" height="62" rx="20" fill="{m}" {S()}/><rect x="34" y="34" width="60" height="30" rx="14" fill="#1d2440"/>'
    o += f'<ellipse cx="50" cy="49" rx="8" ry="9" fill="{acc}"/><ellipse cx="78" cy="49" rx="8" ry="9" fill="{acc}"/><circle cx="47" cy="45" r="3" fill="#fff"/><circle cx="75" cy="45" r="3" fill="#fff"/>'
    o += f'<path d="M54 72 Q64 78 74 72" fill="none" {S(3)}/>' + blush(64, 62, 33, 5)
    return o

def alien(c, style):
    g, dark, acc = c["main"], c["shade"], c["acc"]
    o = f'<rect x="46" y="84" width="36" height="28" rx="14" fill="{dark}" {S()}/><ellipse cx="38" cy="96" rx="7" ry="9" fill="{g}" {S()}/><ellipse cx="90" cy="96" rx="7" ry="9" fill="{g}" {S()}/>'
    o += f'<path d="M44 28 Q36 8 24 10 M84 28 Q92 8 104 10" fill="none" {S(3.5)}/><circle cx="24" cy="10" r="5.5" fill="{acc}" {S(2)}/><circle cx="104" cy="10" r="5.5" fill="{acc}" {S(2)}/>'
    o += f'<path d="M64 98 C16 98 18 22 64 20 C110 22 112 98 64 98Z" fill="{g}" {S()}/>'
    o += f'<ellipse cx="46" cy="58" rx="13" ry="17" fill="#2b2233" transform="rotate(-18 46 58)"/><ellipse cx="82" cy="58" rx="13" ry="17" fill="#2b2233" transform="rotate(18 82 58)"/>'
    o += f'<ellipse cx="42" cy="50" rx="4.5" ry="6" fill="#fff"/><ellipse cx="78" cy="50" rx="4.5" ry="6" fill="#fff"/>' + blush(64, 78, 28, 6) + smile(64, 80, 6, 5)
    if style == "boss": o += f'<path d="M36 28 L40 8 L52 20 L64 4 L76 20 L88 8 L92 28Z" fill="#ffd54a" {S(2.5)}/>'
    return o

SHAPES = dict(wolf=wolf, skull=skull, ghost=ghost, golem=golem, witch=witch, bat=bat, dragon=dragon, bug=bug, robot=robot, alien=alien)
def C(main, shade="#000", light="#fff", acc="#000"): return dict(main=main, shade=shade, light=light, acc=acc)

# 테마별: 괴물 id -> (모양, 스타일, 색)
ENEMY = {
 "fantasy": {
  "wolf_boss": ("wolf", "boss", C("#8c97a8", light="#e6ebf2", acc="#ffb3c6")), "wolf": ("wolf", "pup", C("#c9955a", light="#f6e3c8", acc="#a8743f")),
  "skel_king": ("skull", "boss", C("#f4efe2", "#b9ad94", acc="#8e5bd6")), "skel": ("skull", "minion", C("#f4efe2", "#b9ad94", acc="#9aa6b8")),
  "rock_giant": ("golem", "boss", C("#9a948c", "#6e6860", acc="#7cc26a")), "rock": ("golem", "minion", C("#b3aca3", "#7d776f", acc="#8fd37a")),
  "witch": ("witch", "boss", C("#8fd37a", "#6c4bd1", acc="#3a2b66")), "bat": ("bat", "minion", C("#7a5ac9", "#4e3a99", acc="#ffb3d9")),
  "dragon": ("dragon", "boss", C("#5fbf6a", light="#fff1b8", acc="#ff9f43"))},
 "space": {
  "wolf_boss": ("bug", "boss", C("#7fd44a", "#3f8a2a", acc="#ff6fd8")), "wolf": ("bug", "minion", C("#a6e05a", "#4f9a30", acc="#ffd54a")),
  "skel_king": ("ghost", "boss", C("#d9e4ff", "#98a8d9")), "skel": ("robot", "minion", C("#b8c4de", "#6a7aa6", acc="#ffd54a")),
  "rock_giant": ("golem", "boss", C("#6a5a7a", "#443a52", acc="#ff9f43")), "rock": ("golem", "minion", C("#7d6d8d", "#4d4259", acc="#ff7a45")),
  "witch": ("alien", "boss", C("#b48cff", "#6b3fc0", acc="#ff6fd8")), "bat": ("bat", "minion", C("#3f6ad9", "#2a4aa0", acc="#7fe8ff")),
  "dragon": ("dragon", "boss", C("#4ad1c4", light="#d9fff5", acc="#c58cff"))},
 "fairytale": {
  "wolf_boss": ("wolf", "boss", C("#a6a0c8", light="#f0eefa", acc="#ff9ec7")), "wolf": ("wolf", "pup", C("#e6b98a", light="#fff1dc", acc="#d9955a")),
  "skel_king": ("ghost", "boss", C("#fff0fa", "#e0b0d6")), "skel": ("ghost", "minion", C("#e8f6ff", "#a8c8e0")),
  "rock_giant": ("golem", "boss", C("#d9a47a", "#a8744f", acc="#8fd37a")), "rock": ("golem", "minion", C("#e0c0a0", "#b08a68", acc="#ff9ec7")),
  "witch": ("witch", "boss", C("#bfe88a", "#c04fa0", acc="#6a3fa0")), "bat": ("bat", "minion", C("#ff9ec7", "#d9689f", acc="#fff")),
  "dragon": ("dragon", "boss", C("#ff8fb5", light="#fff1d0", acc="#ffd54a"))},
}

def main():
    root = os.path.join(os.path.dirname(__file__), "..", "themes")
    for th in ("fantasy", "space", "fairytale"):
        d = os.path.join(root, th, "art"); os.makedirs(d, exist_ok=True)
        tj = os.path.join(root, th, "theme.json"); t = json.load(open(tj, encoding="utf-8"))
        for job in t["jobs"]:
            open(os.path.join(d, f"hero_{job}.svg"), "w", encoding="utf-8").write(hero(job, th, HERO_PAL[th]))
            t["jobs"][job]["sprite"] = f"img:art/hero_{job}.svg"
        for eid, (shape, style, col) in ENEMY[th].items():
            open(os.path.join(d, f"mon_{eid}.svg"), "w", encoding="utf-8").write(svg(SHAPES[shape](col, style)))
            t["enemies"][eid]["sprite"] = f"img:art/mon_{eid}.svg"
        json.dump(t, open(tj, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("done")
main()
