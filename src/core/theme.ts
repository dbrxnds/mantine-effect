/**
 * The Mantine theme, ported from @mantine/core (`MantineProvider/default-theme`,
 * `create-theme`, `merge-mantine-theme`).
 *
 * The theme is plain data. Mantine's React version reads it from context;
 * here a component takes it as the `theme` option, and `createMantine(theme)`
 * binds it to every component once (see `src/Mantine.ts`).
 */
import { defaultVariantColorsResolver, type VariantColorsResolver } from "./color.ts"
import { DEFAULT_COLORS } from "./defaultColors.ts"
import { rem } from "./units.ts"

/** Ten shades of one color, lightest first. */
export type MantineColorsTuple = readonly [string, string, string, string, string, string, string, string, string, string, ...Array<string>]

export type MantineColorShade = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

export interface MantinePrimaryShade {
  readonly light: MantineColorShade
  readonly dark: MantineColorShade
}

export interface MantineGradient {
  readonly from: string
  readonly to: string
  readonly deg?: number | undefined
}

export interface HeadingStyle {
  readonly fontSize: string
  readonly fontWeight?: string | undefined
  readonly lineHeight: string
}

export type MantineBreakpoint = "xs" | "sm" | "md" | "lg" | "xl"

/**
 * What a theme can say about one component, as in Mantine's
 * `theme.components.Button`. Each entry is data, or a function of the theme
 * and the component's options.
 */
export interface MantineComponentTheme {
  readonly defaultProps?: Readonly<Record<string, unknown>> | ((theme: MantineTheme) => Readonly<Record<string, unknown>>) | undefined
  readonly classNames?: Readonly<Record<string, string>> | ((theme: MantineTheme, props: any) => Readonly<Record<string, string>>) | undefined
  readonly styles?: Readonly<Record<string, Readonly<Record<string, string>>>> | ((theme: MantineTheme, props: any) => Readonly<Record<string, Readonly<Record<string, string>>>>) | undefined
  readonly vars?: ((theme: MantineTheme, props: any) => Readonly<Record<string, Readonly<Record<string, string | undefined>>>>) | undefined
}

export interface MantineTheme {
  readonly scale: number
  readonly fontSmoothing: boolean
  readonly focusRing: "auto" | "always" | "never"
  readonly white: string
  readonly black: string
  readonly colors: Readonly<Record<string, MantineColorsTuple>>
  readonly primaryShade: MantineColorShade | MantinePrimaryShade
  readonly primaryColor: string
  readonly variantColorResolver: VariantColorsResolver
  readonly autoContrast: boolean
  readonly luminanceThreshold: number
  readonly fontFamily: string
  readonly fontFamilyMonospace: string
  readonly respectReducedMotion: boolean
  readonly cursorType: "default" | "pointer"
  readonly defaultGradient: MantineGradient
  readonly defaultRadius: string | number
  readonly activeClassName: string
  readonly focusClassName: string
  readonly headings: {
    readonly fontFamily: string
    readonly fontWeight: string
    readonly textWrap: "wrap" | "nowrap" | "balance" | "pretty" | "stable"
    readonly sizes: Readonly<Record<"h1" | "h2" | "h3" | "h4" | "h5" | "h6", HeadingStyle>>
  }
  readonly fontSizes: Readonly<Record<string, string>>
  readonly lineHeights: Readonly<Record<string, string>>
  readonly radius: Readonly<Record<string, string>>
  readonly spacing: Readonly<Record<string, string>>
  readonly breakpoints: Readonly<Record<string, string>>
  readonly shadows: Readonly<Record<string, string>>
  readonly other: Readonly<Record<string, unknown>>
  readonly components: Readonly<Record<string, MantineComponentTheme>>
}

type DeepPartial<T> = T extends (...args: Array<any>) => any ? T
  : T extends ReadonlyArray<any> ? T
  : T extends object ? { readonly [K in keyof T]?: DeepPartial<T[K]> | undefined }
  : T

/** A partial theme, merged over the default one. Mantine's `MantineThemeOverride`. */
export type MantineThemeOverride = DeepPartial<MantineTheme>

const DEFAULT_FONT_FAMILY =
  "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji"

