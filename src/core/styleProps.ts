/**
 * Style props (`m`, `p`, `c`, `fw`, `w`…), ported from @mantine/core
 * (`Box/style-props`), as of Mantine 9.
 *
 * Every style prop takes a value or one per breakpoint
 * (`mt={{ base: "xs", md: "xl" }}`). Plain values are inline styles, as in
 * Mantine; responsive ones go through the generated rules of
 * `responsive.ts` (Mantine writes a `<style>` element instead).
 */
import { parseThemeColor } from "./color.ts"
import { getBaseValue, getBreakpointKeys, isResponsive, type StyleProp } from "./responsive.ts"
import type { MantineTheme } from "./theme.ts"
import { rem, type MantineFontSize, type MantineLineHeight, type MantineRadius, type MantineSpacing } from "./units.ts"

type CssValue = string | number

export interface MantineStyleValues {
  readonly m?: MantineSpacing | undefined
  readonly my?: MantineSpacing | undefined
  readonly mx?: MantineSpacing | undefined
  readonly mt?: MantineSpacing | undefined
  readonly mb?: MantineSpacing | undefined
  readonly ml?: MantineSpacing | undefined
  readonly mr?: MantineSpacing | undefined
  readonly ms?: MantineSpacing | undefined
  readonly me?: MantineSpacing | undefined
  readonly mis?: MantineSpacing | undefined
  readonly mie?: MantineSpacing | undefined
  readonly p?: MantineSpacing | undefined
  readonly py?: MantineSpacing | undefined
  readonly px?: MantineSpacing | undefined
  readonly pt?: MantineSpacing | undefined
  readonly pb?: MantineSpacing | undefined
  readonly pl?: MantineSpacing | undefined
  readonly pr?: MantineSpacing | undefined
  readonly ps?: MantineSpacing | undefined
  readonly pe?: MantineSpacing | undefined
  readonly pis?: MantineSpacing | undefined
  readonly pie?: MantineSpacing | undefined
  readonly bd?: CssValue | undefined
  readonly bdrs?: MantineRadius | undefined
  readonly bg?: string | undefined
  readonly c?: string | undefined
  readonly opacity?: CssValue | undefined
  readonly ff?: "monospace" | "text" | "heading" | (string & {}) | undefined
  readonly fz?: MantineFontSize | "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | undefined
  readonly fw?: CssValue | undefined
  readonly lts?: CssValue | undefined
  readonly ta?: string | undefined
  readonly lh?: MantineLineHeight | "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | undefined
  readonly fs?: string | undefined
  readonly tt?: string | undefined
  readonly td?: string | undefined
  readonly w?: MantineSpacing | undefined
  readonly miw?: MantineSpacing | undefined
  readonly maw?: MantineSpacing | undefined
  readonly h?: MantineSpacing | undefined
  readonly mih?: MantineSpacing | undefined
  readonly mah?: MantineSpacing | undefined
  readonly bgsz?: CssValue | undefined
  readonly bgp?: string | undefined
  readonly bgr?: string | undefined
  readonly bga?: string | undefined
  readonly pos?: string | undefined
  readonly top?: CssValue | undefined
  readonly left?: CssValue | undefined
  readonly bottom?: CssValue | undefined
  readonly right?: CssValue | undefined
  readonly inset?: CssValue | undefined
  readonly display?: string | undefined
  readonly flex?: CssValue | undefined
}

/** Mantine's style props: each a value or one per breakpoint. */
export type MantineStyleProps = {
  readonly [K in keyof MantineStyleValues]?: StyleProp<NonNullable<MantineStyleValues[K]>> | undefined
}

type Resolver = (value: unknown, theme: MantineTheme) => string

const headings = ["h1", "h2", "h3", "h4", "h5", "h6"]

export const colorResolver = (color: unknown, theme: MantineTheme): string => {
  const parsed = parseThemeColor({ color: color as string, theme })
  if (parsed.color === "dimmed") return "var(--mantine-color-dimmed)"
  if (parsed.color === "bright") return "var(--mantine-color-bright)"
  return parsed.variable ? `var(${parsed.variable})` : parsed.color
}

