"""AI English C1 — an interactive course and interview game for AI engineers."""
from __future__ import annotations

import json
from pathlib import Path

from flask import Flask, abort, jsonify, render_template, request

BASE = Path(__file__).parent
LESSONS = json.loads((BASE / "data/lessons.json").read_text(encoding="utf-8"))
BY_ID = {lesson["id"]: lesson for lesson in LESSONS}
CASES = json.loads((BASE / "data/cases.json").read_text(encoding="utf-8"))
CASE_BY_ID = {case["id"]: case for case in CASES}

app = Flask(__name__)


@app.get("/")
def index():
    tracks = sorted({lesson["track"] for lesson in LESSONS})
    return render_template("index.html", lessons=LESSONS, tracks=tracks,
                           total_min=sum(lesson["minutes"] for lesson in LESSONS),
                           game_minutes=sum(case["minutes"] for case in CASES))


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
    total = len(item["quiz"]) + len(item["cloze"])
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


@app.get("/healthz")
def healthz():
    return {"ok": True, "lessons": len(LESSONS), "cases": len(CASES)}


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8097, debug=False)
