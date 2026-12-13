import { lookupRootOf } from './chunk-IS3DE3ZC.js';
import { nextUid, runMachine, normalizeProps, spreadProps } from './chunk-GUIYFQ27.js';
import { iconMarkup } from './chunk-SVGQYBMP.js';
import * as clipboard from '@zag-js/clipboard';

function attachCopy(trigger, opts) {
  const id = nextUid("vela-ai-copy");
  const icons = { idle: opts.icon ?? "clone", copied: opts.iconCopied ?? "check" };
  let copied = false;
  const paint = () => {
    const slot = trigger.querySelector("[data-icon]");
    if (slot) slot.innerHTML = iconMarkup(copied ? icons.copied : icons.idle) ?? "";
  };
  const handle = runMachine(
    clipboard.machine,
    () => ({
      id,
      value: opts.value(),
      timeout: opts.timeout ?? 2e3,
      getRootNode: () => lookupRootOf(trigger),
      onStatusChange: () => opts.onCopy?.(opts.value())
    }),
    (service) => {
      const api = clipboard.connect(service, normalizeProps);
      spreadProps(trigger, { ...api.getTriggerProps(), "aria-label": opts.label(api.copied) }, id);
      if (api.copied === copied) return;
      copied = api.copied;
      paint();
      opts.onStatusChange?.(copied);
    }
  );
  return {
    get copied() {
      return copied;
    },
    stop: () => handle.stop()
  };
}

export { attachCopy };