export const textColorResolver = (color: unknown, theme: MantineTheme): string => {
  const parsed = parseThemeColor({ color: color as string, theme })
  if (parsed.isThemeColor && parsed.shade === undefined) return `var(--mantine-color-${parsed.color}-text)`
  return colorResolver(color, theme)
}

const fontFamilies: Record<string, string> = {
  text: "var(--mantine-font-family)",
  mono: "var(--mantine-font-family-monospace)",
  monospace: "var(--mantine-font-family-monospace)",
  heading: "var(--mantine-font-family-headings)",
  headings: "var(--mantine-font-family-headings)"
}

export const resolvers: Record<string, Resolver> = {
  identity: (value) => value as string,
  size: (value) => typeof value === "number" ? rem(value) : value as string,
  spacing: (value, theme) => {
    if (typeof value === "number") return rem(value)
    if (typeof value === "string") {
      const mod = value.replace("-", "")
      if (!(mod in theme.spacing)) return rem(value)
      const variable = `--mantine-spacing-${mod}`
      return value.startsWith("-") ? `calc(var(${variable}) * -1)` : `var(${variable})`
    }
    return value as string
  },
  radius: (value, theme) => {
    if (typeof value === "string" && value in theme.radius) return `var(--mantine-radius-${value})`
    if (typeof value === "number" || typeof value === "string") return rem(value)
    return value as string
  },
  fontSize: (value, theme) => {
    if (typeof value === "string" && value in theme.fontSizes) return `var(--mantine-font-size-${value})`
    if (typeof value === "string" && headings.includes(value)) return `var(--mantine-${value}-font-size)`
    if (typeof value === "number" || typeof value === "string") return rem(value)
    return value as string
  },
  lineHeight: (value, theme) => {
    if (typeof value === "string" && value in theme.lineHeights) return `var(--mantine-line-height-${value})`
    if (typeof value === "string" && headings.includes(value)) return `var(--mantine-${value}-line-height)`
    return value as string
  },
  fontFamily: (value) => typeof value === "string" && value in fontFamilies ? fontFamilies[value]! : value as string,
  color: colorResolver,
  textColor: textColorResolver,
  border: (value, theme) => {
    if (typeof value === "number") return rem(value)
    if (typeof value === "string") {
      const [size, style, ...colorTuple] = value.split(" ").filter((val) => val.trim() !== "")
      let result = `${rem(size)}`
      if (style) result += ` ${style}`
      if (colorTuple.length > 0) result += ` ${colorResolver(colorTuple.join(" "), theme)}`
      return result.trim()
    }
    return value as string
  }
}

/** Mantine's `STYlE_PROPS_DATA`, in Mantine's order. */
export const STYLE_PROPS_DATA: Readonly<Record<keyof MantineStyleValues, { readonly type: string; readonly property: string }>> = {
  m: { type: "spacing", property: "margin" },
  mt: { type: "spacing", property: "marginTop" },
  mb: { type: "spacing", property: "marginBottom" },
  ml: { type: "spacing", property: "marginLeft" },
  mr: { type: "spacing", property: "marginRight" },
  ms: { type: "spacing", property: "marginInlineStart" },
  me: { type: "spacing", property: "marginInlineEnd" },
  mis: { type: "spacing", property: "marginInlineStart" },
  mie: { type: "spacing", property: "marginInlineEnd" },
  mx: { type: "spacing", property: "marginInline" },
  my: { type: "spacing", property: "marginBlock" },
  p: { type: "spacing", property: "padding" },
  pt: { type: "spacing", property: "paddingTop" },
  pb: { type: "spacing", property: "paddingBottom" },
  pl: { type: "spacing", property: "paddingLeft" },
  pr: { type: "spacing", property: "paddingRight" },
  ps: { type: "spacing", property: "paddingInlineStart" },
  pe: { type: "spacing", property: "paddingInlineEnd" },
  pis: { type: "spacing", property: "paddingInlineStart" },
  pie: { type: "spacing", property: "paddingInlineEnd" },
  px: { type: "spacing", property: "paddingInline" },
  py: { type: "spacing", property: "paddingBlock" },
  bd: { type: "border", property: "border" },
  bdrs: { type: "radius", property: "borderRadius" },
  bg: { type: "color", property: "background" },
  c: { type: "textColor", property: "color" },
  opacity: { type: "identity", property: "opacity" },
  ff: { type: "fontFamily", property: "fontFamily" },
  fz: { type: "fontSize", property: "fontSize" },
  fw: { type: "identity", property: "fontWeight" },
  lts: { type: "size", property: "letterSpacing" },
  ta: { type: "identity", property: "textAlign" },
  lh: { type: "lineHeight", property: "lineHeight" },
  fs: { type: "identity", property: "fontStyle" },
  tt: { type: "identity", property: "textTransform" },
  td: { type: "identity", property: "textDecoration" },
  w: { type: "spacing", property: "width" },
  miw: { type: "spacing", property: "minWidth" },
  maw: { type: "spacing", property: "maxWidth" },
  h: { type: "spacing", property: "height" },
  mih: { type: "spacing", property: "minHeight" },
  mah: { type: "spacing", property: "maxHeight" },
  bgsz: { type: "size", property: "backgroundSize" },
  bgp: { type: "identity", property: "backgroundPosition" },
  bgr: { type: "identity", property: "backgroundRepeat" },
  bga: { type: "identity", property: "backgroundAttachment" },
  pos: { type: "identity", property: "position" },
  top: { type: "size", property: "top" },
  left: { type: "size", property: "left" },
  bottom: { type: "size", property: "bottom" },
  right: { type: "size", property: "right" },
  inset: { type: "size", property: "inset" },
  display: { type: "identity", property: "display" },
  flex: { type: "identity", property: "flex" }
}

