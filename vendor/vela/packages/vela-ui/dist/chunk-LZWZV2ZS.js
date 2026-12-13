// src/lib/variants.ts
function variants(spec) {
  const keys = Object.keys(spec);
  const attrs = keys.map((key) => `data-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`);
  const resolve = (values = {}) => {
    const out = {};
    for (const key of keys) out[key] = values[key] ?? spec[key][0];
    return out;
  };
  const fn = (values = {}) => {
    const out = {};
    for (let i = 0; i < keys.length; i += 1) out[attrs[i]] = values[keys[i]] ?? spec[keys[i]][0];
    return out;
  };
  return Object.assign(fn, { spec, resolve });
}

export { variants };
