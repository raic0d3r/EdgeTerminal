import { openPopoverTrigger, closeOpenPopovers, Popover } from './chunk-UOMXJYFV.js';
import { ACCENT_BRIGHT, ACCENT, BULLISH, BEARISH, WARNING, NEUTRAL } from './chunk-TNHN6RTC.js';
import { nextUid, runMachine, normalizeProps, spreadProps } from './chunk-GUIYFQ27.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { ownTeardown, disposeWithin } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import * as zagSlider from '@zag-js/slider';

function splitColor(color) {
  const s = String(color ?? "").trim();
  let m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(s);
  if (m) return { hex6: `#${m[1].toLowerCase()}`, alpha: m[2] ? parseInt(m[2], 16) / 255 : 1 };
  m = /^#([0-9a-f]{3})$/i.exec(s);
  if (m) {
    const x = m[1].toLowerCase();
    return { hex6: `#${x[0]}${x[0]}${x[1]}${x[1]}${x[2]}${x[2]}`, alpha: 1 };
  }
  const rgba = /^rgba?\(([^)]+)\)/i.exec(s);
  if (rgba) {
    const p = rgba[1].split(",").map((v) => v.trim());
    const hx = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    const a = p[3] != null ? Math.max(0, Math.min(1, parseFloat(p[3]))) : 1;
    return { hex6: `#${hx(parseInt(p[0] ?? "0", 10))}${hx(parseInt(p[1] ?? "0", 10))}${hx(parseInt(p[2] ?? "0", 10))}`, alpha: a };
  }
  return { hex6: ACCENT_BRIGHT, alpha: 1 };
}
function combineColor(hex6, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  if (a >= 0.999) return hex6;
  return `${hex6}${Math.round(a * 255).toString(16).padStart(2, "0")}`;
}
function blendOver(fg, bg, alpha) {
  const rgb = (c) => {
    const n = parseInt(splitColor(c).hex6.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  const [fr, fgc, fb] = rgb(fg);
  const [br, bgc, bb] = rgb(bg);
  const a = Math.max(0, Math.min(1, alpha));
  const hx = (n) => Math.round(n).toString(16).padStart(2, "0");
  return `#${hx(fr * a + br * (1 - a))}${hx(fgc * a + bgc * (1 - a))}${hx(fb * a + bb * (1 - a))}`;
}
function hslHex(hue, s, l) {
  const sn = s / 100;
  const ln = l / 100;
  const k = (n) => (n + hue / 30) % 12;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n) => ln - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (x) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`;
}
function buildPalette() {
  const grays = [100, 90, 80, 68, 56, 45, 35, 25, 14, 0].map((l) => hslHex(0, 0, l));
  const hues = [4, 28, 50, 96, 140, 174, 200, 224, 270, 322];
  const levels = [
    [82, 56],
    [58, 84],
    [62, 74],
    [66, 62],
    [70, 50],
    [64, 39],
    [54, 29]
  ];
  return [grays, ...levels.map(([s, l]) => hues.map((hue) => hslHex(hue, s, l)))];
}
function transparencyChecker(size) {
  return `repeating-conic-gradient(#9aa0a6 0% 25%, #d3d6da 0% 50%) 0 0 / ${size}px ${size}px`;
}
function colorPickerController(opts = {}) {
  const parsed = splitColor(opts.color ?? ACCENT_BRIGHT);
  let hex6 = parsed.hex6;
  let alpha = parsed.alpha;
  return {
    get hex6() {
      return hex6;
    },
    get alpha() {
      return alpha;
    },
    combined() {
      return combineColor(hex6, alpha);
    },
    setHex(hex) {
      hex6 = splitColor(hex).hex6;
    },
    setAlpha(a) {
      alpha = Math.max(0, Math.min(1, a));
    }
  };
}
var colorPickerDef = defineComponent({
  name: "color-picker",
  parts: ["root", "trigger", "swatch", "content"],
  settings: {
    "swatch-ring": "inset 0 0 0 1px rgba(0, 0, 0, 0.25)",
    "circle-swatch-radius": "2px",
    "content-radius": t.radius.lg
  }
});
var TEXT = {
  opacity: msg("ui.colorPicker.opacity", "Opacity"),
  opacityPercent: msg("ui.colorPicker.opacityPercent", "Opacity (%)")
};
var PALETTE = buildPalette();
var CHECKER = transparencyChecker(10);
var FIELD_CHECKER = transparencyChecker(8);
var recents = [ACCENT, BULLISH, BEARISH, WARNING, NEUTRAL];
function addRecent(hex6) {
  const i = recents.findIndex((c) => c.toLowerCase() === hex6.toLowerCase());
  if (i >= 0) recents.splice(i, 1);
  recents.unshift(hex6);
  if (recents.length > 10) recents.length = 10;
}
var injectStyles = defineStyles(
  "vela-ui-color",
  css`@layer vela.ui{[data-slot=color-picker-swatch]{width:100%;height:100%;box-shadow:${colorPickerDef.vars["swatch-ring"]};border-radius:0;display:block}[data-slot=color-picker-trigger]{border:1px solid ${t.border};background:${t.surface.sunken};cursor:pointer;border-radius:0;flex:none;width:24px;height:24px;padding:2px}[data-slot=color-picker-trigger]:where(:not([hidden])){display:inline-flex}[data-slot=color-picker-trigger]:where([data-shape=circle]){border:1px solid ${t.border.strong};border-radius:${t.radius.sm};background:0 0;width:26px;height:26px;padding:3px;overflow:hidden}[data-slot=color-picker-trigger]:hover{border-color:${t.fg.muted}}[data-slot=color-picker-trigger]:where([data-shape=circle]) [data-slot=color-picker-swatch]{border-radius:${colorPickerDef.vars["circle-swatch-radius"]};box-shadow:none}[data-slot~=color-picker-content]{background:${t.surface.overlay};border:1px solid ${t.border};border-radius:${colorPickerDef.vars["content-radius"]};box-shadow:${t.shadow};padding:10px}}`
);
function buildColorPicker(color, theme, onChange, options = {}) {
  const commit = options.commit ?? "live";
  const i18n = options.i18n ?? kitTranslator();
  const parsed = splitColor(color);
  let curHex = parsed.hex6;
  let curAlpha = parsed.alpha;
  const root = document.createElement("div");
  root.dataset.slot = colorPickerDef.slot("root");
  root.style.cssText = "display:flex;flex-direction:column;gap:9px;width:236px;";
  const grid = document.createElement("div");
  grid.style.cssText = "display:grid;grid-template-columns:repeat(10,1fr);gap:4px;";
  const swatches = [];
  for (const row of PALETTE) {
    for (const c of row) {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.dataset.c = c;
      sw.setAttribute("aria-label", c);
      sw.style.cssText = `width:100%;aspect-ratio:1;border-radius:4px;border:none;cursor:pointer;background:${c};padding:0;`;
      sw.addEventListener("click", (e) => {
        e.stopPropagation();
        pickHex(c);
      });
      grid.appendChild(sw);
      swatches.push(sw);
    }
  }
  const paintSelection = () => {
    for (const sw of swatches) {
      const on = (sw.dataset.c ?? "").toLowerCase() === curHex.toLowerCase();
      sw.setAttribute("aria-pressed", String(on));
      sw.style.outline = on ? `2px solid ${theme.textColor}` : "none";
      sw.style.outlineOffset = "2px";
      sw.style.zIndex = on ? "1" : "";
      sw.style.position = on ? "relative" : "";
    }
  };
  const recentRow = document.createElement("div");
  recentRow.style.cssText = "display:flex;align-items:center;gap:5px;flex-wrap:wrap;border-top:1px solid var(--vela-border);padding-top:9px;";
  const recentSwatches = document.createElement("div");
  recentSwatches.style.cssText = "display:contents;";
  const add = document.createElement("label");
  add.style.cssText = `width:17px;height:17px;border-radius:var(--vela-radius-sm);border:1px dashed var(--vela-border-strong);cursor:pointer;display:flex;align-items:center;justify-content:center;color:${theme.textColor};font:14px ${theme.fontFamily};position:relative;`;
  add.textContent = "+";
  const customInput = document.createElement("input");
  customInput.type = "color";
  customInput.value = curHex;
  customInput.style.cssText = "position:absolute;inset:0;opacity:0;cursor:pointer;";
  customInput.addEventListener("input", () => previewHex(customInput.value));
  customInput.addEventListener("change", () => pickHex(customInput.value, true));
  add.appendChild(customInput);
  recentRow.append(recentSwatches, add);
  const renderRecents = () => {
    recentSwatches.replaceChildren();
    for (const c of recents) {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.setAttribute("aria-label", c);
      sw.style.cssText = `width:17px;height:17px;border-radius:var(--vela-radius-sm);border:1px solid var(--vela-border);cursor:pointer;background:${c};padding:0;`;
      sw.addEventListener("click", (e) => {
        e.stopPropagation();
        pickHex(c);
      });
      recentSwatches.appendChild(sw);
    }
  };
  const opLabel = document.createElement("div");
  opLabel.textContent = textOf(i18n, TEXT.opacity);
  opLabel.style.cssText = `font:11px ${theme.fontFamily};color:var(--vela-fg-muted);`;
  const opRow = document.createElement("div");
  opRow.style.cssText = "display:flex;align-items:center;gap:10px;";
  const track = document.createElement("div");
  track.style.cssText = "flex:1;position:relative;height:13px;border-radius:7px;cursor:pointer;";
  const knob = document.createElement("div");
  knob.style.cssText = "position:absolute;top:50%;width:15px;height:15px;border-radius:50%;background:var(--vela-selected-bg);box-shadow:0 1px 3px rgba(0,0,0,0.55);transform:translate(-50%,-50%);pointer-events:none;";
  track.appendChild(knob);
  const pctBox = document.createElement("input");
  pctBox.type = "text";
  pctBox.inputMode = "numeric";
  pctBox.title = textOf(i18n, TEXT.opacityPercent);
  pctBox.style.cssText = `width:46px;box-sizing:border-box;text-align:center;font:var(--vela-font-size-md) ${theme.fontFamily};color:var(--vela-fg);background:transparent;border:1px solid var(--vela-border);border-radius:5px;padding:3px 4px;outline:none;`;
  pctBox.addEventListener("focus", () => {
    pctBox.style.borderColor = "var(--vela-border-strong)";
    pctBox.select();
  });
  opRow.append(track, pctBox);
  const paintOpacity = () => {
    track.style.background = `linear-gradient(to right, ${curHex}00, ${curHex}ff), ${CHECKER}`;
    knob.style.left = `${curAlpha * 100}%`;
    pctBox.value = `${Math.round(curAlpha * 100)}%`;
  };
  const commitTyped = () => {
    pctBox.style.borderColor = "var(--vela-border)";
    const n = parseFloat(pctBox.value.replace("%", ""));
    if (Number.isFinite(n)) {
      const next = Math.max(0, Math.min(100, n)) / 100;
      if (Math.round(next * 100) !== Math.round(curAlpha * 100)) {
        curAlpha = next;
        paintOpacity();
        emit();
        zagSlider.connect(slider.service, normalizeProps).setValue([next]);
        return;
      }
    }
    paintOpacity();
  };
  pctBox.addEventListener("change", commitTyped);
  pctBox.addEventListener("blur", () => {
    pctBox.style.borderColor = "var(--vela-border)";
    paintOpacity();
  });
  pctBox.addEventListener("keydown", (e) => {
    if (e.key === "Escape") return;
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      commitTyped();
      pctBox.blur();
    }
  });
  const pct = (a) => Math.round(a * 100);
  const sliderId = nextUid("vela-color-opacity");
  let pressed = false;
  const slider = runMachine(
    zagSlider.machine,
    {
      id: sliderId,
      min: 0,
      max: 1,
      step: 0.01,
      defaultValue: [curAlpha],
      thumbAlignment: "center",
      "aria-label": [textOf(i18n, TEXT.opacity)],
      getAriaValueText: ({ value }) => `${pct(value)}%`,
      onValueChange: ({ value: [a] }) => {
        if (a === void 0 || pct(a) === pct(curAlpha)) return;
        curAlpha = a;
        paintOpacity();
        if (commit === "live") emit();
      },
      onValueChangeEnd: ({ value: [a] }) => {
        if (commit !== "release" || !pressed) return;
        pressed = false;
        if (a !== void 0 && pct(a) !== pct(curAlpha)) {
          curAlpha = a;
          paintOpacity();
        }
        emit();
      }
    },
    (service) => {
      const api = zagSlider.connect(service, normalizeProps);
      const own = (props) => {
        const { style: _style, ...rest } = props;
        return rest;
      };
      spreadProps(opRow, own(api.getRootProps()), sliderId);
      spreadProps(track, own(api.getControlProps()), sliderId);
      spreadProps(knob, own(api.getThumbProps({ index: 0 })), sliderId);
    }
  );
  ownTeardown(root, () => slider.stop());
  track.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    pressed = true;
  });
  knob.addEventListener("keydown", () => {
    pressed = true;
  });
  function emit() {
    onChange(combineColor(curHex, curAlpha));
  }
  function previewHex(hex) {
    curHex = splitColor(hex).hex6;
    paintSelection();
    paintOpacity();
    emit();
  }
  function pickHex(hex, custom = false) {
    previewHex(hex);
    addRecent(curHex);
    customInput.value = curHex;
    if (custom) renderRecents();
  }
  renderRecents();
  paintSelection();
  paintOpacity();
  root.append(grid, recentRow, opLabel, opRow);
  return root;
}
function colorField(theme, getVal, onVal, opts) {
  return new ColorField({ ...opts, theme, getVal, onVal }).el;
}
var ColorField = class {
  constructor(opts) {
    injectStyles(document);
    this.theme = opts.theme;
    this.getVal = opts.getVal;
    this.onVal = opts.onVal;
    this.popoverOpts = opts.popover;
    this.placement = opts;
    this.commit = opts.commit;
    this.i18n = opts.i18n ?? kitTranslator();
    const circle = opts.shape === "circle";
    const swatch = h("span", { className: "vela-color-field-swatch", slot: colorPickerDef.slot("swatch") });
    const trigger = h(
      "button",
      {
        className: circle ? "vela-color-field vela-color-field-circle" : "vela-color-field",
        slot: colorPickerDef.slot("trigger"),
        attrs: { type: "button", id: opts.id },
        data: { shape: opts.shape ?? "square" }
      },
      swatch
    );
    this.el = trigger;
    this.swatch = swatch;
    this.paint();
    trigger.addEventListener("vela-sync", () => this.paint());
    trigger.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      trigger.focus({ preventScroll: true });
    });
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      this.toggle();
    });
    this.release = ownTeardown(trigger, () => {
      if (openPopoverTrigger() === trigger) closeOpenPopovers();
    });
  }
  destroy() {
    this.release();
  }
  paint() {
    const v = this.getVal();
    this.swatch.style.background = `linear-gradient(${v}, ${v}), ${FIELD_CHECKER}`;
  }
  toggle() {
    if (openPopoverTrigger() === this.el) {
      closeOpenPopovers();
      return;
    }
    const content = buildColorPicker(
      this.getVal(),
      this.theme,
      (val) => {
        this.onVal(val);
        this.paint();
      },
      { commit: this.commit, i18n: this.i18n }
    );
    const pop = new Popover({
      trigger: this.el,
      theme: this.theme,
      side: this.placement.side,
      align: this.placement.align ?? this.popoverOpts?.align ?? "end",
      sideOffset: this.placement.sideOffset ?? this.popoverOpts?.gap ?? 6,
      alignOffset: this.placement.alignOffset,
      avoidCollisions: this.placement.avoidCollisions,
      collisionPadding: this.placement.collisionPadding,
      host: this.popoverOpts?.host,
      position: this.popoverOpts?.position,
      collisionBoundary: this.placement.collisionBoundary ?? this.popoverOpts?.boundary,
      zIndex: this.popoverOpts?.zIndex,
      className: "vela-color-field-pop",
      slot: colorPickerDef.slot("content"),
      content,
      // A fresh popover per open: closing discards it.
      onClose: () => disposeWithin(content)
    });
    pop.show();
  }
};
function createColorField(props) {
  return new ColorField(props);
}
function closeColorPopover() {
  closeOpenPopovers();
}

export { ColorField, blendOver, buildColorPicker, buildPalette, closeColorPopover, colorField, colorPickerController, colorPickerDef, combineColor, createColorField, hslHex, splitColor, transparencyChecker };