/** The order Mantine's `extractStyleProps` lists them in, which sets the inline style order. */
const EXTRACT_ORDER: ReadonlyArray<keyof MantineStyleValues> = [
  "m", "mx", "my", "mt", "mb", "ml", "mr", "me", "ms", "mis", "mie",
  "p", "px", "py", "pt", "pb", "pl", "pr", "pis", "pie", "pe", "ps",
  "bd", "bg", "c", "opacity", "ff", "fz", "fw", "lts", "ta", "lh", "fs", "tt", "td",
  "w", "miw", "maw", "h", "mih", "mah", "bgsz", "bgp", "bgr", "bga",
  "pos", "top", "left", "bottom", "right", "inset", "display", "flex", "bdrs"
]

/**
 * Mantine's `parseStyleProps`: plain values as inline declarations, and
 * responsive ones as declarations per breakpoint (`base` and theme keys), in
 * Mantine's order.
 */
export const parseResponsiveStyleProps = (
  props: MantineStyleProps,
  theme: MantineTheme
): {
  readonly inlineStyles: Record<string, string>
  readonly hasResponsiveStyles: boolean
  readonly byBreakpoint: Record<string, Record<string, string>>
} => {
  const inlineStyles: Record<string, string> = {}
  const byBreakpoint: Record<string, Record<string, string>> = {}
  let hasResponsiveStyles = false
  for (const key of EXTRACT_ORDER) {
    const value = props[key]
    if (value === undefined) continue
    const data = STYLE_PROPS_DATA[key]
    const resolve = resolvers[data.type]!
    const baseValue = getBaseValue(value as StyleProp<unknown>)
    if (!isResponsive(value)) {
      inlineStyles[data.property] = resolve(baseValue, theme)
      continue
    }
    hasResponsiveStyles = true
    if (baseValue != null) (byBreakpoint.base ??= {})[data.property] = resolve(baseValue, theme)
    for (const breakpoint of getBreakpointKeys(value)) {
      const at = (value as Record<string, unknown>)[breakpoint]
      ;(byBreakpoint[breakpoint] ??= {})[data.property] = resolve(at, theme)
    }
  }
  return { inlineStyles, hasResponsiveStyles, byBreakpoint }
}

/** The inline declarations of the plain (non-responsive) style props. */
export const parseStyleProps = (props: MantineStyleProps, theme: MantineTheme): Record<string, string> =>
  parseResponsiveStyleProps(props, theme).inlineStyles

export const STYLE_PROP_KEYS: ReadonlySet<string> = new Set(EXTRACT_ORDER)
