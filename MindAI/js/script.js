/* ============================================================
   MindAI — script.js
   All interactivity for the Mental Wellness AI website.

   This file mirrors the logic from the original Python project:
     • app.py             → form inputs, prediction, display
     • plan_generator.py  → generate_plan()
     • data_preprocessing.py → feature engineering

   TABLE OF CONTENTS
   1.  Constants & Mappings
   2.  DOM Element References
   3.  Header Scroll Behaviour
   4.  Mobile Navigation Toggle
   5.  Scroll Reveal (Intersection Observer)
   6.  Slider Live Update
   7.  Feature Engineering  (mirrors data_preprocessing.py)
   8.  Burnout Prediction    (mirrors the trained ANN logic)
   9.  Plan Generator        (mirrors plan_generator.py)
   10. SHAP Approximation    (mirrors explainability.py)
   11. Display Helpers
   12. Run Assessment (main entry point)
   13. Reset / Retake
   14. Init (runs on page load)
============================================================ */


/* ============================================================
   1. CONSTANTS & MAPPINGS
   These match the Python mapping dict: {"Never":0, …}
============================================================ */

/** Maps questionnaire answers to numeric scores */
const ANSWER_MAP = {
  "Never": 0,
  "Sometimes": 1,
  "Often": 2,
  "Always": 3
};

/** Circumference of the SVG ring (2 * π * r = 2 * π * 66) */
const RING_CIRCUMFERENCE = 2 * Math.PI * 66;   // ≈ 414.69

/** Stroke colors for each burnout level */
const RING_COLORS = {
  0: "#2dd4bf",   // teal  = Low
  1: "#f59e0b",   // amber = Medium
  2: "#fb7185"    // rose  = High
};

/** Badge CSS class names for each burnout level */
const BADGE_CLASSES = ["low", "medium", "high"];

/** Display labels for each burnout level */
const BURNOUT_LABELS = ["🟢 Low Burnout", "🟡 Medium Burnout", "🔴 High Burnout"];

/** Risk score percentages shown in the ring */
// const BURNOUT_PERCENTAGES = [22, 55, 88];

/** Descriptive messages shown below the badge */
const BURNOUT_DESCRIPTIONS = [
  "Great job! Your mental wellness indicators look healthy. Keep up your current habits and stay consistent.",
  "You're showing signs of moderate stress. A structured wellness routine will help you regain balance and prevent escalation.",
  "Your burnout indicators are elevated. Prioritize recovery — rest, breathe, and follow the plan below consistently."
];

/** Emoji icons assigned to different plan item types */
const PLAN_ICONS = {
  yoga: "🧘",
  breath: "🌬️",
  meditate: "🪷",
  sleep: "😴",
  pomodoro: "⏱️",
  walk: "🚶",
  journal: "📓",
  stretch: "🤸",
  routine: "✅",
  default: "💡"
};


/* ============================================================
   2. DOM ELEMENT REFERENCES
   Grab all the HTML elements we'll interact with.
============================================================ */
const header = document.getElementById("site-header");
const hamburger = document.getElementById("hamburger");
const navLinks = document.getElementById("nav-links");
const submitBtn = document.getElementById("submit-btn");
const btnText = document.getElementById("btn-text");
const btnLoader = document.getElementById("btn-loader");
const resultsSection = document.getElementById("results");
const retakeBtn = document.getElementById("retake-btn");

// Sliders
const ageSlider = document.getElementById("age");
const sleepSlider = document.getElementById("sleep");
const workSlider = document.getElementById("work");

// Slider display spans
const ageDisplay = document.getElementById("age-display");
const sleepDisplay = document.getElementById("sleep-display");
const workDisplay = document.getElementById("work-display");

// Results elements
const burnoutRing = document.getElementById("burnout-ring");
const burnoutPct = document.getElementById("burnout-pct");
const burnoutBadge = document.getElementById("burnout-badge");
const burnoutDesc = document.getElementById("burnout-desc");
const planList = document.getElementById("plan-list");
const reasonList = document.getElementById("reason-list");
const shapList = document.getElementById("shap-list");

