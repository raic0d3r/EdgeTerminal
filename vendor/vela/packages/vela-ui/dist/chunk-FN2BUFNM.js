// src/lib/i18n.ts
function msg(id, defaultMessage) {
  return Object.freeze({ id, defaultMessage });
}
function textOf(i18n, message) {
  if (i18n) return i18n.t(message);
  return typeof message === "string" ? message : message.defaultMessage;
}

export { msg, textOf };
