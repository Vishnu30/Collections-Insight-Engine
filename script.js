let trendChart;
let strategyChart;
let mixChart;

let baseCohortsRaw = []; // will be populated from mock API

document.addEventListener("DOMContentLoaded", () => {
  loadPortfolioData().then((data) => {
    baseCohortsRaw = data.cohorts;
    initFilters();
    renderCollectionsView();
    initHardshipLab();
    initExperimentControls();
    initRiskControls();
    recalcExperiment();
    recalcRiskTuning();
  });
});

// ---------- Mock API layer ----------

async function loadPortfolioData() {
  // Simulate API latency
  await new Promise((res) => setTimeout(res, 150));
  // In a real system this would be fetched from /collections/portfolio-snapshot
  return {
    asOf: "2025-01-01",
    cohorts: getMockCohorts(),
  };
}

function getMockCohorts() {
  return [
    { region: "NA", segment: "mass", bucket: "0-30", accounts: 42000, balance: 12.5, hardshipShare: 0.18 },
    { region: "NA", segment: "mass", bucket: "31-60", accounts: 21000, balance: 9.2, hardshipShare: 0.22 },
    { region: "NA", segment: "mass", bucket: "61-90", accounts: 12000, balance: 6.1, hardshipShare: 0.30 },
    { region: "NA", segment: "mass", bucket: "90+", accounts: 7000, balance: 4.8, hardshipShare: 0.35 },

    { region: "NA", segment: "prime", bucket: "0-30", accounts: 18000, balance: 10.3, hardshipShare: 0.14 },
    { region: "NA", segment: "prime", bucket: "31-60", accounts: 6000, balance: 4.1, hardshipShare: 0.18 },
    { region: "NA", segment: "prime", bucket: "61-90", accounts: 2800, balance: 2.3, hardshipShare: 0.22 },
    { region: "NA", segment: "prime", bucket: "90+", accounts: 1600, balance: 1.5, hardshipShare: 0.25 },

    { region: "NA", segment: "smallbiz", bucket: "0-30", accounts: 6000, balance: 9.5, hardshipShare: 0.21 },
    { region: "NA", segment: "smallbiz", bucket: "31-60", accounts: 2800, balance: 5.4, hardshipShare: 0.26 },
    { region: "NA", segment: "smallbiz", bucket: "61-90", accounts: 1400, balance: 3.2, hardshipShare: 0.32 },
    { region: "NA", segment: "smallbiz", bucket: "90+", accounts: 900, balance: 2.7, hardshipShare: 0.37 },

    { region: "EU", segment: "mass", bucket: "0-30", accounts: 38000, balance: 10.1, hardshipShare: 0.16 },
    { region: "EU", segment: "mass", bucket: "31-60", accounts: 16000, balance: 6.9, hardshipShare: 0.19 },
    { region: "EU", segment: "mass", bucket: "61-90", accounts: 9000, balance: 4.4, hardshipShare: 0.25 },
    { region: "EU", segment: "mass", bucket: "90+", accounts: 5200, balance: 3.5, hardshipShare: 0.30 },

    { region: "EU", segment: "prime", bucket: "0-30", accounts: 15000, balance: 8.2, hardshipShare: 0.12 },
    { region: "EU", segment: "prime", bucket: "31-60", accounts: 5200, balance: 3.6, hardshipShare: 0.16 },
    { region: "EU", segment: "prime", bucket: "61-90", accounts: 2400, balance: 1.8, hardshipShare: 0.20 },
    { region: "EU", segment: "prime", bucket: "90+", accounts: 1300, balance: 1.2, hardshipShare: 0.24 },

    { region: "EU", segment: "smallbiz", bucket: "0-30", accounts: 5500, balance: 7.7, hardshipShare: 0.19 },
    { region: "EU", segment: "smallbiz", bucket: "31-60", accounts: 2200, balance: 3.2, hardshipShare: 0.24 },
    { region: "EU", segment: "smallbiz", bucket: "61-90", accounts: 1100, balance: 2.1, hardshipShare: 0.30 },
    { region: "EU", segment: "smallbiz", bucket: "90+", accounts: 700, balance: 1.8, hardshipShare: 0.34 },

    { region: "APAC", segment: "mass", bucket: "0-30", accounts: 50000, balance: 9.4, hardshipShare: 0.20 },
    { region: "APAC", segment: "mass", bucket: "31-60", accounts: 24000, balance: 7.1, hardshipShare: 0.24 },
    { region: "APAC", segment: "mass", bucket: "61-90", accounts: 14000, balance: 4.6, hardshipShare: 0.30 },
    { region: "APAC", segment: "mass", bucket: "90+", accounts: 9000, balance: 3.9, hardshipShare: 0.36 },

    { region: "APAC", segment: "prime", bucket: "0-30", accounts: 19000, balance: 7.8, hardshipShare: 0.15 },
    { region: "APAC", segment: "prime", bucket: "31-60", accounts: 7200, balance: 3.8, hardshipShare: 0.20 },
    { region: "APAC", segment: "prime", bucket: "61-90", accounts: 3100, balance: 2.0, hardshipShare: 0.25 },
    { region: "APAC", segment: "prime", bucket: "90+", accounts: 1800, balance: 1.6, hardshipShare: 0.30 },

    { region: "APAC", segment: "smallbiz", bucket: "0-30", accounts: 7200, balance: 8.4, hardshipShare: 0.22 },
    { region: "APAC", segment: "smallbiz", bucket: "31-60", accounts: 3400, balance: 4.1, hardshipShare: 0.28 },
    { region: "APAC", segment: "smallbiz", bucket: "61-90", accounts: 1900, balance: 2.6, hardshipShare: 0.33 },
    { region: "APAC", segment: "smallbiz", bucket: "90+", accounts: 1100, balance: 2.1, hardshipShare: 0.38 },
  ];
}

