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
        if (window.attachRu) window.attachRu(fb);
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
      if (window.attachRu) window.attachRu(verdict);
      const whyEl = document.getElementById("why");
      whyEl.textContent = data.explanation;
      if (window.attachRu) window.attachRu(whyEl);
      const list = document.getElementById("others-list");
      list.innerHTML = "";
      data.wrong.slice().sort((a, b) => letterFor[a.index].localeCompare(letterFor[b.index])).forEach((w) => {
        const li = document.createElement("li");
        li.innerHTML = "<b>" + "ABCD"[w.index] + ".</b> " + w.why;
        list.appendChild(li);
        if (window.attachRu) window.attachRu(li);
      });
      const takeEl = document.getElementById("takeaway");
      takeEl.textContent = data.takeaway;
      if (window.attachRu) window.attachRu(takeEl);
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
  /* word counter + summary check */
  document.querySelectorAll(".summary-input").forEach((area) => {
    const box = area.parentElement;
    const counter = box.querySelector(".wordcount");
    const limit = Number(area.dataset.limit || 100);
    const checkBtn = box.querySelector(".check-summary");
    const fb = box.querySelector(".summary-fb");

    const words = () => (area.value.trim() ? area.value.trim().split(/\s+/).length : 0);
    const update = () => {
      const n = words();
      counter.querySelector("span").textContent = n;
      counter.classList.toggle("over", n > limit);
    };
    area.addEventListener("input", update);
    update();

    if (!checkBtn) return;
    checkBtn.addEventListener("click", () => {
      const text = area.value.trim();
      const n = words();
      const lower = text.toLowerCase();
      const inRange = n >= Math.round(limit * 0.85) && n <= Math.round(limit * 1.1);
      const has = (patterns) => patterns.some((p) => lower.includes(p));

      const checks = [
        ["Length", inRange, n + " words; target " + limit + " (85–110% accepted)"],
        ["Thesis", has(["should", "must", "recommend", "argue", "the key", "the main", "we need"]), "a position or main claim"],
        ["Evidence", /\d/.test(text) || has(["because", "evidence", "data", "for example", "measured"]), "a number, mechanism or example"],
        ["Decision", has(["recommend", "should", "we will", "decision", "adopt", "launch", "reject"]), "what to do, not just analysis"],
        ["Caveat", has(["however", "although", "unless", "risk", "if ", "depends", "condition"]), "a limit or condition"],
      ];
      fb.innerHTML = checks
        .map(([label, ok, hint]) => '<span class="check-item ' + (ok ? "ok" : "bad") + '">' +
          (ok ? "✓" : "—") + " <b>" + label + "</b>: " + hint + "</span>")
        .join("");
      fb.className = "summary-fb " + (checks.every((c) => c[1]) ? "ok" : "bad");
      fb.hidden = false;
    });
  });

  /* listening */
  const listenCards = document.querySelectorAll(".listen-card");
  if (!listenCards.length) return;

  /* shuffle answer positions so the correct one is not always in the same slot */
  listenCards.forEach((card) => {
    card.querySelectorAll(".listen-q").forEach((q) => {
      const labels = Array.from(q.querySelectorAll("label.opt"));
      for (let i = labels.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [labels[i], labels[j]] = [labels[j], labels[i]];
      }
      const fb = q.querySelector('.fb');
      labels.forEach((label) => q.insertBefore(label, fb));
    });
  });

  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  let voices = [];

  function englishVoices() {
    return voices.filter((v) => /^en([-_]|$)/i.test(v.lang));
  }
  function voiceScore(v) {
    let score = 0;
    if (/^en-GB/i.test(v.lang)) score += 3;
    if (/natural|neural/i.test(v.name)) score += 4;
    if (/google/i.test(v.name)) score += 2;
    if (/microsoft/i.test(v.name)) score += 1;
    if (/female|samantha|sonia|libby|aria|jenny|emma/i.test(v.name)) score += 1;
    return score;
  }
  function bestVoice() {
    const en = englishVoices();
    return en.length ? en.slice().sort((a, b) => voiceScore(b) - voiceScore(a))[0] : null;
  }
  function refreshVoices() {
    voices = synth ? synth.getVoices() : [];
  }
  refreshVoices();
  if (synth) synth.addEventListener("voiceschanged", refreshVoices);

  function waitForVoices(timeout) {
    return new Promise((resolve) => {
      if (voices.length) return resolve();
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      setTimeout(finish, timeout || 1200);
      if (synth) synth.addEventListener("voiceschanged", finish, { once: true });
    });
  }

  function fillVoiceSelect(select) {
    const en = englishVoices();
    if (!select || !en.length) return;
    if (select.options.length) return;
    en.sort((a, b) => voiceScore(b) - voiceScore(a)).forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v.name;
      opt.textContent = v.name + " (" + v.lang + ")";
      select.appendChild(opt);
    });
    select.hidden = en.length < 2;
  }

  let current = null;
  listenCards.forEach((card) => {
    const id = card.dataset.listening;
    const play = card.querySelector(".play");
    const rate = card.querySelector(".rate");
    const audioEl = card.querySelector(".listen-audio");
    let audioBroken = false;
    if (audioEl) {
      audioEl.addEventListener("error", () => {
        audioBroken = true;
        play.textContent = "▶ Browser voice";
        rate.hidden = false;
        card.querySelectorAll(".fallback-only").forEach((el) => { el.hidden = false; });
        const voiceSel = card.querySelector(".voice");
        if (voiceSel && voiceSel.options.length < 2) voiceSel.hidden = true;
      });
      audioEl.addEventListener("play", () => { play.textContent = "⏸ Pause"; });
      audioEl.addEventListener("pause", () => { play.textContent = "▶ Play"; });
      audioEl.addEventListener("ended", () => { play.textContent = "▶ Play"; });
    }
    const wrap = card.querySelector(".transcript-wrap");
    const scoreEl = card.querySelector("[data-lscore]");

    play.addEventListener("click", async () => {
      if (audioEl && !audioBroken) {
        if (audioEl.paused) {
          const attempt = audioEl.play();
          if (attempt && attempt.catch) {
            attempt.catch(() => {
              audioBroken = true;
              play.textContent = "▶ Browser voice";
              rate.hidden = false;
            });
          }
        } else {
          audioEl.pause();
        }
        return;
      }
      const text = card.querySelector(".script-text").textContent;
      if (!("speechSynthesis" in window)) {
        play.textContent = "No voice available — use the transcript after answering";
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
      await waitForVoices(1200);
      refreshVoices();
      const voiceSelect = card.querySelector(".voice");
      fillVoiceSelect(voiceSelect);
      let voice = null;
      if (voiceSelect && voiceSelect.value) {
        voice = englishVoices().find((v) => v.name === voiceSelect.value) || null;
      }
      if (!voice) voice = bestVoice();
      if (!voice) {
        play.textContent = "No English voice found — add one in browser settings";
        return;
      }
      speechSynthesis.cancel();
      current = id;
      const utter = new SpeechSynthesisUtterance(text);
      utter.voice = voice;
      utter.lang = voice.lang;
      utter.rate = Number(rate.value) * 0.97;
      utter.pitch = 1.0;
      utter.onend = () => { play.textContent = "▶ Play"; };
      play.textContent = "⏸ Pause";
      play.title = "Voice: " + voice.name;
      speechSynthesis.speak(utter);
    });

    /* retake: any answer change re-locks the transcript */
    card.querySelectorAll('input[type="radio"]').forEach((input) => {
      input.addEventListener("change", () => {
        wrap.hidden = true;
        scoreEl.textContent = "";
      });
    });

    card.querySelector(".check-listen").addEventListener("click", async () => {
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
      scoreEl.textContent = data.score + " / " + data.total;
      scoreEl.style.color = data.percent >= 70 ? "var(--ok)" : "var(--bad)";
      data.results.forEach((r) => {
        const fb = card.querySelector('[data-lfb="' + r.index + '"]');
        fb.className = "fb " + (r.ok ? "ok" : "bad");
        fb.textContent = (r.ok ? "Correct. " : "Not quite. ") + r.explanation;
        if (window.attachRu) window.attachRu(fb);
      });
      wrap.hidden = data.score !== data.total;
    });

    card.querySelector(".reset-listen").addEventListener("click", () => {
      card.querySelectorAll('input[type="radio"]').forEach((i) => { i.checked = false; });
      card.querySelectorAll("[data-lfb]").forEach((p) => { p.textContent = ""; p.className = "fb"; });
      scoreEl.textContent = "";
      wrap.hidden = true;
    });
  });

  /* timed case study */
  document.querySelectorAll(".case-study").forEach((box) => {
    const start = box.querySelector(".start-timer");
    const finish = box.querySelector(".finish-case");
    const reset = box.querySelector(".reset-case");
    const display = box.querySelector(".timer");
    const note = box.querySelector(".timer-note");
    const reveal = box.querySelector(".case-reveal");
    const total = Number(display.dataset.timer) * 60;
    let left = total;
    let ticking = null;

    const paint = () => {
      const m = Math.floor(left / 60);
      const s = left % 60;
      display.textContent = m + ":" + String(s).padStart(2, "0");
      display.classList.toggle("warn", left <= 120);
    };

    const stopClock = () => { if (ticking) { clearInterval(ticking); ticking = null; } };

    const unlock = () => { stopClock(); reveal.hidden = false; finish.disabled = true; reset.disabled = false; };

    start.addEventListener("click", () => {
      if (ticking || !reveal.hidden) return;       /* no restart while running or after reveal */
      start.disabled = true;
      finish.disabled = false;
      reset.disabled = false;
      left = total;
      paint();
      note.textContent = "Timer running — no notes.";
      ticking = setInterval(() => {
        left -= 1;
        paint();
        if (left <= 0) {
          note.textContent = "Time is up. Compare with the model and the rubric.";
          unlock();
        }
      }, 1000);
    });

    finish.addEventListener("click", () => {
      note.textContent = "Finished early — the model and rubric are unlocked.";
      unlock();
    });

    reset.addEventListener("click", () => {
      stopClock();
      left = total;
      paint();
      reveal.hidden = true;
      start.disabled = false;
      finish.disabled = true;
      reset.disabled = true;
      note.textContent = "New attempt — press Start when ready.";
    });
  });

  /* speaking: record + manual rubric */
  document.querySelectorAll(".speaking").forEach((box) => {
    const rec = box.querySelector(".rec");
    const stop = box.querySelector(".stop");
    const status = box.querySelector(".rec-status");
    const audio = box.querySelector(".playback");
    const seconds = Number(box.dataset.seconds || 90);
    const scoreEl = box.querySelector("[data-rubric-score]");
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
          status.textContent = "Recorded. Listen back, then rate the five dimensions.";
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

    const rubric = () => Array.from(box.querySelectorAll(".rubric"));
    const updateScore = () => {
      const values = rubric().map((s) => Number(s.value)).filter((v) => v > 0);
      if (values.length < 5) {
        scoreEl.textContent = "Production score: — (rate all five)";
        scoreEl.style.color = "";
        return;
      }
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      scoreEl.textContent = "Production score: " + avg.toFixed(1) + " / 5 (" + Math.round((avg / 5) * 100) + "%)";
      scoreEl.style.color = avg >= 3.5 ? "var(--ok)" : "var(--bad)";
    };
    rubric().forEach((s) => s.addEventListener("change", updateScore));
  });
})();

