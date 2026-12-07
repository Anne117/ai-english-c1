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
    if lesson.get("thesis"):
        answers["thesis"] = lesson["thesis"]["answer"]
    if lesson.get("inference"):
        answers["inference"] = lesson["inference"]["answer"]
    if lesson.get("argument"):
        for i, q in enumerate(lesson["argument"]["questions"]):
            answers[f"arg{i}"] = q["answer"]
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


# ---------- new lessons and skills lab ----------

from app import SKILLS  # noqa: E402


def test_new_lessons_have_argument_tasks(client):
    ids = {"agent-architecture", "rag-agent-eval", "prompt-injection", "production-readiness"}
    by_id = {lesson["id"]: lesson for lesson in LESSONS}
    for lid in ids:
        lesson = by_id[lid]
        assert lesson["thesis"] and lesson["inference"] and lesson["argument"]
        assert lesson["tradeoff"] and lesson["summary_task"]
        assert len(lesson["sources"]) >= 1
        res = client.get(f"/lesson/{lid}")
        assert res.status_code == 200


def test_reading_answers_are_scored(client):
    lesson = next(l for l in LESSONS if l.get("thesis"))
    answers = {"thesis": lesson["thesis"]["answer"], "inference": lesson["inference"]["answer"]}
    for i, q in enumerate(lesson["argument"]["questions"]):
        answers[f"arg{i}"] = q["answer"]
    data = client.post(f"/api/check/{lesson['id']}", json={"answers": answers}).get_json()
    assert data["score"] == 5
    assert data["total"] >= 15


def test_skills_page(client):
    res = client.get("/skills")
    assert res.status_code == 200
    html = res.get_data(as_text=True)
    assert "Skills lab" in html
    for item in SKILLS["listening"]:
        assert item["title"] in html
    for case in SKILLS["cases"]:
        assert case["title"] in html


def test_listening_check(client):
    item = SKILLS["listening"][0]
    answers = {str(i): q["answer"] for i, q in enumerate(item["questions"])}
    data = client.post(f"/api/skills/listening/{item['id']}", json={"answers": answers}).get_json()
    assert data["score"] == data["total"] == 3
    bad = client.post(f"/api/skills/listening/{item['id']}", json={"answers": {}}).get_json()
    assert bad["score"] == 0


def test_listening_404(client):
    assert client.post("/api/skills/listening/nope", json={}).status_code == 404


def test_skills_shape():
    assert len(SKILLS["listening"]) >= 6
    assert len(SKILLS["cases"]) >= 2
    assert len(SKILLS["speaking"]) >= 2
    for item in SKILLS["listening"]:
        assert len(item["questions"]) == 3
        assert item["script"]
        script = item["script"].lower()
        for q in item["questions"]:
            correct = q["options"][q["answer"]].lower().strip(".")
            assert correct not in script, (item["id"], correct)


def test_listening_audio_files():
    from app import BASE
    for item in SKILLS["listening"]:
        audio = BASE / "static/audio" / f"listening-{item['id']}.m4a"
        assert audio.exists(), item["id"]
        assert audio.stat().st_size > 10_000, item["id"]
    for case in SKILLS["cases"]:
        assert case["minutes"] == 15 and case["model"] and case["rubric"]


# ---------- case drills ----------

from app import DRILLS  # noqa: E402


def test_drills_index(client):
    res = client.get("/drills")
    assert res.status_code == 200
    html = res.get_data(as_text=True)
    for drill in DRILLS:
        assert drill["title"] in html


def test_every_drill_page(client):
    assert len(DRILLS) >= 8
    for drill in DRILLS:
        res = client.get(f"/drills/{drill['id']}")
        assert res.status_code == 200
        html = html_lib.unescape(res.get_data(as_text=True))
        for case in drill["cases"]:
            assert case["situation"] in html
            for opt in case["options"]:
                assert opt in html


def test_drill_404(client):
    assert client.get("/drills/nope").status_code == 404


def test_drill_check_all_correct(client):
    drill = DRILLS[0]
    answers = {c["id"]: c["answer"] for c in drill["cases"]}
    data = client.post(f"/api/drills/check/{drill['id']}", json={"answers": answers}).get_json()
    assert data["score"] == data["total"] == len(drill["cases"])
    assert data["percent"] == 100
    assert len(data["results"][0]["wrong"]) == 3


def test_drill_check_wrong(client):
    drill = DRILLS[0]
    data = client.post(f"/api/drills/check/{drill['id']}", json={"answers": {}}).get_json()
    assert data["score"] == 0
    assert all(r["ok"] is False for r in data["results"])


def test_drills_shape():
    for drill in DRILLS:
        assert len(drill["cases"]) == 3
        assert drill["level"] == "C1"
        for case in drill["cases"]:
            assert len(case["options"]) == 4
            assert len(case["wrong"]) == 3
            assert 0 <= case["answer"] < 4
            assert case["explanation"]


