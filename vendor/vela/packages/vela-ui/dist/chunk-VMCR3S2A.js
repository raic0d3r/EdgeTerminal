import { pageState } from './chunk-X66RJAIS.js';

// src/lib/define.ts
var declared = () => pageState("component-defs@1", () => /* @__PURE__ */ new Map());
function declaredComponents() {
  return declared();
}
function defineComponent(def) {
  const vars = {};
  for (const [key, fallback] of Object.entries(def.settings ?? {})) {
    vars[key] = `var(--vela-${def.name}-${key}, ${String(fallback)})`;
  }
  declared().set(def.name, { parts: def.parts, settings: Object.keys(vars) });
  return {
    name: def.name,
    parts: def.parts,
    slot: (part) => part === "root" ? def.name : `${def.name}-${part}`,
    vars
  };
}

export { declaredComponents, defineComponent };