/* ---------- production self-assessment ---------- */
(function () {
  const box = document.querySelector(".production-rubric");
  if (!box) return;
  const selects = Array.from(box.querySelectorAll(".prod-rubric"));
  const note = document.getElementById("prod-note");
  const big = document.getElementById("prod-score");
  const lesson = document.querySelector(".lesson[data-lesson]");
  const id = lesson ? lesson.dataset.lesson : null;
  const KEY = "aieng-c1-production";

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "{}")[id] || {};
      selects.forEach((s) => { if (saved[s.dataset.dim]) s.value = saved[s.dataset.dim]; });
    } catch (e) { /* ignore */ }
    render();
  }

  function render() {
    const values = selects.map((s) => Number(s.value)).filter((v) => v > 0);
    if (values.length < 5) {
      note.textContent = "Production score: — (rate all five)";
      if (big) big.textContent = "—";
      return;
    }
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const pct = Math.round((avg / 5) * 100);
    note.textContent = "Production score: " + avg.toFixed(1) + " / 5 (" + pct + "%)";
    if (big) big.textContent = avg.toFixed(1) + " / 5 (" + pct + "%)";
    try {
      const all = JSON.parse(localStorage.getItem(KEY) || "{}");
      all[id] = Object.fromEntries(selects.map((s) => [s.dataset.dim, s.value]));
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch (e) { /* ignore */ }
  }

  selects.forEach((s) => s.addEventListener("change", render));
  restore();
})();

