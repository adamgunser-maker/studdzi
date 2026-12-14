"use client";

import React from "react";

export type WordmarkVariant =
  | "02A"
  | "working-bold-sans"
  | "editorial-lowercase"
  | "graphic-bold"
  | "conceptual-object";

interface StuddziWordmarkProps {
  variant?: WordmarkVariant;
  size?: "sm" | "md" | "lg" | "xl";
  inkColor?: string;
  accentColor?: string;
  className?: string;
}

/**
 * Exact path from founder-supplied brand/wordmark-02A.svg (viewBox 0 0 628 132).
 * Never retyped in a standard font, never stretched, distorted, or modified.
 */
const WORDMARK_02A_PATH =
  "M607,95 L606,96 L604,96 L602,97 L597,101 L597,102 L595,104 L593,113 L594,114 L594,117 L595,118 L595,120 L599,125 L607,129 L613,129 L614,128 L617,128 L619,127 L622,124 L623,124 L623,123 L625,121 L627,117 L627,107 L626,106 L626,104 L621,98 L617,96 L615,96 L614,95 Z M393,62 L404,62 L408,64 L415,71 L417,75 L417,78 L418,79 L418,86 L417,87 L417,90 L414,96 L410,100 L402,104 L395,104 L394,103 L389,102 L381,94 L380,92 L380,90 L379,89 L379,76 L382,70 L387,65 Z M298,61 L301,61 L302,62 L305,62 L306,63 L308,63 L310,64 L316,70 L318,74 L318,76 L319,77 L319,88 L318,89 L318,91 L316,95 L309,102 L307,103 L304,103 L303,104 L297,104 L296,103 L291,102 L283,94 L283,92 L281,89 L281,77 L282,76 L282,74 L284,70 L290,64 L294,62 L297,62 Z M553,39 L553,128 L554,129 L581,129 L582,128 L582,39 L581,38 L558,38 L557,39 Z M165,38 L164,39 L164,101 L165,102 L165,106 L166,107 L167,112 L169,116 L171,118 L171,119 L176,124 L177,124 L181,127 L183,127 L187,129 L193,129 L194,130 L197,130 L198,129 L204,129 L205,128 L207,128 L213,125 L215,123 L216,123 L221,118 L222,119 L222,128 L248,128 L249,127 L249,39 L248,38 L222,38 L221,39 L221,93 L218,99 L215,102 L211,104 L200,104 L198,103 L194,99 L192,95 L192,39 L191,38 Z M21,40 L17,42 L15,44 L14,44 L9,49 L9,50 L6,54 L6,56 L5,57 L5,61 L4,62 L4,67 L5,68 L5,71 L6,72 L6,74 L7,76 L12,82 L13,82 L16,85 L20,87 L22,87 L26,89 L29,89 L30,90 L33,90 L34,91 L37,91 L38,92 L41,92 L42,93 L46,93 L47,94 L50,94 L51,95 L53,95 L55,96 L59,100 L59,104 L56,108 L52,110 L43,111 L42,110 L38,110 L37,109 L35,109 L33,108 L27,102 L26,99 L25,98 L23,98 L22,99 L19,99 L18,100 L14,100 L13,101 L10,101 L9,102 L6,102 L5,103 L2,103 L0,104 L0,107 L3,113 L6,116 L7,118 L8,118 L14,123 L18,125 L20,125 L24,127 L27,127 L28,128 L31,128 L32,129 L57,129 L58,128 L62,128 L63,127 L68,126 L76,122 L78,120 L79,120 L84,114 L86,110 L86,108 L87,107 L87,103 L88,102 L88,96 L87,95 L87,92 L84,86 L78,80 L70,76 L68,76 L67,75 L65,75 L61,73 L57,73 L56,72 L53,72 L52,71 L48,71 L47,70 L43,70 L42,69 L39,69 L35,67 L33,65 L32,63 L32,61 L33,59 L36,56 L38,55 L40,55 L41,54 L47,54 L48,55 L51,55 L55,57 L59,61 L60,64 L62,65 L63,64 L66,64 L67,63 L70,63 L71,62 L75,62 L76,61 L79,61 L80,60 L84,60 L86,59 L82,51 L75,44 L74,44 L72,42 L70,41 L68,41 L62,38 L59,38 L58,37 L53,37 L52,36 L36,36 L35,37 L30,37 L29,38 L27,38 L26,39 Z M538,34 L533,34 L532,35 L527,35 L526,36 L521,36 L520,37 L515,37 L514,38 L510,38 L509,39 L504,39 L503,40 L498,40 L497,41 L492,41 L491,42 L486,42 L485,43 L480,43 L479,44 L474,44 L473,45 L468,45 L467,46 L463,46 L462,47 L460,47 L460,62 L461,63 L461,70 L462,69 L467,69 L468,68 L472,68 L473,67 L477,67 L478,66 L483,66 L484,65 L488,65 L489,64 L495,64 L496,63 L498,63 L499,64 L495,68 L495,69 L491,73 L491,74 L479,88 L479,89 L476,92 L476,93 L471,98 L471,99 L468,102 L468,103 L460,112 L459,114 L459,119 L460,120 L460,127 L461,128 L461,131 L462,130 L468,130 L469,129 L474,129 L475,128 L480,128 L481,127 L486,127 L487,126 L492,126 L493,125 L498,125 L499,124 L504,124 L505,123 L509,123 L510,122 L516,122 L517,121 L522,121 L523,120 L528,120 L529,119 L534,119 L535,118 L539,118 L541,117 L541,96 L540,95 L538,95 L537,96 L533,96 L532,97 L527,97 L526,98 L522,98 L521,99 L517,99 L516,100 L512,100 L511,101 L506,101 L505,102 L501,102 L500,103 L498,102 L498,101 L501,98 L501,97 L505,93 L505,92 L509,88 L509,87 L513,83 L513,82 L517,78 L517,77 L521,73 L521,72 L525,68 L525,67 L530,62 L530,61 L533,58 L533,57 L538,52 L539,50 L539,39 L538,38 Z M107,15 L106,16 L106,37 L105,38 L92,38 L92,60 L105,60 L106,61 L106,106 L107,107 L107,110 L108,111 L108,113 L111,119 L117,125 L121,127 L123,127 L124,128 L127,128 L128,129 L146,129 L147,128 L151,128 L152,127 L154,127 L155,126 L155,104 L153,104 L152,105 L149,105 L148,106 L143,106 L142,105 L140,105 L135,100 L135,97 L134,96 L134,62 L136,60 L155,60 L156,59 L156,41 L155,40 L155,38 L135,38 L134,37 L134,10 L132,11 L128,11 L127,12 L122,12 L121,13 L118,13 L117,14 L112,14 L111,15 Z M564,1 L563,2 L561,2 L559,3 L554,8 L552,12 L552,21 L554,25 L558,29 L562,31 L564,31 L565,32 L570,32 L571,31 L573,31 L577,29 L582,24 L583,22 L583,19 L584,18 L584,15 L583,14 L583,11 L581,7 L578,4 L572,1 Z M446,0 L418,0 L418,17 L417,18 L417,28 L418,29 L418,45 L417,46 L411,41 L405,38 L403,38 L402,37 L399,37 L398,36 L386,36 L385,37 L382,37 L381,38 L376,39 L372,42 L371,42 L369,44 L368,44 L362,50 L359,56 L357,58 L357,60 L354,66 L354,69 L353,70 L353,74 L352,75 L352,90 L353,91 L353,95 L354,96 L354,99 L355,100 L356,105 L359,111 L365,118 L365,119 L373,125 L377,127 L382,128 L383,129 L400,129 L401,128 L404,128 L410,125 L418,118 L419,119 L419,128 L446,128 Z M346,0 L319,0 L318,1 L318,44 L317,45 L311,40 L307,38 L305,38 L304,37 L301,37 L300,36 L287,36 L286,37 L284,37 L283,38 L278,39 L276,41 L273,42 L263,52 L258,62 L258,64 L256,68 L256,71 L255,72 L255,93 L256,94 L256,98 L257,99 L258,104 L262,112 L264,114 L264,115 L272,123 L273,123 L275,125 L279,127 L281,127 L282,128 L285,128 L286,129 L301,129 L302,128 L305,128 L311,125 L315,121 L316,121 L318,118 L319,119 L319,127 L320,128 L346,128 Z";

