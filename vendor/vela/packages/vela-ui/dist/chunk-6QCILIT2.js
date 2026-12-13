// src/lib/t.ts
function tok(name) {
  const prop = `--vela-${name}`;
  const ref = `var(${prop})`;
  return { name: prop, var: ref, toString: () => ref };
}
function group(base, subs) {
  const out = base ? tok(base) : {};
  for (const [key, name] of Object.entries(subs)) out[key] = tok(name);
  return out;
}
var t = {
  space: group(null, { 1: "space-1", 2: "space-2", 3: "space-3", 4: "space-4" }),
  radius: group(null, { sm: "radius-sm", md: "radius-md", lg: "radius-lg" }),
  z: group(null, { tooltip: "z-tooltip", menu: "z-menu", dialog: "z-dialog", popover: "z-popover" }),
  ease: tok("ease"),
  dur: group(null, { fast: "dur-fast", med: "dur-med" }),
  fontSize: group(null, { sm: "font-size-sm", md: "font-size-md", lg: "font-size-lg" }),
  font: tok("font"),
  bg: tok("bg"),
  fg: group("fg", { muted: "fg-muted", faint: "fg-faint", bright: "fg-bright", onFill: "fg-on-fill" }),
  surface: group("surface", { elev: "surface-elev", overlay: "surface-overlay", sunken: "surface-sunken" }),
  border: group("border", { strong: "border-strong", soft: "border-soft", faint: "border-faint" }),
  hover: group("hover", { strong: "hover-strong" }),
  active: tok("active"),
  focus: group("focus", { soft: "focus-soft" }),
  separatorHover: group(null, { band: "separator-hover-band", line: "separator-hover-line" }),
  scroll: group("scroll", { size: "scroll-size" }),
  accent: group("accent", { bright: "accent-bright" }),
  highlight: tok("highlight"),
  selected: group(null, { bg: "selected-bg", fg: "selected-fg" }),
  up: tok("up"),
  down: tok("down"),
  profit: tok("profit"),
  loss: tok("loss"),
  danger: tok("danger"),
  shadow: group("shadow", { dialog: "shadow-dialog" }),
  backdrop: tok("backdrop")
};
function tokenNames() {
  const names = [];
  const walk = (v) => {
    if (!v || typeof v !== "object") return;
    const name = v.name;
    if (typeof name === "string") names.push(name);
    for (const [k, sub] of Object.entries(v)) if (k !== "name" && k !== "var") walk(sub);
  };
  walk(t);
  return names;
}

export { t, tokenNames };