/* ---------- case drills ---------- */
(function () {
  const KEY = "aieng-c1-drills";

  /* index progress */
  document.querySelectorAll(".done[data-drill]").forEach((el) => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "{}")[el.dataset.drill];
      if (saved) el.textContent = "✓ " + saved.score + "/" + saved.total;
    } catch (e) { /* ignore */ }
  });

  const page = document.querySelector(".drill");
  if (!page) return;
  const id = page.dataset.drill;
  const blocks = Array.from(page.querySelectorAll(".case-block"));
  const answers = {};

  blocks.forEach((block) => {
    const options = Array.from(block.querySelectorAll(".option"));
    options.forEach((opt) => {
      opt.addEventListener("click", () => {
        if (opt.disabled) return;
        options.forEach((o) => o.classList.remove("selected"));
        opt.classList.add("selected");
        answers[block.dataset.case] = Number(opt.dataset.index);
      });
    });
  });

  const submit = document.getElementById("submit-drill");
  submit.addEventListener("click", async () => {
    if (Object.keys(answers).length < blocks.length) {
      document.getElementById("drill-score").textContent = "Answer all three cases first.";
      return;
    }
    submit.disabled = true;
    submit.textContent = "Checking…";
    try {
      const res = await fetch("/api/drills/check/" + id, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      data.results.forEach((r) => {
        const block = blocks.find((b) => b.dataset.case === r.id);
        const options = Array.from(block.querySelectorAll(".option"));
        const chosen = answers[r.id];
        options.forEach((o) => {
          o.disabled = true;
          const i = Number(o.dataset.index);
          if (i === r.correct) o.classList.add("correct");
          else if (i === chosen) o.classList.add("wrong");
        });
        const debrief = block.querySelector(".debrief");
        const verdict = debrief.querySelector(".verdict-line");
        verdict.textContent = r.ok ? "Correct decision." : "Not the strongest move.";
        verdict.style.color = r.ok ? "var(--ok)" : "var(--bad)";
        if (window.attachRu) window.attachRu(verdict);
        const whyEl = debrief.querySelector(".why");
        whyEl.textContent = r.explanation;
        if (window.attachRu) window.attachRu(whyEl);
        const list = debrief.querySelector(".others-list");
        list.innerHTML = "";
        r.wrong.forEach((w) => {
          const li = document.createElement("li");
          li.innerHTML = "<b>" + "ABCD"[w.index] + ".</b> " + w.why;
          list.appendChild(li);
          if (window.attachRu) window.attachRu(li);
        });
        debrief.hidden = false;
      });
      const scoreEl = document.getElementById("drill-score");
      scoreEl.textContent = data.score + " / " + data.total + " (" + data.percent + "%)";
      scoreEl.style.color = data.percent >= 70 ? "var(--ok)" : "var(--bad)";
      try {
        const all = JSON.parse(localStorage.getItem(KEY) || "{}");
        all[id] = { score: data.score, total: data.total };
        localStorage.setItem(KEY, JSON.stringify(all));
      } catch (e) { /* ignore */ }
    } catch (e) {
      document.getElementById("drill-score").textContent = "Network error — try again.";
    } finally {
      submit.disabled = false;
      submit.textContent = "Submit all answers";
    }
  });
})();

