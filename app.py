"""AI English C1 — an interactive course and interview game for AI engineers."""
from __future__ import annotations

import json
import urllib.parse
import urllib.request
from pathlib import Path

from flask import Flask, abort, jsonify, render_template, request

BASE = Path(__file__).parent
LESSONS = json.loads((BASE / "data/lessons.json").read_text(encoding="utf-8"))
BY_ID = {lesson["id"]: lesson for lesson in LESSONS}
CASES = json.loads((BASE / "data/cases.json").read_text(encoding="utf-8"))
CASE_BY_ID = {case["id"]: case for case in CASES}
SKILLS = json.loads((BASE / "data/skills.json").read_text(encoding="utf-8"))
LISTEN_BY_ID = {item["id"]: item for item in SKILLS["listening"]}
DRILLS = json.loads((BASE / "data/drills.json").read_text(encoding="utf-8"))
DRILL_BY_ID = {drill["id"]: drill for drill in DRILLS}
GLOSSARY_RU = json.loads((BASE / "data/glossary_ru.json").read_text(encoding="utf-8"))
BUSINESS = json.loads((BASE / "data/business_cases.json").read_text(encoding="utf-8"))
BUSINESS_BY_ID = {case["id"]: case for case in BUSINESS}
BUSINESS_CATEGORIES = list(dict.fromkeys(case["category"] for case in BUSINESS))
VOCAB = json.loads((BASE / "data/vocab.json").read_text(encoding="utf-8"))
DIFFICULTY_LABELS = {1: "Foundation", 2: "Core", 3: "Advanced", 4: "Expert"}
for _lesson in LESSONS:
    _lesson["difficulty_label"] = DIFFICULTY_LABELS.get(_lesson.get("difficulty", 2), "Core")
LESSONS.sort(key=lambda item: (item.get("difficulty", 2), item.get("language_score", 0)))
TRANSLATION_CACHE: dict[str, str] = {}

app = Flask(__name__)


@app.context_processor
def inject_asset_version():
    version = str(int(max((BASE / "static/style.css").stat().st_mtime,
                          (BASE / "static/app.js").stat().st_mtime)))
    return {"asset_version": version, "side_lessons": LESSONS,
            "difficulty_labels": DIFFICULTY_LABELS}


@app.get("/")
def index():
    tracks = sorted({lesson["track"] for lesson in LESSONS})
    return render_template("index.html", lessons=LESSONS, tracks=tracks,
                           total_min=sum(lesson["minutes"] for lesson in LESSONS),
                           game_minutes=sum(case["minutes"] for case in CASES),
                           drills=len(DRILLS),
                           drill_cases=sum(len(d["cases"]) for d in DRILLS),
                           business_total=len(BUSINESS),
                           vocab_count=len(VOCAB),
                           case_total=len(CASES) + sum(len(d["cases"]) for d in DRILLS) + len(BUSINESS))


@app.get("/lesson/<lesson_id>")
def lesson(lesson_id: str):
    item = BY_ID.get(lesson_id)
    if not item:
        abort(404)
    return render_template("lesson.html", lesson=item)


@app.post("/api/check/<lesson_id>")
def check(lesson_id: str):
    item = BY_ID.get(lesson_id)
    if not item:
        abort(404)
    payload = request.get_json(silent=True) or {}
    answers = payload.get("answers", {})

    results = []
    score = 0
    for q in item["quiz"]:
        given = answers.get(q["id"])
        ok = given == q["answer"]
        score += int(ok)
        results.append({"id": q["id"], "ok": ok, "correct": q["answer"],
                        "explanation": q["explanation"]})
    for c in item["cloze"]:
        given = " ".join(str(answers.get(c["id"], "")).lower().split())
        ok = given == c["answer"].lower()
        score += int(ok)
        results.append({"id": c["id"], "ok": ok, "correct": c["answer"],
                        "explanation": c.get("explanation", "")})

    reading = []
    if item.get("thesis"):
        reading.append(("thesis", item["thesis"]))
    if item.get("inference"):
        reading.append(("inference", item["inference"]))
    if item.get("argument"):
        for i, a in enumerate(item["argument"]["questions"]):
            reading.append((f"arg{i}", a))
    for key, obj in reading:
        given = answers.get(key)
        ok = given == obj["answer"]
        score += int(ok)
        results.append({"id": key, "ok": ok, "correct": obj["answer"],
                        "explanation": obj.get("explanation", "")})

    total = len(item["quiz"]) + len(item["cloze"]) + len(reading)
    return jsonify({"score": score, "total": total,
                    "percent": round(score / total * 100) if total else 0,
                    "results": results})


@app.get("/game")
def game():
    return render_template("game.html", cases=CASES,
                           total_minutes=sum(case["minutes"] for case in CASES))


@app.get("/game/<case_id>")
def case(case_id: str):
    item = CASE_BY_ID.get(case_id)
    if not item:
        abort(404)
    idx = CASES.index(item)
    nxt = CASES[idx + 1]["id"] if idx + 1 < len(CASES) else None
    return render_template("case.html", case=item, nxt=nxt, number=idx + 1,
                           total=len(CASES), last=(idx + 1 == len(CASES)))


@app.post("/api/game/check/<case_id>")
def game_check(case_id: str):
    item = CASE_BY_ID.get(case_id)
    if not item:
        abort(404)
    payload = request.get_json(silent=True) or {}
    given = payload.get("answer")
    ok = given == item["answer"]
    wrong = []
    k = 0
    for i, opt in enumerate(item["options"]):
        if i != item["answer"]:
            wrong.append({"index": i, "text": opt, "why": item["distractors"][k]})
            k += 1
    return jsonify({"ok": ok, "correct": item["answer"],
                    "correct_text": item["options"][item["answer"]],
                    "explanation": item["explanation"], "takeaway": item["takeaway"],
                    "wrong": wrong})