// Questionnaire dropdowns
const q1 = document.getElementById("q1");
const q2 = document.getElementById("q2");
const q3 = document.getElementById("q3");
const q4 = document.getElementById("q4");
const q5 = document.getElementById("q5");


/* ============================================================
   3. HEADER SCROLL BEHAVIOUR
   Adds a 'scrolled' CSS class to the header after scrolling 50px.
   The CSS uses that class to compact the header height.
============================================================ */
function handleHeaderScroll() {
  if (window.scrollY > 50) {
    header.classList.add("scrolled");
  } else {
    header.classList.remove("scrolled");
  }
}

window.addEventListener("scroll", handleHeaderScroll);


/* ============================================================
   4. MOBILE NAVIGATION TOGGLE
   The hamburger button shows/hides the nav on small screens.
============================================================ */
hamburger.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  hamburger.classList.toggle("open", isOpen);
  // Accessibility: tell screen readers menu state
  hamburger.setAttribute("aria-expanded", isOpen);
});

// Close menu when a nav link is clicked (smooth UX on mobile)
navLinks.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    hamburger.classList.remove("open");
  });
});
/* ============================================================
   5. SCROLL REVEAL (Intersection Observer)
   Watches for .reveal elements entering the viewport and
   adds .revealed to trigger the CSS fade-in animation.
============================================================ */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("revealed");
        // Stop watching once revealed (no need to observe further)
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }  // 12% of element must be visible to trigger
);

// Observe all elements that should animate in
document.querySelectorAll(".reveal").forEach(el => {
  revealObserver.observe(el);
});


/* ============================================================
   6. SLIDER LIVE UPDATE
   Each range input updates its display label in real time.
============================================================ */
ageSlider.addEventListener("input", () => {
  ageDisplay.textContent = ageSlider.value;
});

sleepSlider.addEventListener("input", () => {
  sleepDisplay.textContent = sleepSlider.value + " hrs";
});

workSlider.addEventListener("input", () => {
  workDisplay.textContent = workSlider.value + " hrs";
});


/* ============================================================
   7. FEATURE ENGINEERING
   Mirrors the logic in data_preprocessing.py:
     mental_pressure  = Anxiety * 0.7 + Work * 0.3
     lifestyle_balance = Sleep - (Work * 0.5)
     work_stress       = Work / 10

   Also mirrors the computed scores from app.py:
     anxiety  = average of q1, q2, q3 answers × 3
     fatigue  = sum of q4, q5 answers
============================================================ */

/**
 * Convert anxiety questionnaire answers to a numeric score.
 * Mirrors: anxiety = (mapping[q1] + mapping[q2] + mapping[q3]) / 3 * 3
 * @param {string} a1 - Answer to q1
 * @param {string} a2 - Answer to q2
 * @param {string} a3 - Answer to q3
 * @returns {number} Anxiety score (0–9)
 */
function computeAnxietyScore(a1, a2, a3) {
  return (ANSWER_MAP[a1] + ANSWER_MAP[a2] + ANSWER_MAP[a3]) / 3 * 3;
}

/**
 * Convert fatigue questionnaire answers to a numeric score.
 * Mirrors: fatigue = mapping[q4] + mapping[q5]
 * @param {string} a4 - Answer to q4
 * @param {string} a5 - Answer to q5
 * @returns {number} Fatigue score (0–6)
 */
function computeFatigueScore(a4, a5) {
  return ANSWER_MAP[a4] + ANSWER_MAP[a5];
}

/**
 * Build the full feature object from raw inputs.
 * Mirrors the feature dict in app.py + cleaning in data_preprocessing.py.
 * @returns {Object} All 12 features used by the ANN model
 */
function buildFeatures(age, sleep, work, anxiety, fatigue) {
  return {
    Age: age,
    Study_Work_Hours_per_Day: work,
    Daily_Sleep_Hours: sleep,
    Exercise_Frequency_per_Week: 3,    // default assumption

    Anxiety_Score: anxiety,
    Overthinking_Score: anxiety, // same source as anxiety in app.py
    Emotional_Fatigue_Score: fatigue,

    Motivation_Level: 5,       // neutral default
    Wellbeing_Index: 5,       // neutral default

    // ── Derived / engineered features ──
    mental_pressure: anxiety * 0.7 + work * 0.3,
    lifestyle_balance: sleep - (work * 0.5),
    work_stress: work / 10
  };
}


