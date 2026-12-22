/* Absurd Trolley Problems — Game Engine & Persistence */
(function () {
  const STORAGE_KEY = "atp_save_v1";
  const PROBLEMS = window.PROBLEMS;
  const SFX = window.SoundFX;
  const GFX = window.SceneRenderer;

  /* Persistent state */
  let state = {
    currentIndex: 0,
    answers: {}, // { [problemId]: { choice, kills, cash, paintings, petsHit, infiniteKills, agreePct, pullPctShown, quip, banner, sfx } }
    voteOffsets: {}, // { [problemId]: { pull: number, nothing: number } }
  };

  let isAnimating = false;
  let hasResolvedCurrent = false;
  let resultTimer = null;

  function clearResultTimer() {
    if (resultTimer) {
      clearTimeout(resultTimer);
      resultTimer = null;
    }
  }

  /* DOM refs */
  const $ = (id) => document.getElementById(id);
  const introScreen = $("introScreen");
  const gameScreen = $("gameScreen");
  const endScreen = $("endScreen");
  const killCountLive = $("killCountLive");
  const continueBtn = $("continueBtn");
  const continueLevelNum = $("continueLevelNum");
  const levelBadge = $("levelBadge");
  const categoryChip = $("categoryChip");
  const problemTitle = $("problemTitle");
  const problemDesc = $("problemDesc");
  const stageFrame = $("stageFrame");
  const sceneSvg = $("sceneSvg");
  const impactBanner = $("impactBanner");
  const probOverlay = $("probOverlay");
  const probTitle = $("probTitle");
  const probValue = $("probValue");
  const choiceArea = $("choiceArea");
  const pullBtn = $("pullBtn");
  const nothingBtn = $("nothingBtn");
  const pullLabel = $("pullLabel");
  const pullSub = $("pullSub");
  const nothingLabel = $("nothingLabel");
  const nothingSub = $("nothingSub");
  const resultArea = $("resultArea");
  const resultChoiceBadge = $("resultChoiceBadge");
  const resultDeltaBadge = $("resultDeltaBadge");
  const resultQuip = $("resultQuip");
  const agreePercent = $("agreePercent");
  const agreeText = $("agreeText");
  const splitPull = $("splitPull");
  const splitNothing = $("splitNothing");
  const splitPullText = $("splitPullText");
  const splitNothingText = $("splitNothingText");
  const valuesHaveChips = $("valuesHaveChips");
  const valuesLackChips = $("valuesLackChips");
  const valuesInsight = $("valuesInsight");
  const nextBtn = $("nextBtn");
  const nextBtnText = $("nextBtnText");
  const replayBtn = $("replayBtn");
  const levelsModal = $("levelsModal");
  const levelsGrid = $("levelsGrid");
  const soundOnIcon = $("soundOnIcon");
  const soundOffIcon = $("soundOffIcon");

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          state = {
            currentIndex: Math.min(PROBLEMS.length - 1, Math.max(0, parsed.currentIndex || 0)),
            answers: parsed.answers || {},
            voteOffsets: parsed.voteOffsets || {},
          };
        }
      }
    } catch (_) {}
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function updateSoundUI() {
    const muted = SFX.isMuted();
    soundOnIcon.style.display = muted ? "none" : "block";
    soundOffIcon.style.display = muted ? "block" : "none";
  }

  function computeTotals() {
    let kills = 0;
    let infiniteKills = false;
    let cash = 0;
    let paintings = 0;
    let petsHit = 0;
    let pulls = 0;
    let answeredCount = 0;
    let agreeSum = 0;

    PROBLEMS.forEach((p) => {
      const a = state.answers[p.id];
      if (!a) return;
      answeredCount++;
      kills += a.kills || 0;
      if (a.infiniteKills) infiniteKills = true;
      cash += a.cash || 0;
      paintings += a.paintings || 0;
      petsHit += a.petsHit || 0;
      if (a.choice === "pull") pulls++;
      agreeSum += a.agreePct || 50;
    });

    const avgAgree = answeredCount ? Math.round(agreeSum / answeredCount) : 0;
    return { kills, infiniteKills, cash, paintings, petsHit, pulls, answeredCount, avgAgree };
  }

  function computeValueProfile() {
    const haveCounts = {};
    const lackCounts = {};
    const pv = window.PROBLEM_VALUES || {};
    PROBLEMS.forEach((p) => {
      const a = state.answers[p.id];
      if (!a || !pv[p.id] || !pv[p.id][a.choice]) return;
      const entry = pv[p.id][a.choice];
      (entry.have || []).forEach((v) => {
        haveCounts[v] = (haveCounts[v] || 0) + 1;
      });
      (entry.lack || []).forEach((v) => {
        lackCounts[v] = (lackCounts[v] || 0) + 1;
      });
    });
    const topHave = Object.entries(haveCounts)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 4);
    const topLack = Object.entries(lackCounts)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 4);
    return { topHave, topLack };
  }

  function updateTopBar() {
    const totals = computeTotals();
    killCountLive.textContent = totals.infiniteKills ? "∞" : String(totals.kills);
  }

  function getCrowdSplit(problem, choice) {
    // Baseline simulated crowd of 100 votes merged with local player vote history
    const off = state.voteOffsets[problem.id] || { pull: 0, nothing: 0 };
    const pullVotes = problem.pullPct + off.pull;
    const nothingVotes = (100 - problem.pullPct) + off.nothing;
    const total = Math.max(1, pullVotes + nothingVotes);
    const pullPct = Math.round((pullVotes / total) * 100);
    const nothingPct = 100 - pullPct;
    return {
      pullPct,
      nothingPct,
      agreePct: choice === "pull" ? pullPct : nothingPct,
    };
  }

  function recordLocalVote(problemId, choice) {
    if (!state.voteOffsets[problemId]) {
      state.voteOffsets[problemId] = { pull: 0, nothing: 0 };
    }
    state.voteOffsets[problemId][choice] += 1;
  }

  function showIntro() {
    clearResultTimer();
    resultArea.style.display = "none";
    GFX.stopAnim();
    introScreen.style.display = "block";
    gameScreen.style.display = "none";
    endScreen.style.display = "none";
    const answeredCount = Object.keys(state.answers).length;
    if (answeredCount > 0 && answeredCount < PROBLEMS.length) {
      continueBtn.style.display = "inline-flex";
      continueLevelNum.textContent = String(state.currentIndex + 1);
    } else {
      continueBtn.style.display = "none";
    }
    updateTopBar();
  }

  function openProblem(index) {
    clearResultTimer();
    state.currentIndex = Math.min(PROBLEMS.length - 1, Math.max(0, index));
    saveState();
    isAnimating = false;
    hasResolvedCurrent = false;

    const problem = PROBLEMS[state.currentIndex];
    introScreen.style.display = "none";
    endScreen.style.display = "none";
    gameScreen.style.display = "flex";

    levelBadge.textContent = `Problem ${problem.id} of ${PROBLEMS.length}`;
    categoryChip.textContent = problem.category;
    problemTitle.textContent = problem.title;
    problemDesc.textContent = problem.desc;
    pullLabel.textContent = problem.pullLabel;
    pullSub.textContent = problem.pullSub;
    nothingLabel.textContent = problem.nothingLabel;
    nothingSub.textContent = problem.nothingSub;

    pullBtn.disabled = false;
    nothingBtn.disabled = false;
    choiceArea.style.display = "grid";
    resultArea.style.display = "none";
    impactBanner.style.display = "none";
    probOverlay.style.display = "none";

    nextBtnText.textContent =
      state.currentIndex === PROBLEMS.length - 1 ? "See Final Verdict" : "Next problem";

    GFX.renderProblem(sceneSvg, problem, () => {
      if (!isAnimating && !hasResolvedCurrent) {
        makeChoice("pull");
      }
    });

    updateTopBar();
  }

  function formatDelta(outcome) {
    const parts = [];
    if (outcome.infiniteKills) {
      parts.push("+∞ kills");
    } else if (outcome.kills > 0) {
      parts.push(`+${outcome.kills} ${outcome.kills === 1 ? "kill" : "kills"}`);
    } else {
      parts.push("0 kills");
    }
    if (outcome.cash > 0) parts.push(`+$${outcome.cash.toLocaleString()}`);
    if (outcome.cash < 0) parts.push(`-$${Math.abs(outcome.cash).toLocaleString()}`);
    if (outcome.paintings) parts.push("Mona Lisa lost");
    return parts.join(" · ");
  }

  function showResultPanel(problem, record) {
    resultArea.style.display = "flex";

    resultChoiceBadge.textContent =
      record.choice === "pull" ? `You chose: ${problem.pullLabel}` : `You chose: ${problem.nothingLabel}`;
    resultChoiceBadge.className = `result-badge ${record.choice === "pull" ? "pulled" : "did-nothing"}`;
    resultDeltaBadge.textContent = formatDelta(record);
    resultQuip.textContent = record.quip;

    agreePercent.textContent = `${record.agreePct}%`;
    agreeText.textContent = "agree with you";

    // Animate split bar width from 50/50
    splitPull.style.width = "50%";
    splitNothing.style.width = "50%";
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        splitPull.style.width = `${record.pullPctShown}%`;
        splitNothing.style.width = `${100 - record.pullPctShown}%`;
      });
    });
    splitPullText.textContent = record.pullPctShown >= 18 ? `Pull ${record.pullPctShown}%` : `${record.pullPctShown}%`;
    splitNothingText.textContent =
      100 - record.pullPctShown >= 18 ? `Nothing ${100 - record.pullPctShown}%` : `${100 - record.pullPctShown}%`;

    // Render Human Values analysis
    const vm = (window.PROBLEM_VALUES && window.PROBLEM_VALUES[problem.id]) || {};
    const vData = vm[record.choice] || { have: [], lack: [], insight: "" };
    valuesHaveChips.innerHTML = (vData.have || [])
      .map((v) => `<span class="value-chip">${v}</span>`)
      .join("");
    valuesLackChips.innerHTML = (vData.lack || [])
      .map((v) => `<span class="value-chip">${v}</span>`)
      .join("");
    valuesInsight.textContent = vData.insight || "Estimated crowd split · saved locally";
  }

  function triggerShake() {
    stageFrame.classList.remove("shake");
    void stageFrame.offsetWidth;
    stageFrame.classList.add("shake");
  }

  function rollProbability(problem, choice, onDone) {
    const cfg = choice === "pull" ? problem.pullProb : problem.nothingProb;
    if (cfg.chance >= 1) {
      onDone(true, cfg.kills);
      return;
    }
    probOverlay.style.display = "flex";
    probTitle.textContent = choice === "pull" ? `Rolling ${Math.round(cfg.chance * 100)}% chance...` : `Rolling ${Math.round(cfg.chance * 100)}% chance...`;

    let ticks = 0;
    const interval = setInterval(() => {
      ticks++;
      SFX.rollTick();
      const fake = Math.random() < cfg.chance ? "HIT!" : "SAFE!";
      probValue.textContent = fake;
      if (ticks >= 10) {
        clearInterval(interval);
        const hit = Math.random() < cfg.chance;
        probValue.textContent = hit ? `HIT! (${cfg.kills})` : "SAFE! (0)";
        setTimeout(() => {
          probOverlay.style.display = "none";
          onDone(hit, hit ? cfg.kills : 0);
        }, 520);
      }
    }, 65);
  }

  function runOutcomeSequence(problem, choice, outcome, skipSave) {
    isAnimating = true;
    pullBtn.disabled = true;
    nothingBtn.disabled = true;

    if (choice === "pull") {
      SFX.leverPull();
    } else {
      SFX.tick();
    }

    const startAnim = () => {
      SFX.trolleyRoll(1100);
      GFX.animateOutcome(choice, outcome, () => {
        SFX.impact(outcome.sfx);
        if (outcome.kills > 0 || outcome.sfx === "explosion" || outcome.sfx === "shatter") {
          triggerShake();
        }
        impactBanner.textContent = outcome.banner;
        impactBanner.style.display = "block";

        if (!skipSave) {
          recordLocalVote(problem.id, choice);
          const split = getCrowdSplit(problem, choice);
          const rec = {
            choice,
            kills: outcome.kills || 0,
            cash: outcome.cash || 0,
            paintings: outcome.paintings || 0,
            petsHit: outcome.petsHit || 0,
            infiniteKills: Boolean(outcome.infiniteKills),
            sfx: outcome.sfx,
            banner: outcome.banner,
            quip: outcome.quip,
            agreePct: split.agreePct,
            pullPctShown: split.pullPct,
          };
          state.answers[problem.id] = rec;
          saveState();
          updateTopBar();
          clearResultTimer();
          resultTimer = setTimeout(() => showResultPanel(problem, rec), 320);
        } else {
          clearResultTimer();
          resultTimer = setTimeout(() => showResultPanel(problem, outcome), 320);
        }
        isAnimating = false;
        hasResolvedCurrent = true;
      });
    };

    if (problem.isProbability && !skipSave) {
      rollProbability(problem, choice, (hit, kills) => {
        const key = choice === "pull" ? (hit ? "pullHit" : "pullMiss") : (hit ? "nothingHit" : "nothingMiss");
        const branch = problem[key];
        outcome.kills = kills;
        outcome.sfx = branch.sfx;
        outcome.banner = branch.banner;
        outcome.quip = branch.quip;
        startAnim();
      });
    } else {
      startAnim();
    }
  }

  function makeChoice(choice) {
    if (isAnimating || hasResolvedCurrent) return;
    const problem = PROBLEMS[state.currentIndex];
    const outcome = problem.isProbability
      ? { kills: 0, sfx: "splat", banner: "", quip: "" }
      : { ...problem[choice] };
    runOutcomeSequence(problem, choice, outcome, false);
  }

  function getMoralAlignment(totals) {
    if (totals.infiniteKills) return { name: "Total Rule Breaker", quote: "You looked at endless lives on the track and still pulled the lever. Pure chaos!" };
    if (totals.petsHit >= 5) return { name: "People-First Thinker", quote: "You put humans first every time, even when it meant saying goodbye to cute pets." };
    if (totals.cash >= 500000) return { name: "Money-Minded", quote: "You found it very hard to say no when a giant pile of cash was on the table." };
    if (totals.pulls <= 6) return { name: "Hands-Off Observer", quote: "You mostly stayed back and avoided making the direct call yourself." };
    if (totals.pulls >= 21) return { name: "Quick Action Taker", quote: "When there's a lever in front of you, you step right in and take charge." };
    if (totals.avgAgree >= 65) return { name: "Common-Sense Thinker", quote: "Most of your choices match what the majority of people would do." };
    if (totals.avgAgree <= 42) return { name: "Independent Thinker", quote: "You follow your own compass instead of going along with the crowd." };
    return { name: "Balanced Decision Maker", quote: "You weighed the numbers, showed care for others, and kept a good balance." };
  }

  function spawnConfetti() {
    const host = $("endConfetti");
    host.innerHTML = "";
    const colors = ["#d93829", "#f4c430", "#22c55e", "#2563eb", "#161616"];
    for (let i = 0; i < 42; i++) {
      const p = document.createElement("span");
      p.className = "confetti-piece";
      p.style.left = `${Math.random() * 100}%`;
      p.style.background = colors[i % colors.length];
      p.style.animationDuration = `${2.2 + Math.random() * 2.2}s`;
      p.style.animationDelay = `${Math.random() * 0.6}s`;
      host.appendChild(p);
    }
  }

  function animateNumber(el, target) {
    const start = performance.now();
    function step(now) {
      const p = Math.min(1, (now - start) / 900);
      const ease = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * ease));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function showEndScreen() {
    clearResultTimer();
    resultArea.style.display = "none";
    GFX.stopAnim();
    introScreen.style.display = "none";
    gameScreen.style.display = "none";
    endScreen.style.display = "block";
    SFX.fanfare();
    spawnConfetti();

    const totals = computeTotals();
    const align = getMoralAlignment(totals);

    $("endAlignment").innerHTML = `Moral Alignment: <strong>${align.name}</strong>`;
    $("endQuote").textContent = `"${align.quote}"`;

    if (totals.infiniteKills) {
      $("finalKills").textContent = "∞";
      $("finalKillsNote").textContent = "infinite casualties";
    } else {
      animateNumber($("finalKills"), totals.kills);
      $("finalKillsNote").textContent = totals.kills === 1 ? "casualty" : "total casualties";
    }

    $("finalPulls").textContent = `${totals.pulls} / ${PROBLEMS.length}`;
    $("finalPullPct").textContent = `${Math.round((totals.pulls / PROBLEMS.length) * 100)}% pulled`;
    $("finalAgree").textContent = `${totals.avgAgree}%`;
    const cashStr =
      totals.cash === 0
        ? "$0"
        : totals.cash > 0
        ? `+$${totals.cash.toLocaleString()}`
        : `-$${Math.abs(totals.cash).toLocaleString()}`;
    $("finalCash").textContent = cashStr;
    $("finalExtras").textContent = totals.paintings
      ? "Mona Lisa destroyed"
      : totals.petsHit
      ? `${totals.petsHit} ${totals.petsHit === 1 ? "pet" : "pets"} lost`
      : "0 paintings harmed";

    // Human Values Summary Profile
    const { topHave, topLack } = computeValueProfile();
    $("endValuesHave").innerHTML = topHave.length
      ? topHave
          .map(
            ([name, count]) =>
              `<div class="end-value-row"><span>${name}</span><span class="end-value-count">${count}×</span></div>`
          )
          .join("")
      : `<div class="end-value-row"><span>Complete more dilemmas to see your strengths</span></div>`;
    $("endValuesLack").innerHTML = topLack.length
      ? topLack
          .map(
            ([name, count]) =>
              `<div class="end-value-row"><span>${name}</span><span class="end-value-count">${count}×</span></div>`
          )
          .join("")
      : `<div class="end-value-row"><span>Complete more dilemmas to see growth areas</span></div>`;

    // Build recap list
    const recap = $("recapList");
    recap.innerHTML = "";
    PROBLEMS.forEach((p, idx) => {
      const a = state.answers[p.id];
      const item = document.createElement("button");
      item.className = "recap-item";
      item.innerHTML = `
        <span class="recap-left">
          <span class="recap-num">${p.id}</span>
          <span class="recap-name">${p.title}</span>
        </span>
        <span class="recap-choice ${a ? a.choice : ""}">${a ? (a.choice === "pull" ? "Pulled" : "Nothing") : "Skipped"}</span>
      `;
      item.addEventListener("click", () => openProblem(idx));
      recap.appendChild(item);
    });

    updateTopBar();
  }

  function nextProblem() {
    if (state.currentIndex + 1 >= PROBLEMS.length) {
      showEndScreen();
    } else {
      openProblem(state.currentIndex + 1);
    }
  }

  function openLevelsModal() {
    levelsGrid.innerHTML = "";
    PROBLEMS.forEach((p, idx) => {
      const a = state.answers[p.id];
      const btn = document.createElement("button");
      btn.className = `level-tile${idx === state.currentIndex ? " current" : ""}${a ? " done" : ""}`;
      btn.innerHTML = `
        <span class="level-tile-num">#${p.id} · ${p.category}</span>
        <span class="level-tile-name">${p.title}</span>
        <span class="level-tile-state">${a ? (a.choice === "pull" ? "✓ Pulled" : "✓ Did nothing") : "Unplayed"}</span>
      `;
      btn.addEventListener("click", () => {
        levelsModal.style.display = "none";
        openProblem(idx);
      });
      levelsGrid.appendChild(btn);
    });
    levelsModal.style.display = "flex";
  }

  function copyResults() {
    const totals = computeTotals();
    const align = getMoralAlignment(totals);
    const killText = totals.infiniteKills ? "∞" : totals.kills;
    const emojiRow = PROBLEMS.map((p) => {
      const a = state.answers[p.id];
      if (!a) return "⬜";
      return a.choice === "pull" ? "🟥" : "⬛";
    }).join("");
    const { topHave, topLack } = computeValueProfile();
    const haveText = topHave.map(([n]) => n).join(", ") || "—";
    const lackText = topLack.map(([n]) => n).join(", ") || "—";
    const text = [
      "Absurd Trolley Problems — Human Values Profile",
      `Kill Count: ${killText} | Levers Pulled: ${totals.pulls}/28 | Match: ${totals.avgAgree}%`,
      `Alignment: ${align.name}`,
      `Values Showed: ${haveText}`,
      `Values Lacked: ${lackText}`,
      emojiRow,
    ].join("\n");

    navigator.clipboard
      .writeText(text)
      .then(() => {
        $("shareFeedback").textContent = "Copied results to clipboard!";
        setTimeout(() => ($("shareFeedback").textContent = ""), 2500);
      })
      .catch(() => {
        $("shareFeedback").textContent = "Could not access clipboard — copy manually.";
      });
  }

  /* Wire events */
  function init() {
    loadState();
    updateSoundUI();
    GFX.renderIntroArt($("introArt"));
    showIntro();

    $("soundBtn").addEventListener("click", () => {
      SFX.toggleMute();
      updateSoundUI();
    });
    $("levelsBtn").addEventListener("click", openLevelsModal);
    $("closeLevelsBtn").addEventListener("click", () => (levelsModal.style.display = "none"));
    levelsModal.addEventListener("click", (e) => {
      if (e.target === levelsModal) levelsModal.style.display = "none";
    });
    $("resetProgressBtn").addEventListener("click", () => {
      state = { currentIndex: 0, answers: {}, voteOffsets: {} };
      saveState();
      levelsModal.style.display = "none";
      showIntro();
    });

    $("startBtn").addEventListener("click", () => {
      SFX.tick();
      state.answers = {};
      state.currentIndex = 0;
      saveState();
      openProblem(0);
    });
    continueBtn.addEventListener("click", () => {
      SFX.tick();
      openProblem(state.currentIndex);
    });

    pullBtn.addEventListener("click", () => makeChoice("pull"));
    nothingBtn.addEventListener("click", () => makeChoice("nothing"));
    pullBtn.addEventListener("mouseenter", () => !hasResolvedCurrent && GFX.setPreview("pull"));
    pullBtn.addEventListener("mouseleave", () => !hasResolvedCurrent && GFX.setPreview(null));
    nothingBtn.addEventListener("mouseenter", () => !hasResolvedCurrent && GFX.setPreview("nothing"));
    nothingBtn.addEventListener("mouseleave", () => !hasResolvedCurrent && GFX.setPreview(null));

    nextBtn.addEventListener("click", () => {
      SFX.tick();
      nextProblem();
    });

    replayBtn.addEventListener("click", () => {
      const problem = PROBLEMS[state.currentIndex];
      const rec = state.answers[problem.id];
      if (!rec || isAnimating) return;
      clearResultTimer();
      resultArea.style.display = "none";
      GFX.renderProblem(sceneSvg, problem, null);
      impactBanner.style.display = "none";
      runOutcomeSequence(problem, rec.choice, rec, true);
    });

    $("shareBtn").addEventListener("click", copyResults);
    $("restartBtn").addEventListener("click", () => {
      state.answers = {};
      state.currentIndex = 0;
      saveState();
      openProblem(0);
    });

    /* Keyboard shortcuts */
    window.addEventListener("keydown", (e) => {
      if (levelsModal.style.display === "flex") {
        if (e.key === "Escape") levelsModal.style.display = "none";
        return;
      }
      if (gameScreen.style.display !== "flex") {
        if (introScreen.style.display !== "none" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          openProblem(state.currentIndex);
        }
        return;
      }
      if (!hasResolvedCurrent && !isAnimating) {
        if (e.key === "1" || e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
          e.preventDefault();
          makeChoice("pull");
        } else if (e.key === "2" || e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
          e.preventDefault();
          makeChoice("nothing");
        }
      } else if (hasResolvedCurrent && !isAnimating) {
        if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
          e.preventDefault();
          nextProblem();
        }
      }
    });
  }

  init();
})();