def test_theme_and_mobile_markup(client):
    html = client.get("/").get_data(as_text=True)
    assert 'class="theme-toggle"' in html
    assert "aieng-theme" in html
    assert 'name="viewport"' in html and "width=device-width" in html


# ---------- translation ----------

def test_translate_glossary(client):
    data = client.post("/api/translate", json={"text": "latency budget"}).get_json()
    assert data["source"] == "glossary"
    assert "задержк" in data["translation"].lower()


def test_translate_validation(client):
    assert client.post("/api/translate", json={"text": ""}).status_code == 400
    assert client.post("/api/translate", json={"text": "x" * 600}).status_code == 413


# ---------- business case interviews ----------

from app import BUSINESS, BUSINESS_CATEGORIES  # noqa: E402


def test_business_index(client):
    res = client.get("/business")
    assert res.status_code == 200
    html = html_lib.unescape(res.get_data(as_text=True))
    for cat in BUSINESS_CATEGORIES:
        assert cat in html
    assert len(BUSINESS) == 40


def test_every_business_case_renders(client):
    for case in BUSINESS:
        res = client.get(f"/business/{case['id']}")
        assert res.status_code == 200
        html = html_lib.unescape(res.get_data(as_text=True))
        assert case["title"] in html
        for opt in case["options"]:
            assert opt in html


def test_business_case_404(client):
    assert client.get("/business/nope").status_code == 404


def test_business_check_correct(client):
    case = BUSINESS[0]
    data = client.post(f"/api/business/check/{case['id']}", json={"answer": case["answer"]}).get_json()
    assert data["ok"] is True
    assert data["correct_text"] == case["options"][case["answer"]]
    assert len(data["wrong"]) == 3
    assert 3 <= len(data["expressions"]) <= 5


def test_business_check_wrong(client):
    case = BUSINESS[0]
    wrong = (case["answer"] + 1) % 4
    data = client.post(f"/api/business/check/{case['id']}", json={"answer": wrong}).get_json()
    assert data["ok"] is False
    assert data["correct"] == case["answer"]


def test_business_shape_and_randomisation():
    assert len(BUSINESS) == 40
    from collections import Counter
    assert Counter(c["category"] for c in BUSINESS) == Counter({c: 5 for c in BUSINESS_CATEGORIES})
    assert Counter(c["answer"] for c in BUSINESS) == Counter({0: 10, 1: 10, 2: 10, 3: 10})
    for case in BUSINESS:
        assert len(case["options"]) == 4
        assert 0 <= case["answer"] < 4
        assert len(case["wrong"]) == 3
        assert 3 <= len(case["expressions"]) <= 5
        sentences = [s for s in case["scenario"].replace("?", ".").split(".") if s.strip()]
        assert 5 <= len(sentences) <= 7
        assert case["difficulty"] in {"Intermediate", "Advanced"}
        lengths = [len(o.split()) for o in case["options"]]
        assert max(lengths) / min(lengths) <= 1.35, case["id"]
        mean = sum(lengths) / len(lengths)
        assert 0.75 <= lengths[case["answer"]] / mean <= 1.25, case["id"]


# ---------- vocabulary cards ----------

from app import VOCAB  # noqa: E402


def test_cards_page(client):
    res = client.get("/cards")
    assert res.status_code == 200
    html = res.get_data(as_text=True)
    assert "Vocabulary" in html
    assert 'id="vocab-data"' in html
    assert VOCAB[0]["term"] in html


def test_cases_hub(client):
    res = client.get("/cases")
    assert res.status_code == 200
    html = res.get_data(as_text=True)
    assert "/drills" in html and "/business" in html and "/game" in html


def test_vocab_shape():
    assert len(VOCAB) >= 60
    ids = [c["id"] for c in VOCAB]
    terms = [c["term"].lower() for c in VOCAB]
    assert len(ids) == len(set(ids))
    assert len(terms) == len(set(terms))
    for card in VOCAB:
        assert card["term"] and card["translation"] and card["meaning"]


def test_lessons_sorted_by_difficulty():
    levels = [l["difficulty"] for l in LESSONS]
    assert levels == sorted(levels)
    assert all(1 <= n <= 4 for n in levels)
    assert all(l["difficulty_label"] for l in LESSONS)


def test_sidebar_and_burger(client):
    html = client.get("/").get_data(as_text=True)
    assert 'id="sidebar"' in html
    assert 'id="menu-toggle"' in html
    assert 'id="overlay"' in html
    assert "Lessons by language level" in html


def test_lessons_ranked_by_language_score():
    scores = [l["language_score"] for l in LESSONS]
    assert scores == sorted(scores)
    assert all(l["difficulty"] in (1, 2, 3, 4) for l in LESSONS)
