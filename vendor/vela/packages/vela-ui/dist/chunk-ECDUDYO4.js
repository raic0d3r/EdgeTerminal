// src/lib/media.ts
function mediaCategory(attachment) {
  if (attachment.kind === "source") return "source";
  const type = attachment.mediaType ?? "";
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("audio/")) return "audio";
  if (type.startsWith("application/") || type.startsWith("text/")) return "document";
  return "unknown";
}
function attachmentLabel(attachment) {
  if (attachment.kind === "source") return attachment.title || attachment.filename || "Source";
  return attachment.filename || (mediaCategory(attachment) === "image" ? "Image" : "Attachment");
}
var MEDIA_ICONS = {
  image: "ai-image",
  video: "ai-video",
  audio: "ai-audio",
  document: "ai-file",
  source: "ai-globe",
  unknown: "ai-attach"
};
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("The file could not be read."));
    reader.readAsDataURL(file);
  });
}
function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 100 ? Math.round(value) : Math.round(value * 10) / 10} ${units[unit]}`;
}
var SAFE_LINK = /^(?:https?:|mailto:|tel:)/i;
function safeUrl(href) {
  const url = href.trim().replace(/[\u0000-\u001f\u007f\s]+/g, "");
  if (!url) return null;
  if (SAFE_LINK.test(url)) return url;
  return /^[a-z][a-z0-9+.-]*:/i.test(url) ? null : url;
}
function hostOf(url) {
  try {
    return new URL(url).host || url;
  } catch {
    return url;
  }
}

export { MEDIA_ICONS, attachmentLabel, fileToDataUrl, formatBytes, hostOf, mediaCategory, safeUrl };
