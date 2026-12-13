type VariantSpec = Readonly<Record<string, readonly string[]>>;
type VariantValues<S extends VariantSpec> = {
    [K in keyof S]?: S[K][number];
};
interface VariantFn<S extends VariantSpec> {
    (values?: VariantValues<S>): Record<string, string>;
    readonly spec: S;
    /** The value each key resolves to. */
    resolve(values?: VariantValues<S>): {
        [K in keyof S]: S[K][number];
    };
}
type VariantProps<F> = F extends VariantFn<infer S> ? VariantValues<S> : never;
declare function variants<const S extends VariantSpec>(spec: S): VariantFn<S>;

export { type VariantFn as V, type VariantProps as a, type VariantSpec as b, type VariantValues as c, variants as v };
