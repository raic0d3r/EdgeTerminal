/** Attributes for one part. `false` and `undefined` mean "absent"; `true` is the empty value. */
type PartProps = Readonly<Record<string, string | number | boolean | undefined>>;
/** Write a part's attributes onto its element, removing the ones that turned absent. */
declare function applyProps(el: Element, props: PartProps): void;

export { type PartProps, applyProps };
