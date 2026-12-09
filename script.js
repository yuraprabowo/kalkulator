// Navigasi Tab
document.querySelectorAll(".nav-tabs button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;
    document.querySelectorAll(".nav-tabs button").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${target}`));
  });
});

// Kalkulator Ilmiah
const HIST_KEY = "calcpro_history_v1";
let expr = "";
let lastAns = 0;
let angleMode = "DEG";
let history = loadHistory();

function loadHistory() {
  try {
    const raw = localStorage.getItem(HIST_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveHistory() {
  localStorage.setItem(HIST_KEY, JSON.stringify(history.slice(0, 30)));
}

function formatNum(n) {
  if (!Number.isFinite(n)) return "Error";
  const rounded = Math.round((n + Number.EPSILON) * 1e10) / 1e10;
  return String(rounded);
}

function toRad(x) {
  return angleMode === "DEG" ? (x * Math.PI) / 180 : x;
}

function evalExpr(rawExpr) {
  if (!rawExpr.trim()) return 0;
  const sanitized = rawExpr.replace(/\s+/g, "");
  if (!/^[0-9+\-*/().%MathPIElogsqrtsincotan^]*$/.test(sanitized)) {
    throw new Error("Invalid");
  }
  const jsExpr = sanitized.replace(/\^/g, "**");
  const fn = new Function(
    "sin",
    "cos",
    "tan",
    "log",
    "ln",
    "sqrt",
    "sq",
    "ans",
    `"use strict"; return (${jsExpr});`
  );
  return fn(
    (x) => Math.sin(toRad(x)),
    (x) => Math.cos(toRad(x)),
    (x) => Math.tan(toRad(x)),
    (x) => Math.log10(x),
    (x) => Math.log(x),
    (x) => Math.sqrt(x),
    (x) => x * x,
    lastAns
  );
}

function updateSciDisplay(previewVal = null) {
  document.getElementById("exprDisplay").textContent = expr
    .replace(/Math\.PI/g, "π")
    .replace(/Math\.E/g, "e")
    .replace(/\*\*/g, "^")
    .replace(/\*/g, "×")
    .replace(/\//g, "÷");

  if (previewVal !== null) {
    document.getElementById("resultDisplay").textContent = previewVal;
  } else if (!expr) {
    document.getElementById("resultDisplay").textContent = "0";
  } else {
    try {
      const v = evalExpr(expr);
      document.getElementById("resultDisplay").textContent = formatNum(v);
    } catch {
      // Biarkan tampilan tetap saat mengetik ekspresi parsial
    }
  }
}

function insertToken(tok) {
  expr += tok;
  updateSciDisplay();
}

function applyUnaryFn(fnName) {
  const currentDisplay = document.getElementById("resultDisplay").textContent;
  const base = expr ? currentDisplay : String(lastAns);
  const val = Number(base);
  if (Number.isNaN(val)) return;

  let res;
  if (fnName === "sin") res = Math.sin(toRad(val));
  else if (fnName === "cos") res = Math.cos(toRad(val));
  else if (fnName === "tan") res = Math.tan(toRad(val));
  else if (fnName === "log") res = Math.log10(val);
  else if (fnName === "ln") res = Math.log(val);
  else if (fnName === "sqrt") res = Math.sqrt(val);
  else if (fnName === "sq") res = val * val;

  const label = `${fnName}(${base})`;
  const formatted = formatNum(res);
  if (formatted !== "Error") {
    lastAns = Number(formatted);
    history.unshift({ expr: label, val: formatted });
    saveHistory();
    renderHistory();
  }
  expr = formatted === "Error" ? "" : formatted;
  updateSciDisplay(formatted);
}

function calculateEquals() {
  if (!expr.trim()) return;
  try {
    const val = evalExpr(expr);
    const formatted = formatNum(val);
    const cleanExpr = document.getElementById("exprDisplay").textContent;
    if (formatted !== "Error") {
      lastAns = Number(formatted);
      history.unshift({ expr: cleanExpr, val: formatted });
      saveHistory();
      renderHistory();
      expr = formatted;
    } else {
      expr = "";
    }
    updateSciDisplay(formatted);
  } catch {
    updateSciDisplay("Error");
    expr = "";
  }
}

function renderHistory() {
  const list = document.getElementById("historyList");
  list.innerHTML = "";
  if (history.length === 0) {
    list.innerHTML = `<div class="empty">Belum ada riwayat perhitungan.</div>`;
    return;
  }
  history.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "history-item";
    btn.innerHTML = `<div class="h-expr">${item.expr}</div><div class="h-val">= ${item.val}</div>`;
    btn.addEventListener("click", () => {
      expr = item.val;
      updateSciDisplay(item.val);
    });
    list.appendChild(btn);
  });
}

document.querySelectorAll("[data-insert]").forEach((btn) => {
  btn.addEventListener("click", () => insertToken(btn.dataset.insert));
});

document.querySelectorAll("[data-fn]").forEach((btn) => {
  btn.addEventListener("click", () => applyUnaryFn(btn.dataset.fn));
});

document.getElementById("clearAllBtn").addEventListener("click", () => {
  expr = "";
  updateSciDisplay("0");
});

document.getElementById("backspaceBtn").addEventListener("click", () => {
  expr = expr.slice(0, -1);
  updateSciDisplay(expr ? null : "0");
});

document.getElementById("equalsBtn").addEventListener("click", calculateEquals);

document.getElementById("angleBtn").addEventListener("click", (e) => {
  angleMode = angleMode === "DEG" ? "RAD" : "DEG";
  e.target.textContent = angleMode;
  updateSciDisplay();
});

document.getElementById("clearHistBtn").addEventListener("click", () => {
  history = [];
  saveHistory();
  renderHistory();
});

window.addEventListener("keydown", (e) => {
  if (!document.getElementById("tab-sci").classList.contains("active")) return;
  if (["INPUT", "SELECT"].includes(document.activeElement.tagName)) return;

  if (/^[0-9+\-*/().]$/.test(e.key)) {
    insertToken(e.key);
  } else if (e.key === "Enter" || e.key === "=") {
    e.preventDefault();
    calculateEquals();
  } else if (e.key === "Backspace") {
    expr = expr.slice(0, -1);
    updateSciDisplay(expr ? null : "0");
  } else if (e.key === "Escape") {
    expr = "";
    updateSciDisplay("0");
  }
});

// Finansial & Patungan
const idr = (n) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(
    Number.isFinite(n) ? n : 0
  );

function calcFinancials() {
  const p0 = Math.max(0, Number(document.getElementById("discPrice").value) || 0);
  const d1 = Math.min(100, Math.max(0, Number(document.getElementById("discPct1").value) || 0));
  const d2 = Math.min(100, Math.max(0, Number(document.getElementById("discPct2").value) || 0));
  const tax = Math.max(0, Number(document.getElementById("taxPct").value) || 0);

  const afterD1 = p0 * (1 - d1 / 100);
  const afterD2 = afterD1 * (1 - d2 / 100);
  const saved = p0 - afterD2;
  const finalPrice = afterD2 * (1 + tax / 100);

  document.getElementById("discResult").innerHTML = `
    Hemat diskon: <strong>${idr(saved)}</strong><br/>
    <span class="out-strong">${idr(finalPrice)}</span>
    Harga setelah diskon & pajak ${tax}%
  `;

  const loan = Math.max(0, Number(document.getElementById("loanAmount").value) || 0);
  const annualRate = Math.max(0, Number(document.getElementById("loanRate").value) || 0);
  const months = Math.max(1, Math.floor(Number(document.getElementById("loanMonths").value) || 1));
  const scheme = document.getElementById("loanType").value;

  let monthly = 0;
  let totalPay = 0;

  if (scheme === "flat") {
    const monthlyInterest = (loan * (annualRate / 100)) / 12;
    monthly = loan / months + monthlyInterest;
    totalPay = monthly * months;
  } else {
    const r = annualRate / 100 / 12;
    if (r === 0) {
      monthly = loan / months;
    } else {
      monthly = (loan * r) / (1 - Math.pow(1 + r, -months));
    }
    totalPay = monthly * months;
  }

  document.getElementById("loanResult").innerHTML = `
    Cicilan per bulan:
    <span class="out-strong">${idr(monthly)}</span>
    Total bayar: <strong>${idr(totalPay)}</strong> (Bunga: ${idr(totalPay - loan)})
  `;

  const bill = Math.max(0, Number(document.getElementById("billTotal").value) || 0);
  const svc = Math.max(0, Number(document.getElementById("billService").value) || 0);
  const people = Math.max(1, Math.floor(Number(document.getElementById("billPeople").value) || 1));
  const grandBill = bill * (1 + svc / 100);
  const perPerson = grandBill / people;

  document.getElementById("billResult").innerHTML = `
    Per orang (${people} orang):
    <span class="out-strong">${idr(perPerson)}</span>
    Total tagihan + biaya (${svc}%): <strong>${idr(grandBill)}</strong>
  `;
}

["discPrice", "discPct1", "discPct2", "taxPct", "loanAmount", "loanRate", "loanMonths", "loanType", "billTotal", "billService", "billPeople"].forEach(
  (id) => document.getElementById(id).addEventListener("input", calcFinancials)
);

// Konverter Satuan
const LEN_TO_M = { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, ft: 0.3048 };
const WT_TO_KG = { kg: 1, g: 0.001, mg: 0.000001, lb: 0.45359237, oz: 0.0283495231 };

function calcConverters() {
  const lv = Number(document.getElementById("lenVal").value) || 0;
  const lf = document.getElementById("lenFrom").value;
  const lt = document.getElementById("lenTo").value;
  const lOut = (lv * LEN_TO_M[lf]) / LEN_TO_M[lt];
  document.getElementById("lenResult").innerHTML = `
    Hasil konversi:
    <span class="out-strong">${formatNum(lOut)} ${lt}</span>
    ${formatNum(lv)} ${lf}
  `;

  const wv = Number(document.getElementById("wtVal").value) || 0;
  const wf = document.getElementById("wtFrom").value;
  const wt = document.getElementById("wtTo").value;
  const wOut = (wv * WT_TO_KG[wf]) / WT_TO_KG[wt];
  document.getElementById("wtResult").innerHTML = `
    Hasil konversi berat:
    <span class="out-strong">${formatNum(wOut)} ${wt}</span>
    ${formatNum(wv)} ${wf}
  `;

  const tv = Number(document.getElementById("tempVal").value) || 0;
  const tu = document.getElementById("tempUnit").value;
  let c = tv;
  if (tu === "f") c = ((tv - 32) * 5) / 9;
  else if (tu === "k") c = tv - 273.15;
  const f = (c * 9) / 5 + 32;
  const k = c + 273.15;

  document.getElementById("tempResult").innerHTML = `
    <strong>${formatNum(c)} °C</strong> · <strong>${formatNum(f)} °F</strong> · <strong>${formatNum(k)} K</strong>
  `;
}

["lenVal", "lenFrom", "lenTo", "wtVal", "wtFrom", "wtTo", "tempVal", "tempUnit"].forEach((id) =>
  document.getElementById(id).addEventListener("input", calcConverters)
);

// Inisialisasi
renderHistory();
calcFinancials();
calcConverters();
