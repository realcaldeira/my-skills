// validar-figma — gerado de src/engine/compare.ts + runner.ts pelo "npm run sync-skill" do app validar-figma. Não edite à mão.
(() => {
'use strict';
/** Rigor padrão: Exato (100%). Só o arredondamento invisível é aceito; 85% e 60% ficam como opção manual. */
const DEFAULT_PRECISION = 100;
const DEFAULT_TOLERANCES = {
	size: 1,
	position: 2,
	spacing: 2,
	fontSize: .5,
	lineHeight: 1,
	letterSpacing: .2,
	radius: 1,
	borderWidth: .5,
	color: 2.3,
	alpha: .02,
	opacity: .02,
	shadow: 1
};
function clampPrecision(level) {
	if (!Number.isFinite(level)) return DEFAULT_PRECISION;
	return Math.max(0, Math.min(100, Math.round(level)));
}
/**
* Folga mínima de arredondamento, mesmo no modo Exato (100%): o navegador calcula frações (48,09px) e as cores
* do Figma viram RGB inteiro. Tudo abaixo disso não aparece na tela; qualquer diferença visível continua falhando.
*/
/** Medidas de espaço que passam por caixa de texto: até 1px de variação da métrica da fonte. */
const SPACING_TEXT_FLOOR = 1;
const ROUNDING_FLOOR = {
	size: .1,
	position: .1,
	spacing: .1,
	fontSize: .05,
	lineHeight: .1,
	letterSpacing: .02,
	radius: .1,
	borderWidth: .05,
	color: .5,
	alpha: .01,
	opacity: .01,
	shadow: .1
};
function tolerancesFromPrecision(precision) {
	const clamped = clampPrecision(precision);
	const scale = (100 - clamped) / 15;
	const r2 = (v) => Math.round(v * 100) / 100;
	const t = (key) => Math.max(ROUNDING_FLOOR[key], r2(DEFAULT_TOLERANCES[key] * scale));
	return {
		size: t("size"),
		position: t("position"),
		spacing: t("spacing"),
		fontSize: t("fontSize"),
		lineHeight: t("lineHeight"),
		letterSpacing: t("letterSpacing"),
		radius: t("radius"),
		borderWidth: t("borderWidth"),
		color: t("color"),
		alpha: Math.min(.5, t("alpha")),
		opacity: Math.min(.5, t("opacity")),
		shadow: t("shadow")
	};
}
function computeMatchScore(pass, fail, warn) {
	const total = pass + fail + warn;
	if (total <= 0) return null;
	if (fail === 0 && warn === 0) return 100;
	return Math.min(99.9, Math.max(0, Math.round((pass + warn * .5) / total * 1e3) / 10));
}
const VISIBILITY_THRESHOLDS = {
	colorDeltaE: 3,
	alpha: .15,
	fontSize: 1,
	letterSpacing: .5,
	borderWidth: 1,
	opacity: .1,
	length: 4
};
const TEXT_LIKE_PROPS = new Set([
	"fontFamily",
	"fontWeight",
	"fontStyle",
	"text",
	"textAlign",
	"textTransform",
	"textDecorationLine",
	"element",
	"display",
	"flexDirection",
	"justifyContent",
	"alignItems"
]);
function firstNumber(v) {
	const m = String(v ?? "").replace(",", ".").match(/[-+]?\d+(?:\.\d+)?/);
	return m ? parseFloat(m[0]) : null;
}
function classifyVisibility(r) {
	if (r.status !== "fail") return "visible";
	const t = VISIBILITY_THRESHOLDS;
	const p = r.property;
	const delta = String(r.delta ?? "");
	const dE = delta.match(/ΔE\s*([\d.]+)/);
	if (dE) {
		const alpha = delta.match(/α\s*([-+]?[\d.]+)/);
		if (alpha && Math.abs(parseFloat(alpha[1])) >= t.alpha) return "visible";
		return parseFloat(dE[1]) >= t.colorDeltaE ? "visible" : "css";
	}
	if (TEXT_LIKE_PROPS.has(p) || p === "boxShadow") return "visible";
	const d = firstNumber(delta) ?? (() => {
		const e = firstNumber(r.expected);
		const a = firstNumber(r.actual);
		return e !== null && a !== null ? a - e : null;
	})();
	if (d === null) return "visible";
	const abs = Math.abs(d);
	if (/^border(Top|Right|Bottom|Left)?Width$/.test(p)) {
		const e = firstNumber(r.expected);
		const a = firstNumber(r.actual);
		if (e === 0 !== (a === 0)) return "visible";
		return abs >= t.borderWidth ? "visible" : "css";
	}
	if (p === "fontSize") return abs >= t.fontSize ? "visible" : "css";
	if (p === "letterSpacing") return abs >= t.letterSpacing ? "visible" : "css";
	if (p === "opacity") return abs >= t.opacity ? "visible" : "css";
	return abs >= t.length ? "visible" : "css";
}
function headlineScore(s, cssOnly) {
	if (typeof s.scoreVisible === "number") return s.scoreVisible;
	const css = s.failCss ?? cssOnly;
	if (typeof css === "number") return computeMatchScore(s.pass + css, s.fail - css, s.warn);
	return s.score ?? computeMatchScore(s.pass, s.fail, s.warn);
}
function annotateVisibility(regions) {
	for (const r of regions) for (const x of r.results) if (x.status === "fail") x.visibility = classifyVisibility(x);
}
const COLLECTED_STYLES = [
	"display",
	"flexDirection",
	"flexWrap",
	"justifyContent",
	"alignItems",
	"alignSelf",
	"rowGap",
	"columnGap",
	"gridTemplateColumns",
	"gridTemplateRows",
	"boxSizing",
	"paddingTop",
	"paddingRight",
	"paddingBottom",
	"paddingLeft",
	"marginTop",
	"marginRight",
	"marginBottom",
	"marginLeft",
	"minWidth",
	"maxWidth",
	"minHeight",
	"maxHeight",
	"backgroundColor",
	"color",
	"fill",
	"stroke",
	"outlineColor",
	"opacity",
	"zIndex",
	"objectFit",
	"borderTopColor",
	"borderRightColor",
	"borderBottomColor",
	"borderLeftColor",
	"borderTopStyle",
	"borderRightStyle",
	"borderBottomStyle",
	"borderLeftStyle",
	"borderTopWidth",
	"borderRightWidth",
	"borderBottomWidth",
	"borderLeftWidth",
	"borderTopLeftRadius",
	"borderTopRightRadius",
	"borderBottomRightRadius",
	"borderBottomLeftRadius",
	"boxShadow",
	"fontFamily",
	"fontSize",
	"fontWeight",
	"fontStyle",
	"lineHeight",
	"letterSpacing",
	"textAlign",
	"textTransform",
	"textDecorationLine",
	"whiteSpace",
	"overflow",
	"textOverflow",
	"cursor"
];
function round(n, decimals = 2) {
	if (!Number.isFinite(n)) return n;
	const f = 10 ** decimals;
	return Math.round(n * f) / f;
}
function parsePx(value, fontSize) {
	if (value === null || value === undefined) return null;
	if (typeof value === "number") return Number.isFinite(value) ? value : null;
	const s = String(value).trim();
	if (s === "" || s === "auto" || s === "normal") return null;
	if (s === "0") return 0;
	const m = s.match(/^(-?(?:\d+\.?\d*|\.\d+))(px|%|em|rem)?$/);
	if (!m) return null;
	const n = parseFloat(m[1]);
	if (!Number.isFinite(n)) return null;
	const unit = m[2] || "px";
	if (unit === "px") return n;
	if ((unit === "%" || unit === "em") && fontSize != null) {
		return unit === "%" ? n / 100 * fontSize : n * fontSize;
	}
	if (unit === "rem") return n * 16;
	return null;
}
const NAMED_COLORS = {
	transparent: [
		0,
		0,
		0,
		0
	],
	black: [
		0,
		0,
		0,
		1
	],
	white: [
		255,
		255,
		255,
		1
	]
};
function hslToRgb(h, sPct, lPct) {
	const s = Math.max(0, Math.min(1, sPct / 100));
	const l = Math.max(0, Math.min(1, lPct / 100));
	const c = (1 - Math.abs(2 * l - 1)) * s;
	const hh = (h % 360 + 360) % 360 / 60;
	const x = c * (1 - Math.abs(hh % 2 - 1));
	let r1 = 0;
	let g1 = 0;
	let b1 = 0;
	if (hh < 1) [r1, g1, b1] = [
		c,
		x,
		0
	];
	else if (hh < 2) [r1, g1, b1] = [
		x,
		c,
		0
	];
	else if (hh < 3) [r1, g1, b1] = [
		0,
		c,
		x
	];
	else if (hh < 4) [r1, g1, b1] = [
		0,
		x,
		c
	];
	else if (hh < 5) [r1, g1, b1] = [
		x,
		0,
		c
	];
	else [r1, g1, b1] = [
		c,
		0,
		x
	];
	const m = l - c / 2;
	return [
		Math.round((r1 + m) * 255),
		Math.round((g1 + m) * 255),
		Math.round((b1 + m) * 255)
	];
}
function parseAngleDeg(token) {
	const m = token.match(/^(-?(?:\d+\.?\d*|\.\d+))(deg|rad|grad|turn)?$/);
	if (!m) return NaN;
	const n = parseFloat(m[1]);
	if (!Number.isFinite(n)) return NaN;
	const unit = m[2] || "deg";
	if (unit === "deg") return n;
	if (unit === "rad") return n * 180 / Math.PI;
	if (unit === "grad") return n * .9;
	return n * 360;
}
function parseColor(value) {
	if (value === null || value === undefined) return null;
	const s = String(value).trim().toLowerCase();
	if (NAMED_COLORS[s]) return [...NAMED_COLORS[s]];
	let m = s.match(/^#([0-9a-f]{3,8})$/);
	if (m) {
		let h = m[1];
		if (h.length === 3 || h.length === 4) h = h.split("").map((c) => c + c).join("");
		if (h.length !== 6 && h.length !== 8) return null;
		const r = parseInt(h.slice(0, 2), 16);
		const g = parseInt(h.slice(2, 4), 16);
		const b = parseInt(h.slice(4, 6), 16);
		const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
		return [
			r,
			g,
			b,
			round(a, 3)
		];
	}
	m = s.match(/^rgba?\((.+)\)$/);
	if (m) {
		const parts = m[1].replace(/\s*\/\s*/, ",").split(/[\s,]+/).filter(Boolean);
		if (parts.length < 3) return null;
		const channels = parts.slice(0, 3).map((p) => p.endsWith("%") ? parseFloat(p) / 100 * 255 : parseFloat(p));
		let a = 1;
		if (parts[3] !== undefined) a = parts[3].endsWith("%") ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
		if (channels.some(Number.isNaN) || Number.isNaN(a)) return null;
		return [
			channels[0],
			channels[1],
			channels[2],
			a
		];
	}
	m = s.match(/^hsla?\((.+)\)$/);
	if (m) {
		const parts = m[1].replace(/\s*\/\s*/, ",").split(/[\s,]+/).filter(Boolean);
		if (parts.length < 3) return null;
		const h = parseAngleDeg(parts[0]);
		const sat = parseFloat(parts[1]);
		const light = parseFloat(parts[2]);
		let a = 1;
		if (parts[3] !== undefined) a = parts[3].endsWith("%") ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
		if ([
			h,
			sat,
			light,
			a
		].some(Number.isNaN)) return null;
		const [r, g, b] = hslToRgb(h, sat, light);
		return [
			r,
			g,
			b,
			round(a, 3)
		];
	}
	m = s.match(/^color\(srgb\s+(.+)\)$/);
	if (m) {
		const parts = m[1].replace(/\s*\/\s*/, " ").split(/\s+/).filter(Boolean);
		if (parts.length < 3) return null;
		const ch = parts.slice(0, 3).map((p) => p.endsWith("%") ? parseFloat(p) / 100 * 255 : parseFloat(p) * 255);
		let a = 1;
		if (parts[3] !== undefined) a = parts[3].endsWith("%") ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
		if (ch.some(Number.isNaN) || Number.isNaN(a)) return null;
		return [
			round(ch[0], 2),
			round(ch[1], 2),
			round(ch[2], 2),
			round(a, 3)
		];
	}
	return null;
}
/** Cor que aparece quando `color` (com transparência) é pintada sobre `background`. */
function compositeOver(color, background) {
	const a = Math.max(0, Math.min(1, color[3]));
	return [
		Math.round(color[0] * a + background[0] * (1 - a)),
		Math.round(color[1] * a + background[1] * (1 - a)),
		Math.round(color[2] * a + background[2] * (1 - a)),
		1
	];
}
function colorToHex(rgba) {
	if (!rgba) return null;
	const [r, g, b, a] = rgba;
	const hex = "#" + [
		r,
		g,
		b
	].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();
	return a < 1 ? `${hex} @${round(a, 2)}` : hex;
}
const WEIGHT_NAMES = {
	thin: 100,
	hairline: 100,
	extralight: 200,
	ultralight: 200,
	light: 300,
	regular: 400,
	normal: 400,
	book: 400,
	medium: 500,
	semibold: 600,
	demibold: 600,
	bold: 700,
	extrabold: 800,
	ultrabold: 800,
	black: 900,
	heavy: 900
};
function parseFontWeight(value) {
	if (value === null || value === undefined) return null;
	if (typeof value === "number") return value;
	const s = String(value).trim().toLowerCase().replace(/[\s_-]/g, "");
	if (/^\d+$/.test(s)) return parseInt(s, 10);
	return WEIGHT_NAMES[s] ?? null;
}
function primaryFontFamily(value) {
	if (!value) return null;
	return String(value).split(",")[0].trim().replace(/^["']|["']$/g, "");
}
function splitTopLevel(s) {
	const parts = [];
	let depth = 0;
	let cur = "";
	for (const ch of s) {
		if (ch === "(") depth++;
		if (ch === ")") depth--;
		if (ch === "," && depth === 0) {
			parts.push(cur);
			cur = "";
		} else cur += ch;
	}
	if (cur.trim()) parts.push(cur);
	return parts;
}
function parseShadows(value) {
	if (!value || String(value).trim() === "none") return [];
	const out = [];
	for (const part of splitTopLevel(String(value))) {
		let rest = part.trim();
		const inset = /\binset\b/.test(rest);
		rest = rest.replace(/\binset\b/, "").trim();
		const colorMatch = rest.match(/(rgba?\([^)]*\)|hsla?\([^)]*\)|color\([^)]*\)|#[0-9a-fA-F]{3,8}|\b[a-z]+\b)/);
		let color = [
			0,
			0,
			0,
			1
		];
		if (colorMatch) {
			const c = parseColor(colorMatch[1]);
			if (c) {
				color = c;
				rest = rest.replace(colorMatch[1], "").trim();
			}
		}
		const nums = rest.split(/\s+/).filter(Boolean).map((n) => parsePx(n) ?? 0);
		const [x = 0, y = 0, blur = 0, spread = 0] = nums;
		out.push({
			x,
			y,
			blur,
			spread,
			color,
			inset
		});
	}
	return out;
}
function normalizeText(s) {
	return String(s ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}
/**
* Forma de comparar textos só para ACHAR o elemento: ignora maiúsculas, tipo de aspas/apóstrofo/travessão e a
* pontuação final. A checagem de texto (propriedade "text") continua estrita e mostra essas diferenças.
*/
function normalizeForMatch(s) {
	return normalizeText(s).toLowerCase().replace(/[\u2018\u2019\u201b\u0060\u00b4]/g, "'").replace(/[\u201c\u201d\u201f]/g, "\"").replace(/[\u2013\u2014]/g, "-").replace(/\u2026/g, "...").replace(/[.:;!?]+$/, "").trim();
}
/** Texto sem números: contadores "(32)", "9+", datas e valores viram um marcador só. */
function withoutNumbers(s) {
	return normalizeForMatch(s).replace(/\(\s*[\d.,]+\+?\s*\)/g, "").replace(/(?:r\$|[$€£])?\s?\d[\d.,/:%-]*[kmb]?\+?/g, "#").replace(/\s+/g, " ").trim();
}
/**
* O texto da tela é a mesma cópia do Figma com alguma mudança (e não outro dado)?
* Aceita quando um é o começo do outro ("Last Update" → "Last Updated", texto cortado) ou quando são muito
* parecidos (75% ou mais). Nomes de exemplo parecidos ("Release Plan Archive" × "Release Plan 2026") não passam.
*/
function isSameCopy(screenText, figmaText) {
	const strip = (s) => normalizeForMatch(s).replace(/(\.\.\.|…)$/, "").trim();
	const a = strip(screenText);
	const b = strip(figmaText);
	if (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) return true;
	return textSimilarity(a, b) >= .75;
}
/**
* O texto `needle` aparece em `hay` como palavra ou frase inteira? ("on" não vale dentro de "Monolith", "all" não vale
* dentro de "Allocation"). Os dois já devem vir normalizados (minúsculas, espaços simples).
*/
function containsPhrase(hay, needle) {
	if (!needle) return false;
	let from = 0;
	for (;;) {
		const i = hay.indexOf(needle, from);
		if (i < 0) return false;
		const before = i === 0 ? "" : hay[i - 1];
		const after = hay[i + needle.length] ?? "";
		const isWord = (ch) => /[\p{L}\p{N}]/u.test(ch);
		const startOk = !before || !isWord(before) || !isWord(needle[0]);
		const endOk = !after || !isWord(after) || !isWord(needle[needle.length - 1]);
		if (startOk && endOk) return true;
		from = i + 1;
	}
}
/**
* Quantos textos do Figma aparecem dentro do texto de um elemento da tela.
* Textos só de números (contadores, datas, valores) são dado e não contam. Um texto que mudou só nos números
* ("12 tasks" × "3 tasks") conta como presente.
*/
function contentMatch(screenText, figmaTexts) {
	const shown = normalizeForMatch(screenText);
	const shownNoNum = withoutNumbers(screenText);
	let found = 0;
	let total = 0;
	for (const t of figmaTexts) {
		const want = normalizeForMatch(t);
		const wantNoNum = withoutNumbers(t);
		if (!want || !/[a-z\u00c0-\u024f]{2,}/i.test(wantNoNum)) continue;
		total += 1;
		if (containsPhrase(shown, want) || containsPhrase(shownNoNum, wantNoNum)) found += 1;
	}
	return {
		found,
		total
	};
}
/**
* Quantos textos do Figma têm um texto da tela no mesmo lugar dentro da caixa (posições relativas à caixa).
* Mesmo componente com dado de exemplo diferente: os textos mudam, os lugares não.
* Vale o lado do alinhamento (começo, fim ou centro) com folga de 8px e o centro da 1ª linha com folga de 6px.
* Com 2 textos ou mais, aceita um deslocamento igual para todos (até 24px): um padding errado empurra o conteúdo
* inteiro, e esse erro precisa aparecer na comparação, não esconder a caixa.
*/
function slotMatch(slots, screen, tolerance = {
	x: 8,
	y: 6,
	shift: 24
}) {
	const anchorX = (s, t) => s.align === "R" ? t.right - s.right : s.align === "C" ? (t.left + t.right) / 2 - (s.x + s.right) / 2 : t.left - s.x;
	// Cada texto da tela vale para um texto do Figma só (os pares mais próximos primeiro).
	const count = (dx, dy) => {
		const pairs = [];
		slots.forEach((s, si) => screen.forEach((t, ti) => {
			const ex = Math.abs(anchorX(s, t) - dx);
			const ey = Math.abs(t.cy - dy - s.cy);
			if (ex <= tolerance.x && ey <= tolerance.y) pairs.push({
				s: si,
				t: ti,
				d: ex + ey
			});
		}));
		pairs.sort((a, b) => a.d - b.d);
		const usedS = new Set();
		const usedT = new Set();
		for (const p of pairs) {
			if (usedS.has(p.s) || usedT.has(p.t)) continue;
			usedS.add(p.s);
			usedT.add(p.t);
		}
		return usedS.size;
	};
	let best = {
		found: count(0, 0),
		dx: 0,
		dy: 0
	};
	if (slots.length >= 2) {
		// Cada par (texto do Figma, texto da tela) sugere um deslocamento; fica o que encaixa mais textos.
		for (const s of slots) {
			for (const t of screen) {
				const dx = anchorX(s, t);
				const dy = t.cy - s.cy;
				if (Math.abs(dx) > tolerance.shift || Math.abs(dy) > tolerance.shift) continue;
				const found = count(dx, dy);
				if (found > best.found) best = {
					found,
					dx: Math.round(dx),
					dy: Math.round(dy)
				};
			}
		}
		// Com deslocamento, um texto só não prova nada.
		if (best.found < 2 && (best.dx || best.dy)) best = {
			found: count(0, 0),
			dx: 0,
			dy: 0
		};
	}
	return {
		found: best.found,
		total: slots.length,
		dx: best.dx,
		dy: best.dy
	};
}
/** Semelhança entre dois textos (0 a 1), pelo coeficiente de Dice dos pares de letras. */
function textSimilarity(a, b) {
	const x = normalizeForMatch(a);
	const y = normalizeForMatch(b);
	if (x === y) return 1;
	if (x.length < 2 || y.length < 2) return 0;
	const pairs = (s) => {
		const m = new Map();
		for (let i = 0; i < s.length - 1; i++) {
			const k = s.slice(i, i + 2);
			m.set(k, (m.get(k) ?? 0) + 1);
		}
		return m;
	};
	const px = pairs(x);
	const py = pairs(y);
	let common = 0;
	for (const [k, n] of px) common += Math.min(n, py.get(k) ?? 0);
	return 2 * common / (x.length - 1 + (y.length - 1));
}
function srgbToLab([r, g, b]) {
	const lin = (c) => {
		const n = c / 255;
		return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
	};
	const [R, G, B] = [
		lin(r),
		lin(g),
		lin(b)
	];
	const X = (R * .4124 + G * .3576 + B * .1805) / .95047;
	const Y = R * .2126 + G * .7152 + B * .0722;
	const Z = (R * .0193 + G * .1192 + B * .9505) / 1.08883;
	const f = (t) => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
	const [fx, fy, fz] = [
		f(X),
		f(Y),
		f(Z)
	];
	return [
		116 * fy - 16,
		500 * (fx - fy),
		200 * (fy - fz)
	];
}
function deltaE2000(c1, c2) {
	const [L1, a1, b1] = srgbToLab([
		c1[0],
		c1[1],
		c1[2]
	]);
	const [L2, a2, b2] = srgbToLab([
		c2[0],
		c2[1],
		c2[2]
	]);
	const rad = Math.PI / 180;
	const C1 = Math.hypot(a1, b1);
	const C2 = Math.hypot(a2, b2);
	const Cb = (C1 + C2) / 2;
	const G = .5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)));
	const a1p = a1 * (1 + G);
	const a2p = a2 * (1 + G);
	const C1p = Math.hypot(a1p, b1);
	const C2p = Math.hypot(a2p, b2);
	const hue = (b, a) => {
		if (a === 0 && b === 0) return 0;
		const v = Math.atan2(b, a) / rad;
		return v >= 0 ? v : v + 360;
	};
	const h1p = hue(b1, a1p);
	const h2p = hue(b2, a2p);
	const dLp = L2 - L1;
	const dCp = C2p - C1p;
	let dhp = 0;
	if (C1p * C2p !== 0) {
		dhp = h2p - h1p;
		if (dhp > 180) dhp -= 360;
		else if (dhp < -180) dhp += 360;
	}
	const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(dhp * rad / 2);
	const Lbp = (L1 + L2) / 2;
	const Cbp = (C1p + C2p) / 2;
	let hbp = h1p + h2p;
	if (C1p * C2p !== 0) {
		if (Math.abs(h1p - h2p) > 180) hbp = h1p + h2p < 360 ? (h1p + h2p + 360) / 2 : (h1p + h2p - 360) / 2;
		else hbp = (h1p + h2p) / 2;
	}
	const T = 1 - .17 * Math.cos((hbp - 30) * rad) + .24 * Math.cos(2 * hbp * rad) + .32 * Math.cos((3 * hbp + 6) * rad) - .2 * Math.cos((4 * hbp - 63) * rad);
	const dTheta = 30 * Math.exp(-(((hbp - 275) / 25) ** 2));
	const RC = 2 * Math.sqrt(Cbp ** 7 / (Cbp ** 7 + 25 ** 7));
	const SL = 1 + .015 * (Lbp - 50) ** 2 / Math.sqrt(20 + (Lbp - 50) ** 2);
	const SC = 1 + .045 * Cbp;
	const SH = 1 + .015 * Cbp * T;
	const RT = -Math.sin(2 * dTheta * rad) * RC;
	return Math.sqrt((dLp / SL) ** 2 + (dCp / SC) ** 2 + (dHp / SH) ** 2 + RT * (dCp / SC) * (dHp / SH));
}
function numResult(property, expected, actual, tol, unit = "px") {
	if (expected === null || !Number.isFinite(expected)) {
		return {
			property,
			expected: String(expected ?? "—"),
			actual: String(actual ?? "—"),
			status: "warn",
			note: "invalid expected value"
		};
	}
	if (actual === null || actual === undefined || Number.isNaN(actual)) {
		return {
			property,
			expected: `${round(expected)}${unit}`,
			actual: "—",
			status: "warn",
			note: "could not measure"
		};
	}
	const delta = round(actual - expected);
	return {
		property,
		expected: `${round(expected)}${unit}`,
		actual: `${round(actual)}${unit}`,
		delta: `${delta > 0 ? "+" : ""}${delta}${unit}`,
		status: Math.abs(delta) <= tol ? "pass" : "fail"
	};
}
/** Interseção sobre união de duas caixas (0 = nada em comum, 1 = idênticas). */
function rectIoU(a, b) {
	const x1 = Math.max(a.x, b.x);
	const y1 = Math.max(a.y, b.y);
	const x2 = Math.min(a.x + a.width, b.x + b.width);
	const y2 = Math.min(a.y + a.height, b.y + b.height);
	const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
	const union = a.width * a.height + b.width * b.height - inter;
	return union > 0 ? inter / union : 0;
}
/** Espaço vazio entre duas caixas, em px (0 quando elas se encostam ou se sobrepõem). */
function boxGap(a, b) {
	const gx = Math.max(0, b.x - (a.x + a.width), a.x - (b.x + b.width));
	const gy = Math.max(0, b.y - (a.y + a.height), a.y - (b.y + b.height));
	return Math.hypot(gx, gy);
}
/** Distância entre os centros de duas caixas, em px. */
function centerDistance(a, b) {
	return Math.hypot(a.x + a.width / 2 - (b.x + b.width / 2), a.y + a.height / 2 - (b.y + b.height / 2));
}
/**
* Quanto a tela está deslocada em relação ao Figma (ex.: o Figma inclui o menu do host e a tela local não).
* Usa a mediana dos pares de textos que aparecem num só lugar; com menos de 3 pares, assume zero.
*/
function estimateOffset(pairs) {
	if (pairs.length < 3) return {
		dx: 0,
		dy: 0
	};
	const median = (values) => {
		const v = [...values].sort((a, b) => a - b);
		const mid = Math.floor(v.length / 2);
		return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
	};
	// Canto superior esquerdo: um parágrafo da tela costuma ser mais largo que a caixa de texto do Figma.
	return {
		dx: Math.round(median(pairs.map((p) => p.screen.x - p.figma.x))),
		dy: Math.round(median(pairs.map((p) => p.screen.y - p.figma.y)))
	};
}
/** Índice da caixa que melhor cobre o alvo, ou -1 se nenhuma passa do mínimo de sobreposição. */
function pickBestRect(candidates, target, minIoU = .6, maxCornerShift = 24, bonus = []) {
	let best = -1;
	let bestScore = -Infinity;
	candidates.forEach((c, i) => {
		// O canto superior esquerdo precisa bater: evita casar com um contêiner que só engloba a caixa.
		if (Math.abs(c.x - target.x) > maxCornerShift || Math.abs(c.y - target.y) > maxCornerShift) return;
		const iou = rectIoU(c, target);
		if (iou < minIoU) return;
		const score = iou + (bonus[i] ?? 0);
		if (score > bestScore + 1e-9) {
			best = i;
			bestScore = score;
		}
	});
	return best;
}
/** Cor do que está atrás de bordas e textos: o fundo do próprio elemento sobre o fundo de trás. */
function surfaceBehind(measured) {
	const behind = parseColor(measured.effectiveBackground);
	const own = parseColor(measured.style?.backgroundColor);
	if (!behind) return null;
	const c = own && own[3] > 0 ? compositeOver(own, behind) : behind;
	return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}
/** Como colorResult, mas quando há transparência compara a cor que de fato aparece sobre o fundo de trás. */
function seenColorResult(property, exp, actualRaw, tol, behindRaw) {
	const r = colorResult(property, exp, actualRaw, tol);
	if (r.status !== "fail" || !behindRaw) return r;
	const own = parseColor(actualRaw);
	const want = parseColor(exp);
	const behind = parseColor(behindRaw);
	if (!own || !want || !behind || own[3] >= 1 && want[3] >= 1) return r;
	const dE = deltaE2000(compositeOver(want, behind), compositeOver(own, behind));
	return {
		...r,
		delta: `ΔE ${round(dE, 1)}`,
		status: dE <= tol.color ? "pass" : "fail",
		note: "compared as seen over the background behind it"
	};
}
function colorResult(property, expectedRaw, actualRaw, tol) {
	const e = parseColor(expectedRaw);
	const a = parseColor(actualRaw);
	if (!e) return {
		property,
		expected: String(expectedRaw),
		actual: String(actualRaw ?? "—"),
		status: "warn",
		note: "invalid expected color in spec"
	};
	if (!a) return {
		property,
		expected: colorToHex(e) ?? String(expectedRaw),
		actual: String(actualRaw ?? "—"),
		status: "warn",
		note: "unrecognized screen color"
	};
	if (e[3] === 0 && a[3] === 0) {
		return {
			property,
			expected: colorToHex(e) ?? "transparent",
			actual: colorToHex(a) ?? "transparent",
			status: "pass"
		};
	}
	const dE = deltaE2000(e, a);
	const dA = Math.abs(e[3] - a[3]);
	return {
		property,
		expected: colorToHex(e) ?? String(expectedRaw),
		actual: colorToHex(a) ?? String(actualRaw),
		delta: `ΔE ${round(dE, 1)}${dA > 0 ? ` · α ${round(a[3] - e[3], 2)}` : ""}`,
		status: dE <= tol.color && dA <= tol.alpha ? "pass" : "fail"
	};
}
function boxValues(v) {
	if (typeof v === "number" || typeof v === "string") return [
		v,
		v,
		v,
		v
	];
	if (Array.isArray(v)) {
		if (v.length === 1) return [
			v[0],
			v[0],
			v[0],
			v[0]
		];
		if (v.length === 2) return [
			v[0],
			v[1],
			v[0],
			v[1]
		];
		if (v.length === 3) return [
			v[0],
			v[1],
			v[2],
			v[1]
		];
		return v.slice(0, 4);
	}
	if (v && typeof v === "object") {
		const o = v;
		return [
			o.top,
			o.right,
			o.bottom,
			o.left
		];
	}
	return null;
}
const SIDES = [
	"Top",
	"Right",
	"Bottom",
	"Left"
];
const CORNERS = [
	"TopLeft",
	"TopRight",
	"BottomRight",
	"BottomLeft"
];
function compareRegion(expect, measured, tolerances = {}) {
	const tol = {
		...DEFAULT_TOLERANCES,
		...tolerances
	};
	const results = [];
	if (!measured || !measured.found) {
		return [{
			property: "element",
			expected: "present",
			actual: "not found",
			status: "fail"
		}];
	}
	const st = measured.style || {};
	const measuredFontSize = parsePx(st.fontSize);
	const expectedFontSize = parsePx(expect.fontSize) ?? measuredFontSize;
	for (const [key, exp] of Object.entries(expect)) {
		if (exp === null || exp === undefined) continue;
		switch (key) {
			case "width":
			case "height":
				results.push(numResult(key, parsePx(exp), measured.rect?.[key], tol.size));
				break;
			case "x":
			case "y": {
				const relKey = key === "x" ? "relX" : "relY";
				results.push(numResult(key, parsePx(exp), measured.rect?.[relKey], tol.position));
				break;
			}
			case "minWidth":
			case "maxWidth":
			case "minHeight":
			case "maxHeight": {
				const raw = st[key];
				if (raw === "none" || raw === "auto" && key.startsWith("max")) {
					results.push({
						property: key,
						expected: `${exp}px`,
						actual: "none",
						status: "fail",
						note: "not set on screen"
					});
					break;
				}
				const actual = raw === "auto" ? 0 : parsePx(raw);
				const r = numResult(key, parsePx(exp), actual, tol.size);
				if (raw === "auto") r.note = "not set on screen (auto)";
				results.push(r);
				break;
			}
			case "padding":
			case "margin": {
				const vals = boxValues(exp);
				if (!vals) break;
				vals.forEach((v, i) => {
					if (v === null || v === undefined) return;
					const prop = `${key}${SIDES[i]}`;
					results.push(numResult(prop, parsePx(v), parsePx(st[prop]), tol.spacing));
				});
				break;
			}
			case "paddingTop":
			case "paddingRight":
			case "paddingBottom":
			case "paddingLeft":
			case "marginTop":
			case "marginRight":
			case "marginBottom":
			case "marginLeft":
				results.push(numResult(key, parsePx(exp), parsePx(st[key]), tol.spacing));
				break;
			case "gap": {
				const gapObj = typeof exp === "object" && exp !== null ? exp : null;
				const row = gapObj ? gapObj.row : exp;
				const col = gapObj ? gapObj.column : exp;
				const layout = st.display || "";
				const dir = st.flexDirection || "row";
				const isFlex = layout.includes("flex");
				if (row !== undefined && (!isFlex || dir.startsWith("column") || Boolean(gapObj))) {
					results.push(numResult("rowGap", parsePx(row), parsePx(st.rowGap) ?? 0, tol.spacing));
				}
				if (col !== undefined && (!isFlex || dir.startsWith("row") || Boolean(gapObj))) {
					results.push(numResult("columnGap", parsePx(col), parsePx(st.columnGap) ?? 0, tol.spacing));
				}
				break;
			}
			case "borderColor": {
				if (typeof exp === "object" && exp !== null) {
					const vals = boxValues(exp);
					if (vals) {
						vals.forEach((v, i) => {
							if (!v) return;
							const prop = `border${SIDES[i]}Color`;
							results.push(seenColorResult(prop, v, st[prop], tol, surfaceBehind(measured)));
						});
					}
					break;
				}
				const activeSides = SIDES.filter((side) => (parsePx(st[`border${side}Width`]) ?? 0) > 0);
				const sidesToCheck = activeSides.length ? activeSides : ["Top"];
				const primaryProp = `border${sidesToCheck[0]}Color`;
				const primary = seenColorResult("borderColor", exp, st[primaryProp], tol, surfaceBehind(measured));
				if (primary.status === "pass" && sidesToCheck.length > 1) {
					for (const side of sidesToCheck.slice(1)) {
						const sideRes = seenColorResult(`border${side}Color`, exp, st[`border${side}Color`], tol, surfaceBehind(measured));
						if (sideRes.status === "fail") {
							results.push({
								...sideRes,
								property: "borderColor",
								note: `${side.toLowerCase()} border color mismatch`
							});
							break;
						}
					}
					if (!results.some((r) => r.property === "borderColor")) results.push(primary);
				} else {
					results.push(primary);
				}
				break;
			}
			case "borderTopColor":
			case "borderRightColor":
			case "borderBottomColor":
			case "borderLeftColor":
				results.push(seenColorResult(key, exp, st[key], tol, surfaceBehind(measured)));
				break;
			case "backgroundColor": {
				const r = colorResult(key, exp, st[key], tol);
				const own = parseColor(st[key]);
				if (r.status === "fail" && own && own[3] === 0 && measured.effectiveBackground) {
					// Fundo transparente: o que aparece é a cor de trás (do elemento pai). Compara essa cor.
					const eff = seenColorResult(key, exp, measured.effectiveBackground, tol, measured.effectiveBackground);
					results.push({
						...eff,
						note: "transparent; color shown comes from the element behind it"
					});
				} else {
					results.push(seenColorResult(key, exp, st[key], tol, measured.effectiveBackground ?? null));
				}
				break;
			}
			case "color":
				results.push(seenColorResult(key, exp, st[key], tol, surfaceBehind(measured)));
				break;
			case "outlineColor":
			case "fill":
			case "stroke":
				results.push(colorResult(key, exp, st[key], tol));
				break;
			case "borderWidth": {
				const vals = boxValues(exp);
				if (!vals) break;
				vals.forEach((v, i) => {
					if (v === null || v === undefined) return;
					const prop = `border${SIDES[i]}Width`;
					const want = parsePx(v);
					const r = numResult(prop, want, parsePx(st[prop]), tol.borderWidth);
					// O navegador desenha borda em pixels inteiros do dispositivo: 1,2px do Figma vira 1px em qualquer código.
					const dpr = measured.dpr || 1;
					const drawable = want && want > 0 ? Math.max(1, Math.floor(want * dpr + .01)) / dpr : want;
					if (r.status === "fail" && drawable !== null && drawable !== want && Math.abs((parsePx(st[prop]) ?? -1) - drawable) <= tol.borderWidth) {
						r.status = "pass";
						r.note = `${round(want ?? 0)}px is drawn as ${round(drawable)}px (browsers draw borders in whole pixels)`;
					}
					results.push(r);
				});
				break;
			}
			case "contentCenterTop":
			case "contentCenterBottom": break;
			case "contentInsetRight":
			case "contentInsetBottom": {
				// Medido na tela, do fim do último conteúdo até a borda (só onde o Figma define onde o conteúdo termina).
				const bottom = key === "contentInsetBottom";
				const expPx = parsePx(exp);
				let actual = measured.contentInset ? bottom ? measured.contentInset.bottom : measured.contentInset.right : null;
				// Embaixo, compara pelo centro da última linha: a entrelinha diferente já é cobrada em lineHeight.
				const centerExp = bottom && typeof expect.contentCenterBottom === "number" ? expect.contentCenterBottom : null;
				const centerAct = measured.contentInset?.centerBottom;
				if (expPx !== null && centerExp !== null && typeof centerAct === "number") actual = expPx + (centerAct - centerExp);
				if (actual === null || actual === undefined) break;
				const r = numResult(bottom ? "paddingBottom" : "paddingRight", expPx, actual, Math.max(tol.spacing, SPACING_TEXT_FLOOR));
				r.note = "measured on screen: last content to box edge";
				// Diferença muito grande no fim da caixa é conteúdo faltando ou outro estado, não padding: vira aviso.
				if (r.status === "fail" && expPx !== null && Math.abs(actual - expPx) > 40) {
					r.status = "warn";
					r.note = "content ends far from Figma (missing content or another state)";
				}
				results.push(r);
				break;
			}
			case "contentInsetTop":
			case "contentInsetLeft": {
				// Medido na tela, da borda da caixa até o primeiro conteúdo: não depende de como o CSS montou o espaço.
				const side = key === "contentInsetTop" ? "top" : "left";
				const expPx = parsePx(exp);
				let actual = measured.contentInset ? measured.contentInset[side] : null;
				// Em cima, compara pelo centro da primeira linha: a entrelinha diferente já é cobrada em lineHeight.
				const centerExp = typeof expect.contentCenterTop === "number" ? expect.contentCenterTop : null;
				const centerAct = measured.contentInset?.centerTop;
				if (side === "top" && expPx !== null && centerExp !== null && typeof centerAct === "number") actual = expPx + (centerAct - centerExp);
				if (actual === null || actual === undefined) break;
				const r = numResult(key === "contentInsetTop" ? "paddingTop" : "paddingLeft", expPx, actual, Math.max(tol.spacing, SPACING_TEXT_FLOOR));
				r.note = "measured on screen: box edge to first content";
				results.push(r);
				break;
			}
			case "borderRadius": {
				const vals = boxValues(exp);
				if (!vals) break;
				vals.forEach((v, i) => {
					if (v === null || v === undefined) return;
					const prop = `border${CORNERS[i]}Radius`;
					// getComputedStyle devolve "50%" quando o raio é em porcentagem: converte pelo menor lado.
					const raw = String(st[prop] ?? "");
					const side = measured.rect ? Math.min(measured.rect.width, measured.rect.height) : null;
					const actualPx = raw.trim().endsWith("%") && side ? parseFloat(raw) / 100 * side : parsePx(raw);
					const r = numResult(prop, parsePx(v), actualPx, tol.radius);
					// Raio a partir de metade do menor lado já arredonda tudo: 512px e 9999px desenham a mesma pílula.
					const half = measured.rect ? Math.min(measured.rect.width, measured.rect.height) / 2 : null;
					const want = parsePx(v);
					const got = actualPx;
					if (r.status === "fail" && half && want !== null && got !== null && want >= half - .5 && got >= half - .5) {
						r.status = "pass";
						r.note = "both fully rounded (radius at least half the height)";
					}
					results.push(r);
				});
				break;
			}
			case "fontFamily": {
				const actual = primaryFontFamily(st.fontFamily);
				const ok = Boolean(actual && actual.toLowerCase() === String(exp).toLowerCase());
				const r = {
					property: key,
					expected: String(exp),
					actual: actual ?? "—",
					status: ok ? "pass" : "fail"
				};
				if (ok && measured.fontLoaded === false) {
					r.status = "warn";
					r.note = "font declared but not loaded (rendering fallback)";
				}
				results.push(r);
				break;
			}
			case "fontSize":
				results.push(numResult(key, parsePx(exp), measuredFontSize, tol.fontSize));
				break;
			case "fontWeight": {
				const e = parseFontWeight(exp);
				const a = parseFontWeight(st.fontWeight);
				results.push({
					property: key,
					expected: String(e ?? exp),
					actual: String(a ?? "—"),
					status: e === a ? "pass" : "fail"
				});
				break;
			}
			case "lineHeight": {
				let actual = parsePx(st.lineHeight, measuredFontSize);
				let note;
				if (st.lineHeight === "normal" && measuredFontSize) {
					actual = measuredFontSize * 1.2;
					note = "line-height \"normal\" (~1.2 * fontSize)";
				}
				const expPx = typeof exp === "string" ? parsePx(exp, expectedFontSize) : exp;
				const r = numResult(key, expPx, actual, tol.lineHeight);
				if (note) r.note = note;
				results.push(r);
				break;
			}
			case "letterSpacing": {
				const expPx = typeof exp === "string" ? parsePx(exp, expectedFontSize) : exp;
				const actual = st.letterSpacing === "normal" ? 0 : parsePx(st.letterSpacing, measuredFontSize);
				results.push(numResult(key, expPx, actual, tol.letterSpacing));
				break;
			}
			case "textAlign":
			case "textTransform":
			case "textDecorationLine":
			case "fontStyle":
			case "display":
			case "flexDirection":
			case "flexWrap":
			case "justifyContent":
			case "alignItems":
			case "alignSelf":
			case "whiteSpace":
			case "overflow":
			case "textOverflow":
			case "cursor":
			case "boxSizing":
			case "objectFit": {
				const a = String(st[key] ?? "");
				const e = String(exp);
				const norm = (s) => s.replace(/^start$/, "left").replace(/^flex-start$/, "start").replace(/^flex-end$/, "end");
				results.push({
					property: key,
					expected: e,
					actual: a || "—",
					status: norm(a) === norm(e) ? "pass" : "fail"
				});
				break;
			}
			case "opacity": {
				const expOpacity = typeof exp === "string" && exp.trim().endsWith("%") ? parseFloat(exp) / 100 : parsePx(exp);
				results.push(numResult(key, expOpacity, parseFloat(st.opacity), tol.opacity, ""));
				break;
			}
			case "boxShadow": {
				const e = parseShadows(exp);
				const a = parseShadows(st.boxShadow);
				const fmt = (list) => list.length ? list.map((s) => `${s.inset ? "inset " : ""}${s.x} ${s.y} ${s.blur} ${s.spread} ${colorToHex(s.color)}`).join(", ") : "none";
				let ok = e.length === a.length;
				if (ok) {
					ok = e.every((s, i) => {
						const t = a[i];
						return s.inset === t.inset && [
							"x",
							"y",
							"blur",
							"spread"
						].every((k) => Math.abs((s[k] ?? 0) - (t[k] ?? 0)) <= tol.shadow) && deltaE2000(s.color, t.color) <= tol.color && Math.abs(s.color[3] - t.color[3]) <= tol.alpha * 2;
					});
				}
				results.push({
					property: key,
					expected: fmt(e),
					actual: fmt(a),
					status: ok ? "pass" : "fail"
				});
				break;
			}
			case "text": {
				const e = normalizeText(exp);
				const a = normalizeText(measured.text);
				let status = e === a ? "pass" : "fail";
				let note;
				const transform = String(st.textTransform || "none");
				const shownAs = (t) => transform === "uppercase" ? t.toUpperCase() : transform === "lowercase" ? t.toLowerCase() : t;
				// innerText já vem com o text-transform aplicado: se a spec pede a mesma transformação, é igual.
				if (status === "fail" && transform !== "none" && String(expect.textTransform || "none") === transform && shownAs(e) === a) {
					status = "pass";
					note = `same text, shown with text-transform: ${transform}`;
				} else if (status === "fail" && e.toLowerCase() === a.toLowerCase()) note = "differs only in letter case";
				else if (status === "fail" && normalizeForMatch(e) === normalizeForMatch(a)) note = "differs only in punctuation (quotes, dashes or final period)";
				// Só os números mudam (contadores, datas, valores): é dado de exemplo, não diferença de design.
				if (status === "fail" && withoutNumbers(e) === withoutNumbers(a) && /\d/.test(e + a)) {
					status = "warn";
					note = "only numbers differ (sample data)";
				}
				if (status === "fail" && measured.truncated && e.startsWith(a.replace(/…$/, ""))) {
					status = "warn";
					note = "text truncated on screen";
				}
				const r = {
					property: key,
					expected: e,
					actual: a || "—",
					status
				};
				if (note) r.note = note;
				results.push(r);
				break;
			}
			case "placeholder":
			case "value": {
				const e = normalizeText(exp);
				const a = normalizeText(measured[key]);
				results.push({
					property: key,
					expected: e,
					actual: a || "—",
					status: e === a ? "pass" : "fail"
				});
				break;
			}
			case "count":
				results.push({
					property: key,
					expected: String(exp),
					actual: String(measured.count ?? 0),
					status: measured.count === exp ? "pass" : "fail"
				});
				break;
			case "visible": {
				const vis = measured.visible !== false;
				results.push({
					property: key,
					expected: String(exp),
					actual: String(vis),
					status: vis === exp ? "pass" : "fail"
				});
				break;
			}
			default: {
				const a = st[key];
				results.push({
					property: key,
					expected: String(exp),
					actual: a === undefined ? "— (not collected)" : String(a),
					status: a === undefined ? "warn" : String(a) === String(exp) ? "pass" : "fail"
				});
			}
		}
	}
	return results;
}
function summarize(regions) {
	const all = regions.flatMap((r) => r.results);
	const pass = all.filter((r) => r.status === "pass").length;
	const fail = all.filter((r) => r.status === "fail").length;
	const warn = all.filter((r) => r.status === "warn").length;
	const failCss = all.filter((r) => r.status === "fail" && (r.visibility ?? classifyVisibility(r)) === "css").length;
	return {
		regions: regions.length,
		checks: all.length,
		pass,
		fail,
		warn,
		score: computeMatchScore(pass, fail, warn),
		failVisible: fail - failCss,
		failCss,
		scoreVisible: computeMatchScore(pass + failCss, fail - failCss, warn)
	};
}
const contains = (outer, inner, slack = 1) => inner.x >= outer.x - slack && inner.y >= outer.y - slack && inner.x + inner.width <= outer.x + outer.width + slack && inner.y + inner.height <= outer.y + outer.height + slack;
const overlapLen = (a1, a2, b1, b2) => Math.min(a2, b2) - Math.max(a1, b1);
/** Alguma caixa (que não seja de A ou B) ocupa o corredor entre os dois? */
function corridorBlocked(corridor, leaves, a, b) {
	if (corridor.width <= 0 || corridor.height <= 0) return false;
	return leaves.some((l) => {
		if (contains(a, l) || contains(b, l) || contains(l, a) || contains(l, b)) return false;
		return overlapLen(l.x, l.x + l.width, corridor.x, corridor.x + corridor.width) > .5 && overlapLen(l.y, l.y + l.height, corridor.y, corridor.y + corridor.height) > .5;
	});
}
/**
* Pares de vizinhos para conferir o espaço entre eles (o "gap" visual), sem olhar o CSS:
* B logo abaixo de A (ou logo à direita), sem nada entre os dois nem no Figma nem na tela.
* Pares com algo no meio (dados, outro elemento) ficam de fora: o espaço ali depende do conteúdo.
*/
function findSpacingPairs(items, figLeaves, screenLeaves, maxGap = 120, groups = []) {
	const pairs = [];
	// Em que blocos cada item está (e qual bloco é ele mesmo), calculado uma vez: comparar dois itens fica barato
	// mesmo com centenas de caixas. A e B estão nos mesmos blocos se todo bloco que contém um contém o outro
	// (o bloco que é o próprio A ou B não conta).
	const isSelf = (g, x) => Math.abs(g.x - x.x) < .5 && Math.abs(g.y - x.y) < .5 && Math.abs(g.width - x.width) < .5 && Math.abs(g.height - x.height) < .5;
	const membership = new Map();
	for (const it of items) {
		const inside = new Set();
		const self = new Set();
		groups.forEach((g, i) => {
			if (isSelf(g, it.fig)) self.add(i);
			else if (contains(g, it.fig)) inside.add(i);
		});
		membership.set(it, {
			inside,
			self
		});
	}
	const sameGroups = (A, B) => {
		const a = membership.get(A);
		const b = membership.get(B);
		for (const g of a.inside) if (!b.self.has(g) && !b.inside.has(g)) return false;
		for (const g of b.inside) if (!a.self.has(g) && !a.inside.has(g)) return false;
		return true;
	};
	for (const B of items) {
		for (const axis of ["vertical", "horizontal"]) {
			if (B.fixedGap && !B.fixedGap[axis]) continue;
			let best = null;
			for (const A of items) {
				if (A === B || contains(A.fig, B.fig) || contains(B.fig, A.fig) || !sameGroups(A, B)) continue;
				if (axis === "horizontal" && (!A.rightIsReal || !B.leftIsReal)) continue;
				const ov = axis === "vertical" ? overlapLen(A.fig.x, A.fig.x + A.fig.width, B.fig.x, B.fig.x + B.fig.width) : overlapLen(A.fig.y, A.fig.y + A.fig.height, B.fig.y, B.fig.y + B.fig.height);
				if (ov <= .5) continue;
				const gap = axis === "vertical" ? B.fig.y - (A.fig.y + A.fig.height) : B.fig.x - (A.fig.x + A.fig.width);
				if (gap < -.5 || gap > maxGap) continue;
				if (!best || gap < best.gap) best = {
					A,
					gap
				};
			}
			if (!best) continue;
			const A = best.A;
			const vertical = axis === "vertical";
			// Na tela, os dois precisam continuar lado a lado no mesmo eixo.
			const ovS = vertical ? overlapLen(A.screen.x, A.screen.x + A.screen.width, B.screen.x, B.screen.x + B.screen.width) : overlapLen(A.screen.y, A.screen.y + A.screen.height, B.screen.y, B.screen.y + B.screen.height);
			if (ovS <= .5) continue;
			const screenGap = vertical ? B.screen.y - (A.screen.y + A.screen.height) : B.screen.x - (A.screen.x + A.screen.width);
			// Na tela a ordem mudou (B ficou antes de A): não são vizinhos, o espaço entre eles não significa nada.
			if (screenGap < -2) continue;
			const corridor = (a, b, g) => vertical ? {
				x: Math.max(a.x, b.x),
				y: a.y + a.height,
				width: overlapLen(a.x, a.x + a.width, b.x, b.x + b.width),
				height: g
			} : {
				x: a.x + a.width,
				y: Math.max(a.y, b.y),
				width: g,
				height: overlapLen(a.y, a.y + a.height, b.y, b.y + b.height)
			};
			if (corridorBlocked(corridor(A.fig, B.fig, best.gap), figLeaves, A.fig, B.fig)) continue;
			if (screenGap > 0 && corridorBlocked(corridor(A.screen, B.screen, screenGap), screenLeaves, A.screen, B.screen)) continue;
			pairs.push({
				a: A.id,
				b: B.id,
				axis,
				figGap: best.gap,
				screenGap
			});
		}
	}
	return pairs;
}
/** Resultado de um par de vizinhos: espaço no Figma × espaço na tela. */
function spacingResult(pair, fromName, tol) {
	const r = numResult(pair.axis === "vertical" ? "spaceAbove" : "spaceLeft", pair.figGap, pair.screenGap, Math.max(tol.spacing, SPACING_TEXT_FLOOR));
	r.note = `space from "${fromName}"`;
	return r;
}
/**
* Pareia o conteúdo da tela com o do Figma, um para um (sentido tela → Figma). Cada folha da tela traz deslocamentos
* candidatos (tela → Figma) vindos dos textos e caixas casados perto dela; vale o primeiro que a põe sobre uma folha
* do Figma do mesmo tipo (texto com texto, ícone/imagem com ícone/imagem) que ainda não tem par. Folhas do Figma já
* casadas pelo conteúdo vêm como `taken`. É por posição: dado de exemplo diferente no mesmo lugar tem par.
* Devolve, para cada folha da tela, o índice da folha do Figma que virou par (ou -1).
*/
function pairLeaves(screen, figma, pad = 16) {
	const used = figma.map((f) => Boolean(f.taken));
	return screen.map((s) => {
		for (const o of s.offsets) {
			const x = s.box.x + o.dx;
			const y = s.box.y + o.dy;
			let best = -1;
			let bestD = Infinity;
			figma.forEach((f, i) => {
				if (used[i] || f.text !== s.text) return;
				const b = f.box;
				// Na horizontal basta encostar (texto de exemplo mais curto ou mais longo); na vertical, o centro da linha
				// precisa bater (uma caixa de texto larga logo abaixo não serve de par).
				const dcy = Math.abs(b.y + b.height / 2 - (y + s.box.height / 2));
				if (!(x < b.x + b.width + pad && x + s.box.width > b.x - pad) || dcy > pad) return;
				const d = Math.abs(b.x - x) + dcy;
				if (d < bestD) {
					best = i;
					bestD = d;
				}
			});
			if (best >= 0) {
				used[best] = true;
				return best;
			}
		}
		return -1;
	});
}
/**
* A folha sem par é só mais uma linha de dado? Mesma estrutura (`sig`) e mesma coluna (x) de uma folha que tem par,
* em outra altura: é a tabela/lista com mais itens que o exemplo do Figma, não um elemento a mais.
* Na mesma linha (lado a lado) não vale: um filtro ou botão a mais ao lado dos outros é erro de layout.
*/
function isRepeatedRow(leaf, withPair, tol = 4) {
	return withPair.some((p) => p.sig === leaf.sig && Math.abs(p.box.x - leaf.box.x) <= tol && Math.abs(p.box.y - leaf.box.y) > tol);
}
/**
* Ordena como se lê: em linhas de cima para baixo e, em cada linha, da esquerda para a direita. A linha começa no
* item mais alto e junta os que estão até `tol` px abaixo dele, então a ordem não depende de comparar pares soltos
* (0, 3 e 6px dão sempre a mesma ordem). Itens sem posição ficam no fim, na ordem em que vieram.
*/
function orderByLines(items, pos, tol = 4) {
	const placed = items.map((item, i) => ({
		item,
		i,
		p: pos(item) ?? null
	}));
	const known = placed.filter((e) => e.p).sort((a, b) => a.p.y - b.p.y || a.i - b.i);
	const line = new Map();
	let current = -1;
	let top = -Infinity;
	for (const e of known) {
		if (e.p.y - top > tol) {
			current += 1;
			top = e.p.y;
		}
		line.set(e, current);
	}
	known.sort((a, b) => line.get(a) - line.get(b) || a.p.x - b.p.x || a.i - b.i);
	return [...known, ...placed.filter((e) => !e.p)].map((e) => e.item);
}


function getDomDepth(el) {
	let depth = 0;
	let cur = el;
	while (cur) {
		depth++;
		cur = cur.parentElement;
	}
	return depth;
}
/** Caixa do elemento em coordenadas da página, relativa à raiz (mesmo sistema do figmaRect). */
function pageRect(el, rootRect) {
	const r = el.getBoundingClientRect();
	return {
		x: r.x + scrollX - rootRect.x,
		y: r.y + scrollY - rootRect.y,
		width: r.width,
		height: r.height
	};
}
const classOf = (el) => el.getAttribute("class") ?? "";
/** Cor de fundo efetiva atrás do elemento (composita camadas semitransparentes até atingir opacidade ou branco). */
function effectiveBackground(el) {
	const layers = [];
	let cur = el.parentElement;
	let base = [
		255,
		255,
		255,
		1
	];
	while (cur) {
		const parsed = parseColor(getComputedStyle(cur).backgroundColor);
		if (parsed && parsed[3] > 0) {
			if (parsed[3] >= .999) {
				base = [
					parsed[0],
					parsed[1],
					parsed[2],
					1
				];
				break;
			}
			layers.push(parsed);
		}
		cur = cur.parentElement;
	}
	let acc = base;
	for (let i = layers.length - 1; i >= 0; i--) {
		acc = compositeOver(layers[i], acc);
	}
	return `rgb(${acc[0]}, ${acc[1]}, ${acc[2]})`;
}
/** Distância máxima (px) entre o lugar esperado e o texto achado, nas regras automáticas. */
const MAX_TEXT_DISTANCE = 200;
function shift(rect, offset) {
	return {
		...rect,
		x: rect.x + offset.dx,
		y: rect.y + offset.dy
	};
}
function isVisible(el) {
	const tag = el.tagName.toLowerCase();
	if (tag === "script" || tag === "style" || tag === "head" || tag === "html" || tag === "body") return false;
	const r = el.getBoundingClientRect();
	const cs = getComputedStyle(el);
	return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden";
}
/** Texto que a pessoa vê no elemento: campos mostram o valor ou, vazios, o placeholder. */
function elementText(el) {
	if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return el.value || el.placeholder || "";
	return el.innerText ?? el.textContent ?? "";
}
/** Região da spec automática: casa pelo texto exato + posição do Figma. */
function isAutoTextRegion(region) {
	return Boolean(region.hasText && region.textMatch === "exact" && region.selector === "*");
}
/** Índice dos textos visíveis da tela, só os elementos mais internos de cada texto (um por lugar). */
function buildTextIndex(rootRect) {
	const entries = [];
	for (const el of Array.from(document.querySelectorAll("body *"))) {
		if (!isVisible(el)) continue;
		const text = normalizeForMatch(elementText(el));
		if (!text || text.length > 400) continue;
		entries.push({
			el,
			text,
			box: pageRect(el, rootRect)
		});
	}
	const byEl = new Map(entries.map((e) => [e.el, e]));
	return entries.filter((e) => !Array.from(e.el.querySelectorAll("*")).some((child) => byEl.get(child)?.text === e.text));
}
/** Elementos visíveis com o texto da região (specs escritas à mão); no modo "deepest", só os mais internos. */
function textCandidates(region, list) {
	const needle = normalizeText(region.hasText).toLowerCase();
	const matches = list.filter((el) => {
		const txt = normalizeText(elementText(el)).toLowerCase();
		return region.textMatch === "exact" ? txt === needle : txt.includes(needle);
	});
	const useDeepest = region.matchMode === "deepest" || region.selector === "*" && Boolean(region.hasText);
	if (!useDeepest) return matches;
	const visible = matches.filter(isVisible);
	return visible.filter((el) => !visible.some((other) => other !== el && el.contains(other)));
}
/** Deslocamento da tela em relação ao Figma, a partir dos textos que aparecem num só lugar. */
function estimateLayoutOffset(spec, index) {
	const pairs = [];
	for (const region of spec.regions || []) {
		if (!isAutoTextRegion(region) || !region.figmaRect) continue;
		const needle = normalizeForMatch(region.hasText);
		const hits = index.filter((e) => e.text === needle);
		if (hits.length === 1) pairs.push({
			figma: region.figmaRect,
			screen: hits[0].box
		});
	}
	return estimateOffset(pairs);
}
/** Distância (px) até onde ainda vale "o mesmo lugar" para aceitar um texto parecido. */
const SAME_PLACE_GAP = 16;
/** Escolha do elemento para uma região da spec automática. */
function pickAutoText(region, target, index) {
	const needle = normalizeForMatch(region.hasText);
	const exact = index.filter((e) => e.text === needle);
	if (!target) return {
		el: exact[0]?.el ?? null,
		elsewhere: false
	};
	const byPlace = (a, b) => Math.round(boxGap(a.box, target) / 24) - Math.round(boxGap(b.box, target) / 24) || centerDistance(a.box, target) - centerDistance(b.box, target);
	exact.sort(byPlace);
	if (exact.length && boxGap(exact[0].box, target) <= MAX_TEXT_DISTANCE) return {
		el: exact[0].el,
		elsewhere: false
	};
	// Sem o texto exato por perto: um texto parecido no mesmo lugar é o mesmo elemento com a cópia diferente.
	let best = null;
	let bestScore = -1;
	// Palavras curtas parecidas ("Male" × "Female") costumam ser dado de exemplo: não entram nessa regra.
	if (needle.length < 8) return {
		el: null,
		elsewhere: exact.length > 0
	};
	for (const e of index) {
		if (boxGap(e.box, target) > SAME_PLACE_GAP || e.text.length < 8) continue;
		if (!isSameCopy(e.text, needle)) continue;
		const score = textSimilarity(e.text, needle);
		if (score > bestScore) {
			best = e;
			bestScore = score;
		}
	}
	if (best) return {
		el: best.el,
		elsewhere: false
	};
	return {
		el: null,
		elsewhere: exact.length > 0
	};
}
/** Altura da linha em px ("normal" fica null: aí a caixa do texto já é a da linha). */
function lineHeightPx(el) {
	const cs = getComputedStyle(el);
	const v = parseFloat(cs.lineHeight);
	return Number.isFinite(v) ? v : null;
}
function toPage(r, rootRect) {
	return {
		x: r.left + scrollX - rootRect.x,
		y: r.top + scrollY - rootRect.y,
		width: r.width,
		height: r.height
	};
}
/**
* Caixa das linhas de um texto com meia entrelinha em cima e embaixo: é a caixa que o Figma desenha para um texto.
* Campos (input) mostram o texto centralizado na altura, depois do padding.
*/
function textLineBox(target, styleEl, rootRect) {
	if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
		const r = target.getBoundingClientRect();
		const cs = getComputedStyle(target);
		const lh = lineHeightPx(target) ?? parseFloat(cs.fontSize) * 1.2;
		const padL = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth);
		const padR = parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth);
		const top = target instanceof HTMLTextAreaElement ? r.top + parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth) : r.top + (r.height - lh) / 2;
		return toPage({
			left: r.left + padL,
			top,
			width: Math.max(0, r.width - padL - padR),
			height: lh
		}, rootRect);
	}
	const range = document.createRange();
	range.selectNodeContents(target);
	const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
	if (!rects.length) return null;
	const lh = lineHeightPx(styleEl);
	const half = lh ? (lh - rects[0].height) / 2 : 0;
	const left = Math.min(...rects.map((r) => r.left));
	const right = Math.max(...rects.map((r) => r.right));
	const top = Math.min(...rects.map((r) => r.top)) - half;
	const bottom = Math.max(...rects.map((r) => r.bottom)) + half;
	return toPage({
		left,
		top,
		width: right - left,
		height: bottom - top
	}, rootRect);
}
const REPLACED = "img, svg, canvas, video, input, textarea, select, [role=\"img\"]";
/** Centro vertical da primeira linha de um texto (não depende da entrelinha). */
function firstLineCenter(target, rootRect) {
	const range = document.createRange();
	range.selectNodeContents(target);
	const first = Array.from(range.getClientRects()).find((r) => r.width > 0 && r.height > 0);
	return first ? first.top + first.height / 2 + scrollY - rootRect.y : null;
}
/** Centro vertical da última linha de um texto (a mais de baixo). */
function lastLineCenter(target, rootRect) {
	const range = document.createRange();
	range.selectNodeContents(target);
	const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
	if (!rects.length) return null;
	const last = rects.reduce((a, b) => b.bottom > a.bottom ? b : a);
	return last.top + last.height / 2 + scrollY - rootRect.y;
}
/**
* Caixa de um texto da spec com a entrelinha do Figma, em volta dos centros das linhas na tela.
* Assim o espaço entre vizinhos não muda só porque a entrelinha é outra (isso já é cobrado em lineHeight).
*/
function textBoxWithFigmaLineHeight(el, figmaLineHeight, rootRect) {
	const range = document.createRange();
	range.selectNodeContents(el);
	const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
	if (!rects.length) return null;
	const centers = rects.map((r) => r.top + r.height / 2);
	const top = Math.min(...centers) - figmaLineHeight / 2;
	const bottom = Math.max(...centers) + figmaLineHeight / 2;
	const left = Math.min(...rects.map((r) => r.left));
	const right = Math.max(...rects.map((r) => r.right));
	return toPage({
		left,
		top,
		width: right - left,
		height: bottom - top
	}, rootRect);
}
/** Primeiro conteúdo dentro da caixa (textos, ícones, imagens, campos): distância das bordas de cima e da esquerda. */
function measureContentInset(el, rootRect) {
	const box = pageRect(el, rootRect);
	const leaves = [];
	const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
	for (let n = walker.nextNode(); n; n = walker.nextNode()) {
		const parent = n.parentElement;
		if (!n.textContent?.trim() || !parent || !isVisible(parent) || parent.closest("svg")) continue;
		const b = textLineBox(n, parent, rootRect);
		if (!b) continue;
		const pcs = getComputedStyle(parent);
		const align = pcs.textAlign;
		// Centralizado só desloca o texto se sobra espaço na linha; num elemento do tamanho do texto, começa na borda.
		const pr = parent.getBoundingClientRect();
		const room = pr.width - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight) - b.width;
		const start = align === "start" || align === "left" || align === "justify" || room <= 2;
		leaves.push({
			b,
			text: true,
			start,
			centerY: firstLineCenter(n, rootRect) ?? b.y + b.height / 2,
			centerYLast: lastLineCenter(n, rootRect) ?? undefined
		});
	}
	for (const r of Array.from(el.querySelectorAll(REPLACED))) {
		if (!isVisible(r) || r.tagName.toLowerCase() !== "svg" && r.closest("svg")) continue;
		const isField = r instanceof HTMLInputElement || r instanceof HTMLTextAreaElement;
		const b = isField ? textLineBox(r, r, rootRect) : pageRect(r, rootRect);
		if (b) leaves.push({
			b,
			text: isField,
			start: true,
			centerY: b.y + b.height / 2
		});
	}
	// Ícone desenhado por fonte (<i class="…icon…">, até 48px, sem texto): também é conteúdo.
	for (const ic of Array.from(el.querySelectorAll("i, [class*=\"icon\" i]"))) {
		if (ic.matches(REPLACED) || ic.closest("svg") || ic.querySelector(REPLACED) || (ic.textContent ?? "").trim().length > 2 || !isVisible(ic)) continue;
		const b = pageRect(ic, rootRect);
		if (b.width >= 8 && b.height >= 8 && b.width <= 48 && b.height <= 48) leaves.push({
			b,
			text: false,
			start: true,
			centerY: b.y + b.height / 2
		});
	}
	// Imagem desenhada como fundo (capa de vídeo, banner): também é conteúdo.
	// Ícone dentro de um quadrado ou círculo pintado (até 48px, sem texto): o Figma mede até o quadrado, não até o desenho.
	for (const d of Array.from(el.querySelectorAll("*"))) {
		if (d.matches(REPLACED) || d.closest("svg")) continue;
		const dcs = getComputedStyle(d);
		const fill = parseColor(dcs.backgroundColor);
		if (fill && fill[3] > 0 && !(d.textContent ?? "").trim() && d.querySelector(REPLACED + ", i") && isVisible(d)) {
			const b = pageRect(d, rootRect);
			if (b.width >= 12 && b.height >= 12 && b.width <= 48 && b.height <= 48) leaves.push({
				b,
				text: false,
				start: true,
				centerY: b.y + b.height / 2
			});
		}
		const bg = dcs.backgroundImage;
		if (!bg || bg === "none" || !/url\(/.test(bg) || !isVisible(d)) continue;
		const b = pageRect(d, rootRect);
		if (b.width >= 16 && b.height >= 16) leaves.push({
			b,
			text: false,
			start: true,
			centerY: b.y + b.height / 2
		});
	}
	const inside = leaves.filter(({ b, text }) => b.x + b.width > box.x && b.x < box.x + box.width && b.y + b.height > box.y && b.y < box.y + box.height && (text || !(b.width <= 2 || b.height <= 2 || b.height >= box.height * .9 && b.width >= box.width * .9)));
	if (!inside.length) return null;
	const starts = inside.filter((l) => l.start);
	const lastCenter = (l) => l.centerYLast ?? l.b.y + l.b.height / 2;
	return {
		top: Math.min(...inside.map((l) => l.b.y)) - box.y,
		left: starts.length ? Math.min(...starts.map((l) => l.b.x)) - box.x : null,
		centerTop: Math.min(...inside.map((l) => l.centerY)) - box.y,
		right: box.x + box.width - Math.max(...inside.map((l) => l.b.x + l.b.width)),
		bottom: box.y + box.height - Math.max(...inside.map((l) => l.b.y + l.b.height)),
		centerBottom: box.y + box.height - Math.max(...inside.map(lastCenter))
	};
}
/** Elementos da tela já casados com uma caixa do Figma nesta medição. */
let claimedBoxes = new Map();
/** O elemento desenha alguma coisa (fundo, borda, sombra, imagem)? */
function paintOf(el) {
	const cs = getComputedStyle(el);
	const bg = parseColor(cs.backgroundColor);
	const hasBorder = [
		"Top",
		"Right",
		"Bottom",
		"Left"
	].some((s) => parseFloat(cs[`border${s}Width`]) > 0 && cs[`border${s}Style`] !== "none");
	const paints = Boolean(bg && bg[3] > 0 || hasBorder || cs.boxShadow && cs.boxShadow !== "none" || el.tagName === "IMG");
	return {
		paints,
		hasBorder,
		rounded: parseFloat(cs.borderTopLeftRadius) > 0
	};
}
/** Textos dentro do elemento, com começo, fim e centro da 1ª linha relativos à caixa dele. */
function screenTextSlots(el, rootRect, maxCy = Infinity) {
	const box = pageRect(el, rootRect);
	const out = [];
	const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
	for (let n = walker.nextNode(); n && out.length < 200; n = walker.nextNode()) {
		const parent = n.parentElement;
		if (!n.textContent?.trim() || !parent || !isVisible(parent) || parent.closest("svg")) continue;
		// Tabela ou painel grande: o que está abaixo dos textos do Figma não entra (e não esgota o limite).
		if (pageRect(parent, rootRect).y - box.y > maxCy) continue;
		const b = textLineBox(n, parent, rootRect);
		if (!b) continue;
		const cy = firstLineCenter(n, rootRect) ?? b.y + b.height / 2;
		out.push({
			left: b.x - box.x,
			right: b.x + b.width - box.x,
			cy: cy - box.y
		});
	}
	for (const f of Array.from(el.querySelectorAll("input, textarea"))) {
		if (!isVisible(f)) continue;
		const b = textLineBox(f, f, rootRect);
		if (b) out.push({
			left: b.x - box.x,
			right: b.x + b.width - box.x,
			cy: b.y + b.height / 2 - box.y
		});
	}
	return out;
}
/** O que conta como controle: o elemento a mais que dá para afirmar sem confundir com dado de exemplo. */
const CONTROL = "button, a[href], select, summary, label, [role=\"button\"], [role=\"tab\"], [role=\"combobox\"], [role=\"menuitem\"], [role=\"option\"], [role=\"switch\"], [role=\"checkbox\"], [role=\"radio\"], [role=\"link\"]";
/** Estrutura de um elemento (tags dos 4 ancestros): linhas de uma mesma tabela ou lista têm a mesma. */
function structureSig(el) {
	const parts = [];
	let cur = el;
	for (let i = 0; cur && i < 5; i++, cur = cur.parentElement) parts.push(cur.tagName);
	return parts.join("<");
}
/**
* Deslocamentos candidatos (tela → Figma) para um ponto da tela: a menor caixa casada que o contém (com a borda
* direita valendo para o que está na metade direita de caixa fluida) e os 3 textos casados mais perto.
*/
function offsetsAround(box, boxAnchors, textAnchors, fallback) {
	const cx = box.x + box.width / 2;
	const cy = box.y + box.height / 2;
	const out = [];
	let inside = null;
	for (const a of boxAnchors) {
		const s = a.screen;
		if (cx < s.x || cx > s.x + s.width || cy < s.y || cy > s.y + s.height) continue;
		if (!inside || s.width * s.height < inside.screen.width * inside.screen.height) inside = a;
	}
	if (inside) {
		const right = cx > inside.screen.x + inside.screen.width / 2;
		const dx = right ? inside.fig.x + inside.fig.width - (inside.screen.x + inside.screen.width) : inside.fig.x - inside.screen.x;
		out.push({
			dx,
			dy: inside.fig.y - inside.screen.y
		});
	}
	const near = textAnchors.map((a) => ({
		a,
		d: Math.hypot(a.screen.x - box.x, a.screen.y - box.y)
	})).filter((n) => n.d <= 400).sort((p, q) => p.d - q.d).slice(0, 3);
	for (const n of near) out.push({
		dx: n.a.fig.x - n.a.screen.x,
		dy: n.a.fig.y - n.a.screen.y
	});
	// O deslocamento da tela inteira só vale onde não há nada casado por perto (ele erra em blocos rearrumados).
	if (!out.length) out.push({
		dx: -fallback.dx,
		dy: -fallback.dy
	});
	return out;
}
/**
* Elementos na tela que não existem no Figma (um filtro, um botão, um badge a mais).
* - par por posição e por tipo, um para um (dado de exemplo diferente no mesmo lugar tem par);
* - linha a mais de tabela/lista (mesma coluna, mesma estrutura) é dado, não erro;
* - numa linha de itens lado a lado, só sobra elemento se a tela tem mais itens que o Figma naquela linha
*   (texto de exemplo mais comprido empurra os vizinhos, mas não cria item);
* - dentro de uma caixa que está em outro estado, vira aviso.
*/
function findExtraElements(spec, rootRect, textIndex, matchedTexts, movedTexts, matchedEls, boxAnchors, otherStateAreas, layoutOffset, rootEl) {
	const frame = spec.figmaFrame;
	// Onde o frame do Figma está na tela: pela mediana do deslocamento dos textos casados (um frame que é só um painel
	// fica no meio da página; o que está fora dele, como o breadcrumb da página, não é "a mais").
	const median = (v) => {
		const s = [...v].sort((a, b) => a - b);
		return s.length ? s[Math.floor(s.length / 2)] : 0;
	};
	const fx = matchedTexts.length ? median(matchedTexts.map((m) => m.screen.x - m.fig.x)) : 0;
	const fy = matchedTexts.length ? median(matchedTexts.map((m) => m.screen.y - m.fig.y)) : 0;
	const inFrame = (b) => {
		const cx = b.x + b.width / 2 - fx;
		const cy = b.y + b.height / 2 - fy;
		return cx >= 0 && cx <= frame.width && cy >= 0 && cy <= frame.height;
	};
	const leaves = [];
	// Só folhas de verdade: um contêiner com o texto de vários filhos juntos tomaria o par de um deles.
	const textEls = new Set(textIndex.map((e) => e.el));
	for (const e of textIndex) {
		if (!inFrame(e.box)) continue;
		if (Array.from(e.el.querySelectorAll("*")).some((c) => textEls.has(c))) continue;
		// Ícone desenhado por fonte (1–2 caracteres) conta como ícone.
		const isGlyph = e.text.length <= 2 && !/[a-z0-9]/i.test(e.text);
		leaves.push({
			el: e.el,
			box: e.box,
			sig: structureSig(e.el),
			text: !isGlyph
		});
	}
	for (const el of Array.from(document.querySelectorAll(REPLACED))) {
		if (!isVisible(el) || el.tagName.toLowerCase() !== "svg" && el.closest("svg")) continue;
		const box = pageRect(el, rootRect);
		if (box.width < 6 || box.height < 6 || !inFrame(box)) continue;
		if (leaves.some((l) => l.el.contains(el))) continue;
		const field = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
		leaves.push({
			el,
			box,
			sig: structureSig(el),
			text: field
		});
	}
	if (!leaves.length) return [];
	// Folhas do Figma; as dos textos já casados pelo conteúdo ficam com o par delas.
	const figma = (spec.figmaLeaves || []).map((f) => ({
		box: f,
		text: Boolean(f.text),
		taken: false
	}));
	for (const fig of [...matchedTexts.map((m) => m.fig), ...movedTexts]) {
		let best = -1;
		let bestIoU = .5;
		figma.forEach((f, i) => {
			if (!f.text || f.taken) return;
			const iou = rectIoU(f.box, fig);
			if (iou > bestIoU) {
				best = i;
				bestIoU = iou;
			}
		});
		if (best >= 0) figma[best].taken = true;
	}
	const textAnchors = matchedTexts.map((m) => ({
		fig: m.fig,
		screen: m.screen
	}));
	const isMatched = (el) => matchedEls.some((m) => m === el || m.contains(el) || el.contains(m));
	const free = leaves.filter((l) => !isMatched(l.el));
	const pairs = pairLeaves(free.map((l) => ({
		box: l.box,
		text: l.text,
		offsets: offsetsAround(l.box, boxAnchors, textAnchors, layoutOffset)
	})), figma);
	const withPair = new Set(leaves.filter((l) => isMatched(l.el)).map((l) => l.el));
	free.forEach((l, i) => {
		if (pairs[i] >= 0) withPair.add(l.el);
	});
	const paired = leaves.filter((l) => withPair.has(l.el));
	// Só controles e rótulos de controle (botão, filtro, aba, link, campo, ícone clicável) com texto que não existe em
	// lugar nenhum do Figma e sem números: é o elemento a mais típico, e não se confunde com dado de exemplo.
	const figmaTexts = new Set();
	for (const r of spec.regions || []) {
		for (const t of [
			r.hasText,
			r.boxLabel,
			...r.boxTexts ?? []
		]) if (t) figmaTexts.add(normalizeForMatch(t));
	}
	const inFigma = (t) => figmaTexts.has(t) || [...figmaTexts].some((f) => isSameCopy(t, f));
	const control = (el) => el.closest(CONTROL) ?? (el.matches("input, textarea, select") ? el : null);
	// Linha a mais de tabela/lista: além da mesma estrutura e da mesma coluna (isRepeatedRow), as duas precisam estar
	// em itens irmãos de uma lista de verdade (mesma tag e mesma classe sob o mesmo pai: <tr>, <li>, card repetido).
	// Dois parágrafos diferentes um embaixo do outro não são linhas de dado.
	const sameListItem = (a, b) => {
		const upA = [];
		for (let c = a, i = 0; c && i < 6; c = c.parentElement, i++) upA.push(c);
		for (let c = b, i = 0; c && i < 6; c = c.parentElement, i++) {
			const twin = upA.find((x) => x !== c && x.parentElement && x.parentElement === c.parentElement);
			if (twin) return twin.tagName === c.tagName && classOf(twin) === classOf(c) && !twin.contains(c) && !c.contains(twin);
		}
		return false;
	};
	const isDataRow = (l) => isRepeatedRow(l, paired.filter((p) => sameListItem(p.el, l.el)));
	// Card ou chip clicável que repete um irmão da mesma lista que tem par: é mais um item de dado, não elemento a mais.
	const repeatsListItem = (l, ctrl) => {
		const list = ctrl.parentElement?.parentElement ?? ctrl.parentElement;
		return Boolean(list) && paired.some((p) => p.sig === l.sig && list.contains(p.el) && !ctrl.contains(p.el));
	};
	let extras = free.filter((l, i) => {
		const ctrl = control(l.el);
		if (!l.text || pairs[i] >= 0 || isDataRow(l) || !ctrl || repeatsListItem(l, ctrl)) return false;
		// Controle de rótulo único (botão, filtro, aba, link): um texto só dentro dele. Card clicável com vários textos é dado.
		if (leaves.filter((o) => o.text && ctrl.contains(o.el)).length !== 1) return false;
		const t = normalizeForMatch(elementText(l.el));
		return Boolean(t) && !/\d/.test(t) && t.split(" ").length <= 4 && !inFigma(t);
	});
	const sure = new Set(extras.map((x) => x.el));
	// Segundo nível (aviso, não erro): texto solto, imagem ou card sem par no Figma. Pode ser dado de exemplo
	// ou outra arrumação, por isso fica para conferir no olho. Dado repetido (linha, item de lista) e números ficam de fora.
	const repeatsSibling = (l) => paired.some((p) => p.sig === l.sig && sameListItem(p.el, l.el));
	// Item de uma lista repetida (linhas, cards, logos de um carrossel) é dado, tenha ou não par no Figma: no segundo
	// nível ele não vira "talvez a mais". Lista é irmão com a mesma tag e a mesma classe: com 3 itens ou mais, basta;
	// com só 2, os dois precisam ter o mesmo formato por dentro (duas colunas diferentes com a mesma classe utilitária,
	// comum em Tailwind, não são lista).
	const sameShape = (a, b) => {
		const kids = (e) => Array.from(e.children).map((k) => k.tagName).join(",");
		if (kids(a) === kids(b)) return true;
		const na = a.querySelectorAll("*").length;
		const nb = b.querySelectorAll("*").length;
		return na > 0 && nb > 0 && Math.max(na, nb) / Math.min(na, nb) <= 1.5;
	};
	// Resposta por elemento guardada: numa tabela longa, cada célula sobe até a mesma linha (<tr>) com centenas de irmãs.
	const repeatedItem = new Map();
	const isRepeatedItem = (c) => {
		const known = repeatedItem.get(c);
		if (known !== undefined) return known;
		let answer = false;
		const p = c.parentElement;
		if (p && (classOf(c) || c.tagName === "LI" || c.tagName === "TR")) {
			// Para no segundo irmão visível igual: não precisa medir a lista inteira.
			const twins = [];
			for (const s of Array.from(p.children)) {
				if (s === c || s.tagName !== c.tagName || classOf(s) !== classOf(c) || !isVisible(s)) continue;
				twins.push(s);
				if (twins.length >= 2) break;
			}
			answer = twins.length >= 2 || twins.length === 1 && sameShape(twins[0], c);
		}
		repeatedItem.set(c, answer);
		return answer;
	};
	const inRepeatedList = (el) => {
		for (let c = el, i = 0; c && c !== document.body && i < 6; c = c.parentElement, i++) {
			if (!c.parentElement) break;
			if (isRepeatedItem(c)) return true;
		}
		return false;
	};
	// Iniciais de avatar ("TS", "KW"): o texto fica num círculo ou quadrado pequeno pintado. Fora disso, "PDF" e "OK"
	// são rótulos de verdade.
	const isAvatar = (el) => {
		for (let c = el, i = 0; c && i < 2; c = c.parentElement, i++) {
			const r = c.getBoundingClientRect();
			if (r.width < 16 || r.width > 64 || Math.abs(r.width - r.height) > 4) continue;
			const cs = getComputedStyle(c);
			const radius = parseFloat(cs.borderTopLeftRadius);
			const round = cs.borderTopLeftRadius.endsWith("%") ? radius > 0 : radius >= r.width / 4;
			if (round || paintOf(c).paints || cs.backgroundImage !== "none") return true;
		}
		return false;
	};
	extras.push(...free.filter((l, i) => {
		if (sure.has(l.el) || pairs[i] >= 0 || isDataRow(l) || repeatsSibling(l) || inRepeatedList(l.el)) return false;
		const ctrl = control(l.el);
		if (ctrl && repeatsListItem(l, ctrl)) return false;
		if (!l.text) return l.box.width >= 12 && l.box.height >= 12;
		const t = normalizeForMatch(elementText(l.el));
		// @menção, #tag, e-mail, link e iniciais de avatar ("TS", "KW") são dado de exemplo.
		if (/(^|\s)[@#]\w|@|:\/\/|www\./.test(t)) return false;
		if (/^[A-Z]{1,3}$/.test(normalizeText(elementText(l.el))) && isAvatar(l.el)) return false;
		return Boolean(t) && !/\d/.test(t) && t.split(" ").length <= 8 && !inFigma(t);
	}));
	// Linha de itens lado a lado: só há item a mais se a tela tem mais itens que o Figma naquela linha.
	extras = extras.filter((x) => {
		const cy = x.box.y + x.box.height / 2;
		const container = x.el.parentElement?.parentElement ?? x.el.parentElement;
		// Conta só o mesmo tipo (texto com texto, ícone com ícone): um botão a mais não "empata" com a lupa do Figma.
		const line = leaves.filter((l) => l.text === x.text && Math.abs(l.box.y + l.box.height / 2 - cy) <= 6 && container?.contains(l.el));
		if (line.length < 2) return true;
		const ref = line.find((l) => withPair.has(l.el));
		if (!ref) return true;
		const off = offsetsAround(ref.box, boxAnchors, textAnchors, layoutOffset)[0];
		const minX = Math.min(...line.map((l) => l.box.x)) + off.dx;
		const maxX = Math.max(...line.map((l) => l.box.x + l.box.width)) + off.dx;
		const figCy = cy + off.dy;
		const figOnLine = figma.filter((f) => f.text === x.text && Math.abs(f.box.y + f.box.height / 2 - figCy) <= 8 && f.box.x + f.box.width >= minX - 40 && f.box.x <= maxX + 240).length;
		return line.length > figOnLine;
	});
	if (!extras.length) return [];
	// Agrupa no maior bloco da tela que só tem coisa sem par (o filtro inteiro, não o texto e o ícone separados).
	const pairedEls = [...withPair];
	const frameArea = frame.width * frame.height;
	const groups = new Set();
	for (const x of extras) {
		let cur = x.el;
		for (;;) {
			const parent = cur.parentElement;
			if (!parent || parent === document.body || parent === rootEl || parent === document.documentElement) break;
			if (pairedEls.some((p) => parent.contains(p))) break;
			const b = pageRect(parent, rootRect);
			if (b.width * b.height > frameArea * .25) break;
			cur = parent;
		}
		groups.add(cur);
	}
	const outer = [...groups].filter((g) => ![...groups].some((o) => o !== g && o.contains(g)));
	return outer.map((el) => {
		const box = pageRect(el, rootRect);
		const certain = [...sure].some((s) => el === s || el.contains(s));
		const label = normalizeText(elementText(el)).slice(0, 40) || el.getAttribute("aria-label") || el.tagName.toLowerCase();
		const inOtherState = otherStateAreas.some((a) => box.x + box.width / 2 >= a.x && box.x + box.width / 2 <= a.x + a.width && box.y + box.height / 2 >= a.y && box.y + box.height / 2 <= a.y + a.height);
		return {
			name: `Not in Figma: "${label}"`,
			selector: "*",
			figmaRect: null,
			count: 1,
			key: el.getAttribute("data-k"),
			rect: {
				x: box.x + rootRect.x,
				y: box.y + rootRect.y,
				width: box.width,
				height: box.height
			},
			matchedBy: null,
			extra: true,
			results: [{
				property: "element",
				expected: "absent",
				actual: "present",
				status: certain && !inOtherState ? "fail" : "warn",
				note: !certain ? "possibly not in the Figma frame (loose text, image or card): check by eye" : inOtherState ? "on screen but not in the Figma frame (inside a box in another state)" : "on screen but not in the Figma frame"
			}]
		};
	});
}
/** Deslocamento local de uma caixa: o do texto mais em cima e à esquerda dentro dela no Figma. */
function localOffset(box, anchors) {
	const inside = anchors.filter((a) => a.fig.x >= box.x - 1 && a.fig.y >= box.y - 1 && a.fig.x + a.fig.width <= box.x + box.width + 1 && a.fig.y + a.fig.height <= box.y + box.height + 1);
	if (!inside.length) return null;
	inside.sort((a, b) => a.fig.y - b.fig.y || a.fig.x - b.fig.x);
	const first = inside[0];
	return {
		dx: Math.round(first.screen.x - first.fig.x),
		dy: Math.round(first.screen.y - first.fig.y)
	};
}
function measureRegion(region, rootRect, offset = {
	dx: 0,
	dy: 0
}, textIndex = [], forced) {
	let list;
	try {
		list = Array.from(document.querySelectorAll(region.selector || "*"));
	} catch (e) {
		return {
			found: false,
			count: 0,
			error: `invalid selector: ${e.message}`
		};
	}
	const target = region.figmaRect ? shift(region.figmaRect, offset) : null;
	let matchedBy;
	if (forced) {
		list = [forced];
		matchedBy = { by: "order" };
	} else if (isAutoTextRegion(region)) {
		const picked = pickAutoText(region, target, textIndex);
		if (!picked.el) return {
			found: false,
			count: 0,
			elsewhere: picked.elsewhere
		};
		list = [picked.el];
	} else if (region.hasText) {
		const needle = normalizeText(region.hasText).toLowerCase();
		list = textCandidates(region, list);
		const boxes = new Map(list.map((el) => [el, pageRect(el, rootRect)]));
		const gap = (el) => target ? boxGap(boxes.get(el), target) : 0;
		list.sort((a, b) => {
			const ta = normalizeText(elementText(a)).toLowerCase();
			const tb = normalizeText(elementText(b)).toLowerCase();
			const ea = ta === needle ? 1 : 0;
			const eb = tb === needle ? 1 : 0;
			if (ea !== eb) return eb - ea;
			// Mesmo texto em lugares diferentes: fica o mais perto de onde o Figma desenha.
			const ga = Math.round(gap(a) / 24);
			const gb = Math.round(gap(b) / 24);
			if (ga !== gb) return ga - gb;
			const da = getDomDepth(a);
			const db = getDomDepth(b);
			if (da !== db) return db - da;
			return a.querySelectorAll("*").length - b.querySelectorAll("*").length;
		});
	}
	if (!forced && region.matchMode === "rect" && target) {
		// Um elemento da tela é uma caixa só: o que já casou com outra caixa do Figma não entra de novo.
		// (Camadas do Figma do mesmo tamanho, uma dentro da outra, podem casar com o mesmo elemento.)
		const visible = list.filter((el) => {
			if (!isVisible(el)) return false;
			const owner = claimedBoxes.get(el);
			return !owner || !region.figmaRect || rectIoU(owner, region.figmaRect) >= .9;
		});
		const rects = visible.map((el) => pageRect(el, rootRect));
		// Caixas empilhadas no mesmo lugar (invólucro, caixa, imagem): fica a que desenha o que o Figma mostra.
		const wantsRadius = region.expect?.borderRadius !== undefined;
		const wantsBorder = region.expect?.borderWidth !== undefined;
		// Os textos do Figma dentro da caixa: o candidato que tem esses textos é a mesma caixa (vale mais que pintar).
		const figTexts = region.boxTexts ?? (region.boxLabel ? [region.boxLabel] : []);
		const contentOf = new Map();
		const bonus = rects.map((r, i) => {
			if (Math.abs(r.x - target.x) > 24 || Math.abs(r.y - target.y) > 24) return 0;
			let byContent = 0;
			if (figTexts.length) {
				const c = contentMatch(elementText(visible[i]), figTexts);
				contentOf.set(i, c);
				if (c.total) byContent = .15 * (c.found / c.total);
			}
			const p = paintOf(visible[i]);
			return byContent + (p.paints ? .05 : 0) + (wantsRadius && p.rounded ? .05 : 0) + (wantsBorder && p.hasBorder ? .03 : 0);
		});
		const best = pickBestRect(rects, target, .6, 24, bonus);
		list = best >= 0 ? [visible[best]] : [];
		// Invólucro transparente no lugar da caixa: se o Figma pinta a caixa e um filho no mesmo canto pinta, a caixa é o filho.
		const e = region.expect ?? {};
		const bgWanted = typeof e.backgroundColor === "string" && parseColor(e.backgroundColor)?.[3];
		const wantsPaint = Boolean(bgWanted) || e.borderWidth !== undefined || e.boxShadow !== undefined;
		if (list.length && wantsPaint && !paintOf(list[0]).paints) {
			const outer = pageRect(list[0], rootRect);
			let inner = null;
			let innerArea = 0;
			let innerTaken = false;
			for (const d of Array.from(list[0].querySelectorAll("*"))) {
				if (!isVisible(d) || !paintOf(d).paints) continue;
				const b = pageRect(d, rootRect);
				const area = b.width * b.height;
				if (Math.abs(b.x - outer.x) > 4 || Math.abs(b.y - outer.y) > 4 || area < .4 * target.width * target.height || area <= innerArea) continue;
				const owner = claimedBoxes.get(d);
				if (owner && region.figmaRect && rectIoU(owner, region.figmaRect) < .9) {
					innerTaken = true;
					continue;
				}
				inner = d;
				innerArea = area;
			}
			// A caixa pintada já é de outra caixa do Figma: comparar com o invólucro daria erro falso.
			if (!inner && innerTaken) return {
				found: false,
				count: 0
			};
			if (inner) {
				list = [inner];
				if (figTexts.length) contentOf.set(best, contentMatch(elementText(inner), figTexts));
			}
		}
		if (list.length) {
			const c = contentOf.get(best) ?? {
				found: 0,
				total: 0
			};
			if (!region.boxHasText) matchedBy = { by: "shape" };
			else if (c.found > 0) matchedBy = region.boxTexts ? {
				by: "content",
				found: c.found,
				total: c.total
			} : { by: "label" };
			else {
				const chosen = list[0];
				// Nenhum texto do Figma está na caixa, mas eles estão em outro lugar da tela: casou com a caixa errada.
				const elsewhere = figTexts.some((t) => {
					const want = normalizeForMatch(t);
					return want.length >= 3 && /[a-z]{2,}/i.test(withoutNumbers(t)) && textIndex.some((e) => containsPhrase(e.text, want) && !chosen.contains(e.el));
				});
				if (elsewhere) return {
					found: false,
					count: 0,
					contentElsewhere: true
				};
				// Texto diferente (dado de exemplo): só é a mesma caixa se os textos estão nos mesmos lugares dentro dela.
				const slots = region.boxTextSlots ?? [];
				const s = slots.length ? slotMatch(slots, screenTextSlots(chosen, rootRect, Math.max(...slots.map((sl) => sl.cy)) + 32)) : {
					found: 0,
					total: 0,
					dx: 0,
					dy: 0
				};
				// Aceita com a maioria dos textos no lugar (60%, ao menos 2); com um texto só, ele precisa estar no lugar exato.
				const sameLayout = s.total === 1 ? s.found === 1 && !s.dx && !s.dy : s.found >= 2 && s.found / s.total >= .6;
				if (!sameLayout) return {
					found: false,
					count: 0,
					otherContent: true
				};
				matchedBy = {
					by: "layout",
					found: s.found,
					total: s.total
				};
			}
		}
	}
	// Valem também para a linha de lista escolhida pela ordem: outro estado não se compara.
	if (region.matchMode === "rect" && list.length) {
		// Caixa que no Figma tem texto e na tela está vazia (slot sem dado): outro estado, não dá para comparar.
		if (region.boxHasText && !normalizeForMatch(elementText(list[0]))) {
			return {
				found: false,
				count: 0,
				otherContent: true
			};
		}
		// Badge, chip ou botão com outro rótulo na tela: é outro estado (ou dado de exemplo), não dá para comparar o estilo.
		if (region.boxLabel) {
			const shown = normalizeForMatch(elementText(list[0]));
			const want = normalizeForMatch(region.boxLabel);
			if (shown && !containsPhrase(shown, want) && withoutNumbers(shown) !== withoutNumbers(want)) {
				return {
					found: false,
					count: 0,
					otherContent: true
				};
			}
		}
	}
	if (region.matchMode === "rect" && list.length && region.figmaRect && !claimedBoxes.has(list[0])) claimedBoxes.set(list[0], region.figmaRect);
	const count = list.length;
	const index = region.index ?? 0;
	if (count === 0 || index >= count) return {
		found: false,
		count
	};
	const el = list[index];
	const cs = getComputedStyle(el, region.pseudo || null);
	const r = el.getBoundingClientRect();
	const style = {};
	for (const p of COLLECTED_STYLES) {
		style[p] = cs[p] ?? "";
	}
	const fam = primaryFontFamily(cs.fontFamily);
	let fontLoaded = null;
	if (fam) {
		try {
			fontLoaded = document.fonts.check(`${cs.fontWeight} ${cs.fontSize} "${fam}"`);
		} catch {
			fontLoaded = null;
		}
	}
	const rect = {
		x: r.x + scrollX,
		y: r.y + scrollY,
		width: r.width,
		height: r.height,
		relX: r.x + scrollX - rootRect.x,
		relY: r.y + scrollY - rootRect.y
	};
	const inputEl = el;
	return {
		found: true,
		count,
		key: el.getAttribute("data-k"),
		matchedBy: matchedBy ?? (region.hasText ? { by: "text" } : undefined),
		rect,
		style,
		text: elementText(el),
		placeholder: typeof inputEl.placeholder === "string" ? inputEl.placeholder : undefined,
		value: typeof inputEl.value === "string" ? inputEl.value : undefined,
		truncated: el.scrollWidth > el.clientWidth + 1 && cs.textOverflow === "ellipsis",
		visible: r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none",
		fontLoaded,
		effectiveBackground: effectiveBackground(el),
		dpr: window.devicePixelRatio || 1,
		visualRect: region.hasText ? (typeof region.expect?.lineHeight === "number" && !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) ? textBoxWithFigmaLineHeight(el, region.expect.lineHeight, rootRect) : null) ?? textLineBox(el, el, rootRect) ?? pageRect(el, rootRect) : pageRect(el, rootRect),
		contentInset: region.expect?.contentInsetTop !== undefined || region.expect?.contentInsetLeft !== undefined || region.expect?.contentInsetRight !== undefined || region.expect?.contentInsetBottom !== undefined ? measureContentInset(el, rootRect) : null,
		node: el
	};
}
function formatReportMarkdown(report) {
	const s = report.summary;
	const icon = {
		pass: "PASS",
		fail: "FAIL",
		warn: "WARN"
	};
	const esc = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
	const lines = [
		"# Figma vs Screen Validation",
		"",
		`- URL: ${report.url}`,
		`- Viewport: ${report.viewport.width}x${report.viewport.height}${report.viewport.expectedWidth && report.viewport.expectedWidth !== report.viewport.width ? ` (Figma: ${report.viewport.expectedWidth} - resize window)` : ""}`,
		report.figma?.url ? `- Figma: ${report.figma.url}` : null,
		report.precision !== undefined ? `- Precision level: ${report.precision}%` : null,
		s.score !== null ? typeof s.scoreVisible === "number" && s.scoreVisible !== s.score ? `- Fidelity score: **${s.scoreVisible}%** (visible differences; ${s.score}% counting CSS-only)` : `- Fidelity score: **${s.score}%**` : null,
		`- Result: **${s.fail === 0 ? "OK" : "MISMATCHES FOUND"}** - ${s.pass} pass, ${s.fail} fail${s.fail && s.failCss !== undefined ? ` (${s.failVisible} visible, ${s.failCss} CSS-only)` : ""}, ${s.warn} warn across ${s.regions} regions${report.pendingStates.length ? `, ${report.pendingStates.length} pending states` : ""}`,
		""
	].filter((l) => l !== null);
	const failing = report.regions.flatMap((r) => r.results.filter((x) => x.status !== "pass").map((x) => ({
		...x,
		region: r.name
	})));
	const isCssOnly = (f) => f.status === "fail" && f.visibility === "css";
	const table = (title, rows, lead) => {
		if (!rows.length) return;
		lines.push(title, "");
		if (lead) lines.push(lead, "");
		lines.push("| Status | Region | Property | Figma | Screen | Delta | Note |", "|---|---|---|---|---|---|---|");
		for (const f of rows) {
			lines.push(`| ${icon[f.status] ?? f.status} | ${esc(f.region)} | ${f.property} | ${esc(f.expected)} | ${esc(f.actual)} | ${esc(f.delta)} | ${esc(f.note)} |`);
		}
		lines.push("");
	};
	table("## Differences", failing.filter((f) => !isCssOnly(f)));
	table("## CSS-only differences", failing.filter(isCssOnly), "Real differences in the code that are not visible on screen (color ΔE under 3, under 4 px of spacing or size, under 1 px of font size). Fix them when touching the component.");
	lines.push("## By Region", "");
	for (const r of report.regions) {
		const fails = r.results.filter((x) => x.status === "fail").length;
		const warns = r.results.filter((x) => x.status !== "pass" && x.status !== "fail").length;
		lines.push(`- [${fails ? "FAIL" : warns ? "WARN" : "PASS"}] **${r.name}**${r.state ? ` (${r.state})` : ""} - \`${r.selector}\` - ${r.results.length - fails - warns}/${r.results.length} pass`);
	}
	return lines.join("\n") + "\n";
}
async function validateFigma(spec, opts = {}) {
	if (document.fonts && document.fonts.ready) await document.fonts.ready;
	let rootEl = null;
	if (spec.root) {
		try {
			rootEl = document.querySelector(spec.root);
		} catch {
			rootEl = null;
		}
	}
	const rr = rootEl ? rootEl.getBoundingClientRect() : null;
	const rootRect = rr ? {
		x: rr.x + scrollX,
		y: rr.y + scrollY
	} : {
		x: 0,
		y: 0
	};
	const regions = [];
	const pendingStates = [];
	// Só faz sentido estimar o deslocamento quando a spec tem posições do Figma (spec automática ou com figmaRect).
	const spacingItems = [];
	const needsIndex = (spec.regions || []).some(isAutoTextRegion);
	const findsExtras = Boolean(spec.figmaLeaves?.length && spec.figmaFrame);
	const textIndex = needsIndex || findsExtras ? buildTextIndex(rootRect) : [];
	const layoutOffset = needsIndex ? estimateLayoutOffset(spec, textIndex) : {
		dx: 0,
		dy: 0
	};
	const baseTolerances = tolerancesFromPrecision(DEFAULT_PRECISION);
	// 1ª passada: textos da spec automática. Eles viram âncoras de posição para as caixas.
	const active = (spec.regions || []).filter((region) => {
		if (opts.only && !region.name.toLowerCase().includes(String(opts.only).toLowerCase())) return false;
		if (region.state && !opts.stateApplied) {
			pendingStates.push({
				name: region.name,
				selector: region.selector,
				state: region.state
			});
			return false;
		}
		return !(!region.state && opts.stateApplied);
	});
	claimedBoxes = new Map();
	const buildResults = (region, measured) => {
		const results = compareRegion(region.expect || {}, measured, {
			...baseTolerances,
			...spec.tolerances,
			...region.tolerances
		});
		if (measured.error && results[0]) results[0].note = measured.error;
		if (!measured.found && !measured.error && region.ifMissing === "warn" && results[0]) {
			const note = measured.contentElsewhere ? "box content appears elsewhere on screen (layout moved or other state)" : measured.otherContent ? "box shows other content on screen (other state or sample data)" : measured.elsewhere ? "Figma text appears only elsewhere on the screen" : region.hasText ? "Figma text not on screen (may be sample data)" : "no element on screen in the place of this Figma box";
			results[0] = {
				...results[0],
				status: "warn",
				note
			};
		}
		return results;
	};
	const spacingItemFor = (region, screen, report) => ({
		id: spacingItems.length,
		name: region.name,
		fig: region.figmaRect,
		screen,
		rightIsReal: !region.hasText || Boolean(region.autoWidth),
		leftIsReal: !region.hasText || Boolean(region.startAligned || region.autoWidth),
		fixedGap: region.fixedGap,
		report,
		tolerances: {
			...baseTolerances,
			...spec.tolerances,
			...region.tolerances
		}
	});
	// Itens de lista medidos (para casar pela ordem no fim).
	const listItems = [];
	const measuredBy = new Map();
	const matchedEls = [];
	const matchedTexts = [];
	const movedTexts = [];
	// Por região, para o recasamento das listas pela ordem poder trocar a âncora ou tirar a área de outro estado.
	const boxAnchorBy = new Map();
	const otherStateBy = new Map();
	const anchors = [];
	for (const region of active) {
		if (!isAutoTextRegion(region)) continue;
		const m = measureRegion(region, rootRect, layoutOffset, textIndex);
		measuredBy.set(region, m);
		if (m.found && region.figmaRect && region.startAligned && m.visualRect) anchors.push({
			fig: region.figmaRect,
			screen: m.visualRect
		});
	}
	for (const region of active) {
		// Caixa: o deslocamento vem do primeiro texto dentro dela (em cima, à esquerda), não da tela inteira.
		// Assim um bloco que mudou de lugar ainda casa com a caixa certa.
		const offset = region.matchMode === "rect" && region.figmaRect ? localOffset(region.figmaRect, anchors) ?? layoutOffset : layoutOffset;
		const measured = measuredBy.get(region) ?? measureRegion(region, rootRect, offset, textIndex);
		// Para achar elementos a mais: caixas casadas viram âncoras de posição; caixas em outro estado marcam a área.
		// Texto do Figma que está em outro lugar da tela: o lugar dele no Figma não fica livre para outro elemento.
		if (!measured.found && measured.elsewhere && region.figmaRect) movedTexts.push(region.figmaRect);
		// Só textos casados explicam o próprio elemento: uma caixa casada (o card inteiro) não explica o que tem dentro.
		if (measured.found && measured.node instanceof Element && region.hasText) {
			matchedEls.push(measured.node);
			if (region.figmaRect && measured.visualRect) matchedTexts.push({
				fig: region.figmaRect,
				el: measured.node,
				screen: measured.visualRect
			});
		}
		if (region.matchMode === "rect" && region.figmaRect) {
			if (measured.found && measured.visualRect) boxAnchorBy.set(region, {
				fig: region.figmaRect,
				screen: measured.visualRect
			});
			else if (measured.otherContent || measured.contentElsewhere) otherStateBy.set(region, shift(region.figmaRect, offset));
		}
		const results = buildResults(region, measured);
		const regionReport = {
			name: region.name,
			selector: region.selector,
			state: region.state,
			figmaNode: region.figmaNode,
			figmaRect: region.figmaRect || null,
			count: measured.count,
			key: measured.key || null,
			matchedBy: measured.matchedBy ?? null,
			rect: measured.rect ? {
				x: measured.rect.x,
				y: measured.rect.y,
				width: measured.rect.width,
				height: measured.rect.height
			} : null,
			results
		};
		regions.push(regionReport);
		if (region.listGroup !== undefined && region.listIndex !== undefined) listItems.push({
			region,
			measured,
			report: regionReport,
			offset
		});
		if (spec.checkSpacing && measured.found && region.figmaRect && measured.visualRect) {
			spacingItems.push(spacingItemFor(region, measured.visualRect, regionReport));
		}
	}
	// Listas (linhas de tabela, cards repetidos): a linha N do Figma é a N-ésima linha da tela, contando da primeira
	// confirmada. Sem isso, uma linha mais alta empurra as de baixo e cada uma casa com a vizinha (zebra, padding errados).
	const byGroup = new Map();
	for (const it of listItems) {
		const g = byGroup.get(it.region.listGroup) ?? [];
		g.push(it);
		byGroup.set(it.region.listGroup, g);
	}
	// Linha confirmada pelo próprio texto: o rótulo, ou a maioria dos textos do Figma (mais da metade, ao menos 2).
	// Uma ou duas palavras de dado de exemplo que se repetem ("Ready", "Active") não confirmam a linha.
	const confirmedBy = (m) => {
		const by = m.matchedBy;
		if (by?.by === "label") return true;
		return by?.by === "content" && (by.found ?? 0) >= 2 && (by.found ?? 0) / (by.total || 1) > .5;
	};
	for (const items of byGroup.values()) {
		items.sort((a, b) => a.region.listIndex - b.region.listIndex);
		const found = items.filter((it) => it.measured.found && it.measured.node instanceof Element);
		if (found.length < 2) continue;
		const baseEl = (found.find((it) => confirmedBy(it.measured)) ?? found[0]).measured.node;
		const parent = baseEl.parentElement;
		if (!parent) continue;
		// Linhas de verdade: irmãs com a mesma tag e a mesma classe (uma divisória ou um elemento a mais entre elas não conta).
		// Na ordem em que aparecem (grade, flex invertido ou posição absoluta podem mudar a ordem do DOM), como no Figma.
		const rows = orderByLines(Array.from(parent.children).filter((c) => c.tagName === baseEl.tagName && classOf(c) === classOf(baseEl) && isVisible(c)), (c) => c.getBoundingClientRect());
		const placed = found.filter((it) => rows.includes(it.measured.node));
		// Só vale quando as linhas casadas são mesmo irmãs na tela.
		if (placed.length < 2) continue;
		// Deslocamento (linha na tela − linha no Figma) que mais linhas casadas confirmam; linha casada pelo próprio texto
		// vale um pouco mais. Uma linha só fora do lugar (a destacada, que na tela está mais embaixo) não arrasta as outras.
		const votes = new Map();
		for (const it of placed) {
			const d = rows.indexOf(it.measured.node) - it.region.listIndex;
			votes.set(d, (votes.get(d) ?? 0) + (confirmedBy(it.measured) ? 1.5 : 1));
		}
		const shiftBy = [...votes.entries()].sort((a, b) => b[1] - a[1] || Math.abs(a[0]) - Math.abs(b[0]))[0][0];
		for (const it of items) {
			// Linha casada pelo próprio texto é a mesma linha, esteja onde estiver.
			if (it.measured.found && confirmedBy(it.measured)) continue;
			const want = rows[it.region.listIndex + shiftBy];
			const current = it.measured.found ? it.measured.node : null;
			if (want && want === current) continue;
			// Sem linha correspondente na lista da tela, mas casou com um bloco fora dela: fica com esse (não é vizinha roubada).
			if (!want && current && !rows.includes(current)) continue;
			// A linha que é de outra região já casada pelo texto não é reusada.
			if (want && found.some((o) => o !== it && o.measured.node === want && confirmedBy(o.measured))) continue;
			const measured = want ? measureRegion(it.region, rootRect, it.offset, textIndex, want) : {
				found: false,
				count: 0
			};
			it.measured = measured;
			const results = buildResults(it.region, measured);
			Object.assign(it.report, {
				count: measured.count,
				key: measured.key || null,
				matchedBy: measured.matchedBy ?? null,
				rect: measured.rect ? {
					x: measured.rect.x,
					y: measured.rect.y,
					width: measured.rect.width,
					height: measured.rect.height
				} : null,
				results
			});
			// As âncoras dos elementos a mais seguem a nova linha (e a linha em outro estado marca a área dela).
			otherStateBy.delete(it.region);
			boxAnchorBy.delete(it.region);
			if (it.region.figmaRect) {
				if (measured.found && measured.visualRect) boxAnchorBy.set(it.region, {
					fig: it.region.figmaRect,
					screen: measured.visualRect
				});
				else if (measured.otherContent || measured.contentElsewhere) otherStateBy.set(it.region, shift(it.region.figmaRect, it.offset));
			}
			// O espaço até os vizinhos usa a linha nova; a que só apareceu agora entra na conta.
			const sp = spacingItems.findIndex((s) => s.report === it.report);
			if (measured.found && measured.visualRect) {
				if (sp >= 0) spacingItems[sp].screen = measured.visualRect;
				else if (spec.checkSpacing && it.region.figmaRect) spacingItems.push(spacingItemFor(it.region, measured.visualRect, it.report));
			} else if (sp >= 0) spacingItems.splice(sp, 1);
		}
	}
	spacingItems.forEach((s, i) => s.id = i);
	// Espaço entre vizinhos (gap visual): medido na tela entre as caixas, comparado com o Figma.
	if (spec.checkSpacing && spacingItems.length > 1) {
		const screenLeaves = [...textIndex.map((e) => e.box), ...Array.from(document.querySelectorAll(REPLACED)).filter(isVisible).map((el) => pageRect(el, rootRect))];
		const groups = (spec.regions || []).filter((r) => r.matchMode === "rect" && r.figmaRect).map((r) => r.figmaRect);
		for (const pair of findSpacingPairs(spacingItems, spec.figmaLeaves || [], screenLeaves, 120, groups)) {
			const a = spacingItems[pair.a];
			const b = spacingItems[pair.b];
			b.report.results.push(spacingResult(pair, a.name, b.tolerances));
		}
	}
	// Elementos a mais: o que está na tela, dentro do frame, e não tem nada do Figma no mesmo lugar.
	if (spec.figmaLeaves?.length && spec.figmaFrame) {
		regions.push(...findExtraElements(spec, rootRect, textIndex, matchedTexts, movedTexts, matchedEls, [...boxAnchorBy.values()], [...otherStateBy.values()], layoutOffset, rootEl));
	}
	annotateVisibility(regions);
	const report = {
		generatedAt: new Date().toISOString(),
		url: location.href,
		viewport: {
			width: innerWidth,
			height: innerHeight,
			expectedWidth: spec.viewport?.width
		},
		page: {
			width: document.documentElement.scrollWidth,
			height: document.documentElement.scrollHeight
		},
		figmaFrame: spec.figmaFrame || null,
		figma: spec.figma,
		precision: DEFAULT_PRECISION,
		rootFound: spec.root ? Boolean(rootEl) : null,
		summary: summarize(regions),
		pendingStates,
		regions
	};
	report.markdown = formatReportMarkdown(report);
	if (pendingStates.length) {
		report.next = "Apply the state in the browser for each item in pendingStates and re-run window.__figmaValidator(spec, { only: \"<name>\", stateApplied: true }).";
	}
	return opts.format === "markdown" ? report.markdown : report;
}
const validatorWin = window;
validatorWin.__figmaValidator = validateFigma;
validatorWin.__figmaValidatorVersion = "3.0.0";

})();
