import { nextUid, runMachine, normalizeProps, spreadProps } from './chunk-GUIYFQ27.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { variants } from './chunk-LZWZV2ZS.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { ownTeardown } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { css, defineStyles } from './chunk-XBEL4K33.js';
import * as zagNumber from '@zag-js/number-input';

function clampNumber(n, opts) {
  let v = n;
  if (opts.min !== void 0) v = Math.max(opts.min, v);
  if (opts.max !== void 0) v = Math.min(opts.max, v);
  if (opts.integer) v = Math.round(v);
  return v;
}
function decimalsOf(n) {
  const s = String(n);
  const e = s.search(/[eE]/);
  if (e >= 0) {
    const frac = s.slice(0, e).split(".")[1]?.length ?? 0;
    return Math.max(0, Math.min(20, frac - Number(s.slice(e + 1))));
  }
  return s.split(".")[1]?.length ?? 0;
}
function snapToStep(n, base, step) {
  const d = Math.min(20, Math.max(decimalsOf(base), decimalsOf(step)));
  return Number(n.toFixed(d));
}
function numberInputController(opts) {
  let value = opts.value;
  const integer = opts.integer ?? false;
  const commit = opts.commit ?? "blur";
  const clamp = opts.clamp ?? commit === "blur";
  const step = opts.step ?? (integer ? 1 : 0.1);
  const onChange = opts.onChange;
  const normalize = (raw) => clamp ? clampNumber(raw, { min: opts.min, max: opts.max, integer }) : raw;
  const apply = (raw) => {
    if (!Number.isFinite(raw)) return null;
    const n = normalize(raw);
    if (n !== value) {
      value = n;
      onChange?.(n);
    }
    return n;
  };
  return {
    get value() {
      return value;
    },
    min: opts.min,
    max: opts.max,
    step,
    integer,
    size: opts.size ?? "md",
    commit,
    steppers: opts.steppers ?? commit === "blur",
    clamp,
    disabled: opts.disabled ?? false,
    apply,
    sync(raw) {
      const n = Number.isFinite(raw) ? normalize(raw) : value;
      value = n;
      return n;
    },
    nudge(dir) {
      return apply(snapToStep(value + dir * step, value, step));
    }
  };
}
var numberInputDef = defineComponent({
  name: "number-input",
  parts: ["root", "input", "steps", "step"],
  settings: { radius: t.radius.md, "step-radius": "3px", "focus-ring": `0 0 0 3px ${t.focus.soft}` }
});
var numberInputVariants = variants({ size: ["md", "sm"] });
var TEXT = {
  increase: msg("ui.numberInput.increase", "Increase"),
  decrease: msg("ui.numberInput.decrease", "Decrease")
};
var NUMBER_STYLE_ID = "vela-ui-number-3";
var PLAIN = new Intl.NumberFormat("en-US", { useGrouping: false, maximumFractionDigits: 20 });
var NUMBER_CSS = css`@layer vela.ui{[data-slot=number-input-input]{box-sizing:border-box;border:1px solid ${t.border.strong};border-radius:${numberInputDef.vars.radius};width:100%;height:34px;color:${t.fg.bright};transition:border-color ${t.dur.fast} ease, box-shadow ${t.dur.fast} ease;appearance:textfield;-webkit-user-select:text;user-select:text;background:0 0;outline:2px solid #0000;padding:0 8px;font-family:inherit;font-size:14px}[data-slot=number-input-input]::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}[data-slot=number-input-input]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}[data-slot=number-input-input]:hover{border-color:${t.fg.muted}}[data-slot=number-input-input]:focus{border-color:${t.focus};box-shadow:${numberInputDef.vars["focus-ring"]}}[data-slot=number-input-steps]{inset-inline-end:0;box-sizing:border-box;flex-direction:column;justify-content:center;width:22px;padding-block:2px;padding-inline:0 6px;line-height:0;display:none;position:absolute;top:0;bottom:0}[data-slot=number-input-step]{width:100%;min-height:0;color:${t.fg.muted};border-radius:${numberInputDef.vars["step-radius"]};cursor:pointer;background:0 0;border:none;flex:1;justify-content:center;align-items:center;padding:0;display:flex}[data-slot=number-input-step]:hover{background:${t.hover};color:${t.fg.bright}}[data-slot=number-input-step]>span,[data-slot=number-input-step] svg{width:12px;height:12px;display:block}[data-slot=number-input]{min-width:0;position:relative}[data-slot=number-input]:where(:not([hidden])){display:inline-block}[data-slot=number-input][data-fill]{width:100%}[data-slot=number-input]:not([data-fill]){flex:none;justify-self:start;width:100px}[data-slot=number-input]:not([data-fill])[data-compact]{width:80px}[data-slot=number-input][data-size=sm]{flex:none;width:64px}[data-slot=number-input][data-size=sm][data-compact]{width:56px}[data-slot=number-input][data-size=sm] [data-slot=number-input-input]{background:${t.surface.elev};border-radius:${t.radius.sm};height:28px;color:${t.fg};box-shadow:none;font-size:13px}[data-slot=number-input][data-size=sm] [data-slot=number-input-input]:focus{box-shadow:none}[data-slot=number-input][data-steppers]:hover [data-slot=number-input-input]{padding-inline-end:26px}[data-slot=number-input][data-steppers]:hover [data-slot=number-input-steps]{display:flex}}`;
var injectStyles = defineStyles(NUMBER_STYLE_ID, NUMBER_CSS);
var NumberInput = class {
  constructor(opts) {
    /** The user is typing a value the field commits on blur: the machine's reports of it
     *  are not commits. */
    this.typing = false;
    this.up = null;
    this.down = null;
    injectStyles(document);
    this.i18n = opts.i18n ?? kitTranslator();
    this.ctrl = numberInputController(opts);
    this.placeholderMode = opts.placeholder !== void 0;
    this.emptyValue = opts.emptyValue ?? opts.value;
    this.mid = nextUid("vela-number-input");
    const ni = h("input", { slot: numberInputDef.slot("input"), attrs: { title: opts.title } });
    if (this.placeholderMode) ni.placeholder = opts.placeholder ?? "";
    this.input = ni;
    const commitRaw = (raw) => {
      this.typing = false;
      const n = this.ctrl.apply(raw);
      this.show(n === null ? this.ctrl.value : n);
    };
    ni.addEventListener("input", () => {
      if (this.ctrl.commit === "live" && !this.placeholderMode) {
        const v = Number(ni.value);
        if (ni.value.trim() !== "" && Number.isFinite(v)) this.ctrl.apply(v);
      } else this.typing = true;
    });
    if (this.placeholderMode) {
      ni.addEventListener("change", () => {
        const raw = ni.value.trim() === "" ? this.emptyValue : Number(ni.value);
        commitRaw(Number.isFinite(raw) ? raw : this.emptyValue);
      });
    } else if (this.ctrl.commit !== "live") {
      ni.addEventListener("blur", () => commitRaw(Number(ni.value)));
      ni.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          ni.blur();
        }
      });
    }
    ni.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp" || e.key === "ArrowDown" || e.key === "PageUp" || e.key === "PageDown") this.typing = false;
    });
    const steppers = this.ctrl.steppers ? this.buildSteppers(document) : null;
    this.el = h(
      "div",
      {
        className: "vela-num",
        slot: numberInputDef.slot("root"),
        attrs: numberInputVariants({ size: this.ctrl.size }),
        data: { fill: opts.fill ?? this.ctrl.size !== "sm", compact: opts.compact === true, steppers: this.ctrl.steppers }
      },
      ni,
      steppers
    );
    const clamp = this.ctrl.clamp;
    this.machine = runMachine(
      zagNumber.machine,
      {
        id: this.mid,
        ...opts.id ? { ids: { input: opts.id } } : {},
        defaultValue: this.placeholderMode && opts.value === this.emptyValue ? "" : String(opts.value),
        step: this.ctrl.step,
        ...clamp && this.ctrl.min !== void 0 ? { min: this.ctrl.min } : {},
        ...clamp && this.ctrl.max !== void 0 ? { max: this.ctrl.max } : {},
        clampValueOnBlur: clamp,
        allowOverflow: !clamp,
        disabled: this.ctrl.disabled,
        ...opts.name !== void 0 ? { name: opts.name } : {},
        ...opts.required !== void 0 ? { required: opts.required } : {},
        // Plain numbers, as the field has always shown them: no grouping, every decimal.
        locale: "en-US",
        formatOptions: { useGrouping: false, maximumFractionDigits: 20 },
        // A press on a stepper keeps the focus where it is, and repeats while held.
        focusInputOnChange: false,
        spinOnPress: true,
        translations: { incrementLabel: textOf(this.i18n, TEXT.increase), decrementLabel: textOf(this.i18n, TEXT.decrease) },
        // The steppers' and the arrow keys' steps arrive here, a beat after the press.
        onValueChange: ({ valueAsNumber }) => {
          if (this.typing || !Number.isFinite(valueAsNumber) || valueAsNumber === this.ctrl.value) return;
          commitRaw(valueAsNumber);
        }
      },
      (service) => this.render(service)
    );
    this.release = ownTeardown(this.el, () => this.machine.stop());
  }
  get value() {
    return this.ctrl.value;
  }
  setValue(v) {
    this.typing = false;
    this.show(this.ctrl.sync(v));
  }
  destroy() {
    this.release();
  }
  /** Show `n` in the field: through the machine, so its next render keeps it. */
  show(n) {
    const api = zagNumber.connect(this.machine.service, normalizeProps);
    if (this.placeholderMode && n === this.emptyValue) {
      if (!api.empty) api.clearValue();
      this.input.value = "";
    } else {
      if (api.valueAsNumber !== n) api.setValue(n);
      this.input.value = PLAIN.format(n);
    }
  }
  render(service) {
    const api = zagNumber.connect(service, normalizeProps);
    spreadProps(this.el, api.getRootProps(), this.mid);
    spreadProps(this.input, api.getInputProps(), this.mid);
    if (this.up) spreadProps(this.up, api.getIncrementTriggerProps(), this.mid);
    if (this.down) spreadProps(this.down, api.getDecrementTriggerProps(), this.mid);
  }
  buildSteppers(doc) {
    const mk = (icon) => {
      const b = h("button", { slot: numberInputDef.slot("step"), attrs: { type: "button", tabindex: -1 } }, iconEl(icon, doc));
      b.addEventListener("pointerdown", (e) => e.stopPropagation());
      return b;
    };
    this.up = mk("chevron-up");
    this.down = mk("chevron-down");
    return h("div", { className: "vela-num-step", slot: numberInputDef.slot("steps") }, this.up, this.down);
  }
};
function createNumberInput(props) {
  return new NumberInput(props);
}

export { NUMBER_CSS, NUMBER_STYLE_ID, NumberInput, clampNumber, createNumberInput, numberInputController, numberInputDef, numberInputVariants, snapToStep };