// ---------- Filters & cohorts ----------

function initFilters() {
  ["filter-region", "filter-segment", "filter-bucket", "strategy-scenario", "portfolio-profile"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("change", () => {
      renderCollectionsView();
    });
  });
}

function currentScenario() {
  const el = document.getElementById("strategy-scenario");
  return el ? el.value : "base";
}

function currentProfile() {
  const el = document.getElementById("portfolio-profile");
  return el ? el.value : "global-default";
}

function renderCollectionsView() {
  const cohorts = getFilteredCohorts();
  const scenario = currentScenario();
  renderKpis(cohorts, scenario);
  renderCharts(cohorts, scenario);
  recalcExperiment();
}

// build cohorts based on filters + profile multipliers
function getFilteredCohorts() {
  const region = document.getElementById("filter-region").value;
  const segment = document.getElementById("filter-segment").value;
  const bucket = document.getElementById("filter-bucket").value;
  const profile = currentProfile();

  const profMultiplier = (c) => {
    let factor = 1;
    if (profile === "apac-growth" && c.region === "APAC") factor = 1.3;
    if (profile === "eu-mature" && c.region === "EU") factor = 0.85;
    if (profile === "stress") factor = 1.15;
    return { ...c, accounts: Math.round(c.accounts * factor) };
  };

  return baseCohortsRaw
    .filter((c) => {
      if (region !== "all" && c.region !== region) return false;
      if (segment !== "all" && c.segment !== segment) return false;
      if (bucket !== "all" && c.bucket !== bucket) return false;
      return true;
    })
    .map(profMultiplier);
}

// ---------- KPI + charts + narrative ----------