/* ---------- theme toggle and sticky header ---------- */
(function () {
  const buttons = Array.from(document.querySelectorAll(".theme-toggle"));
  const meta = document.getElementById("theme-color");
  const root = document.documentElement;

  function apply(theme) {
    root.dataset.theme = theme;
    buttons.forEach((btn) => {
      const icon = btn.querySelector(".icon");
      if (icon) icon.textContent = theme === "dark" ? "☀️" : "🌙";
      btn.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
      btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    });
    if (meta) meta.content = theme === "dark" ? "#0e1118" : "#f8f9fc";
  }

  apply(root.dataset.theme || "light");

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("aieng-theme", next); } catch (e) { /* ignore */ }
      apply(next);
    });
  });

  const top = document.querySelector(".top");
  if (top) {
    const onScroll = () => top.classList.toggle("scrolled", window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }
})();

/* ---------- Russian translation: explanations and selected words ---------- */
(function () {
  const cache = new Map();

  async function translate(text) {
    const clean = text.trim();
    if (!clean) return { translation: "" };
    if (cache.has(clean)) return cache.get(clean);
    let data = { translation: "", source: "machine" };
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean.slice(0, 480) }),
      });
      data = await res.json();
    } catch (e) {
      data = { translation: "" };
    }
    cache.set(clean, data);
    return data;
  }

  /* Attach an RU toggle to an explanation block. */
  window.attachRu = function (el) {
    if (!el) return;
    const text = el.textContent.replace(/\s*RU\s*$/, "").trim();
    if (!text) return;
    el.querySelectorAll(".ru-btn").forEach((b) => b.remove());
    let sibling = el.nextElementSibling;
    while (sibling && sibling.classList.contains("ru-text")) {
      const next = sibling.nextElementSibling;
      sibling.remove();
      sibling = next;
    }

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ru-btn";
    btn.textContent = "RU";
    btn.title = "Показать объяснение по-русски";
    btn.setAttribute("aria-label", "Translate explanation into Russian");
    btn.addEventListener("click", async (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      let out = el.nextElementSibling;
      if (out && out.classList.contains("ru-text")) {
        out.hidden = !out.hidden;
        btn.classList.toggle("on", !out.hidden);
        return;
      }
      btn.disabled = true;
      btn.textContent = "…";
      const data = await translate(text);
      out = document.createElement("div");
      out.className = "ru-text";
      out.dataset.for = text;
      out.textContent = data.translation || "Перевод недоступен — попробуйте ещё раз.";
      if (data.source === "machine") out.dataset.machine = "1";
      el.after(out);
      btn.disabled = false;
      btn.textContent = "RU";
      btn.classList.add("on");
    });
    el.appendChild(document.createTextNode(" "));
    el.appendChild(btn);
  };

  /* Selected words and phrases */
  const selBtn = document.createElement("button");
  selBtn.type = "button";
  selBtn.id = "sel-btn";
  selBtn.textContent = "Перевести";
  selBtn.hidden = true;
  document.body.appendChild(selBtn);

  const pop = document.createElement("div");
  pop.id = "sel-popup";
  pop.hidden = true;
  let popTimer = null;
  function schedulePopHide() {
    clearTimeout(popTimer);
    popTimer = setTimeout(() => { pop.hidden = true; }, 4000);
  }
  pop.addEventListener("mouseenter", () => clearTimeout(popTimer));
  pop.addEventListener("mouseleave", schedulePopHide);

  pop.innerHTML = '<div class="sel-src"></div><div class="sel-ru"></div><div class="sel-note"></div><button type="button" class="sel-add" hidden>＋ В карточки</button><button type="button" class="sel-close" aria-label="Close">×</button>';
  document.body.appendChild(pop);

  const ALLOWED = ".prose, .qtext, .option, .situation, .brief, .term, .passage, .summary-fb, .ru-text, .script-text, .transcript";
  let pending = null;

  function hideSel() {
    selBtn.hidden = true;
    pending = null;
  }

  function hidePopup() {
    clearTimeout(popTimer);
    pop.hidden = true;
  }

  document.addEventListener("selectionchange", () => {
    clearTimeout(window.__selTimer);
    window.__selTimer = setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) { hideSel(); return; }
      const text = sel.toString().trim();
      if (!text || text.length > 160) { hideSel(); return; }
      const node = sel.anchorNode;
      const host = node && (node.nodeType === 1 ? node : node.parentElement);
      if (!host || !host.closest(ALLOWED)) { hideSel(); return; }
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (!rect || (!rect.width && !rect.height)) return;
      pending = text;
      selBtn.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - 150)) + "px";
      selBtn.style.top = Math.min(rect.bottom + 8, window.innerHeight - 60) + "px";
      selBtn.hidden = false;
    }, 280);
  });

  selBtn.addEventListener("mousedown", (e) => e.preventDefault());
  selBtn.addEventListener("click", async () => {
    if (!pending) return;
    const text = pending;
    hideSel();
    pop.hidden = false;
    pop.querySelector(".sel-src").textContent = text;
    pop.querySelector(".sel-ru").textContent = "…";
    const addReset = pop.querySelector(".sel-add");
    addReset.hidden = true; addReset.disabled = false; addReset.textContent = "＋ В карточки";
    pop.style.left = "50%";
    pop.style.transform = "translateX(-50%)";
    pop.style.bottom = "20px";
    const data = await translate(text);
    pop.querySelector(".sel-ru").textContent = data.translation || "Перевод недоступен.";
    schedulePopHide();
    const label = data.source === "glossary" ? "словарь курса" : "автоперевод";
    pop.querySelector(".sel-note").textContent = label;
    const addBtn = pop.querySelector(".sel-add");
    addBtn.hidden = !data.translation;
    addBtn.textContent = "＋ В карточки";
    addBtn.onclick = () => {
      const added = window.addVocabCard ? window.addVocabCard(text, data.translation) : false;
      addBtn.textContent = added ? "✓ Добавлено" : "Уже в карточках";
      addBtn.disabled = true;
    };
  });

  pop.querySelector(".sel-close").addEventListener("click", hidePopup);
  document.addEventListener("mousedown", (e) => {
    if (!pop.hidden && !pop.contains(e.target) && e.target !== selBtn) hidePopup();
  });
  window.addEventListener("scroll", hideSel, { passive: true });
})();

