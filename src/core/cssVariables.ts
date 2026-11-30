/**
 * Theme CSS variables, ported from @mantine/core (`MantineCssVariables`,
 * `default-css-variables-resolver`, `get-css-color-variables`,
 * `remove-default-variables`, `convert-css-variables`).
 *
 * Mantine's own `@mantine/core/styles.css` already declares every variable of the default
 * theme. `themeCss` writes only the ones a custom theme changes, as
 * `MantineProvider` does with `deduplicateCssVariables`.
 */
import {
  alpha,
  darken,
  getPrimaryContrastColor,
  getPrimaryShade,
  getVirtualColorContrast,
  type MantineColorScheme
} from "./color.ts"
import { responsiveCss } from "./responsive.ts"
import { DEFAULT_THEME, deepMerge, isVirtualColor, type MantineTheme } from "./theme.ts"
import { rem } from "./units.ts"

export type CssVariables = Record<`--${string}`, string>

export interface ConvertCSSVariablesInput {
  readonly variables: CssVariables
  readonly light: CssVariables
  readonly dark: CssVariables
}

/** Extra variables a theme adds, as Mantine's `cssVariablesResolver`. */
export type CSSVariablesResolver = (theme: MantineTheme) => Partial<ConvertCSSVariablesInput>

/**
 * One color's variables for one scheme. `generation: 9` is Mantine 9's
 * (light variants are solid shades 1/2 with shade 9 text, dark ones darkened
 * shade 9); `generation: 8` is Mantine 8's translucent primary shade, which
 * `v8CssVariablesResolver` keeps.
 */
export const getCSSColorVariables = ({ theme, color, colorScheme, name = color, withColorValues = true, generation = 9 }: {
  readonly theme: MantineTheme
  readonly color: string
  readonly colorScheme: MantineColorScheme
  readonly name?: string | undefined
  readonly withColorValues?: boolean | undefined
  readonly generation?: 8 | 9 | undefined
}): CssVariables => {
  const tuple = theme.colors[color]
  if (!tuple) return {}
  const values: CssVariables = {}
  if (withColorValues) {
    for (let i = 0; i < 10; i++) values[`--mantine-color-${name}-${i}`] = tuple[i]!
  }
  if (colorScheme === "light") {
    const shade = getPrimaryShade(theme, "light")
    return {
      ...values,
      [`--mantine-color-${name}-text`]: `var(--mantine-color-${name}-filled)`,
      [`--mantine-color-${name}-filled`]: `var(--mantine-color-${name}-${shade})`,
      [`--mantine-color-${name}-filled-hover`]: `var(--mantine-color-${name}-${shade === 9 ? 8 : shade + 1})`,
      [`--mantine-color-${name}-light`]: generation === 8 ? alpha(tuple[shade]!, 0.1) : `var(--mantine-color-${name}-1)`,
      [`--mantine-color-${name}-light-hover`]: generation === 8
        ? alpha(tuple[shade]!, 0.12)
        : `var(--mantine-color-${name}-2)`,
      [`--mantine-color-${name}-light-color`]: generation === 8
        ? `var(--mantine-color-${name}-${shade})`
        : `var(--mantine-color-${name}-9)`,
      [`--mantine-color-${name}-outline`]: `var(--mantine-color-${name}-${shade})`,
      [`--mantine-color-${name}-outline-hover`]: alpha(tuple[shade]!, 0.05)
    }
  }
  const shade = getPrimaryShade(theme, "dark")
  return {
    ...values,
    [`--mantine-color-${name}-text`]: `var(--mantine-color-${name}-4)`,
    [`--mantine-color-${name}-filled`]: `var(--mantine-color-${name}-${shade})`,
    [`--mantine-color-${name}-filled-hover`]: `var(--mantine-color-${name}-${shade === 9 ? 8 : shade + 1})`,
    [`--mantine-color-${name}-light`]: generation === 8
      ? alpha(tuple[Math.max(0, shade - 2)]!, 0.15)
      : darken(tuple[9]!, 0.5),
    [`--mantine-color-${name}-light-hover`]: generation === 8
      ? alpha(tuple[Math.max(0, shade - 2)]!, 0.2)
      : darken(tuple[9]!, 0.3),
    [`--mantine-color-${name}-light-color`]: generation === 8
      ? `var(--mantine-color-${name}-${Math.max(shade - 5, 0)})`
      : `var(--mantine-color-${name}-0)`,
    [`--mantine-color-${name}-outline`]: `var(--mantine-color-${name}-${Math.max(shade - 4, 0)})`,
    [`--mantine-color-${name}-outline-hover`]: alpha(tuple[Math.max(shade - 4, 0)]!, 0.05)
  }
}

