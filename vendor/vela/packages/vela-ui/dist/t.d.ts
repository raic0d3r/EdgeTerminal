interface Token {
    /** The custom property, `--vela-…`. */
    readonly name: string;
    /** `var(--vela-…)`, also what the token prints as in a template. */
    readonly var: string;
    toString(): string;
}
declare const t: {
    space: {
        readonly 1: Token;
        readonly 2: Token;
        readonly 3: Token;
        readonly 4: Token;
    };
    radius: {
        readonly sm: Token;
        readonly md: Token;
        readonly lg: Token;
    };
    z: {
        readonly tooltip: Token;
        readonly menu: Token;
        readonly dialog: Token;
        readonly popover: Token;
    };
    ease: Token;
    dur: {
        readonly fast: Token;
        readonly med: Token;
    };
    fontSize: {
        readonly sm: Token;
        readonly md: Token;
        readonly lg: Token;
    };
    font: Token;
    bg: Token;
    fg: Token & {
        readonly muted: Token;
        readonly faint: Token;
        readonly bright: Token;
        readonly onFill: Token;
    };
    surface: Token & {
        readonly elev: Token;
        readonly overlay: Token;
        readonly sunken: Token;
    };
    border: Token & {
        readonly strong: Token;
        readonly soft: Token;
        readonly faint: Token;
    };
    hover: Token & {
        readonly strong: Token;
    };
    active: Token;
    focus: Token & {
        readonly soft: Token;
    };
    separatorHover: {
        readonly band: Token;
        readonly line: Token;
    };
    scroll: Token & {
        readonly size: Token;
    };
    accent: Token & {
        readonly bright: Token;
    };
    highlight: Token;
    selected: {
        readonly bg: Token;
        readonly fg: Token;
    };
    up: Token;
    down: Token;
    profit: Token;
    loss: Token;
    danger: Token;
    shadow: Token & {
        readonly dialog: Token;
    };
    backdrop: Token;
};
/** Every token reachable from `t`, by custom property name. */
declare function tokenNames(): string[];

export { type Token, t, tokenNames };