/**
 * Approved Studdzi 02A SVG wordmark (default) with distinctive angled Z.
 * Preserves the three earlier Phase 6B exploratory variants strictly for /founder-demo.
 */
export function StuddziWordmark({
  variant = "02A",
  size = "md",
  inkColor = "#111111",
  accentColor = "#FF382C",
  className = "",
}: StuddziWordmarkProps) {
  if (variant === "02A" || variant === "working-bold-sans") {
    const heightClass =
      size === "sm"
        ? "h-[18px]"
        : size === "lg"
        ? "h-[36px] sm:h-[42px]"
        : size === "xl"
        ? "h-[46px] sm:h-[54px]"
        : "h-[26px] sm:h-[30px]";

    return (
      <span
        className={`inline-flex items-center select-none ${className}`}
        aria-label="Studdzi"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 628 132"
          role="img"
          aria-label="Studdzi"
          className={`${heightClass} w-auto max-w-full block`}
          preserveAspectRatio="xMinYMid meet"
        >
          <path fill={inkColor} fillRule="evenodd" d={WORDMARK_02A_PATH} />
        </svg>
      </span>
    );
  }

  const sizeClass =
    size === "sm"
      ? "text-xl"
      : size === "lg"
      ? "text-4xl sm:text-5xl"
      : size === "xl"
      ? "text-5xl sm:text-6xl"
      : "text-3xl sm:text-[34px]";

  if (variant === "graphic-bold") {
    return (
      <span
        className={`inline-flex items-baseline font-graphic font-extrabold tracking-[-0.045em] leading-none select-none ${sizeClass} ${className}`}
        style={{ color: inkColor }}
        aria-label="studdzi"
      >
        <span>studd</span>
        <span
          className="inline-block -rotate-6 origin-bottom transition-transform"
          style={{ color: accentColor }}
        >
          z
        </span>
        <span>i</span>
        <span
          className="inline-block w-[0.2em] h-[0.2em] ml-0.5 rounded-none"
          style={{ backgroundColor: accentColor }}
          aria-hidden="true"
        />
      </span>
    );
  }

  if (variant === "conceptual-object") {
    return (
      <span
        className={`inline-flex items-center gap-2 font-space font-bold tracking-[-0.03em] leading-none select-none ${sizeClass} ${className}`}
        style={{ color: inkColor }}
        aria-label="studdzi"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path d="M12 2A10 10 0 0 1 22 12H12V2Z" fill={accentColor} />
          <path d="M10 4A10 10 0 1 0 20 14H10V4Z" fill={inkColor} />
        </svg>
        <span>studdzi</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-baseline font-editorial font-normal tracking-[-0.02em] leading-none select-none ${sizeClass} ${className}`}
      style={{ color: inkColor }}
      aria-label="studdzi"
    >
      <span>studd</span>
      <span className="italic" style={{ color: accentColor }}>
        z
      </span>
      <span>i</span>
    </span>
  );
}
