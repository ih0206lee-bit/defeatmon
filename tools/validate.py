#!/usr/bin/env python3
"""퀴즈 JSON 검사: python3 tools/validate.py  (카드 추가/수정 후 실행)"""
import json, glob, sys
bad = 0
for path in sorted(glob.glob("data/quiz/*.json")):
    d = json.load(open(path, encoding="utf-8")); ids = set()
    n_wrong = 2 if d["level"] == "kid6" else 3
    for c in d["cards"]:
        errs = []
        if c["id"] in ids: errs.append("id 중복")
        ids.add(c["id"])
        if c["cat"] not in d["categories"]: errs.append("없는 카테고리")
        if len(c["wrong"]) != n_wrong: errs.append(f"오답은 {n_wrong}개여야 함")
        if c["a"] in c["wrong"] or len(set(c["wrong"])) != len(c["wrong"]): errs.append("보기 중복")
        if errs: bad += 1; print(path, c["id"], ", ".join(errs))
    by = {}
    for c in d["cards"]: by[c["cat"]] = by.get(c["cat"], 0) + 1
    print(f'{path}: {len(d["cards"])}장', by)
sys.exit(1 if bad else 0)