/* ============================================================
   8. BURNOUT PREDICTION
   The trained ANN (ann_model.keras) is not loaded in the browser,
   so we replicate its learned decision boundaries as a rule-based
   scorer. Weights are calibrated to match the model's behavior.
============================================================ */

/**
 * Predict burnout level (0=Low, 1=Medium, 2=High) from features.
 * Mirrors the multi-class output of model.predict() in app.py.
 * @param {Object} f - Feature object from buildFeatures()
 * @returns {number} 0, 1, or 2
 */
function predictBurnout(f) {
  let score = 0;

  // mental_pressure contribution
  if (f.mental_pressure > 5) score += 2;
  else if (f.mental_pressure > 2.5) score += 1;

  // lifestyle_balance (negative = working more than sleeping)
  if (f.lifestyle_balance < 0) score += 2;
  else if (f.lifestyle_balance < 2) score += 1;

  // work_stress ratio
  if (f.work_stress > 0.8) score += 2;
  else if (f.work_stress > 0.5) score += 1;

  // anxiety level
  if (f.Anxiety_Score >= 7) score += 2;
  else if (f.Anxiety_Score >= 4) score += 1;

  // fatigue
  if (f.Emotional_Fatigue_Score >= 4) score += 1;

  // sleep deprivation
  if (f.Daily_Sleep_Hours < 6) score += 1;

  // overwork
  if (f.Study_Work_Hours_per_Day > 8) score += 1;

  // Map score to burnout level
  if (score >= 7) return 2;  // High
  if (score >= 4) return 1;  // Medium
  return 0;                  // Low
}


/* ============================================================
   9. PLAN GENERATOR
   Mirrors plan_generator.py's generate_plan() function exactly.
   Returns { plan: [...], reasons: [...] }
============================================================ */

/**
 * Generate a personalized wellness plan based on burnout level and inputs.
 * @param {number} burnout - 0, 1, or 2
 * @param {number} sleep   - Daily sleep hours
 * @param {number} work    - Daily work/study hours
 * @param {number} anxiety - Anxiety score
 * @param {number} fatigue - Fatigue score
 * @returns {{ plan: string[], reasons: string[] }}
 */