function renderKpis(cohorts, scenario) {
  const el = document.getElementById("kpi-row");
  if (!el) return;
  if (!cohorts.length) {
    el.innerHTML =
      "<div class='kpi'><div class='kpi-label'>No data</div><div class='kpi-value'>–</div><div class='kpi-tag'>Try widening filters</div></div>";
    document.getElementById("cohort-summary").textContent =
      "No cohort selected. Adjust the filters above to see a portfolio slice and recommended plays.";
    return;
  }
  let totalAccounts = 0;
  let totalBalance = 0;
  let hardshipAccounts = 0;

  cohorts.forEach((c) => {
    totalAccounts += c.accounts;
    totalBalance += c.balance;
    hardshipAccounts += Math.round(c.accounts * c.hardshipShare);
  });

  const hardshipRate = (hardshipAccounts / totalAccounts) * 100;
  let expectedRecovery = 42 + (8 - clamp(hardshipRate / 3, 0, 12));
  if (scenario === "hardship") expectedRecovery += 6;
  if (scenario === "aggressive") expectedRecovery += 3;
  expectedRecovery = clamp(expectedRecovery, 10, 95);

  const tiles = [
    {
      label: "Accounts in view",
      value: formatNumber(totalAccounts),
      tag: "Delinquent customers in current slice",
    },
    {
      label: "At-risk / hardship-flagged",
      value: `${hardshipRate.toFixed(1)}%`,
      tag: "Share of accounts with hardship indicators",
    },
    {
      label: "Portfolio balance (USD, simulated)",
      value: totalBalance.toFixed(1) + "M",
      tag: "Exposure in this cohort (mocked)",
    },
    {
      label: "Expected 3M recovery (simulated)",
      value: expectedRecovery.toFixed(1) + "%",
      tag: `Under "${scenarioLabel(scenario)}" strategy mix`,
    },
  ];

  el.innerHTML = tiles
    .map(
      (t) => `
      <article class="kpi">
        <div class="kpi-label">${t.label}</div>
        <div class="kpi-value">${t.value}</div>
        <div class="kpi-tag">${t.tag}</div>
      </article>
    `
    )
    .join("");

  const summaryEl = document.getElementById("cohort-summary");
  if (summaryEl) {
    summaryEl.innerHTML = buildCohortNarrative(cohorts, hardshipRate, scenario, expectedRecovery);
  }
}

function scenarioLabel(scenario) {
  if (scenario === "hardship") return "Hardship-first";
  if (scenario === "aggressive") return "Aggressive";
  return "Base";
}

function renderCharts(cohorts, scenario) {
  const labels = ["M0", "M1", "M2", "M3", "M4", "M5"];
  const baseRate = estimateBaseDelinquencyRate(cohorts);
  const hardshipRate = estimateHardshipRate(cohorts);

  const multiplier = scenario === "aggressive" ? 0.95 : scenario === "hardship" ? 1.05 : 1;

  const delinquency = labels.map((_, i) => {
    const decay = 1 - i * 0.09 * multiplier;
    return Math.max(5, baseRate * decay + randomJitter(2));
  });
  const recovery = labels.map((_, i) => {
    const base = 8 + i * 3 + hardshipRate / 5;
    const lift = scenario === "hardship" ? 10 : scenario === "aggressive" ? 4 : 0;
    return clamp(base + lift + randomJitter(3), 5, 95);
  });

  const strategies = buildStrategyScenario(baseRate, hardshipRate, scenario);
  const riskMix = buildRiskMix(cohorts);

  renderTrendChart(labels, delinquency, recovery);
  renderStrategyChart(strategies);
  renderMixChart(riskMix);
}

function estimateBaseDelinquencyRate(cohorts) {
  if (!cohorts.length) return 10;
  let weighted = 0;
  let total = 0;
  cohorts.forEach((c) => {
    const bucketWeight = bucketToWeight(c.bucket);
    weighted += bucketWeight * c.accounts;
    total += c.accounts;
  });
  return (weighted / total) * 100;
}

function estimateHardshipRate(cohorts) {
  if (!cohorts.length) return 15;
  let weighted = 0;
  let total = 0;
  cohorts.forEach((c) => {
    weighted += c.hardshipShare * c.accounts;
    total += c.accounts;
  });
  return (weighted / total) * 100;
}

