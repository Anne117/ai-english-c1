/* AI English C1 — catalog filters, progress and answer checking. */
(function () {
  const KEY = "aieng-c1-progress";

  function progress() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; }
  }
  function save(id, score, total) {
    const p = progress();
    p[id] = { score, total, at: new Date().toISOString() };
    localStorage.setItem(KEY, JSON.stringify(p));
  }

  /* ---------- catalog ---------- */
  const grid = document.getElementById("lessons");
  if (grid) {
    const p = progress();
    document.querySelectorAll("[data-done]").forEach((el) => {
      const rec = p[el.dataset.done];
      if (rec) el.textContent = "✓ " + rec.score + "/" + rec.total;
    });

    document.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        const f = chip.dataset.filter;
        document.querySelectorAll(".card").forEach((card) => {
          const hit = f === "all" || card.dataset.track === f || card.dataset.price === f;
          card.style.display = hit ? "" : "none";
        });
      });
    });
  }

  /* ---------- lesson ---------- */
  const lesson = document.querySelector(".lesson[data-lesson]");
  if (!lesson) return;
  const id = lesson.dataset.lesson;
  const btn = document.getElementById("check");
  const scoreEl = document.getElementById("score");

  btn.addEventListener("click", async () => {
    const answers = {};
    lesson.querySelectorAll('input[type="radio"]:checked').forEach((el) => {
      answers[el.name] = Number(el.value);
    });
    lesson.querySelectorAll('input[type="text"]').forEach((el) => {
      if (el.value.trim()) answers[el.name] = el.value.trim();
    });

    btn.disabled = true;
    btn.textContent = "Checking…";
    try {
      const res = await fetch("/api/check/" + id, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      scoreEl.textContent = data.score + " / " + data.total + " (" + data.percent + "%)";
      scoreEl.style.color = data.percent >= 70 ? "var(--ok)" : "var(--bad)";
      save(id, data.score, data.total);

      data.results.forEach((r) => {
        const fb = document.querySelector('[data-fb="' + r.id + '"]');
        if (!fb) return;
        fb.className = "fb " + (r.ok ? "ok" : "bad");
        fb.textContent = r.ok
          ? "Correct. " + (r.explanation || "")
          : "Not quite — correct: " + r.correct + ". " + (r.explanation || "");
      });
    } catch (e) {
      scoreEl.textContent = "Network error — try again.";
    } finally {
      btn.disabled = false;
      btn.textContent = "Check answers";
    }
  });
})();

