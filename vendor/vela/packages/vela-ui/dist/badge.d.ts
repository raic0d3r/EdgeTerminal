import { V as VariantFn, a as VariantProps } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const badgeDef: ComponentDef<"badge", "root", "radius">;
declare const badgeVariants: VariantFn<{
    readonly variant: readonly ["default", "secondary", "outline", "destructive", "up", "down"];
}>;
type BadgeVariant = (typeof badgeVariants.spec.variant)[number];
interface BadgeProps extends VariantProps<typeof badgeVariants> {
    text: string;
    /** A round count pill (`3`, `9+`) rather than a label. */
    count?: boolean;
    className?: string;
}
interface BadgeHandle {
    readonly el: HTMLSpanElement;
    setText(text: string): void;
    setVariant(variant: BadgeVariant): void;
    destroy(): void;
}
declare const BADGE_STYLE_ID = "vela-ui-badge";
declare const BADGE_CSS: string;
declare function createBadge(props: BadgeProps): BadgeHandle;

export { BADGE_CSS, BADGE_STYLE_ID, type BadgeHandle, type BadgeProps, type BadgeVariant, badgeDef, badgeVariants, createBadge };