/* ---------- business case interviews ---------- */
(function () {
  const KEY = "aieng-business";

  /* index: progress + category filter */
  document.querySelectorAll(".done[data-biz]").forEach((el) => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "{}")[el.dataset.biz];
      if (saved) el.textContent = saved.ok ? "✓ best answer" : "seen";
    } catch (e) { /* ignore */ }
  });

  const chips = document.querySelectorAll(".filters .chip[data-cat]");
  if (chips.length) {
    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        chips.forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        const cat = chip.dataset.cat;
        document.querySelectorAll(".biz-card").forEach((card) => {
          card.style.display = cat === "all" || card.dataset.cat === cat ? "" : "none";
        });
      });
    });
  }

  const page = document.querySelector(".biz-case");
  if (!page) return;
  const id = page.dataset.case;
  const box = document.getElementById("biz-options");
  const buttons = Array.from(box.querySelectorAll(".option"));
  const submit = document.getElementById("biz-submit");
  const verdict = document.getElementById("biz-verdict");
  const letters = "ABCD";
  const letterFor = {};
  let chosen = null;

  /* randomise option order and re-letter for display */
  for (let i = buttons.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [buttons[i], buttons[j]] = [buttons[j], buttons[i]];
  }
  buttons.forEach((btn, i) => {
    box.appendChild(btn);
    btn.dataset.letter = letters[i];
    btn.querySelector(".letter").textContent = letters[i];
    letterFor[btn.dataset.index] = letters[i];
  });

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      buttons.forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      chosen = Number(btn.dataset.index);
      submit.disabled = false;
    });
  });

  submit.addEventListener("click", async () => {
    if (chosen === null) return;
    submit.disabled = true;
    submit.textContent = "Checking…";
    try {
      const res = await fetch("/api/business/check/" + id, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: chosen }),
      });
      const data = await res.json();

      buttons.forEach((b) => {
        b.disabled = true;
        const i = Number(b.dataset.index);
        if (i === data.correct) b.classList.add("correct");
        else if (i === chosen) b.classList.add("wrong");
      });

      const badge = document.getElementById("biz-badge");
      badge.textContent = data.ok ? "Best answer" : "Not the strongest option";
      badge.className = "verdict-badge " + (data.ok ? "best" : "weak");
      verdict.textContent = data.ok ? "Correct." : "Incorrect.";
      verdict.style.color = data.ok ? "var(--ok)" : "var(--bad)";

      document.getElementById("biz-best").textContent =
        letterFor[data.correct] + ". " + data.correct_text;
      document.getElementById("biz-why").textContent = data.explanation;
      if (window.attachRu) window.attachRu(document.getElementById("biz-why"));

      const list = document.getElementById("biz-others");
      list.innerHTML = "";
      data.wrong.slice().sort((a, b) => letterFor[a.index].localeCompare(letterFor[b.index])).forEach((w) => {
        const li = document.createElement("li");
        li.innerHTML = "<b>" + letterFor[w.index] + ".</b> " + w.why;
        list.appendChild(li);
        if (window.attachRu) window.attachRu(li);
      });

      const exps = document.getElementById("biz-expressions");
      exps.innerHTML = "";
      data.expressions.forEach((ex) => {
        const li = document.createElement("li");
        li.innerHTML = "<b>" + ex.term + "</b> — " + ex.meaning;
        exps.appendChild(li);
        if (window.attachRu) window.attachRu(li);
      });

      document.getElementById("biz-debrief").hidden = false;
      document.getElementById("biz-debrief").scrollIntoView({ behavior: "smooth" });

      try {
        const all = JSON.parse(localStorage.getItem(KEY) || "{}");
        all[id] = { ok: data.ok };
        localStorage.setItem(KEY, JSON.stringify(all));
      } catch (e) { /* ignore */ }
    } catch (e) {
      verdict.textContent = "Network error — try again.";
      verdict.style.color = "var(--bad)";
      submit.disabled = false;
    } finally {
      submit.textContent = "Submit recommendation";
    }
  });
})();

