import { lookupRootOf } from './chunk-IS3DE3ZC.js';
import { nextUid, runMachine, normalizeProps, spreadProps } from './chunk-GUIYFQ27.js';
import * as collapsible from '@zag-js/collapsible';

function createDisclosure(opts) {
  const id = nextUid("vela-ai-disclosure");
  let api = null;
  let open = opts.defaultOpen ?? false;
  let quiet = null;
  const handle = runMachine(
    collapsible.machine,
    {
      id,
      defaultOpen: open,
      disabled: opts.disabled ?? false,
      getRootNode: () => lookupRootOf(opts.root),
      onOpenChange: (details) => {
        const own = quiet === details.open;
        quiet = null;
        if (!own) opts.onOpenChange?.(details.open);
      }
    },
    (service) => {
      api = collapsible.connect(service, normalizeProps);
      if (quiet === null) open = api.open;
      spreadProps(opts.root, api.getRootProps(), id);
      spreadProps(opts.trigger, api.getTriggerProps(), id);
      spreadProps(opts.content, api.getContentProps(), id);
    }
  );
  return {
    get open() {
      return open;
    },
    setOpen(next) {
      if (!api || next === open) return;
      open = next;
      quiet = next;
      api.setOpen(next);
    },
    stop: () => handle.stop()
  };
}

export { createDisclosure };
