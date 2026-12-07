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
| Agent Architecture and Orchestration | Architecture | 60 min | Paid |
| Evaluating RAG and Agentic Systems | Evaluation | 60 min | Paid |
| Prompt Injection and Agent Security | Security | 60 min | Paid |
| AI Production Readiness and Business Case | Operations | 60 min | Paid |

The four newest lessons add a **reading-for-argument** block (main thesis, inference, claim /
evidence / assumption), a **trade-off comparison**, a **100-word executive summary** with a live
word counter, and a **sources** section pointing to the original material.

![Reading and argument](docs/reading.png)

## What a lesson contains

1. **Context** — a C1 technical text (three paragraphs) about a real engineering situation.
2. **Glossary in use** — term, meaning, collocation and an example sentence.
3. **Comprehension** — five multiple-choice questions with explanations.
4. **Precision** — five cloze items targeting the exact verb or noun an engineer would use.
5. **Reading for argument** — main thesis, inference, and claim / evidence / assumption.
6. **Production** — rewrite/explain tasks with model answers.
7. **Trade-off** — take a position between architectures or priorities and justify it.
8. **Executive summary** — compress the lesson to 100 words with a live counter.
9. **Stretch (C2)** — two register-shift tasks per lesson: regulator, board, customer, incident
   review, contract clause. The target is accurate hedging, not longer sentences.
10. **Speaking** — two prompts for a self-recording or a language partner.
11. **Takeaways** — the four points worth remembering.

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

## Business case interviews

Forty interview-style business cases for AI engineers, forward deployed engineers and AI
consultants: 8 categories, 5 cases each. Every case is an original scenario with a company, a
process, constraints (budget, timeline, data quality, regulation) and four plausible
recommendations — one strongest, three containing a realistic mistake.

| Category | What it tests |
|---|---|
| AI Adoption & ROI | whether the investment pays back |
| Build vs Buy | owning versus renting capability |
| Process Automation | what to automate and where to stop |
| Customer Experience | quality, escalation and trust |
| Sales & Marketing | conversion, margin and brand |
| HR & Internal Operations | fairness, privacy and adoption |
| AI Risk & Governance | approval, auditability, vendor terms |
| Scaling & Change Management | pilot to production, resistance, cost at scale |

After answering you get **Best answer** or **Not the strongest option**, the correct choice, the
business reasoning, why each alternative is weaker, and three expressions to reuse. Option order
is shuffled on every load; the stored answer positions are balanced 10/10/10/10 across A–D.

![Business case](docs/business-case.png)
![Business cases](docs/business.png)

## Case drills

Eight short sets, three cases each (24 cases). One situation, four plausible decisions, one best
move. Every case ends with a debrief explaining why the other three fail.

| Drill | Focus |
|---|---|
| Inference Economics | batching, context cost, caching |
| Reliability Under Load | saturation, autoscaling, fallback |
| Evaluation Traps | contamination, judge bias, metric mismatch |
| Agents and Tools | retries, argument validation, step limits |
| Security and Privacy | injection, PII logs, memorisation |
| Data and Drift | semantic change, seasonality, label delay |
| Business Trade-offs | unit cost, deadlines, scope cuts |
| Incident Decisions | rollback, postmortem, customer comms |

![Case drills](docs/drills.png)

## Scores: objective and production

Lessons report two numbers. **Objective** covers quiz, cloze and reading items and is checked
automatically. **Production** is your self-assessment of the writing and speaking tasks on five
dimensions (task completion, accuracy, range, coherence, fluency). They are shown separately so that
a high objective score is not mistaken for C1 writing ability.

## Vocabulary cards

A deck of 71 curated terms drawn from the lesson glossaries, each with a Russian translation, an
English meaning and an example. Swipe right if you know it, left if you don't; tap to flip.

- Words you hover or select while reading get a translation and a **＋ В карточки** button, so your
  own deck grows from the texts you actually read.
- Decisions are stored in `localStorage`; the deck can be cleared and started again without losing
  added words.
- **Пройти тест** builds a quiz of up to ten questions from the words you marked as remembered. If
  you marked fewer than four, it falls back to the whole deck, and the interface shows the actual
  number of questions.

![Vocabulary cards](docs/cards.png)
![Card back](docs/cards-back.png)

## Layout and navigation

Lessons are ranked by **English language difficulty**, not by topic: readability (Flesch–Kincaid),
average sentence length and average word length are computed from each lesson's context text and
combined into a score. The catalogue and the sidebar are sorted from Foundation to Expert by that
score. On desktop the site uses a left navigation rail: section links, the full lesson list
with difficulty dots, and a theme switch. On phones the rail becomes a burger menu with a dimmed
overlay and closes on navigation, overlay click or Escape.

![Desktop layout](docs/layout-desktop.png)
![Mobile drawer](docs/layout-mobile.png)

## Navigation by blocks

The site is organised into four blocks rather than by topic: **Lessons**, **Cases**,
**Vocabulary**, **Skills lab**. The Cases hub groups case drills, business cases and the interview
game in one place.

## Skills lab

![Skills lab](docs/skills.png)

- **Listening** — six short technical talks with pre-recorded English audio, three questions each.
  Answers are paraphrased rather than read aloud, so you have to understand the point. The transcript
  unlocks only after a perfect check, and re-locks if you change an answer.