const assignSizeVariables = (variables: CssVariables, sizes: Readonly<Record<string, string>>, name: string) => {
  for (const size of Object.keys(sizes)) variables[`--mantine-${name}-${size}`] = sizes[size]!
}

const resolveCssVariables = (theme: MantineTheme, generation: 8 | 9): ConvertCSSVariablesInput => {
  const lightPrimaryShade = getPrimaryShade(theme, "light")
  const defaultRadius = typeof theme.defaultRadius === "string" && theme.defaultRadius in theme.radius
    ? theme.radius[theme.defaultRadius]!
    : rem(theme.defaultRadius)
  const p = theme.primaryColor
  const result = {
    variables: {
      "--mantine-z-index-app": "100",
      "--mantine-z-index-modal": "200",
      "--mantine-z-index-popover": "300",
      "--mantine-z-index-overlay": "400",
      "--mantine-z-index-max": "9999",
      "--mantine-scale": theme.scale.toString(),
      "--mantine-cursor-type": theme.cursorType,
      "--mantine-webkit-font-smoothing": theme.fontSmoothing ? "antialiased" : "unset",
      "--mantine-moz-font-smoothing": theme.fontSmoothing ? "grayscale" : "unset",
      "--mantine-color-white": theme.white,
      "--mantine-color-black": theme.black,
      "--mantine-line-height": theme.lineHeights.md!,
      "--mantine-font-family": theme.fontFamily,
      "--mantine-font-family-monospace": theme.fontFamilyMonospace,
      "--mantine-font-family-headings": theme.headings.fontFamily,
      "--mantine-heading-font-weight": theme.headings.fontWeight,
      "--mantine-heading-text-wrap": theme.headings.textWrap,
      "--mantine-radius-default": defaultRadius,
      "--mantine-primary-color-filled": `var(--mantine-color-${p}-filled)`,
      "--mantine-primary-color-filled-hover": `var(--mantine-color-${p}-filled-hover)`,
      "--mantine-primary-color-light": `var(--mantine-color-${p}-light)`,
      "--mantine-primary-color-light-hover": `var(--mantine-color-${p}-light-hover)`,
      "--mantine-primary-color-light-color": `var(--mantine-color-${p}-light-color)`
    } as CssVariables,
    light: {
      "--mantine-color-scheme": "light",
      "--mantine-primary-color-contrast": getPrimaryContrastColor(theme, "light"),
      "--mantine-color-bright": "var(--mantine-color-black)",
      "--mantine-color-text": theme.black,
      "--mantine-color-body": theme.white,
      "--mantine-color-error": "var(--mantine-color-red-6)",
      "--mantine-color-success": "var(--mantine-color-teal-8)",
      "--mantine-color-placeholder": "var(--mantine-color-gray-5)",
      "--mantine-color-anchor": `var(--mantine-color-${p}-${lightPrimaryShade})`,
      "--mantine-color-default": "var(--mantine-color-white)",
      "--mantine-color-default-hover": "var(--mantine-color-gray-0)",
      "--mantine-color-default-color": "var(--mantine-color-black)",
      "--mantine-color-default-border": "var(--mantine-color-gray-4)",
      "--mantine-color-dimmed": "var(--mantine-color-gray-6)",
      "--mantine-color-disabled": "var(--mantine-color-gray-2)",
      "--mantine-color-disabled-color": "var(--mantine-color-gray-5)",
      "--mantine-color-disabled-border": "var(--mantine-color-gray-3)"
    } as CssVariables,
    dark: {
      "--mantine-color-scheme": "dark",
      "--mantine-primary-color-contrast": getPrimaryContrastColor(theme, "dark"),
      "--mantine-color-bright": "var(--mantine-color-white)",
      "--mantine-color-text": "var(--mantine-color-dark-0)",
      "--mantine-color-body": "var(--mantine-color-dark-7)",
      "--mantine-color-error": "var(--mantine-color-red-8)",
      "--mantine-color-success": "var(--mantine-color-teal-8)",
      "--mantine-color-placeholder": "var(--mantine-color-dark-3)",
      "--mantine-color-anchor": `var(--mantine-color-${p}-4)`,
      "--mantine-color-default": "var(--mantine-color-dark-6)",
      "--mantine-color-default-hover": "var(--mantine-color-dark-5)",
      "--mantine-color-default-color": "var(--mantine-color-white)",
      "--mantine-color-default-border": "var(--mantine-color-dark-4)",
      "--mantine-color-dimmed": "var(--mantine-color-dark-2)",
      "--mantine-color-disabled": "var(--mantine-color-dark-6)",
      "--mantine-color-disabled-color": "var(--mantine-color-dark-3)",
      "--mantine-color-disabled-border": "var(--mantine-color-dark-4)"
    } as CssVariables
  }
  assignSizeVariables(result.variables, theme.breakpoints, "breakpoint")
  assignSizeVariables(result.variables, theme.spacing, "spacing")
  assignSizeVariables(result.variables, theme.fontSizes, "font-size")
  assignSizeVariables(result.variables, theme.lineHeights, "line-height")
  assignSizeVariables(result.variables, theme.shadows, "shadow")
  assignSizeVariables(result.variables, theme.radius, "radius")
  assignSizeVariables(result.variables, theme.fontWeights, "font-weight")
  theme.colors[p]!.forEach((_, index) => {
    result.variables[`--mantine-primary-color-${index}`] = `var(--mantine-color-${p}-${index})`
  })
  for (const color of Object.keys(theme.colors)) {
    const value = theme.colors[color]
    if (isVirtualColor(value)) {
      Object.assign(
        result.light,
        getCSSColorVariables({ theme, name: value.name, color: value.light, colorScheme: "light", generation })
      )
      Object.assign(
        result.dark,
        getCSSColorVariables({ theme, name: value.name, color: value.dark, colorScheme: "dark", generation })
      )
      if (generation === 9) {
        result.light[`--mantine-color-${value.name}-contrast`] = getVirtualColorContrast(value, theme, "light")
        result.dark[`--mantine-color-${value.name}-contrast`] = getVirtualColorContrast(value, theme, "dark")
      }
      continue
    }
    value!.forEach((shade, index) => {
      result.variables[`--mantine-color-${color}-${index}`] = shade
    })
    Object.assign(
      result.light,
      getCSSColorVariables({ theme, color, colorScheme: "light", withColorValues: false, generation })
    )
    Object.assign(
      result.dark,
      getCSSColorVariables({ theme, color, colorScheme: "dark", withColorValues: false, generation })
    )
  }
  const headings = theme.headings.sizes
  for (const heading of Object.keys(headings) as Array<keyof typeof headings>) {
    result.variables[`--mantine-${heading}-font-size`] = headings[heading].fontSize
    result.variables[`--mantine-${heading}-line-height`] = headings[heading].lineHeight
    result.variables[`--mantine-${heading}-font-weight`] = headings[heading].fontWeight || theme.headings.fontWeight
  }
  return result
}