/* ---------- interview game ---------- */
(function () {
  const KEY = "aieng-c1-game";
  function store() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; }
  }
  function saveResult(id, ok, chosen) {
    const s = store();
    s[id] = { ok: ok, chosen: chosen, at: new Date().toISOString() };
    localStorage.setItem(KEY, JSON.stringify(s));
  }

  /* game index */
  const progressEl = document.getElementById("game-progress");
  if (progressEl) {
    const s = store();
    const cards = Array.from(document.querySelectorAll(".round-card"));
    let done = 0;
    cards.forEach((card) => {
      const rec = s[card.dataset.id];
      if (rec) {
        done += 1;
        const badge = card.querySelector("[data-round]");
        if (badge) badge.textContent = rec.ok ? "✓ correct" : "✗ seen";
      }
    });
    progressEl.textContent = done + " / " + cards.length;
    const start = document.getElementById("game-start");
    if (start && done > 0 && done < cards.length) {
      const next = cards.find((c) => !s[c.dataset.id]) || cards[0];
      start.href = "/game/" + next.dataset.id;
      start.textContent = "Continue →";
    }
  }

  /* single case */
  const box = document.querySelector(".case");
  if (!box) return;
  const id = box.dataset.case;
  const options = Array.from(document.querySelectorAll(".option"));
  const submit = document.getElementById("submit");
  const verdict = document.getElementById("verdict");
  let chosen = null;

  options.forEach((opt) => {
    opt.addEventListener("click", () => {
      if (submit.disabled && chosen !== null && verdict.textContent) return;
      options.forEach((o) => o.classList.remove("selected"));
      opt.classList.add("selected");
      chosen = Number(opt.dataset.index);
      submit.disabled = false;
    });
  });

  submit.addEventListener("click", async () => {
    if (chosen === null) return;
    submit.disabled = true;
    submit.textContent = "Checking…";
    try {
      const res = await fetch("/api/game/check/" + id, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: chosen }),
      });
      const data = await res.json();
      options.forEach((o) => {
        o.disabled = true;
        const i = Number(o.dataset.index);
        if (i === data.correct) o.classList.add("correct");
        else if (i === chosen) o.classList.add("wrong");
      });
      verdict.textContent = data.ok ? "Correct decision." : "Not the strongest move.";
      verdict.style.color = data.ok ? "var(--ok)" : "var(--bad)";
      document.getElementById("why").textContent = data.explanation;
      const list = document.getElementById("others-list");
      list.innerHTML = "";
      data.wrong.forEach((w) => {
        const li = document.createElement("li");
        li.innerHTML = "<b>" + "ABCD"[w.index] + ".</b> " + w.why;
        list.appendChild(li);
      });
      document.getElementById("takeaway").textContent = data.takeaway;
      document.getElementById("debrief").hidden = false;
      document.getElementById("debrief").scrollIntoView({ behavior: "smooth" });
      saveResult(id, data.ok, chosen);

      const last = box.dataset.last === "1";
      const nextLink = document.querySelector(".debrief .btn-link[href^='/game/']");
      if (!last && nextLink) nextLink.textContent = "Next round →";
    } catch (e) {
      verdict.textContent = "Network error — try again.";
      verdict.style.color = "var(--bad)";
      submit.disabled = false;
    } finally {
      submit.textContent = "Submit decision";
    }
  });

  /* result page */
  const list = document.getElementById("result-list");
  const dataEl = document.getElementById("cases-data");
  if (list && dataEl) {
    const cases = JSON.parse(dataEl.textContent);
    const s = store();
    let score = 0;
    cases.forEach((c) => {
      const rec = s[c.id];
      const li = document.createElement("li");
      const mark = rec ? (rec.ok ? "✓" : "✗") : "—";
      const cls = rec ? (rec.ok ? "ok" : "bad") : "";
      if (rec && rec.ok) score += 1;
      li.innerHTML = '<span class="' + cls + '">' + mark + "</span><span>" +
        c.title + '</span><a href="/game/' + c.id + '">revisit</a>';
      list.appendChild(li);
    });
    const total = cases.length;
    document.getElementById("rank-score").textContent = score;
    document.getElementById("rank-total").textContent = "of " + total;
    document.getElementById("rank-bar").style.width = Math.round((score / total) * 100) + "%";

    let rank, note;
    if (score === total) { rank = "Staff / Lead"; note = "You make the call and can defend it under pressure."; }
    else if (score >= total - 1) { rank = "Senior"; note = "Strong judgement; one edge case to revisit."; }
    else if (score >= total - 2) { rank = "Mid-level"; note = "Solid instincts; the debriefs will close the gaps."; }
    else { rank = "Junior"; note = "Read the debriefs, then replay: the cases are designed to teach the pattern."; }
    document.getElementById("rank-title").textContent = "You rank as " + rank;
    document.getElementById("rank-line").textContent = score + " of " + total + " decisions matched the strongest move.";
    document.getElementById("rank-note").textContent = note;
  }
})();