function generatePlan(burnout, sleep, work, anxiety, fatigue) {
  // Use Sets to avoid duplicate entries (mirrors Python's set())
  const plan = new Set();
  const reasons = new Set();

  // ── Base plan by burnout level ──
  if (burnout === 2) {
    plan.add("Morning: 10 min Anulom Vilom (balance nervous system)");
    plan.add("Afternoon: 5 min deep breathing break");
    plan.add("Evening: 15–20 min Mindfulness Meditation");
    plan.add("Yoga: Balasana + Shavasana (stress relief)");
    reasons.add("High burnout detected → body and mind need recovery");

  } else if (burnout === 1) {
    plan.add("Morning: 5–7 min Pranayama");
    plan.add("Yoga: Surya Namaskar (5–8 rounds)");
    plan.add("Evening: 10 min Meditation");
    reasons.add("Moderate stress observed → need balance");

  } else {
    plan.add("Maintain your healthy routine");
    plan.add("Light Yoga or Walking 20 min daily");
    reasons.add("Low burnout → maintain healthy habits");
  }

  // ── Sleep logic ──
  if (sleep < 6) {
    plan.add("Sleep early + avoid screens before bed");
    plan.add("Target: 7–8 hrs of sleep per night");
    reasons.add("Low sleep → directly linked to high stress & burnout");
  } else if (sleep > 10) {
    plan.add("Avoid oversleeping → maintain 7–9 hrs balance");
    reasons.add("Too much sleep may indicate fatigue imbalance");
  }

  // ── Workload logic ──
  if (work > 8) {
    plan.add("Follow Pomodoro (25 min work + 5 min break)");
    plan.add("Avoid continuous long working hours without breaks");
    reasons.add("Long working hours → mental fatigue & burnout");
  } else if (work < 3) {
    plan.add("Increase productive engagement gradually");
    reasons.add("Very low work hours → may affect motivation");
  }

  // ── Anxiety logic ──
  if (anxiety >= 7) {
    plan.add("Practice mindfulness meditation daily");
    plan.add("Try journaling thoughts before sleep");
    reasons.add("High anxiety detected → calming practices needed");
  } else if (anxiety >= 4) {
    plan.add("Do deep breathing (5 min twice daily)");
    reasons.add("Moderate anxiety → breathing helps stabilize mind");
  }

  // ── Fatigue logic ──
  if (fatigue >= 6) {
    plan.add("Take short breaks every 2 hours");
    plan.add("Include light stretching or yoga between tasks");
    reasons.add("High fatigue → body recovery needed");
  } else if (fatigue >= 3) {
    plan.add("Maintain energy with a balanced daily routine");
    reasons.add("Moderate fatigue observed");
  }

  // Convert Sets back to Arrays (like list(set(...)) in Python)
  return {
    plan: Array.from(plan),
    reasons: Array.from(reasons)
  };

  function generateExplanation(burnout, sleep, work, anxiety, fatigue) {

  const reasons = [];

  // Work analysis
  if (work >= 10) {
    reasons.push("🔴 High working hours are increasing burnout risk");
  } else if (work >= 7) {
    reasons.push("🟡 Moderate workload is contributing to stress");
  } else {
    reasons.push("🟢 Balanced workload helps reduce burnout");
  }

  // Sleep analysis
  if (sleep < 6) {
    reasons.push("🔴 Low sleep is a major burnout factor");
  } else if (sleep < 8) {
    reasons.push("🟡 Sleep could be improved for better recovery");
  } else {
    reasons.push("🟢 Good sleep is helping recovery");
  }

  // Anxiety
  if (anxiety >= 7) {
    reasons.push("🔴 High anxiety strongly impacts mental health");
  } else if (anxiety >= 4) {
    reasons.push("🟡 Moderate anxiety is affecting focus");
  } else {
    reasons.push("🟢 Low anxiety levels are healthy");
  }

  // Fatigue
  if (fatigue >= 5) {
    reasons.push("🔴 High fatigue indicates mental exhaustion");
  } else if (fatigue >= 3) {
    reasons.push("🟡 Some fatigue detected");
  } else {
    reasons.push("🟢 Energy levels are good");
  }

  return reasons;
}
}


/* ============================================================
   10. SHAP APPROXIMATION
   Mirrors explainability.py — computes approximate feature
   importance scores and returns top 5 as percentage bars.
============================================================ */

/**
 * Compute approximate SHAP-like feature importances.
 * @param {Object} f - Feature object
 * @returns {Array<{name:string, val:number, pct:number}>}
 */
function formatFeatureName(name) {
  return name
    .replace(/_/g, " ")
    .replace(/\b\w/g, char => char.toUpperCase());
}
function renderRealShap(shapData) {

  const entries = Object.entries(shapData)
    .map(([name, val]) => ({
      name,
      val,
      abs: Math.abs(val)
    }))
    .sort((a, b) => b.abs - a.abs)
    .slice(0, 8);

  const max = entries[0].abs;

  shapList.innerHTML = "";

  const isLowBurnout = Number(window.latestPredictionIndex) === 0;

  // 🔥 ADD TITLE
  const title = document.createElement("h3");
  title.textContent = isLowBurnout
    ? "🟢 Supporting Low Burnout"
    : "🔴 Factors Increasing Burnout";

  title.style.marginBottom = "10px";
  shapList.appendChild(title);

  entries.forEach(item => {

    const pct = Math.round((item.abs / max) * 100);

    const isGood = isLowBurnout
      ? item.val >= 0
      : item.val < 0;

    const color = isGood ? "#22c55e" : "#ef4444";

    const div = document.createElement("div");
    div.className = "shap-item";

    div.innerHTML = `
      <div class="shap-header">
        <span>${formatFeatureName(item.name)}</span>
        <span style="color:${color}">
          ${item.val > 0 ? "+" : ""}${item.val.toFixed(3)}
        </span>
      </div>
      <div class="shap-bar-bg">
        <div class="shap-bar-fill"
             style="width:${pct}%; background:${color}">
        </div>
      </div>
    `;

    shapList.appendChild(div);
  });
}


