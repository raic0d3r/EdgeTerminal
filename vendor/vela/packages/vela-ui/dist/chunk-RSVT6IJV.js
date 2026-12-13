import { STATIC_TOKENS, themeTokens } from './chunk-JQDXHHMA.js';
import { BEARISH, BULLISH } from './chunk-TNHN6RTC.js';
import { declaredComponents } from './chunk-VMCR3S2A.js';
import { acceptCss, isWrittenCss } from './chunk-XBEL4K33.js';
import { injectLayerOrder, injectStyles } from './chunk-2GQIZM5Z.js';
import { parseRgb, contrastRatio, isDarkColor, mix } from './chunk-BXMWQIBO.js';

// src/lib/component-index.ts
var KIT_COMPONENTS = {
  "ai-actions": {
    parts: ["root"],
    settings: ["gap"]
  },
  "ai-attachments": {
    parts: ["root", "item", "preview", "image", "info", "name", "meta", "card-image"],
    settings: ["radius", "tile-size", "gap"]
  },
  "ai-code-block": {
    parts: ["root", "header", "language", "body", "code"],
    settings: ["radius", "font-mono", "font-size", "max-height"]
  },
  "ai-conversation": {
    parts: ["root", "viewport", "content", "empty"],
    settings: ["max-width", "gap", "padding", "scroll-shadow"]
  },
  "ai-loader": {
    parts: ["root", "dot"],
    settings: ["size", "gap", "color"]
  },
  "ai-message": {
    parts: ["root", "attachments", "content", "actions"],
    settings: ["gap", "bubble-radius", "bubble-background", "bubble-max-width"]
  },
  "ai-model-selector": {
    parts: ["root", "logo", "content", "search", "input", "list", "group", "heading", "item", "name", "hint", "providers", "check", "empty"],
    settings: ["width", "list-height", "item-radius", "logo-size"]
  },
  "ai-prompt-input": {
    parts: ["root", "attachments", "textarea", "footer", "tools", "input"],
    settings: ["radius", "focus-ring", "background", "min-height", "max-height", "submit-radius"]
  },
  "ai-reasoning": {
    parts: ["root", "trigger", "icon", "label", "chevron", "content", "body"],
    settings: ["radius"]
  },
  "ai-response": {
    parts: ["root", "heading", "paragraph", "list", "item", "check", "quote", "rule", "table-wrap", "table", "cell", "link", "code", "image"],
    settings: ["gap", "font-size", "line-height", "code-radius", "table-radius", "font-mono"]
  },
  "ai-shimmer": {
    parts: ["root"],
    settings: ["color", "highlight"]
  },
  "ai-sources": {
    parts: ["root", "trigger", "icon", "label", "chevron", "content", "list", "item", "title", "host"],
    settings: ["radius"]
  },
  "ai-suggestions": {
    parts: ["root"],
    settings: ["gap", "radius"]
  },
  "ai-tool": {
    parts: ["root", "trigger", "icon", "name", "status", "chevron", "content", "body", "section", "label", "error"],
    settings: ["radius", "status-radius"]
  },
  badge: {
    parts: ["root"],
    settings: ["radius"]
  },
  "bar-chart": {
    parts: ["root", "grid", "label", "bar", "marker", "tip"],
    settings: ["tip-radius", "tip-shadow", "tip-z", "tip-bg"]
  },
  button: {
    parts: ["root", "icon", "keys"],
    settings: ["radius", "height", "height-xs", "height-sm", "height-lg", "font-size", "font-size-xs", "font-size-sm"]
  },
  "callout-bubble": {
    parts: ["root", "panel", "title", "text", "actions", "button"],
    settings: ["panel-radius", "button-radius"]
  },
  card: {
    parts: ["root", "header", "heading", "eyebrow", "title", "trigger", "description", "action", "content", "footer"],
    settings: ["radius", "padding", "padding-sm", "gap", "gap-sm", "background", "border", "inset-background"]
  },
  checkbox: {
    parts: ["root", "icon"],
    settings: ["radius"]
  },
  collapsible: {
    parts: ["root", "trigger", "icon", "title", "count", "chevron", "content"],
    settings: ["trigger-height", "radius"]
  },
  "color-picker": {
    parts: ["root", "trigger", "swatch", "content"],
    settings: ["swatch-ring", "circle-swatch-radius", "content-radius"]
  },
  "data-table": {
    parts: ["root", "table", "head", "sort", "row", "cell", "actions", "empty"],
    settings: ["row-height", "head-height", "head-z"]
  },
  "date-picker": {
    parts: ["root", "head", "title", "switch", "nav", "week", "grid", "cells", "blank", "day", "cell"],
    settings: ["radius", "today-ring"]
  },
  dialog: {
    parts: ["backdrop", "positioner", "content", "header", "title", "close", "body", "footer"],
    settings: ["radius"]
  },
  donut: {
    parts: ["root", "ring", "track", "segment", "figure", "caption", "legend", "item", "swatch", "label", "value"],
    settings: ["swatch-radius"]
  },
  drawer: {
    parts: ["backdrop", "positioner", "content", "grab", "title", "body"],
    settings: ["radius", "edge-radius", "side-width", "grab-radius"]
  },
  "dropdown-menu": {
    parts: ["content", "item", "icon", "label", "hint", "mark", "badge", "star", "switch", "arrow", "separator"],
    settings: ["radius", "switch-radius"]
  },
  empty: {
    parts: ["root", "icon", "title", "description"],
    settings: ["icon-radius"]
  },
  field: {
    parts: ["grid", "row", "span", "label", "cell", "bool", "stacked", "stacked-head", "inline", "inline-item", "toggle-label", "section", "sep"],
    settings: []
  },
  figure: {
    parts: ["root", "label", "value", "sub"],
    settings: []
  },
  "glyph-select": {
    parts: ["root", "value", "icon", "content", "item"],
    settings: ["radius", "content-radius", "focus-ring"]
  },
  "hover-card": {
    parts: ["root", "heading", "icon", "title", "description", "body", "hint"],
    settings: ["radius", "width", "wide-width", "icon-radius", "shadow"]
  },
  input: {
    parts: ["root", "control"],
    settings: ["radius", "focus-ring"]
  },
  "input-group": {
    parts: ["root", "control", "addon", "text"],
    settings: ["radius", "height", "height-sm", "focus-ring"]
  },
  item: {
    parts: ["root", "media", "content", "title", "description", "meta", "actions", "group"],
    settings: ["radius", "gap"]
  },
  kbd: {
    parts: ["root"],
    settings: ["radius", "shadow"]
  },
  "line-chart": {
    parts: ["root", "label", "area", "line", "dot", "tip"],
    settings: ["tip-radius", "tip-shadow", "tip-z", "tip-bg", "stroke-width"]
  },
  "month-grid": {
    parts: ["root", "weekday", "day", "date", "value", "detail", "blank"],
    settings: ["radius", "day-height", "gap", "selected-ring"]
  },
  "number-input": {
    parts: ["root", "input", "steps", "step"],
    settings: ["radius", "step-radius", "focus-ring"]
  },
  popover: {
    parts: ["content"],
    settings: []
  },
  "scatter-chart": {
    parts: ["root", "grid", "label", "point", "trend", "focus", "tip"],
    settings: ["tip-radius", "tip-shadow", "tip-z", "tip-bg"]
  },
  select: {
    parts: ["root", "trigger", "value", "icon", "sizer", "native", "content", "viewport", "item", "rail", "thumb"],
    settings: ["radius", "content-radius", "thumb-radius", "focus-ring"]
  },
  slider: {
    parts: ["root", "control", "track", "range", "thumb"],
    settings: ["track-height", "thumb-size", "radius", "focus-ring"]
  },
  "sort-button": {
    parts: ["root", "icon", "state"],
    settings: ["radius"]
  },
  sparkline: {
    parts: ["root", "area", "baseline", "line"],
    settings: ["stroke-width"]
  },
  switch: {
    parts: ["root", "control", "thumb"],
    settings: ["width", "height", "thumb-size", "width-sm", "height-sm", "thumb-size-sm"]
  },
  tabs: {
    parts: ["list", "trigger", "icon", "count", "label", "description", "content"],
    settings: ["track-radius", "trigger-radius", "filled-radius", "soft-radius", "count-radius"]
  },
  "text-area": {
    parts: ["root", "input"],
    settings: ["radius", "focus-ring"]
  },
  toast: {
    parts: ["root", "list", "item", "close", "icon", "content", "title", "description", "cancel", "action"],
    settings: ["width", "radius", "background", "border", "foreground", "description-color", "shadow", "success", "info", "warning", "error"]
  },
  "toggle-group": {
    parts: ["root", "item", "icon"],
    settings: ["radius", "radius-sm", "item-radius", "item-radius-sm"]
  },
  tooltip: {
    parts: ["positioner", "content"],
    settings: ["radius"]
  },
  treemap: {
    parts: ["root", "crumbs", "crumb", "map", "group", "group-name", "group-value", "tile", "tile-label", "tile-value", "legend", "legend-bar", "tip"],
    settings: ["radius", "up", "down", "tile-bg", "tint-min", "tint-max", "hover-z", "tip-radius", "tip-bg", "tip-shadow", "tip-z"]
  }
};

