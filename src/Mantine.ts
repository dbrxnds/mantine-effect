/**
 * `createMantine(theme)`: Mantine's `MantineProvider theme={…}` for view
 * functions.
 *
 * React components read the theme from context. A view function here takes
 * it as its `theme` option; `createMantine` merges an override over the
 * default theme once and returns every component with that theme bound,
 * plus the CSS variables the theme needs on top of `@mantine/core/styles.css`:
 *
 *   export const mantine = createMantine({ primaryColor: "grape", defaultRadius: "md" })
 *   const { Button, Badge } = mantine
 *   // once, near the root: MantineStyles(h, mantine.css)
 *
 * A component called without `createMantine` uses `DEFAULT_THEME`.
 */
import * as components from "./components/index.ts"
import { type CSSVariablesResolver, themeCss } from "./core/cssVariables.ts"
import { DEFAULT_THEME, type MantineTheme, type MantineThemeOverride, mergeMantineTheme } from "./core/theme.ts"

/**
 * Binds a theme to one view function: options it's called with win over the
 * bound theme. The signature, generics included, is unchanged.
 */
export const withTheme = <F extends (h: any, ...rest: Array<any>) => any>(component: F, theme: MantineTheme): F =>
  ((h: unknown, options: Record<string, unknown> | undefined, ...rest: Array<unknown>) =>
    component(h, { theme, ...options }, ...rest)) as unknown as F

type ViewFunctions = typeof components

type Bound = {
  readonly [K in keyof ViewFunctions]: ViewFunctions[K]
}

export type Mantine = Bound & {
  readonly theme: MantineTheme
  /** CSS variables this theme changes, for `MantineStyles(h, css)`. Empty for the default theme. */
  readonly css: string
}

export const createMantine = (
  override?: MantineThemeOverride,
  options: { readonly cssVariablesResolver?: CSSVariablesResolver | undefined } = {}
): Mantine => {
  const theme = mergeMantineTheme(DEFAULT_THEME, override)
  const bound: Record<string, unknown> = {}
  for (const [name, value] of Object.entries(components)) {
    // Effect UI components (`definition` in them) take Schema props, not a
    // theme; only view functions are bound.
    bound[name] = typeof value === "function" && !("definition" in value)
      ? withTheme(value as (h: any, ...rest: Array<any>) => any, theme)
      : value
  }
  return {
    ...(bound as Bound),
    theme,
    css: themeCss(theme, { cssVariablesResolver: options.cssVariablesResolver })
  }
}
