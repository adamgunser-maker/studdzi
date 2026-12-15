"use client";

import React from "react";

/**
 * MODULE: Safe Sanitised Tutor Message Renderer (Phase 6C.5 — Section 7)
 * ============================================================================
 * Renders Markdown emphasis, lists, line breaks, and readable primary-friendly
 * mathematical notation strictly as React elements — ZERO dangerouslySetInnerHTML,
 * ZERO arbitrary HTML, and ZERO executable content.
 *
 * Strips raw LaTeX delimiters (\(...\), \[...\], $$...$$, $...$) and escape
 * sequences while preserving real currency amounts like $1, $0.25, and $80.
 */

export function normaliseReadableMath(raw: string): string {
  let text = raw.replace(/\r\n/g, "\n");

  const convertMathBody = (expr: string): string => {
    let out = expr.trim();
    // Convert \frac{a}{b} and \dfrac{a}{b} into clean primary-friendly a/b
    // Run twice to handle simple nested forms cleanly
    for (let i = 0; i < 2; i++) {
      out = out.replace(
        /\\d?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g,
        (_, num: string, den: string) => `${num.trim()}/${den.trim()}`
      );
    }
    out = out
      .replace(/\\(?:times|cdot)\b/g, "×")
      .replace(/\\div\b/g, "÷")
      .replace(/\\pm\b/g, "±")
      .replace(/\\leq\b|\\le\b/g, "≤")
      .replace(/\\geq\b|\\ge\b/g, "≥")
      .replace(/\\neq\b|\\ne\b/g, "≠")
      .replace(/\\approx\b/g, "≈")
      .replace(/\\text\s*\{([^{}]*)\}/g, "$1")
      .replace(/\\(?:left|right)\b/g, "")
      .replace(/\\%/g, "%")
      .replace(/\\\$/g, "$")
      .replace(/\\([()[\]{}])/g, "$1")
      .replace(/\s{2,}/g, " ");
    return out.trim();
  };

  // Display math: \[ ... \] and $$ ... $$
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, body: string) =>
    convertMathBody(body)
  );
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, body: string) =>
    convertMathBody(body)
  );

  // Inline LaTeX: \( ... \)
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, (_, body: string) =>
    convertMathBody(body)
  );

  // Inline $...$ ONLY when it clearly contains math operators/commands (never currency like $1 ... $0.25)
  text = text.replace(
    /\$([^$\n]*?(?:\\[a-zA-Z]+|[÷×=+\-*/^])[^$\n]*?)\$/g,
    (full, body: string) => {
      // If it looks like currency followed by normal prose (e.g. "$1 shared ... $0.25"), leave intact
      if (/^\d+(?:\.\d+)?\s+[a-zA-Z]/.test(body.trim())) {
        return full;
      }
      return convertMathBody(body);
    }
  );

  // Catch any stray LaTeX commands outside delimiters
  if (/\\(?:d?frac|times|div|cdot|text|left|right|approx|neq|leq|geq|%)/.test(text)) {
    text = convertMathBody(text);
  }

  return text;
}

export type InlineToken =
  | { type: "text"; value: string }
  | { type: "bold"; value: string }
  | { type: "italic"; value: string }
  | { type: "code"; value: string };

export function tokeniseInlineMarkdown(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const regex = /(\*\*[^*\n]+?\*\*|\*[^*\n]+?\*|`[^`\n]+?`)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      tokens.push({ type: "text", value: line.slice(lastIdx, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push({ type: "bold", value: raw.slice(2, -2) });
    } else if (raw.startsWith("*") && raw.endsWith("*")) {
      tokens.push({ type: "italic", value: raw.slice(1, -1) });
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push({ type: "code", value: raw.slice(1, -1) });
    } else {
      tokens.push({ type: "text", value: raw });
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < line.length) {
    tokens.push({ type: "text", value: line.slice(lastIdx) });
  }

  return tokens;
}

export type FormattedBlock =
  | { type: "paragraph"; lines: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] };

export function parseFormattedBlocks(raw: string): FormattedBlock[] {
  const cleaned = normaliseReadableMath(raw);
  const lines = cleaned.split("\n");
  const blocks: FormattedBlock[] = [];

  let paraBuf: string[] = [];
  let ulBuf: string[] = [];
  let olBuf: string[] = [];

  const flushPara = () => {
    if (paraBuf.length > 0) {
      blocks.push({ type: "paragraph", lines: paraBuf });
      paraBuf = [];
    }
  };
  const flushUl = () => {
    if (ulBuf.length > 0) {
      blocks.push({ type: "ul", items: ulBuf });
      ulBuf = [];
    }
  };
  const flushOl = () => {
    if (olBuf.length > 0) {
      blocks.push({ type: "ol", items: olBuf });
      olBuf = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushPara();
      flushUl();
      flushOl();
      continue;
    }

    const ulMatch = trimmed.match(/^(?:[-*•])\s+(.+)$/);
    if (ulMatch) {
      flushPara();
      flushOl();
      ulBuf.push(ulMatch[1]);
      continue;
    }

    const olMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (olMatch) {
      flushPara();
      flushUl();
      olBuf.push(olMatch[1]);
      continue;
    }

    flushUl();
    flushOl();
    paraBuf.push(trimmed);
  }

  flushPara();
  flushUl();
  flushOl();

  return blocks;
}

function renderInline(line: string, keyPrefix: string) {
  const tokens = tokeniseInlineMarkdown(line);
  return tokens.map((tok, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (tok.type === "bold") {
      return (
        <strong key={key} className="font-bold">
          {tok.value}
        </strong>
      );
    }
    if (tok.type === "italic") {
      return (
        <em key={key} className="italic">
          {tok.value}
        </em>
      );
    }
    if (tok.type === "code") {
      return (
        <span
          key={key}
          className="px-1.5 py-0.5 bg-[#F8F5ED] border border-[#111111]/20 font-mono text-[0.9em]"
        >
          {tok.value}
        </span>
      );
    }
    return <React.Fragment key={key}>{tok.value}</React.Fragment>;
  });
}

export function TutorMessageContent({ content }: { content: string }) {
  const blocks = parseFormattedBlocks(content);

  return (
    <div className="space-y-2.5 text-[15px] leading-relaxed">
      {blocks.map((block, bIdx) => {
        if (block.type === "ul") {
          return (
            <ul
              key={bIdx}
              className="list-disc pl-5 space-y-1 text-[15px] leading-relaxed"
            >
              {block.items.map((item, iIdx) => (
                <li key={iIdx}>{renderInline(item, `ul-${bIdx}-${iIdx}`)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === "ol") {
          return (
            <ol
              key={bIdx}
              className="list-decimal pl-5 space-y-1 text-[15px] leading-relaxed"
            >
              {block.items.map((item, iIdx) => (
                <li key={iIdx}>{renderInline(item, `ol-${bIdx}-${iIdx}`)}</li>
              ))}
            </ol>
          );
        }
        return (
          <p key={bIdx} className="leading-relaxed">
            {block.lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInline(line, `p-${bIdx}-${lIdx}`)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