function bucketToWeight(bucket) {
  switch (bucket) {
    case "0-30":
      return 0.12;
    case "31-60":
      return 0.22;
    case "61-90":
      return 0.33;
    case "90+":
      return 0.44;
    default:
      return 0.2;
  }
}

function buildStrategyScenario(baseDelq, hardshipRate, scenario) {
  let base = clamp(50 - baseDelq / 3 + hardshipRate / 4, 25, 65);
  if (scenario === "hardship") base += 5;
  if (scenario === "aggressive") base += 2;

  const digitalFirst = clamp(base + 2, 20, 75);
  const humanDigital = clamp(base + 8, 30, 85);
  const hardshipFirst = clamp(base + 10, 35, 90);
  const aggressive = clamp(base + 5, 10, 70);

  return [
    { name: "Digital-first nudges", recovery: digitalFirst },
    { name: "Human + digital blend", recovery: humanDigital },
    { name: "Hardship-first pathways", recovery: hardshipFirst },
    { name: "Aggressive collections", recovery: aggressive },
  ];
}

function buildRiskMix(cohorts) {
  if (!cohorts.length) return [40, 35, 15, 10];
  let low = 0,
    medium = 0,
    high = 0,
    severe = 0;
  cohorts.forEach((c) => {
    const weight = c.accounts;
    if (c.bucket === "0-30") low += weight;
    else if (c.bucket === "31-60") medium += weight;
    else if (c.bucket === "61-90") high += weight;
    else severe += weight;
  });
  const total = low + medium + high + severe;
  if (!total) return [40, 35, 15, 10];
  return [
    (low / total) * 100,
    (medium / total) * 100,
    (high / total) * 100,
    (severe / total) * 100,
  ];
}

function renderTrendChart(labels, delinquency, recovery) {
  const ctx = document.getElementById("trend-chart").getContext("2d");
  if (trendChart) trendChart.destroy();
  trendChart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Delinquency rate (simulated)",
          data: delinquency,
          borderColor: "#ef4444",
          backgroundColor: "rgba(239,68,68,0.1)",
          tension: 0.3,
          borderWidth: 1.6,
        },
        {
          label: "Cumulative recovery (simulated)",
          data: recovery,
          borderColor: "#16a34a",
          backgroundColor: "rgba(22,163,74,0.1)",
          tension: 0.3,
          borderWidth: 1.6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { font: { size: 10 } } },
      },
      scales: {
        x: { ticks: { font: { size: 10 } } },
        y: { ticks: { font: { size: 10 } }, suggestedMin: 0, suggestedMax: 100 },
      },
    },
  });
}

function renderStrategyChart(strategies) {
  const ctx = document.getElementById("strategy-chart").getContext("2d");
  if (strategyChart) strategyChart.destroy();
  strategyChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: strategies.map((s) => s.name),
      datasets: [
        {
          label: "Recovery rate (simulated)",
          data: strategies.map((s) => s.recovery),
          backgroundColor: ["#60a5fa", "#2563eb", "#16a34a", "#f97316"],
        },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { font: { size: 10 } }, suggestedMin: 0, suggestedMax: 100 },
        y: { ticks: { font: { size: 9 } } },
      },
    },
  });
}

function renderMixChart(mix) {
  const ctx = document.getElementById("mix-chart").getContext("2d");
  if (mixChart) mixChart.destroy();
  mixChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Low risk (0–30)", "Medium (31–60)", "High (61–90)", "Severe (90+)"],
      datasets: [
        {
          data: mix.map((v) => v.toFixed(1)),
          backgroundColor: ["#22c55e", "#facc15", "#fb923c", "#ef4444"],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { font: { size: 9 } } } },
    },
  });
}

