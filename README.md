# AI English C1

[![ci](https://github.com/Anne117/ai-english-c1/actions/workflows/ci.yml/badge.svg)](https://github.com/Anne117/ai-english-c1/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)

An interactive English course for AI engineers at C1: context, tasks and production — not a glossary.

![Catalog](docs/catalog.png)

## Why

Engineers at C1 do not need another list of terms. They need to explain a latency budget to a
product manager, defend a confidence interval in a review, or write a postmortem that separates
detection from diagnosis. Each lesson is built around one such situation and the language that
makes it precise.

## Lessons

| Lesson | Track | Time | Price |
|---|---|---|---|
| Edge Compute and AI | Infrastructure | 40 min | Free |
| Secrets Management for AI Networks | Security | 40 min | Free |
| Efficient and Scalable AI Inference | Serving | 60 min | Free |
| Quantifying Uncertainty in ML Measurements | Evaluation | 60 min | Free |
| Evaluating LLM Systems: Benchmarks and Beyond | Evaluation | 60 min | Paid |
| Incident Response for ML Services | Operations | 45 min | Paid |
| Data Contracts and Pipeline Reliability | Data | 45 min | Paid |
| Communicating AI Risk to Stakeholders | Governance | 40 min | Paid |

## What a lesson contains

1. **Context** — a C1 technical text (three paragraphs) about a real engineering situation.
2. **Glossary in use** — term, meaning, collocation and an example sentence.
3. **Comprehension** — five multiple-choice questions with explanations.
4. **Precision** — five cloze items targeting the exact verb or noun an engineer would use.
5. **Production** — rewrite/explain tasks with model answers.
6. **Stretch (C2)** — two register-shift tasks per lesson: regulator, board, customer, incident
   review, contract clause. The target is accurate hedging, not longer sentences.
7. **Speaking** — two prompts for a self-recording or a language partner.
8. **Takeaways** — the four points worth remembering.

![Lesson](docs/lesson.png)

## The interview game

A business game in eight rounds: one situation, four plausible answers, one strongest move, and a
debrief that explains why each alternative fails.

![Game](docs/game.png)

| Round | Case | Level |
|---|---|---|
| 1 | The p95 breach | C1 |
| 2 | The benchmark that did not travel | C1 |
| 3 | The key in the notebook | C1 |
| 4 | The campaign that moved the distribution | C1 |
| 5 | Rollback at 02:40 | C2 |
| 6 | The quiet column | C2 |
| 7 | The board question | C2 |
| 8 | INT8 on the edge | C2 |

Every round returns a verdict, an explanation of the correct decision, the reason each of the other
three options fails, and a one-line takeaway. After eight rounds the player gets a rank
(Junior / Mid-level / Senior / Staff) and a round-by-round result list.

![Case](docs/case.png)

## Run

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
python app.py            # http://127.0.0.1:8097
```

## API

- `POST /api/check/<lesson_id>` with `{"answers": {...}}` returns score, total, percent and
  per-item feedback.
- `POST /api/game/check/<case_id>` with `{"answer": 0}` returns the verdict, the correct option,
  the explanation, the takeaway and why each wrong option fails.
- `GET /healthz` — liveness, lesson count and case count.

## Tests

```bash
python -m pytest tests -q
```

Covers catalog rendering, every lesson page, every case page, 404s, a perfect and an empty lesson
check, game verdicts for right and wrong answers, the result page, and the shape of every lesson
(5 quiz items, 5 cloze items, 2 stretch tasks) and case (4 options, 3 distractors, one answer).

## Limitations

- Progress and game results are stored in `localStorage`; there are no accounts or sync.
- Paid lessons are marked but not gated — this is a course engine, not a billing system.
- Content targets C1–C2 reading and production; there is no automatic pronunciation scoring.

## Кратко по-русски

Интерактивный курс английского C1–C2 для ИИ-инженеров: восемь уроков про реальные рабочие
ситуации — инференс, инциденты, секреты, оценка качества, неопределённость и коммуникация
рисков. В каждом уроке контекст, глоссарий с коллокациями, тест, cloze, задания на пересказ,
C2-блок на смену регистра и вопросы для говорения. Отдельно — бизнес-игра «собеседование»:
восемь кейсов, по четыре похожих варианта, один сильный ход и разбор, почему остальные не
подходят. В конце — ранг и результаты по раундам. Прогресс хранится в браузере.

## License

MIT © 2026 Anne (Anne117)
