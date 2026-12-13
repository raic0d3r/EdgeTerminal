import { pageUid } from './chunk-X66RJAIS.js';
import { spreadProps as spreadProps$1, VanillaMachine } from '@zag-js/vanilla';
export { normalizeProps } from '@zag-js/vanilla';

function spreadProps(...[node, attrs, machineId]) {
  const style = attrs["style"];
  if (style === null || typeof style !== "object") return spreadProps$1(node, attrs, machineId);
  const set = {};
  for (const [key, value] of Object.entries(style)) if (value != null) set[key] = value;
  return spreadProps$1(node, { ...attrs, style: set }, machineId);
}
function runMachine(machine, props, render) {
  const m = new VanillaMachine(machine, props);
  const unsub = m.subscribe(render);
  m.start();
  render(m.service);
  return {
    service: m.service,
    flush: () => render(m.service),
    stop: () => {
      unsub();
      m.stop();
    }
  };
}
function nextUid(prefix) {
  return pageUid(prefix);
}

export { nextUid, runMachine, spreadProps };