/* ---------- vocabulary cards, tests and add-to-deck ---------- */
(function () {
  const USER_KEY = "aieng-cards-user";
  const DEC_KEY = "aieng-cards-decisions";

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }
  function userCards() { return read(USER_KEY, []); }

  window.addVocabCard = function (term, translation) {
    const clean = (term || "").trim();
    if (!clean || !translation) return false;
    const cards = userCards();
    if (cards.some((c) => c.term.toLowerCase() === clean.toLowerCase())) return false;
    cards.push({
      id: "user-" + Date.now().toString(36),
      term: clean,
      translation: translation,
      meaning: "",
      example: "",
      lesson: "added by you",
    });
    write(USER_KEY, cards);
    return true;
  };

  const dataEl = document.getElementById("vocab-data");
  if (!dataEl) return;

  const curated = JSON.parse(dataEl.textContent);
  const decisions = read(DEC_KEY, {});
  let queue = [];
  let pos = 0;
  let flipped = false;
  let dragging = false;
  let startX = 0;
  let dx = 0;

  const card = document.getElementById("flashcard");
  const termEl = document.getElementById("fc-term");
  const transEl = document.getElementById("fc-trans");
  const meaningEl = document.getElementById("fc-meaning");
  const exampleEl = document.getElementById("fc-example");
  const progressEl = document.getElementById("deck-progress");
  const emptyEl = document.getElementById("deck-empty");
  const controls = document.getElementById("deck-controls");

  function buildQueue() {
    const all = curated.concat(userCards());
    const seen = new Set();
    queue = all.filter((c) => {
      const k = c.term.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return !decisions[c.id];
    });
    pos = 0;
  }

  function stats() {
    const known = Object.values(decisions).filter((v) => v === "known").length;
    const again = Object.values(decisions).filter((v) => v === "again").length;
    document.getElementById("stat-known").textContent = known;
    document.getElementById("stat-again").textContent = again;
    document.getElementById("stat-left").textContent = Math.max(0, queue.length - pos);
  }

  function render() {
    stats();
    const current = queue[pos];
    if (!current) {
      card.style.visibility = "hidden";
      controls.style.display = "none";
      emptyEl.hidden = false;
      progressEl.textContent = "";
      document.getElementById("test-block").hidden = false;
      prepareTest();
      return;
    }
    card.style.visibility = "visible";
    controls.style.display = "";
    emptyEl.hidden = true;
    card.classList.remove("flipped", "fly-left", "fly-right");
    card.style.transform = "";
    flipped = false;
    termEl.textContent = current.term;
    transEl.textContent = current.translation;
    const isUser = current.lesson === "added by you";
    meaningEl.textContent = current.meaning || (isUser ? "Your own word" : "");
    exampleEl.textContent = current.example ? "“" + current.example + "”" : "";
    const editToggle = document.getElementById("fc-edit-toggle");
    const editBox = document.getElementById("fc-edit");
    if (editToggle) editToggle.hidden = !isUser;
    if (editBox) editBox.hidden = true;
    progressEl.textContent = "Card " + (pos + 1) + " of " + queue.length +
      " · " + (current.lesson || "");
    card.setAttribute("aria-label", "Flashcard " + current.term + ". Tap to flip.");
  }

  function decide(direction) {
    const current = queue[pos];
    if (!current) return;
    decisions[current.id] = direction === "right" ? "known" : "again";
    write(DEC_KEY, decisions);
    card.classList.add(direction === "right" ? "fly-right" : "fly-left");
    setTimeout(() => {
      pos += 1;
      render();
    }, 260);
  }

  /* swipe + tap */
  card.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, input, textarea, select")) return;
    dragging = true;
    startX = e.clientX;
    dx = 0;
    card.style.transition = "none";
    card.setPointerCapture && card.setPointerCapture(e.pointerId);
  });
  card.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    dx = e.clientX - startX;
    card.style.transform = "translateX(" + dx + "px) rotate(" + dx / 30 + "deg)";
  });
  let suppressClick = false;

  card.addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false;
    card.style.transition = "";
    if (Math.abs(dx) > 80) {
      suppressClick = true;
      decide(dx > 0 ? "right" : "left");
    } else {
      card.style.transform = "";
    }
    dx = 0;
  });

  card.addEventListener("click", (e) => {
    if (e.target.closest("button, input, textarea, select")) return;
    if (suppressClick) { suppressClick = false; return; }
    card.classList.toggle("flipped");
  });
  card.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); card.classList.toggle("flipped"); }
    if (e.key === "ArrowRight") decide("right");
    if (e.key === "ArrowLeft") decide("left");
  });

  const editToggle = document.getElementById("fc-edit-toggle");
  const editBox = document.getElementById("fc-edit");
  const editSave = document.getElementById("fc-edit-save");
  if (editToggle) {
    editToggle.addEventListener("click", () => {
      const current = queue[pos];
      if (!current) return;
      document.getElementById("fc-edit-meaning").value = current.meaning || "";
      document.getElementById("fc-edit-example").value = current.example || "";
      editBox.hidden = !editBox.hidden;
    });
  }
  if (editSave) {
    editSave.addEventListener("click", () => {
      const current = queue[pos];
      if (!current) return;
      current.meaning = document.getElementById("fc-edit-meaning").value.trim();
      current.example = document.getElementById("fc-edit-example").value.trim();
      const cards = userCards();
      const stored = cards.find((c) => c.id === current.id);
      if (stored) {
        stored.meaning = current.meaning;
        stored.example = current.example;
        write(USER_KEY, cards);
      }
      render();
      card.classList.add("flipped");
    });
  }

  document.getElementById("btn-known").addEventListener("click", () => decide("right"));
  document.getElementById("btn-again").addEventListener("click", () => decide("left"));
  document.getElementById("btn-flip").addEventListener("click", () => card.classList.toggle("flipped"));
  document.getElementById("cards-test").addEventListener("click", () => {
    document.getElementById("test-block").hidden = false;
    prepareTest();
    document.getElementById("test-block").scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("cards-restart").addEventListener("click", () => {
    Object.keys(decisions).forEach((k) => delete decisions[k]);
    write(DEC_KEY, decisions);
    buildQueue();
    document.getElementById("test-block").hidden = true;
    render();
  });

  /* test on remembered words */
  const testBlock = document.getElementById("test-block");
  let questions = [];
  let qIndex = 0;
  let correctCount = 0;
  let answered = false;

  function prepareTest() {
    const all = curated.concat(userCards());
    const knownIds = new Set(Object.keys(decisions).filter((k) => decisions[k] === "known"));
    let pool = all.filter((c) => knownIds.has(c.id));
    if (pool.length < 4) pool = all;
    const shuffled = pool.slice().sort(() => Math.random() - 0.5).slice(0, 10);
    questions = shuffled.map((c) => {
      const used = new Set([c.translation]);
      const others = [];
      const pool = all.slice().sort(() => Math.random() - 0.5);
      for (const o of pool) {
        if (others.length === 3) break;
        if (o.id === c.id || used.has(o.translation)) continue;
        used.add(o.translation);
        others.push(o.translation);
      }
      const options = others.concat([c.translation]).sort(() => Math.random() - 0.5);
      return { term: c.term, answer: c.translation, options: options };
    });
    qIndex = 0; correctCount = 0;
    const sub = document.getElementById("test-sub");
    const source = knownIds.size >= 4
      ? "words you marked as remembered"
      : "the whole deck, because fewer than four words were marked as remembered";
    sub.textContent = questions.length + " questions from " + source + ".";
    document.getElementById("test-score").textContent = "";
    showQuestion();
  }

  function showQuestion() {
    answered = false;
    const q = questions[qIndex];
    if (!q) {
      testBlock.querySelector("#test-question").hidden = true;
      document.getElementById("test-next").hidden = true;
      document.getElementById("test-title").textContent = "Test complete";
      document.getElementById("test-sub").textContent =
        "You answered " + correctCount + " of " + questions.length + " correctly.";
      document.getElementById("test-score").textContent =
        Math.round((correctCount / questions.length) * 100) + "%";
      return;
    }
    document.getElementById("test-title").textContent = "Test: words you remembered";
    document.getElementById("test-question").hidden = false;
    document.getElementById("test-next").hidden = false;
    document.getElementById("test-next").disabled = true;
    document.getElementById("test-next").textContent = "Next →";
    document.getElementById("test-fb").textContent = "";
    document.getElementById("test-qtext").textContent =
      (qIndex + 1) + "/" + questions.length + ". What does “" + q.term + "” mean?";
    const box = document.getElementById("test-options");
    box.innerHTML = "";
    q.options.forEach((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "option";
      b.innerHTML = '<span class="letter">?</span><span>' + opt + "</span>";
      b.addEventListener("click", () => {
        if (answered) return;
        answered = true;
        const ok = opt === q.answer;
        if (ok) correctCount += 1;
        box.querySelectorAll(".option").forEach((x) => {
          x.disabled = true;
          if (x.innerText.trim() === q.answer) x.classList.add("correct");
        });
        if (!ok) b.classList.add("wrong");
        const fb = document.getElementById("test-fb");
        fb.className = "fb " + (ok ? "ok" : "bad");
        fb.textContent = ok ? "Correct." : "Correct answer: " + q.answer;
        document.getElementById("test-next").disabled = false;
      });
      box.appendChild(b);
    });
    document.getElementById("test-next").onclick = () => { qIndex += 1; showQuestion(); };
  }

  buildQueue();
  render();
})();

