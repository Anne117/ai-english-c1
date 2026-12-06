"""AI English C1 — an interactive course for AI engineers."""
from __future__ import annotations

import json
from pathlib import Path

from flask import Flask, abort, jsonify, render_template, request

BASE = Path(__file__).parent
LESSONS = json.loads((BASE / "data/lessons.json").read_text(encoding="utf-8"))
BY_ID = {lesson["id"]: lesson for lesson in LESSONS}

app = Flask(__name__)


@app.get("/")
def index():
    tracks = sorted({lesson["track"] for lesson in LESSONS})
    return render_template("index.html", lessons=LESSONS, tracks=tracks,
                           total_min=sum(lesson["minutes"] for lesson in LESSONS))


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


@app.get("/healthz")
def healthz():
    return {"ok": True, "lessons": len(LESSONS)}


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8097, debug=False)
