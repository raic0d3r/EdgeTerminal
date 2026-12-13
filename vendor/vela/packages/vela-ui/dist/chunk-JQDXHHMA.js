import { HIGHLIGHT, ACCENT_BRIGHT, ACCENT } from './chunk-TNHN6RTC.js';
import { isDarkColor, mix, withAlpha } from './chunk-BXMWQIBO.js';

// src/lib/tokens.ts
var STATIC_TOKENS = {
  "--vela-space-1": "4px",
  "--vela-space-2": "8px",
  "--vela-space-3": "12px",
  "--vela-space-4": "16px",
  "--vela-radius-sm": "4px",
  "--vela-radius-md": "6px",
  "--vela-radius-lg": "10px",
  "--vela-z-tooltip": "60",
  "--vela-z-menu": "50",
  "--vela-z-dialog": "40",
  // Form popovers portal to <body> (or a chart host) and must sit above a dialog
  // whose own stacking context may be nested inside the chart container.
  "--vela-z-popover": "6000",
  "--vela-ease": "cubic-bezier(0.22, 1, 0.36, 1)",
  "--vela-dur-fast": "90ms",
  "--vela-dur-med": "160ms",
  "--vela-font-size-sm": "11px",
  "--vela-font-size-md": "12px",
  "--vela-font-size-lg": "14px",
  "--vela-scroll-size": "5px"
};
function themeTokens(t) {
  const dark = isDarkColor(t.background);
  const wash = (a) => dark ? `rgba(255,255,255,${a})` : withAlpha(t.textColor, a + 0.02);
  const elevated = mix(t.background, dark ? "#ffffff" : t.textColor, dark ? 0.03 : 0.05);
  return {
    "--vela-font": t.fontFamily,
    "--vela-bg": t.background,
    // Chrome text is slightly brighter than the chart's own axis text, which is
    // deliberately recessive; the chart keeps using `t.textColor` directly.
    "--vela-fg": dark ? "#d1d4dc" : t.textColor,
    "--vela-fg-muted": dark ? "#868a96" : withAlpha(t.textColor, 0.62),
    "--vela-fg-faint": withAlpha(t.textColor, 0.35),
    "--vela-fg-bright": dark ? "#f0f3fa" : "#000000",
    "--vela-surface": t.background,
    // Panels and menus float ABOVE the chart, so their surface is the wash flattened onto
    // the chart background — opaque, or candles read through the panel.
    "--vela-surface-elev": elevated,
    "--vela-surface-overlay": elevated,
    // Recessed fields (inputs, selects) read as cut INTO their panel, so they fall back
    // to the chart surface and are separated from the panel by their border alone.
    "--vela-surface-sunken": t.background,
    "--vela-border": t.borderColor,
    "--vela-border-strong": dark ? "#34353b" : withAlpha(t.textColor, 0.28),
    "--vela-border-soft": t.borderColor,
    // Barely-there rules INSIDE a panel (row separators), where a full border would
    // chop the list into boxes.
    "--vela-border-faint": withAlpha(t.textColor, 0.08),
    "--vela-hover": wash(0.06),
    "--vela-active": wash(0.1),
    // A deliberately stronger hover for rows inside an already-tinted surface (menu
    // items in an active flyout), where the normal wash would not separate from it.
    "--vela-hover-strong": wash(0.16),
    "--vela-focus": withAlpha(t.textColor, 0.5),
    "--vela-focus-soft": withAlpha(t.textColor, 0.12),
    // Separator hover — the SAME wash the chart's pane separators paint on hover
    // (soft full-thickness band + solid 2px center line), so DOM-drawn dividers
    // (the workspace grid) and canvas-drawn ones read as one family.
    "--vela-separator-hover-band": withAlpha(t.textColor, 0.1),
    "--vela-separator-hover-line": withAlpha(t.textColor, 0.55),
    // A scrollbar thumb is a border-weight line: present, never louder than the content.
    "--vela-scroll": t.borderColor,
    "--vela-accent": ACCENT,
    "--vela-accent-bright": ACCENT_BRIGHT,
    "--vela-highlight": HIGHLIGHT,
    // The inverse chip: a filled selected state (active tab, ticked checkbox). Its ink
    // must contrast the fill, so the pair flips together with the theme.
    "--vela-selected-bg": dark ? "#f0f3fa" : t.textColor,
    "--vela-selected-fg": dark ? t.background : "#ffffff",
    // Fixed ink for saturated fills (accent buttons, categorical avatars) — those fills
    // are theme-independent, so their ink is too.
    "--vela-fg-on-fill": "#ffffff",
    "--vela-up": t.upColor,
    "--vela-down": t.downColor,
    // Gains and losses (P&L, win rates): the candles' inks unless a theme parts them.
    "--vela-profit": t.upColor,
    "--vela-loss": t.downColor,
    "--vela-danger": t.downColor,
    "--vela-shadow": "0 8px 30px rgba(0,0,0,0.5)",
    "--vela-shadow-dialog": "0 20px 60px rgba(0,0,0,0.5)",
    "--vela-backdrop": "rgba(0,0,0,0.45)"
  };
}

export { STATIC_TOKENS, themeTokens };
