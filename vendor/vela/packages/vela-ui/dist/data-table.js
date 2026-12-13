import { h, append } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/data-table.ts
var dataTableDef = defineComponent({
  name: "data-table",
  parts: ["root", "table", "head", "sort", "row", "cell", "actions", "empty"],
  settings: { "row-height": "28px", "head-height": "28px", "head-z": "1" }
});
var injectStyles = defineStyles(
  "vela-ui-data-table",
  css`@layer vela.ui{[data-slot=data-table]{height:100%;min-height:0;overflow:auto}[data-slot=data-table-table]{border-collapse:separate;border-spacing:0;width:100%;font-size:12px}[data-slot=data-table-head]{z-index:${dataTableDef.vars["head-z"]};height:${dataTableDef.vars["head-height"]};text-align:start;color:${t.fg.muted};background:${t.surface};border-bottom:1px solid ${t.border.faint};white-space:nowrap;-webkit-user-select:none;user-select:none;padding:0 10px;font-size:11px;font-weight:500;position:sticky;top:0}[data-slot=data-table-head][data-sortable]{cursor:pointer}[data-slot=data-table-head][data-sortable]:hover{color:${t.fg}}[data-slot=data-table-sort]{opacity:.8;margin-inline-start:4px;font-size:9px;display:inline-block}[data-slot=data-table-row]{transition:background ${t.dur.fast} ease}[data-slot=data-table-row]:hover{background:${t.hover}}[data-slot=data-table-row][data-clickable]{cursor:pointer}[data-slot=data-table-cell]{height:${dataTableDef.vars["row-height"]};border-bottom:1px solid ${t.border.faint};white-space:nowrap;color:${t.fg};padding:0 10px}[data-slot=data-table-cell][data-tone=profit]{color:${t.profit}}[data-slot=data-table-cell][data-tone=loss]{color:${t.loss}}[data-slot=data-table-cell][data-tone=muted]{color:${t.fg.muted}}:is([data-slot~=data-table-head],[data-slot~=data-table-cell])[data-align=end]{text-align:end;font-variant-numeric:tabular-nums}:is([data-slot~=data-table-head],[data-slot~=data-table-cell])[data-align=center]{text-align:center}[data-slot=data-table-actions]{opacity:0;transition:opacity ${t.dur.fast} ease;gap:2px}[data-slot=data-table-actions]:where(:not([hidden])){display:inline-flex}[data-slot=data-table-actions]:focus-within,[data-slot=data-table-actions]:is([data-slot=data-table-row]:hover *){opacity:1}}`
);
function createDataTable(props) {
  injectStyles(document);
  let rows = [];
  let sort = props.sort ?? null;
  const table = h("table", { slot: dataTableDef.slot("table") });
  const thead = table.createTHead();
  const tbody = h("tbody");
  const emptyHost = h("div", { slot: dataTableDef.slot("empty") });
  const el = h("div", { className: props.className, slot: dataTableDef.slot("root") }, table, emptyHost);
  table.appendChild(tbody);
  const renderHead = () => {
    const tr = h("tr");
    for (const col of props.columns) {
      const th = h("th", {
        slot: dataTableDef.slot("head"),
        data: { align: col.align ?? null, sortable: !!col.sort, col: col.id },
        attrs: { title: col.title ?? null, scope: "col", "aria-sort": sort?.column === col.id ? sort.dir === "asc" ? "ascending" : "descending" : null },
        text: col.header
      });
      if (col.width) th.style.width = col.width;
      if (col.sort) {
        if (sort?.column === col.id) th.appendChild(h("span", { slot: dataTableDef.slot("sort"), attrs: { "aria-hidden": "true" }, text: sort.dir === "asc" ? "\u25B2" : "\u25BC" }));
        th.addEventListener("click", () => {
          sort = { column: col.id, dir: sort?.column === col.id && sort.dir === "desc" ? "asc" : "desc" };
          renderHead();
          renderBody();
        });
      }
      tr.appendChild(th);
    }
    thead.replaceChildren(tr);
  };
  const renderBody = () => {
    let shown = rows;
    const col = sort ? props.columns.find((c) => c.id === sort.column) : void 0;
    if (sort && col?.sort) {
      const dir = sort.dir === "asc" ? 1 : -1;
      shown = [...rows].sort((a, b) => {
        const va = col.sort(a);
        const vb = col.sort(b);
        return dir * (typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb)));
      });
    }
    const frag = document.createDocumentFragment();
    for (const row of shown) {
      const tr = h("tr", { slot: dataTableDef.slot("row"), data: { key: props.rowKey(row), clickable: !!props.onRowClick } });
      if (props.onRowClick) tr.addEventListener("click", (e) => props.onRowClick(row, e));
      for (const c of props.columns) {
        const td = h("td", { slot: dataTableDef.slot("cell"), data: { align: c.align ?? null, tone: c.tone?.(row) ?? null, col: c.id } });
        append(td, [c.cell(row)]);
        tr.appendChild(td);
      }
      frag.appendChild(tr);
    }
    tbody.replaceChildren(frag);
    const empty = shown.length === 0 && props.empty ? props.empty() : null;
    emptyHost.replaceChildren(...empty ? [empty] : []);
  };
  renderHead();
  return {
    el,
    setRows(next) {
      rows = next;
      renderBody();
    },
    destroy: () => el.remove()
  };
}

export { createDataTable, dataTableDef };
