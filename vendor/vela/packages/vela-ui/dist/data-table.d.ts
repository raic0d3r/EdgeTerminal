import { C as Child } from './h-Bl37qUis.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const dataTableDef: ComponentDef<"data-table", "root" | "empty" | "head" | "table" | "sort" | "actions" | "cell" | "row", "row-height" | "head-height" | "head-z">;
interface DataTableColumn<T> {
    id: string;
    header: string;
    /** What the header stands for, on hover (`MFE`: maximum favorable excursion). */
    title?: string;
    align?: 'start' | 'end' | 'center';
    width?: string;
    /** The cell's content; a string or a number renders as text. */
    cell(row: T): Child;
    /** The value the column sorts by; without it the column does not sort. */
    sort?(row: T): number | string;
    tone?(row: T): 'profit' | 'loss' | 'muted' | null;
}
interface DataTableProps<T> {
    columns: readonly DataTableColumn<T>[];
    rowKey(row: T): string;
    onRowClick?(row: T, e: MouseEvent): void;
    /** What shows when there are no rows. */
    empty?: () => HTMLElement;
    /** The initial sort. */
    sort?: {
        column: string;
        dir: 'asc' | 'desc';
    };
    /** Extra class names (layout hooks). */
    className?: string;
}
interface DataTableHandle<T> {
    readonly el: HTMLElement;
    setRows(rows: readonly T[]): void;
    destroy(): void;
}
declare function createDataTable<T>(props: DataTableProps<T>): DataTableHandle<T>;

export { type DataTableColumn, type DataTableHandle, type DataTableProps, createDataTable, dataTableDef };
