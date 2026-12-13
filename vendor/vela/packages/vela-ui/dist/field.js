import { TextArea } from './chunk-ALAHGSLC.js';
import { NumberInput } from './chunk-QJLSM47F.js';
import { Select } from './chunk-4Y445OUX.js';
import { widthField } from './chunk-UMXF5AG7.js';
import { Input } from './chunk-5BJV5FY5.js';
import { Checkbox } from './chunk-4TN62DVW.js';
import { ColorField } from './chunk-WDRCMHRY.js';
import './chunk-UOMXJYFV.js';
import './chunk-J2QJATCD.js';
import './chunk-S7USVSYP.js';
import './chunk-RSVT6IJV.js';
import './chunk-JQDXHHMA.js';
import './chunk-TNHN6RTC.js';
import './chunk-3Q32K4PE.js';
import './chunk-GUIYFQ27.js';
import './chunk-SVGQYBMP.js';
import './chunk-LZWZV2ZS.js';
import './chunk-FVH6L7FM.js';
import './chunk-FN2BUFNM.js';
import { disposeWithin } from './chunk-A72NWYNP.js';
import './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import { injectStyles } from './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/field.ts
var FIELD_GAP_PX = 16;
function fieldGridColumns(variant, mobile) {
  if (variant === "inputs") return mobile ? "minmax(0,1fr) auto" : "max-content 1fr";
  return mobile ? "minmax(0,1fr) max-content" : "max-content max-content";
}
var fieldDef = defineComponent({
  name: "field",
  parts: ["grid", "row", "span", "label", "cell", "bool", "stacked", "stacked-head", "inline", "inline-item", "toggle-label", "section", "sep"]
});
var GAP = `${FIELD_GAP_PX}px`;
var injectFieldStyles = defineStyles(
  "vela-ui-field",
  css`@layer vela.ui{[data-slot~=field-grid]{align-content:start;align-items:center;column-gap:${GAP};row-gap:${GAP}}[data-slot~=field-grid]:where(:not([hidden])){display:grid}[data-slot~=field-grid][data-variant=inputs]{grid-template-columns:max-content 1fr}[data-slot~=field-grid][data-variant=inputs][data-mobile]{grid-template-columns:minmax(0,1fr) auto}[data-slot~=field-grid][data-variant=settings]{grid-template-columns:max-content max-content;column-gap:12px}[data-slot~=field-grid][data-variant=settings][data-mobile]{grid-template-columns:minmax(0,1fr) max-content}[data-slot~=field-row]:where(:not([hidden])){display:contents}[data-slot~=field-span]{grid-column:1/-1}[data-slot~=field-label]{opacity:.9;white-space:nowrap;text-overflow:ellipsis;font-size:14px;overflow:hidden}[data-slot~=field-label][data-size=sm]{font-size:inherit;opacity:.85}[data-slot~=field-cell]{justify-self:start;align-items:center;gap:8px;display:flex}[data-slot~=field-bool]:where(:not([hidden])){align-items:center;gap:8px;min-height:22px;display:flex}[data-slot~=field-stacked]:where(:not([hidden])){flex-direction:column;gap:8px;display:flex}[data-slot~=field-stacked-head]{justify-content:center;align-items:center;gap:8px;display:flex}[data-slot~=field-inline]:where(:not([hidden])){flex-wrap:wrap;align-items:center;gap:12px;display:flex}[data-slot~=field-inline-item],[data-slot~=field-toggle-label]{align-items:center;gap:8px;display:flex}[data-slot~=field-section]{font-size:${t.fontSize.sm};letter-spacing:.05em;text-transform:uppercase;color:${t.fg.muted};grid-column:1/-1;margin:24px 0 0;padding-bottom:8px;font-weight:700}[data-slot~=field-section][data-variant=inputs]{margin:0;padding:20px 0 8px;font-size:11px;font-weight:600}[data-slot~=field-section][data-variant=inputs][data-first]{padding-top:4px}[data-slot~=field-section][data-info]:where(:not([hidden])){align-items:center;gap:6px;display:flex}[data-slot~=field-sep]{grid-column:1/-1;height:14px}}`
);
var DIM_CSS = ".vela-field-dim { opacity: 0.4 !important; pointer-events: none !important; }";
function injectStyles2(doc) {
  injectFieldStyles(doc);
  injectStyles("vela-ui-field-dim", DIM_CSS, doc);
}
function cls(el, ...parts) {
  el.className = parts.map((p) => `vela-field-${p}`).join(" ");
  el.setAttribute("data-slot", parts.map((p) => fieldDef.slot(p)).join(" "));
}
function fieldGrid(opts = {}) {
  injectStyles2(document);
  const el = document.createElement("div");
  cls(el, "grid");
  const variant = opts.variant ?? "inputs";
  el.dataset.variant = variant;
  if (opts.mobile) el.dataset.mobile = "";
  el.style.gridTemplateColumns = fieldGridColumns(variant, opts.mobile === true);
  return el;
}
function fieldSection(title, opts = {}) {
  injectStyles2(document);
  const el = document.createElement("div");
  cls(el, "section");
  if (opts.variant) el.dataset.variant = opts.variant;
  if (opts.first) el.dataset.first = "";
  el.textContent = title;
  if (opts.info) {
    el.dataset.info = "";
    el.appendChild(opts.info);
  }
  return el;
}
function fieldSeparator() {
  injectStyles2(document);
  const el = document.createElement("div");
  cls(el, "sep");
  return el;
}
function labelEl(text, opts) {
  const el = document.createElement("span");
  cls(el, "label");
  if (opts.size) el.dataset.size = opts.size;
  el.textContent = text;
  const id = opts.id;
  if (id) {
    el.id = `${id}--title`;
    queueMicrotask(() => {
      el.ownerDocument.getElementById(id)?.setAttribute("aria-labelledby", el.id);
    });
  }
  return el;
}
function asList(control) {
  if (!control) return [];
  return Array.isArray(control) ? control : [control];
}
function applyClass(el, extra) {
  if (extra) {
    for (const c of extra.split(/\s+/)) if (c) el.classList.add(c);
  }
}
function dimControls(controls, on) {
  for (const c of controls) {
    if (c.dataset.sdSelfGated === "1") continue;
    c.classList.toggle("vela-field-dim", !on);
  }
}
function fieldRow(opts) {
  injectStyles2(document);
  const size = opts.labelSize;
  if (opts.inline) {
    const wrap2 = document.createElement("div");
    cls(wrap2, "span", "inline");
    for (const item of opts.inline) {
      const it = document.createElement("div");
      cls(it, "inline-item");
      if (item.toggleFirst) it.style.flexDirection = "row-reverse";
      if (item.label) {
        it.appendChild(labelEl(item.label, { id: item.id, size }));
      }
      if (item.fit) it.appendChild(item.control);
      else {
        const cw = document.createElement("div");
        cw.style.width = "100px";
        cw.appendChild(item.control);
        it.appendChild(cw);
      }
      wrap2.appendChild(it);
    }
    if (opts.info) wrap2.appendChild(opts.info);
    applyClass(wrap2, opts.className);
    return wrap2;
  }
  if (opts.bool) {
    const wrap2 = document.createElement("div");
    cls(wrap2, "span", "bool");
    const sw = new Checkbox({
      id: opts.toggle?.id ?? opts.id,
      checked: opts.toggle?.checked ?? false,
      size: "md",
      tone: "bright",
      onCheckedChange: (v) => opts.toggle?.onChange(v)
    });
    wrap2.append(sw.el, labelEl(opts.label, { id: opts.toggle?.id ?? opts.id, size }));
    if (opts.info) wrap2.appendChild(opts.info);
    if (opts.toggle?.get) {
      const get = opts.toggle.get;
      wrap2.addEventListener("vela-sync", () => {
        sw.setChecked(get());
      });
    }
    applyClass(wrap2, opts.className);
    return wrap2;
  }
  if (opts.stacked) {
    const wrap2 = document.createElement("div");
    cls(wrap2, "span", "stacked");
    const head = document.createElement("div");
    cls(head, "stacked-head");
    head.appendChild(labelEl(opts.label, { id: opts.id, size }));
    if (opts.info) head.appendChild(opts.info);
    wrap2.appendChild(head);
    for (const c of asList(opts.control)) wrap2.appendChild(c);
    applyClass(wrap2, opts.className);
    return wrap2;
  }
  const wrap = document.createElement("div");
  cls(wrap, "row");
  const controls = asList(opts.control);
  if (opts.toggle) {
    const left = document.createElement("div");
    cls(left, "toggle-label");
    const sw = new Checkbox({
      id: opts.toggle.id ?? opts.id,
      checked: opts.toggle.checked,
      size: "md",
      tone: "bright",
      onCheckedChange: (v) => {
        opts.toggle.onChange(v);
        if (controls.length > 0) dimControls(controls, v);
      }
    });
    left.append(sw.el, labelEl(opts.label, { id: opts.toggle.id ?? opts.id, size }));
    wrap.appendChild(left);
    if (controls.length > 0) dimControls(controls, opts.toggle.checked);
    if (opts.toggle.get) {
      const get = opts.toggle.get;
      wrap.addEventListener("vela-sync", () => {
        const v = get();
        sw.setChecked(v);
        if (controls.length > 0) dimControls(controls, v);
      });
    }
  } else {
    wrap.appendChild(labelEl(opts.label, { id: opts.id, size }));
  }
  const cell = document.createElement("div");
  cls(cell, "cell");
  if (opts.controlWidth != null && controls.length === 1 && !opts.fit) {
    const cw = document.createElement("div");
    cw.style.width = `${opts.controlWidth}px`;
    cw.appendChild(controls[0]);
    cell.appendChild(cw);
  } else {
    for (const c of controls) cell.appendChild(c);
  }
  if (opts.info) cell.appendChild(opts.info);
  wrap.appendChild(cell);
  applyClass(wrap, opts.className);
  return wrap;
}
function buildFieldControl(desc) {
  if (desc.kind === "number") {
    const ni = new NumberInput({
      id: desc.id,
      value: desc.value,
      min: desc.min,
      max: desc.max,
      step: desc.step,
      integer: desc.integer,
      size: "md",
      fill: desc.fill,
      compact: desc.compact,
      commit: desc.commit,
      steppers: desc.steppers,
      clamp: desc.clamp,
      placeholder: desc.placeholder,
      emptyValue: desc.emptyValue,
      title: desc.title,
      onChange: desc.onChange
    });
    if (desc.sync) {
      const sync = desc.sync;
      ni.el.addEventListener("vela-sync", () => {
        ni.setValue(sync());
      });
    }
    return { el: ni.el, setValue: (v) => ni.setValue(Number(v)), destroy: () => ni.destroy() };
  }
  if (desc.kind === "select") {
    const sel = new Select({
      id: desc.id,
      options: desc.options,
      value: desc.value,
      size: "md",
      fill: desc.fill,
      theme: desc.theme,
      list: desc.list,
      onValueChange: desc.onChange
    });
    if (desc.title) sel.el.title = desc.title;
    if (desc.sync) {
      const sync = desc.sync;
      sel.el.addEventListener("vela-sync", () => {
        sel.setValue(sync());
      });
    }
    return { el: sel.el, setValue: (v) => sel.setValue(String(v)), destroy: () => sel.destroy() };
  }
  if (desc.kind === "switch") {
    const sw = new Checkbox({
      id: desc.id,
      checked: desc.checked,
      size: "md",
      tone: "bright",
      onCheckedChange: desc.onChange
    });
    if (desc.sync) {
      const sync = desc.sync;
      sw.el.addEventListener("vela-sync", () => {
        sw.setChecked(sync());
      });
    }
    return { el: sw.el, setValue: (v) => sw.setChecked(Boolean(v)), destroy: () => sw.destroy() };
  }
  if (desc.kind === "color") {
    const field = new ColorField({
      theme: desc.theme,
      getVal: desc.get,
      onVal: desc.onChange,
      shape: "circle",
      id: desc.id,
      popover: desc.popover,
      commit: desc.commit
    });
    if (desc.title) field.el.title = desc.title;
    return { el: field.el, destroy: () => field.destroy() };
  }
  if (desc.kind === "text") {
    const tf = new Input({
      id: desc.id,
      value: desc.value,
      size: "md",
      fill: desc.fill,
      onChange: desc.onChange
    });
    if (desc.placeholder) tf.input.placeholder = desc.placeholder;
    if (desc.sync) {
      const sync = desc.sync;
      tf.el.addEventListener("vela-sync", () => {
        tf.setValue(sync());
      });
    }
    return { el: tf.el, setValue: (v) => tf.setValue(String(v)), destroy: () => tf.destroy() };
  }
  if (desc.kind === "textarea") {
    const ta = new TextArea({
      id: desc.id,
      value: desc.value,
      rows: desc.rows,
      autoGrow: desc.autoGrow,
      maxLines: desc.maxLines,
      placeholder: desc.placeholder,
      onChange: desc.onChange
    });
    if (desc.sync) {
      const sync = desc.sync;
      ta.el.addEventListener("vela-sync", () => {
        ta.setValue(sync());
      });
    }
    return { el: ta.el, setValue: (v) => ta.setValue(String(v)), destroy: () => ta.destroy() };
  }
  const el = widthField(desc.theme, desc.get, desc.onChange);
  if (desc.title) el.title = desc.title;
  return { el, destroy: () => disposeWithin(el) };
}

export { FIELD_GAP_PX, buildFieldControl, fieldDef, fieldGrid, fieldGridColumns, fieldRow, fieldSection, fieldSeparator };