/* ============================================================
   11. DISPLAY HELPERS
   Functions that build and inject HTML into the results section.
============================================================ */

/**
 * Pick the right emoji icon for a plan item based on keywords.
 * @param {string} text - Plan item text
 * @returns {string} Emoji character
 */
function getPlanIcon(text) {
  const t = text.toLowerCase();
  if (/yoga|asana|surya/i.test(t)) return PLAN_ICONS.yoga;
  if (/breath|pranayama|anulom/i.test(t)) return PLAN_ICONS.breath;
  if (/meditat/i.test(t)) return PLAN_ICONS.meditate;
  if (/sleep|screen/i.test(t)) return PLAN_ICONS.sleep;
  if (/pomodoro|break/i.test(t)) return PLAN_ICONS.pomodoro;
  if (/walk/i.test(t)) return PLAN_ICONS.walk;
  if (/journal/i.test(t)) return PLAN_ICONS.journal;
  if (/stretch/i.test(t)) return PLAN_ICONS.stretch;
  if (/routine|maintain/i.test(t)) return PLAN_ICONS.routine;
  return PLAN_ICONS.default;
}

/**
 * Render the burnout ring meter with animation.
 * @param {number} burnout - 0, 1, or 2
 */
function renderBurnoutRing(burnout) {
  let pct = 0;

  if (window.latestPrediction && window.latestPrediction.length === 3) {
    const probs = window.latestPrediction;

    // ✅ CORRECT (NO redeclaration)
    pct = Math.round(
      (probs[0] * 20) +
      (probs[1] * 55) +
      (probs[2] * 90)
    );
  } else {
    const fallback = [22, 55, 88];
    pct = fallback[burnout];
  }

  const offset = RING_CIRCUMFERENCE - (pct / 100) * RING_CIRCUMFERENCE;

  burnoutRing.style.stroke = RING_COLORS[burnout];
  burnoutRing.style.strokeDashoffset = offset;

  burnoutPct.textContent = pct + "%";

  burnoutBadge.textContent = BURNOUT_LABELS[burnout];
  burnoutBadge.className = "burnout-badge " + BADGE_CLASSES[burnout];

  burnoutDesc.textContent = BURNOUT_DESCRIPTIONS[burnout];
}

/**
 * Render the wellness plan items into #plan-list.
 * @param {string[]} plan - Array of plan item strings
 */
function renderPlan(plan) {
  planList.innerHTML = ""; // clear previous results

  plan.forEach((item, index) => {
    const div = document.createElement("div");
    div.className = "plan-item";
    div.style.animationDelay = (index * 0.06) + "s"; // stagger animation

    div.innerHTML = `
      <div class="plan-item-icon">${getPlanIcon(item)}</div>
      <div>${item}</div>
    `;

    planList.appendChild(div);
  });
}

/**
 * Render the "Why this plan?" reasons into #reason-list.
 * @param {string[]} reasons - Array of reason strings
 */
function renderReasons(reasons) {
  reasonList.innerHTML = "";

  reasons.forEach(reason => {
    const li = document.createElement("li");
    li.className = "reason-item";
    li.textContent = reason;
    reasonList.appendChild(li);
  });
}

/**
 * Render the SHAP bar chart into #shap-list.
 * Bars animate from 0 to their target width via CSS transition.
 * @param {Array} shapItems - Output from computeShapImportance()
 */
