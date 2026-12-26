const display = document.getElementById("display");

// Trig functions work in degrees, like most pocket calculators.
const DEG = Math.PI / 180;
const sinDeg = (x) => Math.sin(x * DEG);
const cosDeg = (x) => Math.cos(x * DEG);
const tanDeg = (x) => {
  // tan(90), tan(270), ... are undefined
  if (Math.abs(Math.cos(x * DEG)) < 1e-12) return NaN;
  return Math.tan(x * DEG);
};

function appendToDisplay(input) {
  if (display.value === "ERROR") display.value = "";
  display.value += input;
}

function clearDisplay() {
  display.value = "";
}

// Turns what the display shows (e.g. "2π+√(16)") into JavaScript
// (e.g. "2*(Math.PI)+Math.sqrt(16)").
function toJavaScript(text) {
  let expr = text;

  // Close any brackets the user left open: "sin(30" -> "sin(30)"
  const open = (expr.match(/\(/g) || []).length;
  const close = (expr.match(/\)/g) || []).length;
  expr += ")".repeat(Math.max(0, open - close));

  // Implied multiplication: "2π" -> "2*π", "2(3)" -> "2*(3)", "2sin(30)" -> "2*sin(30)"
  expr = expr.replace(/([0-9.)πe²])(?=[(πe√sctl])/g, "$1*");
  expr = expr.replace(/([)πe²])(?=[0-9.])/g, "$1*");

  return (
    expr
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/²/g, "**2")
      .replace(/\^/g, "**")
      .replace(/π/g, "(Math.PI)")
      // Replace "e" before the function names, because "sinDeg" contains an "e"
      .replace(/e/g, "(Math.E)")
      .replace(/√\(/g, "Math.sqrt(")
      .replace(/sin\(/g, "sinDeg(")
      .replace(/cos\(/g, "cosDeg(")
      .replace(/tan\(/g, "tanDeg(")
      .replace(/log\(/g, "Math.log10(")
      .replace(/ln\(/g, "Math.log(")
  );
}

function calculate() {
  const text = display.value;
  if (text === "" || text === "ERROR") return;

  // Only allow numbers, operators, brackets and the known function names.
  // This keeps arbitrary code from ever reaching new Function().
  const allowed = /^(?:sin|cos|tan|log|ln|[0-9.+\-*/×÷()^²π√e])+$/;
  if (!allowed.test(text)) {
    display.value = "ERROR";
    return;
  }

  try {
    const run = new Function(
      "sinDeg",
      "cosDeg",
      "tanDeg",
      `"use strict"; return (${toJavaScript(text)});`
    );
    let result = run(sinDeg, cosDeg, tanDeg);

    if (typeof result !== "number" || !Number.isFinite(result)) {
      display.value = "ERROR";
      return;
    }

    // Round away floating-point noise: 0.1+0.2 -> 0.3, sin(180) -> 0
    result = parseFloat(result.toPrecision(12));
    if (Math.abs(result) < 1e-12) result = 0;

    display.value = result;
  } catch (error) {
    display.value = "ERROR";
  }
}