/* ---------- hover translation with add-to-cards ---------- */
(function () {
  const ALLOWED = ".prose, .qtext, .option, .situation, .brief, .term, .passage, .summary-fb, .ru-text, .script-text, .transcript, .scenario";
  const tip = document.createElement("div");
  tip.id = "hover-tip";
  tip.hidden = true;
  tip.innerHTML = '<span class="ht-word"></span><span class="ht-trans"></span>' +
    '<button type="button" class="ht-add">＋ В карточки</button>';
  document.body.appendChild(tip);

  const cache = new Map();
  let timer = null;
  let hideTimer = null;
  let current = null;
  let currentTrans = "";

  function hide() {
    clearTimeout(hideTimer);
    tip.hidden = true;
  }
  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 4000);
  }
  function pos(x, y) {
    const width = 290;
    const height = 120;
    let left = x + 18;
    if (left + width > window.innerWidth - 8) left = x - width - 18;
    let top = y + 22;
    if (top + height > window.innerHeight - 8) top = y - height - 22;
    tip.style.left = Math.max(8, left) + "px";
    tip.style.top = Math.max(8, top) + "px";
  }

  function wordAt(x, y) {
    let range = null;
    if (document.caretRangeFromPoint) range = document.caretRangeFromPoint(x, y);
    else if (document.caretPositionFromPoint) {
      const p = document.caretPositionFromPoint(x, y);
      if (p) { range = document.createRange(); range.setStart(p.offsetNode, p.offset); }
    }
    if (!range || !range.startContainer || range.startContainer.nodeType !== 3) return null;
    /* caretRangeFromPoint snaps to the nearest line; require the point to be on it */
    const caret = range.getBoundingClientRect();
    if (caret && (x < caret.left - 3 || x > caret.right + 3 ||
                  y < caret.top - 3 || y > caret.bottom + 3)) return null;
    const node = range.startContainer;
    const text = node.textContent || "";
    const offset = Math.min(range.startOffset, text.length);
    let start = offset; let end = offset;
    while (start > 0 && /[A-Za-z'\-]/.test(text[start - 1])) start -= 1;
    while (end < text.length && /[A-Za-z'\-]/.test(text[end])) end += 1;
    const word = text.slice(start, end).replace(/^[-']+|[-']+$/g, "");
    return word.length >= 3 ? word : null;
  }

  let mouse = { x: 0, y: 0 };

  async function lookup(x, y, word) {
    if (!word) { hide(); return; }
    /* the pointer may have moved on while the timer was pending */
    if (wordAt(mouse.x, mouse.y) !== word) return;
    if (word === current && !tip.hidden) { pos(x, y); return; }
    current = word;
    tip.querySelector(".ht-word").textContent = word;
    tip.querySelector(".ht-trans").textContent = "…";
    tip.querySelector(".ht-add").hidden = true;
    pos(x, y);
    tip.hidden = false;
    scheduleHide();

    let translation = cache.get(word.toLowerCase());
    if (translation === undefined) {
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: word }),
        });
        const data = await res.json();
        translation = data.translation || "";
      } catch (e) { translation = ""; }
      cache.set(word.toLowerCase(), translation);
    }
    if (current !== word) return;
    currentTrans = translation;
    tip.querySelector(".ht-trans").textContent = translation || "перевод недоступен";
    const add = tip.querySelector(".ht-add");
    add.hidden = !translation;
    add.disabled = false;
    add.textContent = "＋ В карточки";
    add.onclick = () => {
      const added = window.addVocabCard ? window.addVocabCard(word, translation) : false;
      add.textContent = added ? "✓ Добавлено" : "Уже в карточках";
      add.disabled = true;
    };
  }

  tip.addEventListener("mouseenter", () => clearTimeout(hideTimer));
  tip.addEventListener("mouseleave", () => {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 500);
  });

  document.addEventListener("mousemove", (e) => {
    mouse = { x: e.clientX, y: e.clientY };
    if (e.target.closest && e.target.closest("#hover-tip")) return;
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) { clearTimeout(timer); hide(); return; }

    const x = e.clientX;
    const y = e.clientY;

    /* keep the card open while the pointer travels to it */
    if (!tip.hidden) {
      const r = tip.getBoundingClientRect();
      if (x >= r.left - 10 && x <= r.right + 10 && y >= r.top - 10 && y <= r.bottom + 10) return;
    }

    const word = wordAt(x, y);
    if (!word) {
      clearTimeout(timer);
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hide, 500);
      return;
    }
    clearTimeout(hideTimer);

    if (word === current && !tip.hidden) { pos(x, y); return; }
    clearTimeout(timer);
    timer = setTimeout(() => lookup(x, y, word), 300);
  });

  document.addEventListener("scroll", hide, { passive: true });
  document.addEventListener("mouseleave", hide);
})();

/* ---------- mobile navigation drawer ---------- */
(function () {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("overlay");
  const toggle = document.getElementById("menu-toggle");
  if (!sidebar || !toggle) return;

  function open() {
    sidebar.classList.add("open");
    overlay.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
  }
  function close() {
    sidebar.classList.remove("open");
    overlay.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
  }

  toggle.addEventListener("click", () => {
    if (sidebar.classList.contains("open")) close(); else open();
  });
  overlay.addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  sidebar.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => { if (window.innerWidth <= 980) close(); });
  });
})();
