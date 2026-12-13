import { nextUid, runMachine, normalizeProps, spreadProps } from './chunk-GUIYFQ27.js';
import { ownTeardown } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';
import * as zagSlider from '@zag-js/slider';

var sliderDef = defineComponent({
  name: "slider",
  parts: ["root", "control", "track", "range", "thumb"],
  settings: { "track-height": "4px", "thumb-size": "14px", radius: "999px", "focus-ring": `0 0 0 3px ${t.focus.soft}` }
});
var injectStyles = defineStyles(
  "vela-ui-slider",
  css`@layer vela.ui{[data-slot=slider]{--_thumb:${sliderDef.vars["thumb-size"]};--_track:${sliderDef.vars["track-height"]};box-sizing:border-box;width:100%;min-width:0;padding-inline:calc(var(--_thumb) / 2);position:relative}[data-slot=slider]:where(:not([hidden])){align-items:center;display:flex}[data-slot=slider][data-orientation=vertical]{width:auto;height:100%;padding-inline:0;padding-block:calc(var(--_thumb) / 2);flex-direction:column}[data-slot=slider][data-disabled]{opacity:.5}[data-slot=slider-control]{min-height:var(--_thumb);cursor:pointer;flex:1;align-items:center;display:flex}[data-slot=slider-control][data-orientation=vertical]{min-width:var(--_thumb);flex-direction:column;min-height:0}[data-slot=slider-control][data-disabled]{cursor:default}[data-slot=slider-track]{height:var(--_track);border-radius:${sliderDef.vars.radius};background:${t.border};flex:1;position:relative;overflow:hidden}[data-slot=slider-track][data-orientation=vertical]{width:var(--_track);height:auto}[data-slot=slider-range]{border-radius:inherit;background:${t.selected.bg};height:100%}[data-slot=slider-range][data-orientation=vertical]{width:100%;height:auto}[data-slot=slider-thumb]{width:var(--_thumb);height:var(--_thumb);border:2px solid ${t.bg};background:${t.selected.bg};transition:box-shadow ${t.dur.fast} ease;border-radius:50%;outline:2px solid #0000}[data-slot=slider-thumb]:focus-visible{box-shadow:${sliderDef.vars["focus-ring"]}}}`
);
var SliderImpl = class {
  constructor(props) {
    /** A write from code is in the machine: its reports, down to the end of the change that
     *  always closes a write, are not the user's. */
    this.silent = false;
    injectStyles(document);
    const min = this.min = props.min ?? 0;
    const max = this.max = props.max ?? 100;
    this.current = Math.min(max, Math.max(min, props.defaultValue ?? min));
    this.disabled = props.disabled ?? false;
    this.mid = nextUid("vela-slider");
    this.thumb = h("div", { slot: sliderDef.slot("thumb") });
    this.range = h("div", { slot: sliderDef.slot("range") });
    this.track = h("div", { slot: sliderDef.slot("track") }, this.range);
    this.control = h("div", { slot: sliderDef.slot("control") }, this.track, this.thumb);
    this.input = props.name !== void 0 ? h("input", {}) : null;
    this.el = h("div", { className: props.className ? `vela-slider ${props.className}` : "vela-slider", slot: sliderDef.slot("root") }, this.control, this.input);
    this.machine = runMachine(
      zagSlider.machine,
      () => ({
        id: this.mid,
        ...props.id ? { ids: { thumb: () => props.id } } : {},
        min,
        max,
        step: props.step ?? 1,
        defaultValue: [this.current],
        orientation: props.orientation ?? "horizontal",
        dir: props.dir ?? "ltr",
        disabled: this.disabled,
        // `contain` would measure the thumb, which a slider built before it is on the
        // page cannot do.
        thumbAlignment: "center",
        ...props.name !== void 0 ? { name: props.name } : {},
        ...props.label ? { "aria-label": [props.label] } : {},
        ...props.valueText ? { getAriaValueText: ({ value }) => props.valueText(value) } : {},
        onValueChange: ({ value: [value] }) => {
          if (value === void 0) return;
          this.current = value;
          if (!this.silent) props.onValueChange?.(value);
        },
        onValueChangeEnd: ({ value: [value] }) => {
          if (this.silent) {
            this.silent = false;
            return;
          }
          if (value !== void 0) props.onValueCommit?.(value);
        }
      }),
      (service) => this.render(service)
    );
    this.release = ownTeardown(this.el, () => this.machine.stop());
  }
  get value() {
    return this.current;
  }
  get dragging() {
    return this.api().dragging;
  }
  setValue(value) {
    const next = Math.min(this.max, Math.max(this.min, value));
    if (next === this.current) return;
    this.current = next;
    this.silent = true;
    this.api().setValue([next]);
  }
  setDisabled(disabled) {
    if (disabled === this.disabled) return;
    this.disabled = disabled;
    this.machine.flush();
  }
  destroy() {
    this.release();
  }
  api() {
    return zagSlider.connect(this.machine.service, normalizeProps);
  }
  render(service) {
    const api = zagSlider.connect(service, normalizeProps);
    spreadProps(this.el, api.getRootProps(), this.mid);
    spreadProps(this.control, api.getControlProps(), this.mid);
    spreadProps(this.track, api.getTrackProps(), this.mid);
    spreadProps(this.range, api.getRangeProps(), this.mid);
    spreadProps(this.thumb, api.getThumbProps({ index: 0 }), this.mid);
    if (this.input) spreadProps(this.input, api.getHiddenInputProps({ index: 0 }), this.mid);
  }
};
function createSlider(props = {}) {
  return new SliderImpl(props);
}

export { createSlider, sliderDef };