export const DEFAULT_THEME: MantineTheme = {
  scale: 1,
  fontSmoothing: true,
  focusRing: "auto",
  white: "#fff",
  black: "#000",
  colors: DEFAULT_COLORS,
  primaryShade: { light: 6, dark: 8 },
  primaryColor: "blue",
  variantColorResolver: defaultVariantColorsResolver,
  autoContrast: false,
  luminanceThreshold: 0.3,
  fontFamily: DEFAULT_FONT_FAMILY,
  fontFamilyMonospace:
    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace",
  respectReducedMotion: false,
  cursorType: "default",
  defaultGradient: { from: "blue", to: "cyan", deg: 45 },
  defaultRadius: "sm",
  activeClassName: "mantine-active",
  focusClassName: "",
  headings: {
    fontFamily: DEFAULT_FONT_FAMILY,
    fontWeight: "700",
    textWrap: "wrap",
    sizes: {
      h1: { fontSize: rem(34), lineHeight: "1.3" },
      h2: { fontSize: rem(26), lineHeight: "1.35" },
      h3: { fontSize: rem(22), lineHeight: "1.4" },
      h4: { fontSize: rem(18), lineHeight: "1.45" },
      h5: { fontSize: rem(16), lineHeight: "1.5" },
      h6: { fontSize: rem(14), lineHeight: "1.5" }
    }
  },
  fontSizes: { xs: rem(12), sm: rem(14), md: rem(16), lg: rem(18), xl: rem(20) },
  lineHeights: { xs: "1.4", sm: "1.45", md: "1.55", lg: "1.6", xl: "1.65" },
  radius: { xs: rem(2), sm: rem(4), md: rem(8), lg: rem(16), xl: rem(32) },
  spacing: { xs: rem(10), sm: rem(12), md: rem(16), lg: rem(20), xl: rem(32) },
  breakpoints: { xs: "36em", sm: "48em", md: "62em", lg: "75em", xl: "88em" },
  shadows: {
    xs: `0 ${rem(1)} ${rem(3)} rgba(0, 0, 0, 0.05), 0 ${rem(1)} ${rem(2)} rgba(0, 0, 0, 0.1)`,
    sm: `0 ${rem(1)} ${rem(3)} rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 ${rem(10)} ${rem(15)} ${
      rem(-5)
    }, rgba(0, 0, 0, 0.04) 0 ${rem(7)} ${rem(7)} ${rem(-5)}`,
    md: `0 ${rem(1)} ${rem(3)} rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 ${rem(20)} ${rem(25)} ${
      rem(-5)
    }, rgba(0, 0, 0, 0.04) 0 ${rem(10)} ${rem(10)} ${rem(-5)}`,
    lg: `0 ${rem(1)} ${rem(3)} rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 ${rem(28)} ${rem(23)} ${
      rem(-7)
    }, rgba(0, 0, 0, 0.04) 0 ${rem(12)} ${rem(12)} ${rem(-7)}`,
    xl: `0 ${rem(1)} ${rem(3)} rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 ${rem(36)} ${rem(28)} ${
      rem(-7)
    }, rgba(0, 0, 0, 0.04) 0 ${rem(17)} ${rem(17)} ${rem(-7)}`
  },
  other: {},
  components: {}
}

const isObject = (item: unknown): item is Record<string, unknown> =>
  !!item && typeof item === "object" && !Array.isArray(item)

/** Mantine's `deepMerge`: objects merge key by key, everything else (arrays included) replaces. */
export const deepMerge = <T>(target: T, source: unknown): T => {
  const result: Record<string, unknown> = { ...(target as Record<string, unknown>) }
  if (isObject(target) && isObject(source)) {
    for (const key of Object.keys(source)) {
      const value = source[key]
      if (value === undefined) continue
      if (isObject(value) && !isVirtual(value)) {
        result[key] = key in target ? deepMerge(result[key], value) : value
      } else {
        result[key] = value
      }
    }
  }
  return result as T
}

const isVirtual = (value: unknown): boolean =>
  !!value && typeof value === "object" && "mantine-virtual-color" in value

const isValidPrimaryShade = (shade: number) => shade >= 0 && shade <= 9 && Math.trunc(shade) === shade

/** Throws Mantine's errors for a primary color or shade the theme can't resolve. */
export const validateMantineTheme = (theme: MantineTheme): void => {
  if (!(theme.primaryColor in theme.colors)) {
    throw new Error(
      "[mantine-effect] Invalid theme.primaryColor, it accepts only key of theme.colors, learn more – https://mantine.dev/theming/colors/#primary-color"
    )
  }
  const shade = theme.primaryShade
  const valid = typeof shade === "number"
    ? isValidPrimaryShade(shade)
    : isValidPrimaryShade(shade.light) && isValidPrimaryShade(shade.dark)
  if (!valid) {
    throw new Error(
      "[mantine-effect] Invalid theme.primaryShade, it accepts only 0-9 integers or an object { light: 0-9, dark: 0-9 }"
    )
  }
}

/** Merges an override over a theme, as `MantineProvider` does with its `theme` prop. */
export const mergeMantineTheme = (current: MantineTheme, override?: MantineThemeOverride): MantineTheme => {
  if (!override) {
    validateMantineTheme(current)
    return current
  }
  let result = deepMerge(current, override)
  if (override.fontFamily && !override.headings?.fontFamily) {
    result = { ...result, headings: { ...result.headings, fontFamily: override.fontFamily } }
  }
  validateMantineTheme(result)
  return result
}

/** Types a theme override. Like Mantine's, it returns its argument. */
export const createTheme = (theme: MantineThemeOverride): MantineThemeOverride => theme

/** Mantine's `colorsTuple`: an array as is, or one color repeated ten times. */
export const colorsTuple = (input: string | ReadonlyArray<string>): MantineColorsTuple =>
  (Array.isArray(input) ? input : Array(10).fill(input)) as unknown as MantineColorsTuple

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
  for (const [key, value] of [["mantine-virtual-color", true], ["dark", input.dark], ["light", input.light], [
    "name",
    input.name
  ]] as const) {
    Object.defineProperty(result, key, { enumerable: false, writable: false, configurable: false, value })
  }
  return result
}

export const isVirtualColor = (
  value: unknown
): value is MantineColorsTuple & { readonly name: string; readonly dark: string; readonly light: string } =>
  isVirtual(value)