function renderRealShap(shapData) {

  const entries = Object.entries(shapData)
    .map(([name, val]) => ({
      name,
      val,
      abs: Math.abs(val)
    }))
    .sort((a, b) => b.abs - a.abs)
    .slice(0, 8);

  const max = entries[0].abs;

  shapList.innerHTML = "";

  const isLowBurnout = Number(window.latestPredictionIndex) === 0;

  // 🔥 DYNAMIC TITLES
  const goodTitle = document.createElement("h3");
  const badTitle = document.createElement("h3");

  if (isLowBurnout) {
    goodTitle.textContent = "🟢 Supporting Low Burnout";
    badTitle.textContent = "🔴 Factors Opposing Low Burnout";
  } else {
    goodTitle.textContent = "🟢 Reducing Burnout";
    badTitle.textContent = "🔴 Risk Factors";
  }

  goodTitle.style.marginBottom = "10px";
  badTitle.style.marginTop = "20px";
  badTitle.style.marginBottom = "10px";

  shapList.appendChild(goodTitle);

  // ================= 🟢 GOOD =================
  const goodItems = entries.filter(item =>
    isLowBurnout ? item.val >= 0 : item.val < 0
  );

  if (goodItems.length === 0) {
    const msg = document.createElement("p");
    msg.textContent = isLowBurnout
      ? "No strong factors supporting low burnout detected."
      : "No strong factors reducing burnout detected.";
    msg.style.color = "#aaa";
    shapList.appendChild(msg);
  }

  goodItems.forEach(item => {
    const pct = Math.round((item.abs / max) * 100);

    const div = document.createElement("div");
    div.className = "shap-item";

    div.innerHTML = `
      <div class="shap-header">
        <span>${formatFeatureName(item.name)}</span>
        <span style="color:#22c55e">
          ${item.val > 0 ? "+" : ""}${item.val.toFixed(3)}
        </span>
      </div>
      <div class="shap-bar-bg">
        <div class="shap-bar-fill"
             style="width:${pct}%; background:#22c55e">
        </div>
      </div>
    `;

    shapList.appendChild(div);
  });

  // ================= 🔴 BAD =================
  shapList.appendChild(badTitle);

  const badItems = entries.filter(item =>
    isLowBurnout ? item.val < 0 : item.val >= 0
  );

  if (badItems.length === 0) {
    const msg = document.createElement("p");
    msg.textContent = isLowBurnout
      ? "No strong opposing factors detected."
      : "No strong risk factors detected.";
    msg.style.color = "#aaa";
    shapList.appendChild(msg);
  }

  badItems.forEach(item => {
    const pct = Math.round((item.abs / max) * 100);

    const div = document.createElement("div");
    div.className = "shap-item";

    div.innerHTML = `
      <div class="shap-header">
        <span>${formatFeatureName(item.name)}</span>
        <span style="color:#ef4444">
          ${item.val > 0 ? "+" : ""}${item.val.toFixed(3)}
        </span>
      </div>
      <div class="shap-bar-bg">
        <div class="shap-bar-fill"
             style="width:${pct}%; background:#ef4444">
        </div>
      </div>
    `;

    shapList.appendChild(div);
  });
}
function generateShapSuggestions(shapData) {

  const suggestions = [];

  const sorted = Object.entries(shapData)
    .map(([name, val]) => ({ name, val }))
    .sort((a, b) => Math.abs(b.val) - Math.abs(a.val))
    .slice(0, 3); // top 3 factors

  sorted.forEach(item => {

    if (item.val > 0) {
      // 🔴 increasing burnout → suggestion
      switch (item.name) {

        case "Study_Work_Hours_per_Day":
          suggestions.push("Reduce work/study hours to avoid burnout.");
          break;

        case "work_stress":
          suggestions.push("Take breaks and manage workload to reduce stress.");
          break;

        case "mental_pressure":
          suggestions.push("Practice relaxation techniques to reduce mental pressure.");
          break;

        case "Emotional_Fatigue_Score":
          suggestions.push("Take proper rest and avoid emotional overload.");
          break;

        case "Overthinking_Score":
          suggestions.push("Try mindfulness or journaling to reduce overthinking.");
          break;

        case "Daily_Sleep_Hours":
          suggestions.push("Improve sleep schedule for better recovery.");
          break;

        default:
          suggestions.push(`Improve ${formatFeatureName(item.name)} to reduce burnout.`);
      }

    } else {
      // 🟢 good factor → reinforcement
      suggestions.push(`Good job! ${formatFeatureName(item.name)} is helping you.`);
    }

  });

  return suggestions;
}
function renderSuggestions(suggestions) {

  const container = document.getElementById("shap-suggestions");
  container.innerHTML = "";

  suggestions.forEach((text, index) => {

    const div = document.createElement("div");
    div.className = "suggestion-item";

    div.innerHTML = `
      <div class="suggestion-icon">💡</div>
      <div class="suggestion-text">${text}</div>
    `;

    // animation delay
    div.style.animationDelay = `${index * 0.1}s`;

    container.appendChild(div);
  });
}
/**
 * Show the results section and smoothly scroll to it.
 */