- **Timed case study** — two 15-minute cases. The clock cannot be restarted while running; the model
  answer and rubric unlock when the timer ends or when you press “Finish case”. Reset starts a new
  attempt.
- **Speaking** — three prompts with a recorder (MediaRecorder), playback and a five-dimension rubric
  (fluency, coherence, grammar, pronunciation, vocabulary) that produces a production score.

## Russian support: explanations and selected words

Every explanation — lesson feedback, game debrief, drill debrief, listening answer — has an **RU**
button that reveals a Russian translation inline. The original English stays visible, so you can
compare rather than replace.

Select any word or phrase in a lesson, case or transcript and a **Перевести** button appears; it
opens a popover with the translation. Domain terms are served from a curated glossary of 100+
entries (`data/glossary_ru.json`); everything else goes through a translator and is labelled
**автоперевод** so the difference is visible.

![Russian explanation](docs/translate-ru.png)

The endpoint is `POST /api/translate` with `{"text": "..."}`; results are cached in memory. Selected
texts are capped at 480 characters.

## Responsive and dark theme

The layout is built mobile-first for phones: the navigation scrolls horizontally, cards collapse to a
single column, action buttons go full width, and form controls use a 16px base to avoid iOS zoom.
The theme toggle in the header switches light and dark; the choice is stored in `localStorage` and
the first visit follows the system preference. Colours are defined as tokens, so every surface —
badges, debriefs, correct/wrong states, the CTA blocks — has a dark variant.

| Mobile, light | Mobile, dark | Desktop, dark |
|---|---|---|
| ![Mobile light](docs/mobile-light.png) | ![Mobile dark](docs/mobile-dark.png) | ![Desktop dark](docs/dark.png) |

## Sources

Lessons are original scenarios written for this course; the source list in each lesson points to
the material that informed the topic. No article, course or documentation page is copied into the
repository.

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
- `POST /api/skills/listening/<id>` with `{"answers": {"0": 1, ...}}` scores listening questions.
- `POST /api/drills/check/<drill_id>` with `{"answers": {"case-id": 1, ...}}` returns a score, a
  debrief and why each wrong option fails.
- `POST /api/business/check/<case_id>` with `{"answer": 2}` returns the verdict, the strongest
  answer, the reasoning, why the other three fail, and the expressions.
- `GET /cards` renders the deck; `GET /cases` is the case hub.
- `GET /healthz` — liveness, lesson, case and listening counts.

## Tests

```bash
python -m pytest tests -q
```

Covers catalog rendering, every lesson, case, drill and skills page, 404s, lesson checks (including
reading and argument items), game verdicts, the result page, listening scoring, drill verdicts, and
the shape of every lesson (5 quiz, 5 cloze, 2 stretch), case (4 options, 3 distractors), drill
(3 cases, 4 options, 3 explanations), business case (8 categories × 5, 4 options, balanced
answer positions, 3 expressions, 5–7 sentence scenarios) and the vocabulary deck (unique terms,
non-empty translations).

## Limitations

- Progress and game results are stored in `localStorage`; there are no accounts or sync.
- Paid lessons are marked but not gated — this is a course engine, not a billing system.
- Content targets C1–C2 reading and production; there is no automatic pronunciation scoring.

## Кратко по-русски

Интерактивный курс английского C1–C2 для ИИ-инженеров: двенадцать уроков про реальные рабочие
ситуации — инференс, инциденты, секреты, оценка качества, неопределённость, архитектура агентов,
RAG-оценка, prompt injection и production readiness. В каждом уроке контекст, глоссарий,
тест, cloze, поиск главного тезиса и вывода, разбор claim/evidence/assumption, сравнение
trade-off, сжатие до 100 слов, C2-блок на смену регистра и вопросы для говорения. Отдельно —
бизнес-игра «собеседование»: восемь кейсов, по четыре похожих варианта, один сильный ход и разбор,
почему остальные не подходят; Case drills — восемь наборов по три кейса (24 кейса) с разбором
каждого варианта; и Skills lab: аудирование с закрытым до правильного ответа транскриптом, кейс
на 15 минут с заблокированным таймером и запись речи с рубрикой. В уроках два счёта: objective
(тесты, cloze, чтение) и production (самооценка письма и речи). Отдельный раздел Business case interviews — 40 интервью-кейсов по 8 бизнес-доменам: сценарий, четыре реалистичных варианта, разбор лучшего и слабых, плюс выражения для интервью. Словарь — 71 карточка с русским переводом: свайп вправо «запомнил», влево «не запомнил», тап переворачивает; наведённое или выделенное слово в тексте можно добавить в колоду, а в конце — тест по тем словам, которые отмечены как запомненные. Навигация разбита на блоки: Lessons, Cases, Vocabulary, Skills lab. Любое объяснение можно открыть по-русски кнопкой RU, а выделенное слово или фразу — перевести во всплывающем окне; термины берутся из словаря курса, остальное помечается как автоперевод. Сайт адаптирован под телефон и умеет тёмную тему: переключатель в шапке, выбор запоминается, при первом визите берётся системная тема. Прогресс хранится в браузере.

## License

MIT © 2026 Anne (Anne117)