// Build narrative text
function buildCohortNarrative(cohorts, hardshipRate, scenario, expectedRecovery) {
  const region = document.getElementById("filter-region").value;
  const segment = document.getElementById("filter-segment").value;
  const bucket = document.getElementById("filter-bucket").value;
  const profile = currentProfile();

  const regionLabel = region === "all" ? "all regions" : region;
  const segmentLabel = segment === "all" ? "all segments" : segment;
  const bucketLabel = bucket === "all" ? "all DPD buckets" : bucket.replace("-", "–");

  const profileCopy =
    profile === "apac-growth"
      ? "Assumes APAC is over-weighted in this view, mimicking a high-growth but more volatile market."
      : profile === "eu-mature"
      ? "Assumes a slightly smaller but more stable EU footprint, closer to a mature credit book."
      : profile === "stress"
      ? "Applies a gentle stress lens on all regions to mimic a macro down-cycle."
      : "Uses a neutral global mix as the base case.";

  const scenarioCopy =
    scenario === "hardship"
      ? "We deliberately front-load hardship identification and softer treatments, trading a small short-term yield hit for better roll-rate performance and regulatory comfort."
      : scenario === "aggressive"
      ? "We lean harder on high-intensity channels. This lifts near-term recovery but increases the risk of complaints and compliance scrutiny."
      : "We keep the current operational mix as the control arm, useful for measuring the uplift of experiments.";

  const hardshipCopy =
    hardshipRate > 30
      ? "This cohort has a very high concentration of hardship-like signals, which justifies deeper segmentation and more tailored hardship journeys."
      : hardshipRate > 18
      ? "Hardship-like signals are material here, so we should prioritise routing these accounts through softer journeys before escalating."
      : "Hardship-like signals are present but not dominant; we can keep hardship journeys as a safety net rather than the primary path.";

  return `
    <p><strong>Slice:</strong> ${segmentLabel} in ${regionLabel}, ${bucketLabel}.</p>
    <p><strong>Portfolio stance:</strong> ${profileCopy}</p>
    <p><strong>What the numbers say:</strong> Around <strong>${hardshipRate.toFixed(
      1
    )}%</strong> of this cohort shows hardship indicators. Under the selected <strong>${scenarioLabel(
    scenario
  )}</strong> scenario, we expect roughly <strong>${expectedRecovery.toFixed(
    1
  )}%</strong> 3-month recovery on simulated balance. ${hardshipCopy}</p>
    <p><strong>How we would act:</strong> ${scenarioCopy}</p>
    <p><strong>Operational plays:</strong></p>
    <ul>
      <li>Launch a targeted experiment for this slice with clear guardrails and measure uplift vs. the base mix.</li>
      <li>Feed hardship signals back into triage rules so agents see a simple, prioritised view of who needs empathetic treatment first.</li>
      <li>Wire these cohorts into reporting so risk, operations and compliance can review performance and complaints jointly, not in silos.</li>
    </ul>
  `;
}

// ---------- Experiment designer ----------

function initExperimentControls() {
  ["exp-hardship", "exp-digital", "exp-attempts"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", () => {
      syncExperimentLabels();
      recalcExperiment();
    });
  });
  syncExperimentLabels();
}

function syncExperimentLabels() {
  const h = document.getElementById("exp-hardship");
  const d = document.getElementById("exp-digital");
  const a = document.getElementById("exp-attempts");
  if (!h || !d || !a) return;

  document.getElementById("exp-hardship-value").textContent = h.value + "%";
  document.getElementById("exp-digital-value").textContent = d.value + "%";
  document.getElementById("exp-attempts-value").textContent = a.value;
}