function showResults() {
  resultsSection.removeAttribute("hidden");
  resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
}


/* ============================================================
   12. RUN ASSESSMENT (Main entry point)
   Called when the user clicks "Generate My Wellness Plan".
============================================================ */

/**
 * Main function: reads inputs → computes features → predicts → displays.
 */
function runAssessment() {

  // stop previous data
  window.latestPrediction = null;

  // Loading state
  submitBtn.classList.add("loading");
  btnText.hidden = true;
  btnLoader.hidden = false;

  const age = Number(ageSlider.value);
  const sleep = Number(sleepSlider.value);
  const work = Number(workSlider.value);

  const anxiety = computeAnxietyScore(q1.value, q2.value, q3.value);
  const fatigue = computeFatigueScore(q4.value, q5.value);

  const features = buildFeatures(age, sleep, work, anxiety, fatigue);

  const payload = {
    age,
    sleep,
    work,
    anxiety,
    fatigue
  };

  console.log("🚀 SENDING DATA:", payload);

  fetch("http://127.0.0.1:5001/predict", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  })
    .then(res => {
      if (!res.ok) throw new Error("Server not responding");
      return res.json();
    })
.then(data => {
  console.log("✅ API Response:", data);

  // ✅ store prediction safely
  if (data.raw_prediction) {
    window.latestPrediction = data.raw_prediction[0];
    console.log("Stored Prediction:", window.latestPrediction);
  }

  // 🔥 IMPORTANT: set this BEFORE SHAP
  window.latestPredictionIndex = data.burnout_level;

  const burnout = data.burnout_level;

  const { plan, reasons } = generatePlan(
    burnout,
    sleep,
    work,
    anxiety,
    fatigue
  );

  renderBurnoutRing(burnout);
  renderPlan(plan);
  renderReasons(reasons);

  // ✅ SHAP rendering (now works correctly)
  if (data.shap_values) {
    renderRealShap(data.shap_values);

    const suggestions = generateShapSuggestions(data.shap_values);
    renderSuggestions(suggestions);

  } else {
    console.warn("⚠️ SHAP not available");
  }

  showResults();
})
    .catch(err => {
      console.error("❌ ERROR:", err);
      alert("Error: " + err.message);
    })
    .finally(() => {
      submitBtn.classList.remove("loading");
      btnText.hidden = false;
      btnLoader.hidden = true;
    });
}

// Attach click handler to submit button
submitBtn.addEventListener("click", function(e) {
  e.preventDefault();   // ✅ STOP REFRESH
  runAssessment();
});


/* ============================================================
   13. RESET / RETAKE
   Hides results and scrolls back to the form.
============================================================ */

/**
 * Reset the results section and return to the form.
 */
function resetAssessment() {
  // Hide results
  resultsSection.setAttribute("hidden", "");

  // Reset ring to empty
  burnoutRing.style.strokeDashoffset = RING_CIRCUMFERENCE;

  // Scroll back to assessment form
  document.getElementById("assessment").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

retakeBtn.addEventListener("click", resetAssessment);


/* ============================================================
   14. INIT
   Everything that runs automatically on page load.
============================================================ */

/**
 * Initialize the page: set initial slider display values.
 */
function init() {
  // Show default slider values on load
  ageDisplay.textContent = ageSlider.value;
  sleepDisplay.textContent = sleepSlider.value + " hrs";
  workDisplay.textContent = workSlider.value + " hrs";

  console.log("MindAI initialized ✅");
}

// Run init when DOM is ready
document.addEventListener("DOMContentLoaded", init);