@app.get("/game/result")
def result():
    return render_template("result.html", first_id=CASES[0]["id"], cases=CASES)


@app.get("/skills")
def skills():
    return render_template("skills.html", skills=SKILLS)


@app.post("/api/skills/listening/<item_id>")
def listening_check(item_id: str):
    item = LISTEN_BY_ID.get(item_id)
    if not item:
        abort(404)
    payload = request.get_json(silent=True) or {}
    answers = payload.get("answers", {})
    results = []
    score = 0
    for i, q in enumerate(item["questions"]):
        given = answers.get(str(i))
        ok = given == q["answer"]
        score += int(ok)
        results.append({"index": i, "ok": ok, "correct": q["answer"],
                        "explanation": q["explanation"]})
    total = len(item["questions"])
    return jsonify({"score": score, "total": total,
                    "percent": round(score / total * 100),
                    "results": results})


@app.get("/cases")
def cases_hub():
    return render_template("cases.html", drills=len(DRILLS),
                           drill_cases=sum(len(d["cases"]) for d in DRILLS),
                           business=len(BUSINESS), game=len(CASES))


@app.get("/cards")
def cards():
    return render_template("cards.html", vocab=VOCAB, count=len(VOCAB))


@app.get("/business")
def business():
    counts = {cat: sum(1 for c in BUSINESS if c["category"] == cat) for cat in BUSINESS_CATEGORIES}
    return render_template("business.html", cases=BUSINESS, categories=BUSINESS_CATEGORIES,
                           counts=counts, total=len(BUSINESS))


@app.get("/business/<case_id>")
def business_case(case_id: str):
    item = BUSINESS_BY_ID.get(case_id)
    if not item:
        abort(404)
    same = [c for c in BUSINESS if c["category"] == item["category"]]
    idx = same.index(item)
    nxt = same[idx + 1] if idx + 1 < len(same) else None
    if nxt is None:
        all_idx = BUSINESS.index(item)
        nxt = BUSINESS[all_idx + 1] if all_idx + 1 < len(BUSINESS) else None
    return render_template("business_case.html", case=item, nxt=nxt,
                           number=BUSINESS.index(item) + 1, total=len(BUSINESS),
                           category_count=len(same))


@app.post("/api/business/check/<case_id>")
def business_check(case_id: str):
    item = BUSINESS_BY_ID.get(case_id)
    if not item:
        abort(404)
    given = (request.get_json(silent=True) or {}).get("answer")
    ok = given == item["answer"]
    wrong = []
    k = 0
    for i, opt in enumerate(item["options"]):
        if i != item["answer"]:
            wrong.append({"index": i, "text": opt, "why": item["wrong"][k]})
            k += 1
    return jsonify({"ok": ok, "correct": item["answer"],
                    "correct_text": item["options"][item["answer"]],
                    "explanation": item["explanation"], "wrong": wrong,
                    "expressions": item["expressions"]})


@app.get("/drills")
def drills():
    return render_template("drills.html", drills=DRILLS,
                           total_cases=sum(len(d["cases"]) for d in DRILLS))


@app.get("/drills/<drill_id>")
def drill(drill_id: str):
    item = DRILL_BY_ID.get(drill_id)
    if not item:
        abort(404)
    return render_template("drill.html", drill=item)


@app.post("/api/drills/check/<drill_id>")
def drill_check(drill_id: str):
    item = DRILL_BY_ID.get(drill_id)
    if not item:
        abort(404)
    answers = (request.get_json(silent=True) or {}).get("answers", {})
    results = []
    score = 0
    for case in item["cases"]:
        given = answers.get(case["id"])
        ok = given == case["answer"]
        score += int(ok)
        wrong = []
        k = 0
        for i, opt in enumerate(case["options"]):
            if i != case["answer"]:
                wrong.append({"index": i, "why": case["wrong"][k]})
                k += 1
        results.append({"id": case["id"], "ok": ok, "correct": case["answer"],
                        "explanation": case["explanation"], "wrong": wrong})
    total = len(item["cases"])
    return jsonify({"score": score, "total": total,
                    "percent": round(score / total * 100), "results": results})


@app.post("/api/translate")
def translate():
    payload = request.get_json(silent=True) or {}
    text = " ".join(str(payload.get("text", "")).split())
    if not text:
        abort(400)
    if len(text) > 480:
        return jsonify({"error": "too_long", "translation": ""}), 413

    key = text.lower()
    if key in GLOSSARY_RU:
        return jsonify({"translation": GLOSSARY_RU[key], "source": "glossary"})
    if key in TRANSLATION_CACHE:
        return jsonify({"translation": TRANSLATION_CACHE[key], "source": "machine", "cached": True})

    query = urllib.parse.urlencode({"q": text, "langpair": "en|ru"})
    url = "https://api.mymemory.translated.net/get?" + query
    try:
        with urllib.request.urlopen(url, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        translated = (data.get("responseData") or {}).get("translatedText") or ""
    except Exception:
        return jsonify({"error": "translator_unavailable", "translation": ""}), 502
    if not translated:
        return jsonify({"error": "no_translation", "translation": ""}), 502

    TRANSLATION_CACHE[key] = translated
    return jsonify({"translation": translated, "source": "machine"})


@app.get("/healthz")
def healthz():
    return {"ok": True, "lessons": len(LESSONS), "cases": len(CASES),
            "listening": len(SKILLS["listening"]), "drills": len(DRILLS),
            "business": len(BUSINESS), "vocab": len(VOCAB)}


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8097, debug=False)