function recalcExperiment() {
  const cohorts = getFilteredCohorts();
  if (!cohorts.length) return;

  const h = Number(document.getElementById("exp-hardship")?.value || 30);
  const d = Number(document.getElementById("exp-digital")?.value || 70);
  const a = Number(document.getElementById("exp-attempts")?.value || 4);

  const baseDelq = estimateBaseDelinquencyRate(cohorts);
  const hardshipRate = estimateHardshipRate(cohorts);

  let recovery = 40 + hardshipRate / 4 - baseDelq / 5;
  recovery += h * 0.08;
  recovery += (100 - d) * 0.03;
  recovery += Math.min(a, 6) * 0.8;

  let complaints = 3;
  complaints += Math.max(0, a - 3) * 0.8;
  complaints += Math.max(0, 80 - d) * 0.05;
  complaints -= h * 0.04;

  let effort = 50;
  effort += Math.max(0, 100 - d) * 0.4;
  effort += Math.max(0, a - 3) * 2;

  recovery = clamp(recovery, 20, 95);
  complaints = clamp(complaints, 1, 20);
  effort = clamp(effort, 10, 100);

  const recEl = document.getElementById("exp-recovery");
  const compEl = document.getElementById("exp-complaints");
  const effEl = document.getElementById("exp-effort");
  const commentEl = document.getElementById("exp-commentary");
  if (!recEl || !compEl || !effEl || !commentEl) return;

  recEl.textContent = recovery.toFixed(1) + "%";
  compEl.textContent = complaints.toFixed(1);
  effEl.textContent = effort.toFixed(0) + " / 100";

  let tone = "";
  if (complaints > 12 && effort > 70) {
    tone =
      "This setup is quite aggressive: you’ll likely squeeze out more near-term recovery, but at the cost of higher complaint risk and heavy agent load.";
  } else if (complaints < 6 && recovery >= 45 && h >= 30) {
    tone =
      "This configuration leans into hardship-first with controlled attempts. Recovery stays healthy while keeping complaint risk low.";
  } else if (effort < 30 && d >= 80) {
    tone =
      "Very lightweight, digital-heavy setup. Efficient on agent time, but may under-recover higher-risk bands.";
  } else {
    tone =
      "Balanced configuration with trade-offs across recovery, complaints and agent effort — a good candidate for an A/B test against the current mix.";
  }

  commentEl.textContent = tone;
}

// ---------- Risk & automation tuning ----------

function initRiskControls() {
  ["risk-appetite", "risk-automation", "risk-reg"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", recalcRiskTuning);
  });
}

function recalcRiskTuning() {
  const appetite = Number(document.getElementById("risk-appetite")?.value || 5);
  const auto = Number(document.getElementById("risk-automation")?.value || 7);
  const reg = Number(document.getElementById("risk-reg")?.value || 8);

  // Toy model: higher appetite & lower strictness -> higher risk score
  let riskScore = appetite * 10 - reg * 4;
  riskScore = clamp(riskScore, 10, 95);

  const autoMix = clamp(40 + auto * 5 - reg * 2, 10, 95);
  const comfort = clamp(20 + reg * 7 - appetite * 3, 5, 98);

  const scoreEl = document.getElementById("risk-score");
  const mixEl = document.getElementById("risk-auto-mix");
  const comfortEl = document.getElementById("risk-comfort");
  const commentEl = document.getElementById("risk-commentary");
  if (!scoreEl || !mixEl || !comfortEl || !commentEl) return;

  scoreEl.textContent = riskScore.toFixed(0) + " / 100";
  mixEl.textContent = autoMix.toFixed(0) + "%";
  comfortEl.textContent = comfort.toFixed(0) + "%";

  let copy = "";
  if (comfort > 80 && riskScore < 40) {
    copy =
      "This posture is very safe and regulation-friendly, but may leave some recovery upside on the table. Good for new markets or sensitive segments.";
  } else if (riskScore > 70 && comfort < 60) {
    copy =
      "This posture is aggressive and might push into regulatory grey zones unless very tightly controlled by market. Needs strong oversight and complaint monitoring.";
  } else {
    copy =
      "This posture strikes a middle ground between growth and caution. In production, we’d likely cap certain strategies to specific markets and segments.";
  }

  commentEl.textContent = copy;
}

