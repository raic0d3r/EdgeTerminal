import { zagPositioning, splitPlacement } from './chunk-3Q32K4PE.js';
import { normalizeProps, nextUid, runMachine, spreadProps } from './chunk-GUIYFQ27.js';
import { ownTeardown } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import * as tooltip from '@zag-js/tooltip';

function tooltipController(opts = {}) {
  return {
    machine: tooltip.machine,
    props: {
      id: nextUid("vela-tooltip"),
      openDelay: opts.openDelay ?? 0,
      closeDelay: opts.closeDelay ?? 0,
      interactive: opts.interactive ?? false,
      ids: opts.triggerId ? { trigger: opts.triggerId } : void 0,
      positioning: zagPositioning(opts, opts.placement ? splitPlacement(opts.placement) : { side: "top", align: "center" })
    },
    connect: (service) => tooltip.connect(service, normalizeProps)
  };
}
var tooltipDef = defineComponent({
  name: "tooltip",
  parts: ["positioner", "content"],
  settings: { radius: t.radius.md }
});
var injectStyles = defineStyles(
  "vela-ui-tooltip",
  css`@layer vela.ui{[data-slot=tooltip-content]{background:${t.bg};color:${t.fg};border:1px solid ${t.border.soft};border-radius:${tooltipDef.vars.radius};box-shadow:${t.shadow};font-size:${t.fontSize.md};padding:${t.space[1]} ${t.space[2]};pointer-events:none;max-width:280px;z-index:${t.z.tooltip};line-height:1.4}[data-slot=tooltip-content][data-interactive]{pointer-events:auto}[data-slot=tooltip-content][data-state=open]{animation:vela-tooltip-in ${t.dur.fast} ease}@keyframes vela-tooltip-in{0%{opacity:0;transform:scale(.97)}to{opacity:1;transform:scale(1)}}}`
);
function resolveHost(trigger, host) {
  return host ?? trigger.closest(".vela-ui") ?? trigger.ownerDocument.body;
}
var Tooltip = class {
  constructor(trigger, opts) {
    this.trigger = trigger;
    const doc = trigger.ownerDocument;
    injectStyles(doc);
    this.content = h("div", { className: "vela-tooltip", slot: tooltipDef.slot("content") });
    this.positioner = h("div", { className: "vela-ui-layer", slot: tooltipDef.slot("positioner") }, this.content);
    resolveHost(trigger, opts.host).appendChild(this.positioner);
    this.setContent(opts.content);
    const ctrl = tooltipController(opts);
    const mid = String(ctrl.props.id);
    if (opts.triggerId) trigger.id = opts.triggerId;
    this.handle = runMachine(ctrl.machine, ctrl.props, (service) => {
      const api = ctrl.connect(service);
      spreadProps(trigger, api.getTriggerProps(), mid);
      spreadProps(this.positioner, api.getPositionerProps(), mid);
      spreadProps(this.content, api.getContentProps(), mid);
    });
    this.release = ownTeardown(trigger, () => {
      this.handle.stop();
      this.positioner.remove();
      this.trigger.removeAttribute("data-scope");
    });
  }
  setContent(content) {
    this.content.replaceChildren(typeof content === "function" ? content() : content);
  }
  destroy() {
    this.release();
  }
};
function createTooltip(props) {
  return new Tooltip(props.trigger, props);
}

export { Tooltip, createTooltip, tooltipController, tooltipDef };