/* ---------- reading, summary and skills lab ---------- */
(function () {
  /* word counter for executive summaries */
  document.querySelectorAll(".summary-input").forEach((area) => {
    const counter = area.parentElement.querySelector(".wordcount");
    const limit = Number(area.dataset.limit || 100);
    const update = () => {
      const words = area.value.trim() ? area.value.trim().split(/\s+/).length : 0;
      counter.querySelector("span").textContent = words;
      counter.classList.toggle("over", words > limit);
    };
    area.addEventListener("input", update);
    update();
  });

  /* listening: browser speech synthesis */
  const listenCards = document.querySelectorAll(".listen-card");
  if (!listenCards.length) return;

  let current = null;
  document.querySelectorAll(".listen-card").forEach((card) => {
    const id = card.dataset.listening;
    const play = card.querySelector(".play");
    const rate = card.querySelector(".rate");

    play.addEventListener("click", () => {
      const text = card.querySelector(".transcript p").textContent;
      if (!("speechSynthesis" in window)) {
        play.textContent = "No voice available";
        return;
      }
      if (current === id && speechSynthesis.speaking && !speechSynthesis.paused) {
        speechSynthesis.pause();
        play.textContent = "▶ Resume";
        return;
      }
      if (current === id && speechSynthesis.paused) {
        speechSynthesis.resume();
        play.textContent = "⏸ Pause";
        return;
      }
      speechSynthesis.cancel();
      current = id;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "en-GB";
      utter.rate = Number(rate.value);
      utter.onend = () => { play.textContent = "▶ Play"; };
      play.textContent = "⏸ Pause";
      speechSynthesis.speak(utter);
    });
  });

  document.querySelectorAll(".check-listen").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const card = btn.closest(".listen-card");
      const id = card.dataset.listening;
      const answers = {};
      card.querySelectorAll(".listen-q").forEach((q) => {
        const picked = q.querySelector("input[type=radio]:checked");
        if (picked) answers[q.dataset.qi] = Number(picked.value);
      });
      const res = await fetch("/api/skills/listening/" + id, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      const scoreEl = card.querySelector("[data-lscore]");
      scoreEl.textContent = data.score + " / " + data.total;
      scoreEl.style.color = data.percent >= 70 ? "var(--ok)" : "var(--bad)";
      data.results.forEach((r) => {
        const fb = card.querySelector('[data-lfb="' + r.index + '"]');
        fb.className = "fb " + (r.ok ? "ok" : "bad");
        fb.textContent = (r.ok ? "Correct. " : "Not quite. ") + r.explanation;
      });
    });
  });

  /* timed case study */
  document.querySelectorAll(".case-study").forEach((box) => {
    const btn = box.querySelector(".start-timer");
    const display = box.querySelector(".timer");
    const note = box.querySelector(".timer-note");
    let ticking = null;
    btn.addEventListener("click", () => {
      if (ticking) { clearInterval(ticking); ticking = null; }
      const total = Number(display.dataset.timer) * 60;
      let left = total;
      const paint = () => {
        const m = Math.floor(left / 60);
        const s = left % 60;
        display.textContent = m + ":" + String(s).padStart(2, "0");
        display.classList.toggle("warn", left <= 120);
      };
      paint();
      note.textContent = "Timer running — no notes.";
      ticking = setInterval(() => {
        left -= 1;
        paint();
        if (left <= 0) {
          clearInterval(ticking);
          ticking = null;
          note.textContent = "Time is up. Finish your sentence, then compare with the model.";
        }
      }, 1000);
    });
  });

  /* speaking: record, play back, self-assess */
  document.querySelectorAll(".speaking").forEach((box) => {
    const rec = box.querySelector(".rec");
    const stop = box.querySelector(".stop");
    const status = box.querySelector(".rec-status");
    const audio = box.querySelector(".playback");
    const seconds = Number(box.dataset.seconds || 90);
    let recorder = null;
    let chunks = [];
    let timeout = null;

    rec.addEventListener("click", async () => {
      if (!navigator.mediaDevices || !window.MediaRecorder) {
        status.textContent = "Recording is not supported here — use the timer and speak aloud.";
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = [];
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => chunks.push(e.data);
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(chunks, { type: "audio/webm" });
          audio.src = URL.createObjectURL(blob);
          audio.hidden = false;
          status.textContent = "Recorded. Listen back and tick the criteria you met.";
        };
        recorder.start();
        rec.disabled = true;
        stop.disabled = false;
        status.textContent = "Recording… " + seconds + "s maximum.";
        timeout = setTimeout(() => recorder && recorder.state === "recording" && recorder.stop(), seconds * 1000);
      } catch (e) {
        status.textContent = "Microphone blocked — use the timer and speak aloud.";
      }
    });

    stop.addEventListener("click", () => {
      clearTimeout(timeout);
      if (recorder && recorder.state === "recording") recorder.stop();
      rec.disabled = false;
      stop.disabled = true;
    });
  });
})();