/** Mantine 9's theme variables. */
export const defaultCssVariablesResolver = (theme: MantineTheme): ConvertCSSVariablesInput =>
  resolveCssVariables(theme, 9)

/**
 * Mantine 9's `v8CssVariablesResolver`: the theme variables with Mantine 8's
 * translucent light variants. Pass it as `cssVariablesResolver` to keep the
 * 8.x look.
 */
export const v8CssVariablesResolver = (theme: MantineTheme): ConvertCSSVariablesInput =>
  resolveCssVariables(theme, 8)

let defaultVariables: ConvertCSSVariablesInput | undefined

/** Drops every variable whose value the default theme (and so `@mantine/core/styles.css`) already declares. */
export const removeDefaultVariables = (input: ConvertCSSVariablesInput): ConvertCSSVariablesInput => {
  defaultVariables ??= defaultCssVariablesResolver(DEFAULT_THEME)
  const clean = (current: CssVariables, defaults: CssVariables): CssVariables => {
    const out: CssVariables = {}
    for (const key of Object.keys(current) as Array<`--${string}`>) {
      if (defaults[key] !== current[key]) out[key] = current[key]!
    }
    return out
  }
  return {
    variables: clean(input.variables, defaultVariables.variables),
    light: clean(input.light, defaultVariables.light),
    dark: clean(input.dark, defaultVariables.dark)
  }
}

