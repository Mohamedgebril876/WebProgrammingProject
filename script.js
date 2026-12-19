"use strict";

const $ = selector => document.querySelector(selector);
const display = $("#display");
const expression = $("#expression");
const keypad = $(".keys");
const operators = ["+", "−", "×", "÷"];
let current = "0";
let first = null;
let operator = "";
let waiting = false;
let finished = false;
let historyItems = read("history", []);
if (!Array.isArray(historyItems)) historyItems = [];

// Keep the tools usable even when the browser disallows local storage.
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("forma." + key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    if (value === null) localStorage.removeItem("forma." + key);
    else localStorage.setItem("forma." + key, JSON.stringify(value));
  } catch {
    $("#notice").textContent = "Storage unavailable. Changes will last until you close this page.";
  }
}

// Use significant figures so rounding doesn't turn small non-zero numbers into zero.
function rounded(value) {
  return String(Number(value.toPrecision(12)));
}

function fitScreen(output) {
  output.style.fontSize = "";
  if (!output.clientWidth || output.classList.contains("problem")) return;
  const size = parseFloat(getComputedStyle(output).fontSize);
  if (output.scrollWidth > output.clientWidth) {
    output.style.fontSize = Math.floor(size * output.clientWidth / output.scrollWidth) + "px";
  }
}

function draw(error = "") {
  display.classList.toggle("problem", Boolean(error));
  display.textContent = error || current.replace(/e\+?/, "E");
  fitScreen(display);
  for (const button of keypad.children) {
    button.classList.toggle("pending", button.dataset.value === operator);
  }
}

function reset(value = "0") {
  current = value;
  first = null;
  operator = "";
  waiting = false;
  finished = false;
  expression.textContent = "";
}

function enterDigit(key) {
  if (finished) reset();
  if (waiting) current = "0";
  waiting = false;
  if (current.includes("e") || current.replace(/[-.]/g, "").length >= 12) return;
  if (key === ".") {
    if (!current.includes(".")) current += ".";
  } else {
    current = current.replace(/^(-?)0$/, "$1") + key;
  }
}

function calculate() {
  const second = Number(current);
  let result;
  switch (operator) {
    case "+": result = first + second; break;
    case "−": result = first - second; break;
    case "×": result = first * second; break;
    case "÷": result = first / second; break;
  }
  if (!Number.isFinite(result)) {
    const error = operator === "÷" && second === 0 ? "Cannot divide by zero" : "Number too large";
    reset();
    draw(error);
    return false;
  }
  const sum = `${first} ${operator} ${second}`;
  reset(rounded(result));
  finished = true;
  expression.textContent = sum + " =";
  historyItems.unshift({ sum, result: current });
  save("history", historyItems);
  showHistory();
  return true;
}

// Both keyboard and pointer input go through the same state transitions.
function press(key) {
  if (/^[0-9.]$/.test(key)) {
    enterDigit(key);
  } else if (operators.includes(key)) {
    if (operator && !waiting && !calculate()) return;
    first = Number(current);
    operator = key;
    waiting = true;
    finished = false;
    expression.textContent = first + " " + operator;
  } else if (key === "=") {
    if (operator && !waiting && !calculate()) return;
  } else if (key === "C") {
    reset();
  } else if (key === "Backspace" && !waiting) {
    if (finished) reset();
    else current = current.slice(0, -1).replace(/^-?$/, "0");
  } else if (key === "±" || key === "%") {
    if (waiting) current = "0";
    waiting = false;
    if (finished) expression.textContent = "";
    if (key === "±") current = current.startsWith("-") ? current.slice(1) : "-" + current;
    else current = rounded(Number(current) / 100);
  }
  draw();
}

keypad.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (button) press(button.dataset.value);
});

const shortcuts = { "*":"×", "/":"÷", "-":"−", Enter:"=", Escape:"C", c:"C", F9:"±" };
document.addEventListener("keydown", event => {
  if ($("#calculator").hidden || $("dialog").open || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "Enter" && event.target.closest("button") && !keypad.contains(event.target)) return;
  const key = shortcuts[event.key] || event.key;
  const button = [...keypad.children].find(item => item.dataset.value === key);
  if (!button) return;
  event.preventDefault();
  if (event.target.closest("button") && !keypad.contains(event.target)) event.target.blur();
  button.classList.add("pressed");
  setTimeout(() => button.classList.remove("pressed"), 120);
  press(key);
});

function addRow(list, label, value, action) {
  const row = document.createElement("li");
  const button = document.createElement("button");
  const name = document.createElement("span");
  const number = document.createElement("b");
  name.textContent = label;
  number.textContent = value;
  button.append(name, number);
  button.addEventListener("click", action);
  row.append(button);
  list.append(row);
}