// src/lib/theme.ts
var DARK_CHART = {
  background: "#151619",
  textColor: "#b2b5be",
  gridColor: "#20222c",
  borderColor: "#2a2b30",
  upColor: BULLISH,
  downColor: BEARISH,
  fontFamily: "sans-serif"
};
var LIGHT_CHART = {
  background: "#ffffff",
  textColor: "#1e293b",
  // Soft chrome on white: grid is a neutral wash; pane separator / axis border sit a
  // step darker so stacked panes stay distinct.
  gridColor: "#cccccc",
  borderColor: "#d4dae3",
  upColor: BULLISH,
  downColor: BEARISH,
  fontFamily: "sans-serif"
};
var TOKEN_NAMES = [
  "space-1",
  "space-2",
  "space-3",
  "space-4",
  "radius-sm",
  "radius-md",
  "radius-lg",
  "z-tooltip",
  "z-menu",
  "z-dialog",
  "z-popover",
  "ease",
  "dur-fast",
  "dur-med",
  "font-size-sm",
  "font-size-md",
  "font-size-lg",
  "scroll-size",
  "font",
  "bg",
  "fg",
  "fg-muted",
  "fg-faint",
  "fg-bright",
  "surface",
  "surface-elev",
  "surface-overlay",
  "surface-sunken",
  "border",
  "border-strong",
  "border-soft",
  "border-faint",
  "hover",
  "active",
  "hover-strong",
  "focus",
  "focus-soft",
  "separator-hover-band",
  "separator-hover-line",
  "scroll",
  "accent",
  "accent-bright",
  "highlight",
  "selected-bg",
  "selected-fg",
  "fg-on-fill",
  "up",
  "down",
  "profit",
  "loss",
  "danger",
  "shadow",
  "shadow-dialog",
  "backdrop"
];
var RADIUS_SCALE = { none: 0, sm: 0.5, md: 1, lg: 1.5 };
function chartOf(input) {
  const base = input.base === "light" ? LIGHT_CHART : input.base === void 0 || input.base === "dark" ? DARK_CHART : input.base;
  const colors = input.colors;
  const font = input.font ?? base.fontFamily;
  if (!colors) return { ...base, fontFamily: font };
  const background = colors.background ?? base.background;
  const textColor = colors.text ?? (colors.background ? isDarkColor(background) ? DARK_CHART.textColor : LIGHT_CHART.textColor : base.textColor);
  const surfaceChanged = colors.background !== void 0 || colors.text !== void 0;
  return {
    background,
    textColor,
    gridColor: colors.grid ?? (surfaceChanged ? mix(background, textColor, 0.08) : base.gridColor),
    borderColor: colors.border ?? (surfaceChanged ? mix(background, textColor, 0.14) : base.borderColor),
    upColor: colors.up ?? base.upColor,
    downColor: colors.down ?? base.downColor,
    fontFamily: font
  };
}
function themeId(values) {
  let h = 5381;
  for (let i = 0; i < values.length; i += 1) h = (h << 5) + h + values.charCodeAt(i) | 0;
  return (h >>> 0).toString(36);
}
function inkOn(fill) {
  return (contrastRatio(fill, "#ffffff") ?? 21) >= (contrastRatio(fill, "#000000") ?? 0) ? "#ffffff" : "#000000";
}
function build(input, options) {
  const chart = chartOf(input);
  const tokens = { ...STATIC_TOKENS, ...themeTokens(chart) };
  if (input.radius) {
    const f = RADIUS_SCALE[input.radius];
    for (const name of ["radius-sm", "radius-md", "radius-lg"]) tokens[`--vela-${name}`] = `${Math.round(parseFloat(STATIC_TOKENS[`--vela-${name}`]) * f)}px`;
  }
  const accent = input.accent ?? input.colors?.accent;
  if (accent) {
    tokens["--vela-accent"] = accent;
    tokens["--vela-accent-bright"] = accent;
    tokens["--vela-fg-on-fill"] = inkOn(accent);
  }
  for (const [name, value] of Object.entries(input.tokens ?? {})) if (value !== void 0) tokens[`--vela-${name}`] = value;
  const components = {};
  const partCss = {};
  const dropped = [];
  const entries = Object.entries(input.components ?? {});
  for (const [name, values] of entries) {
    const set = {};
    for (const [key, value] of Object.entries(values)) if (key !== "css" && typeof value === "string") set[key] = value;
    if (Object.keys(set).length) components[name] = set;
    const parts = {};
    for (const [part, text] of Object.entries(values.css ?? {})) {
      if (typeof text !== "string") continue;
      if (options.allowCss) acceptCss(text);
      if (isWrittenCss(text)) parts[part] = text;
      else dropped.push(`components.${name}.css.${part}`);
    }
    if (Object.keys(parts).length) partCss[name] = parts;
  }
  const settings = {};
  if (accent) settings.accent = accent;
  if (input.radius) settings.radius = input.radius;
  if (input.font) settings.font = input.font;
  if (input.tokens) settings.tokens = { ...input.tokens };
  const both = /* @__PURE__ */ new Set([...Object.keys(components), ...Object.keys(partCss)]);
  if (both.size) {
    const merged = {};
    for (const name of both) merged[name] = { ...components[name], ...partCss[name] ? { css: { ...partCss[name] } } : {} };
    settings.components = merged;
  }
  const theme = { id: themeId(JSON.stringify([tokens, components, partCss])), chart, tokens, components, css: partCss, settings };
  return { theme, dropped };
}
var isCssVar = (value) => value.trim().startsWith("var(");
function componentNamed(name) {
  return declaredComponents().get(name) ?? (Object.prototype.hasOwnProperty.call(KIT_COMPONENTS, name) ? KIT_COMPONENTS[name] : void 0);
}
function componentProblems(input) {
  const problems = [];
  for (const [name, values] of Object.entries(input.components ?? {})) {
    const def = componentNamed(name);
    if (!def) {
      problems.push(`components.${name}: no component has that name (declare a component of your own with defineComponent before creating the theme)`);
      continue;
    }
    for (const key of Object.keys(values ?? {})) {
      if (key === "css" || def.settings.includes(key)) continue;
      problems.push(`components.${name}.${key} is not a setting of ${name} (${def.settings.length ? `its settings: ${def.settings.join(", ")}` : "it has none"})`);
    }
    for (const part of Object.keys(values?.css ?? {})) {
      if (!def.parts.includes(part)) problems.push(`components.${name}.css.${part} is not a part of ${name} (its parts: ${def.parts.join(", ")})`);
    }
  }
  return problems;
}
function problemsOf(input, theme) {
  const problems = [];
  const known = new Set(TOKEN_NAMES);
  for (const name of Object.keys(input.tokens ?? {})) if (!known.has(name)) problems.push(`"${name}" is not a token`);
  problems.push(...componentProblems(input));
  const colors = [["accent", input.accent]];
  for (const [k, v] of Object.entries(input.colors ?? {})) colors.push([`colors.${k}`, v]);
  if (typeof input.base === "object") {
    for (const k of CHART_FIELDS) if (k !== "fontFamily") colors.push([`base.${k}`, input.base[k]]);
  }
  for (const [where, value] of colors) {
    if (value !== void 0 && !isCssVar(value) && !parseRgb(value)) problems.push(`${where} "${value}" is not a color the theme can derive from (use #rrggbb or rgb())`);
  }
  const pairs = [
    ["fg", "bg", 4.5],
    ["fg-on-fill", "accent", 3]
  ];
  for (const [ink, fill, min] of pairs) {
    const ratio = contrastRatio(theme.tokens[`--vela-${ink}`] ?? "", theme.tokens[`--vela-${fill}`] ?? "");
    if (ratio !== null && ratio < min) problems.push(`${ink} on ${fill} has a contrast of ${ratio.toFixed(1)}:1 (at least ${min}:1 reads well)`);
  }
  for (const [name, parts] of Object.entries(theme.css)) {
    for (const [part, text] of Object.entries(parts)) {
      const where = `components.${name}.css.${part}`;
      if (/!important/i.test(text)) problems.push(`${where} uses !important, which the custom layer does not need`);
      if (/(^|[\s,>+~(&])\.[a-z_-][\w-]*[^{};]*\{/im.test(text)) problems.push(`${where} targets a class name, which is not part of the component's contract (use its parts and data attributes)`);
      for (const at of text.match(/@[a-z-]+/gi) ?? []) {
        if (!CONDITIONAL.test(at)) problems.push(`${where} declares ${at}, which is left out (declare it in the page's stylesheet and use it from the part)`);
      }
    }
  }
  return problems;
}
var droppedProblem = (where) => `${where} was not written with the css tag and is left out (pass { allowCss: true } to apply CSS loaded from data)`;
function checkTheme(input = {}, options = {}) {
  const { theme, dropped } = build(input, options);
  return [...dropped.map(droppedProblem), ...problemsOf(input, theme)];
}
var warned = /* @__PURE__ */ new Set();
function warn(problems) {
  for (const problem of problems) {
    if (warned.has(problem)) continue;
    warned.add(problem);
    console.warn(`[vela-ui] theme: ${problem}`);
  }
}
function createTheme(input = {}, options = {}) {
  const { theme, dropped } = build(input, options);
  warn([...dropped.map(droppedProblem), ...problemsOf(input, theme)]);
  return theme;
}
var isUiTheme = (theme) => "tokens" in theme && "id" in theme;
var CHART_FIELDS = ["background", "textColor", "gridColor", "borderColor", "upColor", "downColor", "fontFamily"];
var chartKey = (chart) => CHART_FIELDS.map((k) => chart[k]).join("|");
function rootOf(host) {
  const root = host.getRootNode();
  if (root instanceof Document) return root;
  if (typeof ShadowRoot !== "undefined" && root instanceof ShadowRoot) return root;
  return host.ownerDocument;
}
function topLevel(text) {
  const src = text.replace(/\/\*[\s\S]*?\*\//g, "");
  let decls = "";
  const blocks = [];
  let buf = "";
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '"' || c === "'") {
      const end = src.indexOf(c, i + 1);
      const stop = end < 0 ? src.length : end + 1;
      buf += src.slice(i, stop);
      i = stop;
      continue;
    }
    if (c === ";") {
      decls += `${buf.trim()}; `;
      buf = "";
    } else if (c === "{") {
      let depth = 1;
      let j = i + 1;
      while (j < src.length && depth > 0) {
        if (src[j] === "{") depth += 1;
        else if (src[j] === "}") depth -= 1;
        j += 1;
      }
      blocks.push([buf.trim(), src.slice(i + 1, j - 1).trim()]);
      buf = "";
      i = j;
      continue;
    } else {
      buf += c;
    }
    i += 1;
  }
  if (buf.trim()) decls += `${buf.trim()}; `;
  return { decls: decls.trim(), blocks };
}
function selectorList(prelude) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < prelude.length; i += 1) {
    const c = prelude[i];
    if (c === "(" || c === "[") depth += 1;
    else if (c === ")" || c === "]") depth -= 1;
    else if (c === "," && depth === 0) {
      out.push(prelude.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(prelude.slice(start).trim());
  return out.filter(Boolean);
}
var CONDITIONAL = /^@(media|supports|container)\b/i;
function flatPart(scope, text) {
  const { decls, blocks } = topLevel(text);
  const rules = decls ? [`${scope} { ${decls} }`] : [];
  for (const [prelude, body] of blocks) {
    if (prelude.startsWith("@")) {
      if (CONDITIONAL.test(prelude)) rules.push(`${prelude} { ${flatPart(scope, body)} }`);
      continue;
    }
    const list = selectorList(prelude).map((s) => s.includes("&") ? s.split("&").join(scope) : `${scope} ${s}`);
    const inner = topLevel(body);
    if (inner.decls) rules.push(`${list.join(", ")} { ${inner.decls} }`);
  }
  return rules.join(" ");
}
function themeCss(theme, selector = `[data-vela-theme="${theme.id}"]`) {
  const decls = Object.entries(theme.tokens).map(([k, v]) => `${k}: ${v};`);
  for (const [component, settings] of Object.entries(theme.components)) {
    for (const [setting, value] of Object.entries(settings)) decls.push(`--vela-${component}-${setting}: ${value};`);
  }
  const out = [`@layer vela.theme { ${selector} { ${decls.join(" ")} } }`];
  const parts = [];
  for (const [component, byPart] of Object.entries(theme.css)) {
    for (const [part, text] of Object.entries(byPart)) {
      const slot = part === "root" ? component : `${component}-${part}`;
      parts.push(flatPart(`:where(${selector}, ${selector} *):is([data-slot~="${slot}"]):where(:not([hidden]))`, text));
    }
  }
  if (parts.length) out.push(`@layer vela.custom { ${parts.join(" ")} }`);
  return out.join("\n");
}
var MAX_CACHED = 32;
var fromChart = /* @__PURE__ */ new Map();
function themeOfChart(chart) {
  const plain = { background: chart.background, textColor: chart.textColor, gridColor: chart.gridColor, borderColor: chart.borderColor, upColor: chart.upColor, downColor: chart.downColor, fontFamily: chart.fontFamily };
  const key = chart.ui ? `${chartKey(plain)}|${JSON.stringify(chart.ui)}` : chartKey(plain);
  let ui = fromChart.get(key);
  if (!ui) {
    if (fromChart.size >= MAX_CACHED) fromChart.clear();
    ui = createTheme({ ...chart.ui, base: plain });
    fromChart.set(key, ui);
  }
  return ui;
}
var sheets = /* @__PURE__ */ new WeakMap();
function installTheme(ui, root) {
  let byId = sheets.get(root);
  if (!byId) sheets.set(root, byId = /* @__PURE__ */ new Map());
  const id = `vela-theme-${ui.id}`;
  if (byId.get(id)?.isConnected) return;
  const sheet = injectStyles(id, themeCss(ui), root);
  if (sheet) byId.set(id, sheet);
  if (byId.size <= MAX_CACHED) return;
  for (const [other, el] of byId) {
    if (other === id || root.querySelector(`[data-vela-theme="${other.slice("vela-theme-".length)}"]`)) continue;
    el.remove();
    byId.delete(other);
  }
}
function applyTheme(host, theme) {
  const ui = isUiTheme(theme) ? theme : themeOfChart(theme);
  const root = rootOf(host);
  injectLayerOrder(root);
  if (typeof document !== "undefined") installTheme(ui, root);
  host.setAttribute("data-vela-theme", ui.id);
  for (const name in ui.tokens) host.style.removeProperty(name);
  return ui;
}
var STATIC_ID = "vela-ui-tokens";
var STATIC_DECLS = Object.entries(STATIC_TOKENS).map(([k, v]) => `    ${k}: ${v};`).join("\n");
var STATIC_CSS = `
/* Theme-independent tokens on every kit host, at no specificity in the theme layer: a theme's
   own rule (radius scaling) and a host's CSS both override them. */
@layer vela.theme {
:where(.vela-ui, .vela-ui-layer) {
${STATIC_DECLS}
}
/* One scrollbar on every kit surface: thin, a rounded thumb, no track and no arrows, sized and
   colored by the scroll tokens. Chromium and Safari draw it from the ::-webkit-scrollbar parts,
   and setting scrollbar-width or scrollbar-color on an element switches them back to the native
   bar, so those two are for the browsers without the parts. */
:where(.vela-ui, .vela-ui-layer, .vela-ui *, .vela-ui-layer *)::-webkit-scrollbar { width: var(--vela-scroll-size); height: var(--vela-scroll-size); }
:where(.vela-ui, .vela-ui-layer, .vela-ui *, .vela-ui-layer *)::-webkit-scrollbar-track { background: transparent; }
:where(.vela-ui, .vela-ui-layer, .vela-ui *, .vela-ui-layer *)::-webkit-scrollbar-corner { background: transparent; }
:where(.vela-ui, .vela-ui-layer, .vela-ui *, .vela-ui-layer *)::-webkit-scrollbar-thumb { background: var(--vela-scroll); border-radius: var(--vela-scroll-size); }
:where(.vela-ui, .vela-ui-layer, .vela-ui *, .vela-ui-layer *)::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
@supports not selector(::-webkit-scrollbar) {
    :where(.vela-ui, .vela-ui-layer, .vela-ui *, .vela-ui-layer *) { scrollbar-width: thin; scrollbar-color: var(--vela-scroll) transparent; }
}
/* A search field's clear cross in the theme's ink: Chromium and Safari otherwise draw their own,
   blue on some systems. */
:where(.vela-ui, .vela-ui-layer) :where(input[type='search'])::-webkit-search-cancel-button {
    -webkit-appearance: none;
    appearance: none;
    flex: none;
    width: 12px;
    height: 12px;
    margin-inline-start: 4px;
    cursor: pointer;
    background-color: var(--vela-fg-bright);
    -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 2.5l7 7m0-7l-7 7' stroke='%23000' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E") center / contain no-repeat;
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 2.5l7 7m0-7l-7 7' stroke='%23000' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E") center / contain no-repeat;
}
}
.vela-ui, .vela-ui-layer {
    font-family: var(--vela-font, -apple-system, system-ui, sans-serif);
    box-sizing: border-box;
    /* Chrome text (titles, buttons, menus, readouts) is UI, not copy \u2014 never selectable. */
    user-select: none;
    -webkit-user-select: none;
}
/* Unlayered, as the chrome's own controls rely on it; a kit component never declares a
   box-sizing of its own, which this reset would override. */
.vela-ui *, .vela-ui-layer * { box-sizing: border-box; }
/* Text ENTRY is the one exception: selection is part of editing. */
.vela-ui :is(input, textarea), .vela-ui-layer :is(input, textarea) { user-select: text; -webkit-user-select: text; }
/* iOS Safari zooms the page when a focused field is under 16px, and often
   keeps that zoom after the field blurs or a dialog closes. The shell's
   mobile size class is the honest gate \u2014 not a media query \u2014 so an embedded
   chart on a wide desktop still gets the rule when it is in the phone layout.
   Scoped to the kit root so a host page's own [data-layout] is never touched. */
.vela-ui[data-layout='mobile'] :is(input, textarea, select) { font-size: 16px; }
@layer vela.ui {
    .vela-icon { display: inline-flex; align-items: center; flex: none; }
    .vela-icon svg { display: block; }
}
`;
function applyThemeTokens(el, t) {
  applyTheme(el, t);
}
function applyPlotOverlayTokens(host, base, config) {
  const layout = config?.layout;
  const t = layout?.background && layout.textColor ? { ...base, background: layout.background, textColor: layout.textColor } : base;
  applyTheme(host, t);
}
function floatingLayerHost(from, fallback) {
  return from.closest(".vela-ui") ?? fallback ?? from;
}
function ensureUIHost(el, theme) {
  const root = rootOf(el);
  injectLayerOrder(root);
  injectStyles(STATIC_ID, STATIC_CSS, root);
  el.classList.add("vela-ui");
  if (theme) applyTheme(el, theme);
}

export { DARK_CHART, LIGHT_CHART, TOKEN_NAMES, applyPlotOverlayTokens, applyTheme, applyThemeTokens, checkTheme, createTheme, ensureUIHost, floatingLayerHost, themeCss };
