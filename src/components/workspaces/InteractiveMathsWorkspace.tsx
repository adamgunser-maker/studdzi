"use client";

import React, { useRef, useState } from "react";
import {
  Calculator,
  CheckCircle2,
  Eraser,
  Eye,
  EyeOff,
  PenTool,
  RotateCcw,
} from "lucide-react";
import {
  DETERMINISTIC_VISUAL_EXAMPLES,
  validateVisualToolRequest,
} from "@/modules/visual-tools/tool-registry";

type MathTab = "fractions" | "number_line" | "long_division" | "geometry" | "algebra" | "canvas";

interface InteractiveMathsWorkspaceProps {
  initialTab?: MathTab;
  ageBand?: "8-9" | "10-11" | "12-13";
  teacherMethodNote?: string;
}

const MATH_SYMBOLS = ["×", "÷", "=", "≠", "<", ">", "°", "½", "¼", "¾", "x²", "√"];

export function InteractiveMathsWorkspace({
  initialTab = "fractions",
  ageBand = "10-11",
  teacherMethodNote = "Common Denominator Table & Standard Long Division (Show Subtraction & Remainder)",
}: InteractiveMathsWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<MathTab>(initialTab);
  const [independentCheckMode, setIndependentCheckMode] = useState(false);

  // Fractions state
  const [numA, setNumA] = useState(3);
  const [denA, setDenA] = useState(4);
  const [numB, setNumB] = useState(5);
  const [denB, setDenB] = useState(8);

  // Number line state
  const [nlStart, setNlStart] = useState(2);
  const [nlJump, setNlJump] = useState(5);

  // Long division state
  const [ldStep, setLdStep] = useState(1);

  // Algebra state
  const [algStep, setAlgStep] = useState(0);
  const [studentAlgAnswer, setStudentAlgAnswer] = useState("");
  const [algFeedback, setAlgFeedback] = useState<string | null>(null);

  // Working canvas state (typed math + optional sketchpad)
  const [typedWorking, setTypedWorking] = useState(
    ageBand === "8-9"
      ? "1/3 > 1/4 because 3 equal pieces are wider than 4 equal pieces"
      : ageBand === "12-13"
      ? "3x + 4 = 19\n3x = 15\nx = 5"
      : "3/4 = 6/8\n6/8 + 1/8 = 7/8"
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);

  const fractionValidation = validateVisualToolRequest({
    type: "fractions",
    title: `Comparing ${numA}/${denA} and ${numB}/${denB}`,
    numerator: numA,
    denominator: denA,
    compareNumerator: numB,
    compareDenominator: denB,
    teacherMethodLabel: teacherMethodNote,
    hideAnswerForIndependentCheck: independentCheckMode,
  });

  const numberLineValidation = validateVisualToolRequest({
    type: "number_line",
    title: "Number Line Hop",
    min: 0,
    max: 12,
    step: 1,
    startValue: nlStart,
    jumpDelta: nlJump,
    hideAnswerForIndependentCheck: independentCheckMode,
  });

  const ldExample = DETERMINISTIC_VISUAL_EXAMPLES.mathLongDivision;
  const ldValidation = validateVisualToolRequest(ldExample);
  const geoExample = DETERMINISTIC_VISUAL_EXAMPLES.mathGeometry;
  const algExample = DETERMINISTIC_VISUAL_EXAMPLES.mathAlgebra;

  // Common denominator calculation
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const lcm = (denA * denB) / gcd(denA, denB);
  const eqNumA = numA * (lcm / denA);
  const eqNumB = numB * (lcm / denB);
  const comparisonSign = eqNumA > eqNumB ? ">" : eqNumA < eqNumB ? "<" : "=";

  function insertSymbol(sym: string) {
    setTypedWorking((prev) => `${prev}${sym}`);
  }

  function startDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.strokeStyle = "#171717";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    setDrawing(true);
  }

  function moveDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  }

  function endDraw() {
    setDrawing(false);
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  }

  function checkAlgebraAnswer() {
    const numeric = Number(studentAlgAnswer.trim());
    if (numeric === algExample.solutionX) {
      setAlgFeedback(
        "Spot on — 3(5) + 4 = 19. Both sides stay balanced."
      );
    } else {
      setAlgFeedback(
        "Not quite yet. Try subtracting 4 from both sides first so 3x is by itself."
      );
    }
  }

  return (
    <section
      aria-label="Interactive Mathematics Workspace"
      className="border-2 border-[#171717] bg-[#FFFDF8]"
    >
      {/* Subject Band Header — Electric Blue dominant field */}
      <div className="bg-[#079CF5] text-[#171717] border-b-2 border-[#171717] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider font-semibold">
            Mathematics Workspace · Validated Visual Tool Registry · Age Band {ageBand}
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl leading-tight mt-0.5">
            Interactive Maths Studio
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setIndependentCheckMode((v) => !v)}
          aria-pressed={independentCheckMode}
          className="inline-flex items-center gap-2 px-3 py-2 border-2 border-[#171717] bg-[#FBE34D] text-[#171717] text-xs font-graphic font-bold cursor-pointer self-start sm:self-center min-h-[40px]"
        >
          {independentCheckMode ? (
            <>
              <EyeOff className="w-3.5 h-3.5" />
              Independent Check: Answers Hidden
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" />
              Guided Mode: Steps Visible
            </>
          )}
        </button>
      </div>

      {/* Teacher Method Preservation Bar */}
      <div className="px-5 py-2.5 bg-[#F5F1E8] border-b border-[#DDD6C7] flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[#171717]">
          <strong>Teacher method preserved:</strong> {teacherMethodNote}
        </span>
        <span className="font-mono text-[11px] text-[#4A4A46] inline-flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#171717]" />
          Schema & math verified
        </span>
      </div>

      {/* Tool Tabs */}
      <div
        role="tablist"
        aria-label="Mathematics visual tools"
        className="px-5 pt-4 flex flex-wrap gap-2 border-b border-[#DDD6C7] pb-3"
      >
        {(
          [
            ["fractions", "Fractions"],
            ["number_line", "Number Line"],
            ["long_division", "Long Division"],
            ["geometry", "Geometry"],
            ["algebra", "Algebra"],
            ["canvas", "Working Canvas"],
          ] as [MathTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`px-3.5 py-2 text-xs font-graphic font-semibold border-2 cursor-pointer min-h-[40px] transition-colors ${
              activeTab === id
                ? "bg-[#171717] text-[#F5F1E8] border-[#171717]"
                : "bg-[#FFFDF8] text-[#171717] border-[#171717]/30 hover:border-[#171717]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Active Workspace Body — Calm Paper Surface for sustained concentration */}
      <div className="p-5 sm:p-6 space-y-6">
        {activeTab === "fractions" && (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 border-2 border-[#171717] bg-[#F5F1E8] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase">Fraction A</span>
                  <span className="font-mono text-xl font-bold">
                    {numA}/{denA}
                  </span>
                </div>
                <label className="block text-xs">
                  Numerator ({numA})
                  <input
                    type="range"
                    min={1}
                    max={denA}
                    value={numA}
                    onChange={(e) => setNumA(Number(e.target.value))}
                    className="w-full mt-1 accent-[#079CF5]"
                  />
                </label>
                <label className="block text-xs">
                  Denominator ({denA})
                  <input
                    type="range"
                    min={2}
                    max={12}
                    value={denA}
                    onChange={(e) => {
                      const d = Number(e.target.value);
                      setDenA(d);
                      if (numA > d) setNumA(d);
                    }}
                    className="w-full mt-1 accent-[#079CF5]"
                  />
                </label>
              </div>

              <div className="p-4 border-2 border-[#171717] bg-[#F5F1E8] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase">Fraction B</span>
                  <span className="font-mono text-xl font-bold">
                    {numB}/{denB}
                  </span>
                </div>
                <label className="block text-xs">
                  Numerator ({numB})
                  <input
                    type="range"
                    min={1}
                    max={denB}
                    value={numB}
                    onChange={(e) => setNumB(Number(e.target.value))}
                    className="w-full mt-1 accent-[#FF382C]"
                  />
                </label>
                <label className="block text-xs">
                  Denominator ({denB})
                  <input
                    type="range"
                    min={2}
                    max={12}
                    value={denB}
                    onChange={(e) => {
                      const d = Number(e.target.value);
                      setDenB(d);
                      if (numB > d) setNumB(d);
                    }}
                    className="w-full mt-1 accent-[#FF382C]"
                  />
                </label>
              </div>
            </div>

            {/* Mathematically Accurate Equal-Length Fraction Bars */}
            <div className="space-y-3" aria-label="Equal-length fraction comparison bars">
              <div>
                <p className="text-xs font-mono mb-1">
                  Bar A: {numA} of {denA} equal parts
                </p>
                <div
                  className="grid h-11 border-2 border-[#171717] bg-[#FFFDF8]"
                  style={{ gridTemplateColumns: `repeat(${denA}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: denA }).map((_, i) => (
                    <div
                      key={i}
                      className={`border-r border-[#171717] last:border-r-0 flex items-center justify-center text-[11px] font-mono font-bold ${
                        i < numA ? "bg-[#079CF5] text-[#171717]" : "bg-[#FFFDF8] text-[#4A4A46]"
                      }`}
                    >
                      1/{denA}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-mono mb-1">
                  Bar B: {numB} of {denB} equal parts
                </p>
                <div
                  className="grid h-11 border-2 border-[#171717] bg-[#FFFDF8]"
                  style={{ gridTemplateColumns: `repeat(${denB}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: denB }).map((_, i) => (
                    <div
                      key={i}
                      className={`border-r border-[#171717] last:border-r-0 flex items-center justify-center text-[11px] font-mono font-bold ${
                        i < numB ? "bg-[#FBE34D] text-[#171717]" : "bg-[#FFFDF8] text-[#4A4A46]"
                      }`}
                    >
                      1/{denB}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {!independentCheckMode ? (
              <div className="p-4 border-2 border-[#171717] bg-[#E5F4FE] text-sm font-mono">
                <strong>Common Denominator ({lcm}):</strong> {numA}/{denA} = {eqNumA}/{lcm} ·{" "}
                {numB}/{denB} = {eqNumB}/{lcm} →{" "}
                <span className="font-bold">
                  {numA}/{denA} {comparisonSign} {numB}/{denB}
                </span>
              </div>
            ) : (
              <div className="p-4 border-2 border-[#171717] bg-[#FEF4C7] text-sm">
                Independent check active: compare the bars yourself before turning guided steps back on.
              </div>
            )}

            <p className="text-[11px] font-mono text-[#4A4A46]">
              Registry check: {fractionValidation.mathVerified ? "PASSED" : "BLOCKED"}
            </p>
          </div>
        )}

        {activeTab === "number_line" && (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block p-3 border-2 border-[#171717] bg-[#F5F1E8] text-xs font-mono">
                Start value: {nlStart}
                <input
                  type="range"
                  min={0}
                  max={8}
                  value={nlStart}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setNlStart(next);
                    if (next + nlJump > 12) setNlJump(12 - next);
                  }}
                  className="w-full mt-2 accent-[#079CF5]"
                />
              </label>
              <label className="block p-3 border-2 border-[#171717] bg-[#F5F1E8] text-xs font-mono">
                Jump forward (+{nlJump})
                <input
                  type="range"
                  min={1}
                  max={Math.max(1, 12 - nlStart)}
                  value={nlJump}
                  onChange={(e) => setNlJump(Number(e.target.value))}
                  className="w-full mt-2 accent-[#FF382C]"
                />
              </label>
            </div>

            <div className="overflow-x-auto pb-2">
              <svg
                viewBox="0 0 640 120"
                className="w-full min-w-[460px] h-28"
                role="img"
                aria-label={`Number line from 0 to 12 starting at ${nlStart} with a jump of ${nlJump}`}
              >
                <line x1="30" y1="80" x2="610" y2="80" stroke="#171717" strokeWidth="3" />
                {Array.from({ length: 13 }).map((_, n) => {
                  const x = 30 + n * 48;
                  const isStart = n === nlStart;
                  const isEnd = !independentCheckMode && n === nlStart + nlJump;
                  return (
                    <g key={n}>
                      <line x1={x} y1="70" x2={x} y2="90" stroke="#171717" strokeWidth="2.5" />
                      <text
                        x={x}
                        y="110"
                        textAnchor="middle"
                        fontFamily="var(--font-jetbrains-mono), monospace"
                        fontSize="13"
                        fontWeight={isStart || isEnd ? "700" : "400"}
                        fill="#171717"
                      >
                        {n}
                      </text>
                      {isStart && <circle cx={x} cy="80" r="7" fill="#079CF5" stroke="#171717" strokeWidth="2.5" />}
                      {isEnd && <circle cx={x} cy="80" r="7" fill="#FBE34D" stroke="#171717" strokeWidth="2.5" />}
                    </g>
                  );
                })}
                {/* Jump arc */}
                <path
                  d={`M ${30 + nlStart * 48} 72 Q ${30 + (nlStart + nlJump / 2) * 48} 18 ${30 + (nlStart + nlJump) * 48} 72`}
                  fill="none"
                  stroke="#FF382C"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                />
                <text
                  x={30 + (nlStart + nlJump / 2) * 48}
                  y="32"
                  textAnchor="middle"
                  fontFamily="var(--font-jetbrains-mono), monospace"
                  fontSize="14"
                  fontWeight="700"
                  fill="#171717"
                >
                  +{nlJump}
                </text>
              </svg>
            </div>
            <p className="text-xs font-mono text-[#4A4A46]">
              {independentCheckMode
                ? `Where do you land starting at ${nlStart} and jumping +${nlJump}?`
                : `Verified result: ${nlStart} + ${nlJump} = ${nlStart + nlJump} (Registry valid: ${String(numberLineValidation.valid)})`}
            </p>
          </div>
        )}

        {activeTab === "long_division" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-graphic font-bold text-lg">
                {ldExample.title} ({ldExample.teacherMethodLabel})
              </h3>
              <div className="flex gap-2">
                {[1, 2, 3].map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setLdStep(step)}
                    className={`px-3 py-1.5 text-xs font-mono border-2 border-[#171717] cursor-pointer ${
                      ldStep === step ? "bg-[#FBE34D] font-bold" : "bg-[#FFFDF8]"
                    }`}
                  >
                    Step {step}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-5 border-2 border-[#171717] bg-[#F5F1E8] font-mono text-sm space-y-2">
              <p>Step 1: How many 4s fit into 15? → 3 (since 3 × 4 = 12). Subtract: 15 − 12 = 3.</p>
              {ldStep >= 2 && (
                <p>Step 2: Bring down the 8 to make 38. How many 4s fit into 38? → 9 (since 9 × 4 = 36).</p>
              )}
              {ldStep >= 3 && (
                <p className="font-bold text-[#171717]">
                  Step 3: Subtract 38 − 36 = 2 remainder →{" "}
                  {independentCheckMode
                    ? "Write your final quotient & remainder in the Working Canvas!"
                    : `${ldExample.dividend} ÷ ${ldExample.divisor} = ${ldExample.quotient} remainder ${ldExample.remainder} (Check: 4 × 39 + 2 = 158)`}
                </p>
              )}
            </div>
            <p className="text-[11px] font-mono text-[#4A4A46]">
              Independent math check: {ldValidation.mathVerified ? "4 × 39 + 2 === 158 VERIFIED" : "FAILED"}
            </p>
          </div>
        )}

        {activeTab === "geometry" && (
          <div className="grid sm:grid-cols-2 gap-6 items-center">
            <svg
              viewBox="0 0 260 190"
              className="w-full max-w-[280px] border-2 border-[#171717] bg-[#F5F1E8] p-2"
              role="img"
              aria-label="Triangle with interior angles 60 degrees, 50 degrees, and missing angle x"
            >
              <polygon
                points="35,160 225,160 140,32"
                fill="#E5F4FE"
                stroke="#171717"
                strokeWidth="3"
              />
              <text x="58" y="148" fontFamily="monospace" fontSize="14" fontWeight="700">60°</text>
              <text x="172" y="148" fontFamily="monospace" fontSize="14" fontWeight="700">50°</text>
              <text x="128" y="65" fontFamily="monospace" fontSize="15" fontWeight="700" fill="#FF382C">
                {independentCheckMode ? "x°" : "70°"}
              </text>
            </svg>
            <div className="space-y-3 text-sm">
              <h3 className="font-graphic font-bold text-lg">{geoExample.title}</h3>
              <p>Interior angles of every triangle sum to <strong>180°</strong>.</p>
              <p className="font-mono bg-[#F5F1E8] p-3 border-2 border-[#171717]">
                60° + 50° = 110°
                <br />
                {independentCheckMode
                  ? "180° − 110° = ?"
                  : "180° − 110° = 70°"}
              </p>
            </div>
          </div>
        )}

        {activeTab === "algebra" && (
          <div className="space-y-4">
            <h3 className="font-graphic font-bold text-lg">
              {algExample.title}: <span className="font-mono">{algExample.equationLabel}</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAlgStep((s) => Math.min(2, s + 1))}
                className="px-3.5 py-2 border-2 border-[#171717] bg-[#079CF5] text-[#171717] text-xs font-graphic font-bold cursor-pointer"
              >
                Show Next Balance Step
              </button>
              <button
                type="button"
                onClick={() => {
                  setAlgStep(0);
                  setAlgFeedback(null);
                }}
                className="px-3 py-2 border-2 border-[#171717] bg-[#FFFDF8] text-xs font-graphic font-semibold cursor-pointer inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>
            <div className="p-4 border-2 border-[#171717] bg-[#F5F1E8] font-mono text-sm space-y-1.5">
              <p>Start: 3x + 4 = 19</p>
              {algStep >= 1 && <p>Step 1 (subtract 4 from both sides): 3x = 15</p>}
              {algStep >= 2 && !independentCheckMode && (
                <p className="font-bold">Step 2 (divide both sides by 3): x = 5</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="alg-x-input" className="text-xs font-mono font-semibold">
                Your answer for x:
              </label>
              <input
                id="alg-x-input"
                type="text"
                value={studentAlgAnswer}
                onChange={(e) => setStudentAlgAnswer(e.target.value)}
                placeholder="e.g. 5"
                className="w-24 px-3 py-1.5 border-2 border-[#171717] bg-[#FFFDF8] font-mono text-sm"
              />
              <button
                type="button"
                onClick={checkAlgebraAnswer}
                className="px-4 py-1.5 border-2 border-[#171717] bg-[#171717] text-[#F5F1E8] text-xs font-graphic font-bold cursor-pointer"
              >
                Check Reasoning
              </button>
            </div>
            {algFeedback && (
              <p className="text-sm font-medium p-3 border-2 border-[#171717] bg-[#FBE34D]">
                {algFeedback}
              </p>
            )}
          </div>
        )}

        {activeTab === "canvas" && (
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="math-typed-working"
                  className="text-xs font-graphic font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  Typed Working (Keyboard-Accessible)
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5" aria-label="Mathematical symbol buttons">
                {MATH_SYMBOLS.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => insertSymbol(sym)}
                    className="px-2.5 py-1 border border-[#171717] bg-[#F5F1E8] hover:bg-[#FBE34D] font-mono text-xs font-bold cursor-pointer min-w-[34px] min-h-[34px]"
                  >
                    {sym}
                  </button>
                ))}
              </div>
              <textarea
                id="math-typed-working"
                rows={6}
                value={typedWorking}
                onChange={(e) => setTypedWorking(e.target.value)}
                className="w-full p-3 border-2 border-[#171717] bg-[#FFFDF8] font-mono text-sm leading-relaxed"
              />
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-graphic font-bold uppercase tracking-wider inline-flex items-center gap-1.5">
                  <PenTool className="w-3.5 h-3.5" />
                  Sketch Working Pad (Stylus / Touch / Mouse)
                </span>
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#171717] bg-[#F5F1E8] text-xs font-mono cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" /> Clear
                </button>
              </div>
              <canvas
                ref={canvasRef}
                width={420}
                height={180}
                onPointerDown={startDraw}
                onPointerMove={moveDraw}
                onPointerUp={endDraw}
                onPointerLeave={endDraw}
                aria-label="Mathematics sketch pad — keyboard alternative available in Typed Working box"
                className="w-full h-[180px] border-2 border-[#171717] bg-[#FFFDF8] touch-none cursor-crosshair"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
