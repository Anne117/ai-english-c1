"""Tests for the AI English C1 course."""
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
