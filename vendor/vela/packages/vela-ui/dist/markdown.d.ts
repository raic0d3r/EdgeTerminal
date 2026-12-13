type MarkdownInline = {
    type: 'text';
    text: string;
} | {
    type: 'strong' | 'em' | 'del';
    children: MarkdownInline[];
} | {
    type: 'code';
    text: string;
} | {
    type: 'link';
    href: string;
    children: MarkdownInline[];
} | {
    type: 'image';
    src: string;
    alt: string;
} | {
    type: 'break';
};
type MarkdownAlign = 'start' | 'center' | 'end' | null;
interface MarkdownListItem {
    /** A task item's state; null for a plain item. */
    checked: boolean | null;
    children: MarkdownBlock[];
}
type MarkdownBlock = ({
    type: 'paragraph';
    children: MarkdownInline[];
} | {
    type: 'heading';
    level: number;
    children: MarkdownInline[];
} | {
    type: 'code';
    language: string;
    text: string;
    closed: boolean;
} | {
    type: 'quote';
    children: MarkdownBlock[];
} | {
    type: 'list';
    ordered: boolean;
    start: number;
    items: MarkdownListItem[];
} | {
    type: 'table';
    align: MarkdownAlign[];
    head: MarkdownInline[][];
    rows: MarkdownInline[][][];
} | {
    type: 'rule';
}) & {
    /** The block's source text: two blocks with the same source render the same. */
    raw: string;
};
interface MarkdownOptions {
    /** The text is still arriving: read constructs it has not closed yet as closed. */
    streaming?: boolean;
}
/** Inline content: emphasis, code, links, breaks. */
declare function parseInline(source: string, lenient?: boolean): MarkdownInline[];
/** The blocks of a markdown text. */
declare function parseMarkdown(text: string, options?: MarkdownOptions): MarkdownBlock[];
/** The text an inline run reads as, without its formatting. */
declare function inlineText(nodes: readonly MarkdownInline[]): string;

export { type MarkdownAlign, type MarkdownBlock, type MarkdownInline, type MarkdownListItem, type MarkdownOptions, inlineText, parseInline, parseMarkdown };