const toDeclarations = (variables: CssVariables): string =>
  Object.entries(variables).map(([name, value]) => `${name}: ${value};`).join("")

/** Mantine's `convertCssVariables`: shared, dark and light blocks. */
export const convertCssVariables = (input: ConvertCSSVariablesInput, selectorOverride?: string): string => {
  const selectors = selectorOverride ? [selectorOverride] : [":root", ":host"]
  const sharedVariables = toDeclarations(input.variables)
  const shared = sharedVariables ? `${selectors.join(", ")}{${sharedVariables}}` : ""
  const dark = toDeclarations(input.dark)
  const light = toDeclarations(input.light)
  const withScheme = (scheme: MantineColorScheme) =>
    selectors.map((selector) =>
      selector === ":host"
        ? `${selector}([data-mantine-color-scheme="${scheme}"])`
        : `${selector}[data-mantine-color-scheme="${scheme}"]`
    ).join(", ")
  const darkForced = dark ? `${withScheme("dark")}{${dark}}` : ""
  const lightForced = light ? `${withScheme("light")}{${light}}` : ""
  return `${shared}\n\n${darkForced}\n\n${lightForced}`
}

/**
 * The CSS a theme needs on top of `@mantine/core/styles.css`, as the
 * `<style data-mantine-styles>` tag `MantineProvider` renders. Empty-ish for
 * the default theme.
 */
export const themeCss = (theme: MantineTheme, options: {
  readonly cssVariablesSelector?: string | undefined
  readonly deduplicateCssVariables?: boolean | undefined
  readonly cssVariablesResolver?: CSSVariablesResolver | undefined
} = {}): string => {
  const selector = options.cssVariablesSelector
  const base = defaultCssVariablesResolver(theme)
  const extra = options.cssVariablesResolver?.(theme)
  const merged = extra ? deepMerge(base, extra) : base
  const shouldClean = (selector === undefined || selector === ":root" || selector === ":host") &&
    (options.deduplicateCssVariables ?? true)
  const variables = convertCssVariables(shouldClean ? removeDefaultVariables(merged) : merged, selector)
  // styles.css has the responsive rules for the default breakpoints; a theme
  // with other breakpoints needs its own.
  const breakpoints = JSON.stringify(theme.breakpoints) === JSON.stringify(DEFAULT_THEME.breakpoints)
    ? ""
    : "\n\n" + responsiveCss(theme)
  const css = variables + breakpoints
  return shouldClean
    ? css
    : css + convertCssVariables({
      variables: {},
      dark: { "--mantine-color-scheme": "dark" },
      light: { "--mantine-color-scheme": "light" }
    }, selector)
}
