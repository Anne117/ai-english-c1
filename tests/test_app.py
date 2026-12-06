"""Tests for the AI English C1 course."""
import html as html_lib
import json
from pathlib import Path

import pytest

from app import LESSONS, app
ROOT = Path(__file__).resolve().parents[1]
app.config.update(TESTING=True)


@pytest.fixture
def client():
    return app.test_client()


def test_catalog_lists_all_lessons(client):
    res = client.get("/")
    assert res.status_code == 200
    html = res.get_data(as_text=True)
    assert "AI English" in html
    for lesson in LESSONS:
        assert lesson["title"] in html


def test_every_lesson_page_renders(client):
    assert len(LESSONS) >= 8
    for lesson in LESSONS:
        res = client.get(f"/lesson/{lesson['id']}")
        assert res.status_code == 200
        assert lesson["title"] in res.get_data(as_text=True)


def test_unknown_lesson_404(client):
    assert client.get("/lesson/nope").status_code == 404


def test_check_all_correct(client):
    lesson = LESSONS[0]
    answers = {q["id"]: q["answer"] for q in lesson["quiz"]}
    answers.update({c["id"]: c["answer"] for c in lesson["cloze"]})
    res = client.post(f"/api/check/{lesson['id']}", json={"answers": answers})
    data = res.get_json()
    assert data["score"] == data["total"]
    assert data["percent"] == 100


def test_check_wrong_answers(client):
    lesson = LESSONS[0]
    res = client.post(f"/api/check/{lesson['id']}", json={"answers": {}})
    data = res.get_json()
    assert data["score"] == 0
    assert all(r["ok"] is False for r in data["results"])


def test_healthz(client):
    res = client.get("/healthz")
    assert res.status_code == 200
    assert res.get_json()["lessons"] == len(LESSONS)


def test_content_shape():
    for lesson in LESSONS:
        assert lesson["level"] == "C1"
        assert lesson["price"] in {"Free", "Paid"}
        assert len(lesson["quiz"]) == 5
        assert len(lesson["cloze"]) == 5
        assert len(lesson["context"]) >= 3
        assert len(lesson["glossary"]) >= 5


# ---------- interview game ----------

from app import CASES  # noqa: E402


def test_game_index(client):
    res = client.get("/game")
    assert res.status_code == 200
    html = res.get_data(as_text=True)
    assert "The interview game" in html
    for case in CASES:
        assert case["title"] in html


def test_every_case_renders(client):
    assert len(CASES) >= 8
    for case in CASES:
        res = client.get(f"/game/{case['id']}")
        assert res.status_code == 200
        html = html_lib.unescape(res.get_data(as_text=True))
        assert case["question"] in html
        for opt in case["options"]:
            assert opt in html


def test_case_404(client):
    assert client.get("/game/nope").status_code == 404


def test_game_check_correct(client):
    case = CASES[0]
    res = client.post(f"/api/game/check/{case['id']}", json={"answer": case["answer"]})
    data = res.get_json()
    assert data["ok"] is True
    assert data["correct_text"] == case["options"][case["answer"]]
    assert len(data["wrong"]) == 3


def test_game_check_wrong(client):
    case = CASES[0]
    wrong = (case["answer"] + 1) % len(case["options"])
    data = client.post(f"/api/game/check/{case['id']}", json={"answer": wrong}).get_json()
    assert data["ok"] is False
    assert data["correct"] == case["answer"]


def test_result_page(client):
    res = client.get("/game/result")
    assert res.status_code == 200
    assert "Round by round" in res.get_data(as_text=True)


def test_cases_shape():
    for case in CASES:
        assert len(case["options"]) == 4
        assert 0 <= case["answer"] < 4
        assert len(case["distractors"]) == 3
        assert case["explanation"] and case["takeaway"]


def test_lessons_have_stretch():
    for lesson in LESSONS:
        assert len(lesson.get("stretch", [])) == 2
        for item in lesson["stretch"]:
            assert item["task"] and item["model"]
