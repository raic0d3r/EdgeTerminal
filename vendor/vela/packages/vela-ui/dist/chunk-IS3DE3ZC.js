// src/lib/dom.ts
function lookupRootOf(el) {
  const root = el.getRootNode();
  return "getElementById" in root ? root : el.ownerDocument;
}

export { lookupRootOf };
