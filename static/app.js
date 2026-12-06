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
  const lesson = document.querySelector(".lesson");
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