// ---------- Hardship lab ----------

function initHardshipLab() {
  const examples = document.querySelectorAll(".chip[data-example]");
  const textarea = document.getElementById("hardship-text");
  examples.forEach((chip) => {
    chip.addEventListener("click", () => {
      textarea.value = chip.getAttribute("data-example");
    });
  });
  document.getElementById("btn-analyse").addEventListener("click", handleHardshipAnalyse);
}

function handleHardshipAnalyse() {
  const text = (document.getElementById("hardship-text").value || "").trim();
  if (!text) {
    updateHardshipResult({
      category: "No input",
      confidence: 0,
      tone: "–",
      actions: ["Paste or type a realistic customer message to see how the classifier behaves."],
      compliance:
        "In production, this layer would never auto-classify without a real message and strong guardrails.",
      script:
        "Once a real message is understood, the system would suggest a first-contact script aligned with local regulations and tone guidelines.",
    });
    return;
  }
  const result = classifyMessage(text);
  updateHardshipResult(result);
}

function classifyMessage(text) {
  const t = text.toLowerCase();

  const hardshipKeywords = [
    "lost my job",
    "job loss",
    "laid off",
    "salary cut",
    "medical",
    "hospital",
    "surgery",
    "can’t pay",
    "cant pay",
    "cannot pay",
    "hard time",
    "income dropped",
    "emergency",
    "covid",
  ];
  const disputeKeywords = [
    "not my transaction",
    "not mine",
    "fraud",
    "unauthorised",
    "unauthorized",
    "chargeback",
    "dispute",
    "scam",
  ];
  const complaintKeywords = [
    "support",
    "helpdesk",
    "customer service",
    "rude",
    "unhelpful",
    "bad service",
    "terrible",
    "unfair",
  ];
  const refusalKeywords = ["won’t pay", "will not pay", "never paying", "stop asking", "harassing"];

  let category = "General collections";
  let confidence = 0.5;
  let tone = "Neutral but factual";
  let actions = [];
  let compliance = "";
  let script = "";

  const matches = (list) => list.some((k) => t.includes(k));

  const isHardship = matches(hardshipKeywords);
  const isDispute = matches(disputeKeywords);
  const isComplaint = matches(complaintKeywords);
  const isRefusal = matches(refusalKeywords);

  if (isHardship && !isDispute) {
    category = "Financial hardship";
    confidence = 0.86;
    tone = "Empathetic, non-judgmental, options-oriented";
    actions = [
      "Acknowledge the situation and avoid any language that feels threatening or urgent.",
      "Offer a structured payment plan or temporary reduction aligned to local regulations.",
      "Route to a hardship workflow so subsequent contacts respect frequency and channel rules.",
    ];
    compliance =
      "Ensure all outreach respects contact frequency caps, call-time windows and content rules (e.g., FDCPA / local equivalents). Avoid implying legal action where it is not in motion.";
    script =
      "“Thanks for letting us know what’s going on, and I’m sorry you’re dealing with this. Let’s look at some smaller payment options so things feel more manageable, and we’ll make sure future reminders reflect this new plan.”";
  } else if (isDispute) {
    category = "Fraud / dispute case";
    confidence = 0.88;
    tone = "Reassuring, investigative, process-transparent";
    actions = [
      "Route to dispute resolution instead of standard collections; payment attempts should pause while liability is investigated.",
      "Clearly explain investigation timelines and what the customer can expect next.",
      "Tag the account to prevent automated dunning during active dispute state.",
    ];
    compliance =
      "Collections on disputed transactions are a high-regulatory-risk area. Ensure workflows align with card network rules and consumer protection guidance in the customer’s market.";
    script =
      "“I can see you’re concerned about a transaction you don’t recognise. I’ve flagged this as a dispute and paused normal reminders while we investigate. Here’s what will happen next and when you’ll hear from us.”";
  } else if (isComplaint && !isHardship && !isDispute) {
    category = "Service complaint / escalation";
    confidence = 0.8;
    tone = "Accountable, solution-focused, non-defensive";
    actions = [
      "Escalate to a service recovery path rather than pure collections; resolve the root service issue first.",
      "Once the issue is fixed, follow up with a clear, respectful explanation of the outstanding balance.",
    ];
    compliance =
      "Ensure any tone that could be perceived as retaliatory collections after a complaint is avoided. Clear separation between support remediation and repayment discussions is important.";
    script =
      "“I’m sorry your earlier experience wasn’t helpful. Let me first fix the issue you raised. Once that’s resolved, we can walk through what’s still outstanding and agree on a way forward that feels fair.”";
  } else if (isRefusal) {
    category = "Refusal to pay";
    confidence = 0.78;
    tone = "Calm, factual, policy-based";
    actions = [
      "Confirm there is no open dispute or hardship signal before treating this as willful refusal.",
      "Maintain a professional tone; outline consequences factually without exaggeration.",
      "Consider routing to a specialised team for complex or edge-case negotiations.",
    ];
    compliance =
      "Extra care is needed to ensure no language could be interpreted as harassment or misrepresentation of legal remedies.";
    script =
      "“I understand you’re not willing to make a payment right now. My role is to explain where the account stands today and what the possible next steps are, so you can make an informed decision.”";
  } else if (text.length < 40) {
    category = "Ambiguous / low-information";
    confidence = 0.45;
    tone = "Neutral, clarifying questions";
    actions = [
      "Ask 1–2 clarifying questions to determine whether this is hardship, dispute or complaint.",
      "Avoid pushing payment solutions before understanding the underlying issue.",
    ];
    compliance =
      "Short or vague messages shouldn’t be over-interpreted. Use clarifying questions instead of aggressive follow-ups.";
    script =
      "“Thanks for reaching out. To make sure we help you the right way, could you tell us a bit more about what’s causing the delay in payment?”";
  } else {
    category = "Standard delinquency";
    confidence = 0.65;
    tone = "Respectful, straightforward, solution-oriented";
    actions = [
      "Share a concise summary of what is due and by when.",
      "Offer self-serve options (payment links, instalment setup) with a non-pressuring tone.",
      "Monitor for any future messages that might indicate hardship or dispute and update the path accordingly.",
    ];
    compliance =
      "Ensure scripts are aligned with region-specific rules on language, contact frequency and disclosure obligations.";
    script =
      "“I’m getting in touch about your recent missed payment. Your outstanding balance is X, due on Y. You can clear this in one go or set up smaller instalments here: <link>. If something is making payment difficult, let us know so we can look at options.”";
  }

  const apiPayload = {
    endpoint: "/hardship/classify (mocked)",
    request: { text },
    response: {
      category,
      confidence,
      recommendedTone: tone,
      actions,
    },
  };

  return { category, confidence, tone, actions, compliance, script, apiPayload };
}

function updateHardshipResult(result) {
  document.getElementById("r-category").textContent = result.category;
  document.getElementById("r-confidence").textContent =
    result.confidence > 0 ? Math.round(result.confidence * 100) + "%" : "–";
  document.getElementById("r-tone").textContent = result.tone;

  const actionsEl = document.getElementById("r-actions");
  actionsEl.innerHTML = "";
  result.actions.forEach((a) => {
    const li = document.createElement("li");
    li.textContent = a;
    actionsEl.appendChild(li);
  });

  document.getElementById("r-compliance").textContent = result.compliance;
  document.getElementById("r-script").textContent = result.script;

  const apiEl = document.getElementById("r-api");
  if (result.apiPayload && apiEl) {
    apiEl.textContent = JSON.stringify(result.apiPayload, null, 2);
  }
}

// ---------- helpers ----------

function formatNumber(num) {
  return num.toLocaleString("en-US");
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function randomJitter(scale) {
  return (Math.random() - 0.5) * scale;
}
