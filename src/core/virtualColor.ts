/**
 * Mantine's `colorsTuple` and `virtualColor`, in a module with no imports so
 * `color.ts` and `theme.ts` can both use them without a cycle.
 */

/** Ten shades of one color, lightest first. */
export type MantineColorsTuple = readonly [
  string, string, string, string, string, string, string, string, string, string, ...Array<string>
]

/** Mantine's `colorsTuple`: an array as is, or one color repeated ten times. */
export const colorsTuple = (input: string | ReadonlyArray<string>): MantineColorsTuple =>
  (Array.isArray(input) ? input : Array(10).fill(input)) as unknown as MantineColorsTuple

export type VirtualColor = MantineColorsTuple & { readonly name: string; readonly dark: string; readonly light: string }

/**
 * A color whose shades depend on the color scheme, as Mantine's `virtualColor`.
 * Its shades are `var(--mantine-color-<name>-<i>)`, which the theme CSS points
 * at `light` or `dark`.
 */
export const virtualColor = (input: {
  readonly name: string
  readonly dark: string
  readonly light: string
}): MantineColorsTuple => {
  const result = colorsTuple(Array.from({ length: 10 }, (_, i) => `var(--mantine-color-${input.name}-${i})`))
  for (
    const [key, value] of [["mantine-virtual-color", true], ["dark", input.dark], ["light", input.light], [
      "name",
      input.name
    ]] as const
  ) {
    Object.defineProperty(result, key, { enumerable: false, writable: false, configurable: false, value })
  }
  return result
}

export const isVirtualColor = (value: unknown): value is VirtualColor =>
  !!value && typeof value === "object" && "mantine-virtual-color" in value
