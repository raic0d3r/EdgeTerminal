import { pageState } from './chunk-X66RJAIS.js';

// src/lib/kit-text.ts
var scope = pageState("kit-text@1", () => ({ current: null }));
function withKitTranslator(i18n, build) {
  const previous = scope.current;
  scope.current = i18n ?? null;
  try {
    return build();
  } finally {
    scope.current = previous;
  }
}
function kitTranslator() {
  return scope.current;
}

export { kitTranslator, withKitTranslator };
