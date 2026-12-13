// src/lib/palette.ts
var ACCENT = "#2962ff";
var ACCENT_BRIGHT = "#38c0fd";
var BULLISH = "#089981";
var BEARISH = "#f23645";
var NEUTRAL = "#787b86";
var HIGHLIGHT = "#e0b400";
var WARNING = "#ff9800";
var INFO = "#5b9cf6";
var MARKER = "#ff5d00";
var VALID = "#0ecb81";
var INVALID = "#f6465d";
var SESSION_PRE = WARNING;
var SESSION_POST = ACCENT;
var SESSION_OVERNIGHT = "#9333ea";
var SESSION_OFF = "#9ca3af";
var SERIES_LINE = "#3b82f6";
var CROSSHAIR = "#9aa0ad";
var SLATE_DEEP = "#1e293b";
var SLATE = "#475569";
var CHIP_PLATE = "#595959";
var TRADE_LONG = ACCENT;
var TRADE_SHORT = BEARISH;
var TRADE_EXIT = "#d500f9";
var CATEGORICAL = [ACCENT, BULLISH, BEARISH, WARNING, "#7e57c2", "#26a69a", INFO, "#e573b5"];
function categoricalColor(key) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = h * 31 + key.charCodeAt(i) >>> 0;
  return CATEGORICAL[h % CATEGORICAL.length];
}

export { ACCENT, ACCENT_BRIGHT, BEARISH, BULLISH, CATEGORICAL, CHIP_PLATE, CROSSHAIR, HIGHLIGHT, INFO, INVALID, MARKER, NEUTRAL, SERIES_LINE, SESSION_OFF, SESSION_OVERNIGHT, SESSION_POST, SESSION_PRE, SLATE, SLATE_DEEP, TRADE_EXIT, TRADE_LONG, TRADE_SHORT, VALID, WARNING, categoricalColor };