function showHistory() {
  const list = $("#history");
  list.replaceChildren();
  const empty = historyItems.length === 0;
  $("#empty").hidden = !empty;
  list.hidden = $("#reuse").hidden = $("#erase").disabled = empty;
  historyItems.forEach(({ sum, result }) => {
    addRow(list, sum + " =", result, () => {
      if (waiting) {
        current = result;
        waiting = false;
      } else {
        reset(result);
        finished = true;
      }
      draw();
      display.scrollIntoView({ block: "nearest" });
    });
  });
  list.scrollTop = 0;
}
$("#erase").addEventListener("click", () => {
  if (!confirm("Clear all calculation history?")) return;
  historyItems = [];
  save("history", null);
  showHistory();
});

// Amounts are converted to a base unit and then to the requested unit.
// The embedded rates also work when index.html is opened directly from disk.
const units = {
  Length: { cm: 1, in: 1 / 2.54 },
  Weight: { kg: 1, lb: 1 / 0.45359237 },
  Temperature: { "°C": 1, "°F": 1 },
  Currency: { EGP: 1, USD: 0.02, EUR: 0.019 }
};
const group = $("#group");
const from = $("#from");
const to = $("#to");
const amount = $("#amount");
const result = $("#result");

function convert(value) {
  if (from.value === to.value) return value;
  if (group.value === "Temperature") {
    return from.value === "°C" ? value * 9 / 5 + 32 : (value - 32) * 5 / 9;
  }
  const rates = units[group.value];
  return value / rates[from.value] * rates[to.value];
}

function updateValue() {
  const text = amount.value.trim();
  const value = Number(text);
  let error = "";
  if (text && (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(text) || !Number.isFinite(value))) {
    error = "Enter a number, such as 12.5.";
  } else if (value < 0 && group.value !== "Temperature") {
    error = "Enter zero or a positive number.";
  }
  amount.setAttribute("aria-invalid", String(Boolean(error)));
  $("#error").textContent = error;
  $("#result-unit").textContent = to.value;
  result.textContent = text && !error ? rounded(convert(value)).replace(/e\+?/, "E") : "";
  fitScreen(result);
}

function updateExamples() {
  updateValue();
  const examples = $("#examples");
  examples.replaceChildren();
  const samples = group.value === "Temperature" ? [-40, 0, 32, 100, 212] : [1, 5, 10, 50, 100];
  for (const sample of samples) {
    const value = Number(convert(sample).toFixed(5));
    addRow(examples, sample + " " + from.value, value + " " + to.value, () => {
      amount.value = sample;
      updateValue();
      amount.focus();
    });
  }
  $("#rate-note").textContent = group.value === "Currency"
    ? `Fixed examples · 1 EGP = ${units.Currency.USD} USD = ${units.Currency.EUR} EUR`
    : "Select a value to convert it";
}

function loadUnits() {
  const names = Object.keys(units[group.value]);
  for (const select of [from, to]) {
    select.replaceChildren(...names.map(name => new Option(name, name)));
  }
  to.selectedIndex = 1;
  updateExamples();
}

async function loadRates() {
  if (location.protocol === "file:") return;
  try {
    const response = await fetch("rates.json");
    if (!response.ok) return;
    const rates = await response.json();
    if (Object.keys(units.Currency).every(key => Number.isFinite(rates[key]) && rates[key] > 0)) {
      units.Currency = rates;
      updateExamples();
    }
  } catch { /* Retain the built-in examples when offline. */ }
}

group.addEventListener("change", loadUnits);
amount.addEventListener("input", updateValue);
$("#units").addEventListener("submit", event => event.preventDefault());
for (const select of [from, to]) {
  select.addEventListener("change", () => {
    if (from.value === to.value) {
      const other = select === from ? to : from;
      other.value = Object.keys(units[group.value]).find(name => name !== select.value);
    }
    updateExamples();
  });
}
$("#swap").addEventListener("click", () => {
  [from.value, to.value] = [to.value, from.value];
  updateExamples();
});

function resize() {
  fitScreen(display);
  fitScreen(result);
}
for (const tab of document.querySelectorAll("nav button")) {
  tab.addEventListener("click", () => {
    for (const item of document.querySelectorAll("nav button")) {
      item.setAttribute("aria-pressed", String(item === tab));
      document.getElementById(item.getAttribute("aria-controls")).hidden = item !== tab;
    }
    resize();
  });
}
function applyTheme(dark) {
  document.body.classList.toggle("dark", dark);
  $("#theme").setAttribute("aria-pressed", String(dark));
}
$("#theme").addEventListener("click", () => {
  const dark = !document.body.classList.contains("dark");
  applyTheme(dark);
  save("dark", dark);
});
$("#help").addEventListener("click", () => $("dialog").showModal());
window.addEventListener("resize", resize);
document.fonts.ready.then(resize);
applyTheme(read("dark", false));
showHistory();
loadUnits();
loadRates();
