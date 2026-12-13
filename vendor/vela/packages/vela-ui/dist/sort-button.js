import { nextUid } from './chunk-GUIYFQ27.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { variants } from './chunk-LZWZV2ZS.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/sort-button.ts
var sortButtonDef = defineComponent({
  name: "sort-button",
  parts: ["root", "icon", "state"],
  settings: { radius: t.radius.sm }
});
var sortButtonVariants = variants({ align: ["start", "end"] });
var TEXT = {
  asc: msg("ui.sortButton.ascending", "sorted ascending"),
  desc: msg("ui.sortButton.descending", "sorted descending")
};
var injectStyles = defineStyles(
  "vela-ui-sort-button",
  css`@layer vela.ui{[data-slot=sort-button]:where(:not([hidden])){all:unset;box-sizing:border-box;border-radius:${sortButtonDef.vars.radius};max-width:100%;color:${t.fg.muted};white-space:nowrap;cursor:pointer;-webkit-user-select:none;user-select:none;transition:color ${t.dur.fast} ease;align-items:center;gap:3px;font-size:11px;font-weight:500;display:inline-flex}[data-slot=sort-button]:where(:not([hidden]))[data-align=end]{text-align:end;justify-content:flex-end}[data-slot=sort-button]:where(:not([hidden])):disabled{cursor:default;opacity:.5}[data-slot=sort-button]:where(:not([hidden])):focus-visible{outline:2px solid ${t.focus};outline-offset:1px}[data-slot=sort-button]:where(:not([hidden])):not(:disabled):hover,[data-slot=sort-button]:where(:not([hidden]))[data-direction]{color:${t.fg.bright}}[data-slot=sort-button-icon]{flex:none;width:1em;height:1em;font-size:11px;line-height:0}[data-slot=sort-button-icon]>svg{width:100%;height:100%}[data-slot=sort-button-state]{clip-path:inset(50%);white-space:nowrap;width:1px;height:1px;position:absolute;overflow:hidden}}`
);
var SortButtonImpl = class {
  constructor(props) {
    this.props = props;
    injectStyles(document);
    this.i18n = props.i18n ?? kitTranslator();
    this.current = props.direction ?? null;
    const stateId = nextUid("vela-sort");
    this.state = h("span", { slot: sortButtonDef.slot("state"), attrs: { id: stateId } });
    this.el = h(
      "button",
      {
        className: props.className,
        slot: sortButtonDef.slot("root"),
        attrs: { type: "button", title: props.title ?? null, "aria-label": props.label, "aria-describedby": stateId, ...sortButtonVariants(props) },
        on: { click: () => this.step() }
      },
      props.label,
      this.state
    );
    this.el.disabled = props.disabled ?? false;
    this.paint();
  }
  get direction() {
    return this.current;
  }
  setDirection(direction) {
    this.current = direction;
    this.paint();
  }
  setDisabled(disabled) {
    this.el.disabled = disabled;
  }
  destroy() {
  }
  step() {
    const first = this.props.firstDirection ?? "desc";
    const second = first === "desc" ? "asc" : "desc";
    const clearable = this.props.clearable ?? true;
    this.current = this.current === null ? first : this.current === first ? second : clearable ? null : first;
    this.paint();
    this.props.onSortChange?.(this.current);
  }
  paint() {
    const dir = this.current;
    this.el.querySelector(`[data-slot="${sortButtonDef.slot("icon")}"]`)?.remove();
    if (dir) {
      const icon = iconEl(dir === "asc" ? "arrow-up" : "arrow-down", document);
      icon.dataset.slot = sortButtonDef.slot("icon");
      this.state.before(icon);
    }
    this.el.toggleAttribute("data-direction", dir !== null);
    if (dir) this.el.dataset.direction = dir;
    this.state.textContent = dir ? textOf(this.i18n, TEXT[dir]) : "";
  }
};
function createSortButton(props) {
  return new SortButtonImpl(props);
}

export { createSortButton, sortButtonDef, sortButtonVariants };
