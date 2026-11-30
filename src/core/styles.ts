/**
 * Mantine's Styles API and `Box`, as pure functions over a builder.
 *
 * Ported from @mantine/core `styles-api/use-styles` (class order, static
 * `mantine-<Component>-<selector>` classes, `classNames`, `styles`, `vars`,
 * `unstyled`, `attributes`) and `Box` (`mod` → `data-*`, `variant` →
 * `data-variant`, `size` → `data-size`, style props, `hiddenFrom` …).
 *
 * React reads the theme from context and runs these as hooks. Here a
 * component calls `useProps` and `createStyles` with the theme it was given
 * and applies the result to its builders with `applyBox`.
 */
import type { Html } from "@effect/ui/html"
import { resolveResponsive } from "./responsive.ts"
import { parseResponsiveStyleProps, STYLE_PROP_KEYS, type MantineStyleProps } from "./styleProps.ts"
import { DEFAULT_THEME, type MantineTheme } from "./theme.ts"
import { isNumberLike } from "./units.ts"

/** `data-*` modifiers: a key, a record of keys to values, or a list of either. Falsy values are dropped. */
export type Mod =
  | string
  | Readonly<Record<string, string | number | boolean | null | undefined>>
  | ReadonlyArray<Mod | null | undefined | false>

export type CssVars = Readonly<Record<`--${string}`, string | undefined>>

/** Props every component takes, as Mantine's `BoxProps`. */
export interface BoxProps extends MantineStyleProps {
  /** Classes on the root element. */
  readonly className?: string | undefined
  /** Inline style on the root element, merged after the component's own variables. */
  readonly style?: Html.Style | undefined
  /** Extra `data-*` attributes on the root. */
  readonly mod?: Mod | undefined
  readonly hiddenFrom?: "xs" | "sm" | "md" | "lg" | "xl" | undefined
  readonly visibleFrom?: "xs" | "sm" | "md" | "lg" | "xl" | undefined
  readonly lightHidden?: boolean | undefined
  readonly darkHidden?: boolean | undefined
}

/** Mantine's Styles API props, typed by the component's selectors. */
export interface StylesApiProps<Selector extends string> {
  readonly classNames?: Partial<Record<Selector, string>> | undefined
  readonly styles?: Partial<Record<Selector, Html.Style>> | undefined
  /** Drops Mantine's own classes, keeping `classNames`, `styles` and static classes. */
  readonly unstyled?: boolean | undefined
  /** Extra attributes per selector, as Mantine 8's `attributes` prop. */
  readonly attributes?: Partial<Record<Selector, Readonly<Record<string, string | undefined>>>> | undefined
  /** Overrides the component's CSS variables per selector. */
  readonly vars?: ((theme: MantineTheme, props: any) => Partial<Record<Selector, CssVars>>) | undefined
}

/** The `theme` option. Left out, a component uses `DEFAULT_THEME`; `createMantine(theme)` binds one. */
export interface ThemeProps {
  readonly theme?: MantineTheme | undefined
}

export type VarsResolver<P> = (theme: MantineTheme, props: P) => Readonly<Record<string, CssVars>>

/**
 * Merges defaults, then the theme's `components[name].defaultProps`, then the
 * options. An option set to `undefined` keeps the default, as in Mantine.
 */
export const useProps = <P extends object>(
  name: string,
  defaults: Partial<P> | null,
  props: P
): P & { readonly theme: MantineTheme } => {
  const theme = (props as ThemeProps).theme ?? DEFAULT_THEME
  const entry = theme.components[name]?.defaultProps
  const themeDefaults = typeof entry === "function" ? entry(theme) : entry
  const out: Record<string, unknown> = { ...defaults, ...themeDefaults }
  for (const [key, value] of Object.entries(props)) {
    if (value !== undefined) out[key] = value
  }
  out.theme = theme
  return out as P & { readonly theme: MantineTheme }
}

export interface GetStylesOptions {
  readonly focusable?: boolean | undefined
  readonly active?: boolean | undefined
  readonly variant?: string | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | Readonly<Record<string, string | undefined>> | undefined
  readonly withStaticClass?: boolean | undefined
}

/** What `getStyles(selector)` gives one element: its class, inline style and attributes. */
export interface ResolvedStyles {
  readonly className: string
  readonly style: Readonly<Record<string, string>>
  readonly attributes: Readonly<Record<string, string | undefined>>
}

const FOCUS_CLASS_NAMES = {
  always: "mantine-focus-always",
  auto: "mantine-focus-auto",
  never: "mantine-focus-never"
} as const

export const cx = (...tokens: ReadonlyArray<string | false | null | undefined>): string => {
  let out = ""
  for (const token of tokens) {
    if (!token) continue
    out = out ? out + " " + token : token
  }
  return out
}

const resolveThemed = <A>(entry: A | ((theme: MantineTheme, props: any) => A) | undefined, theme: MantineTheme, props: unknown): A | undefined =>
  typeof entry === "function" ? (entry as (theme: MantineTheme, props: unknown) => A)(theme, props) : entry

/** React's unitless CSS properties: a number there is written as is, elsewhere it gets `px`. */
const UNITLESS: ReadonlySet<string> = new Set([
  "animationIterationCount", "aspectRatio", "borderImageOutset", "borderImageSlice", "borderImageWidth",
  "boxFlex", "boxFlexGroup", "boxOrdinalGroup", "columnCount", "columns", "flex", "flexGrow", "flexPositive",
  "flexShrink", "flexNegative", "flexOrder", "gridArea", "gridRow", "gridRowEnd", "gridRowSpan", "gridRowStart",
  "gridColumn", "gridColumnEnd", "gridColumnSpan", "gridColumnStart", "fontWeight", "lineClamp", "lineHeight",
  "opacity", "order", "orphans", "scale", "tabSize", "widows", "zIndex", "zoom", "fillOpacity", "floodOpacity",
  "stopOpacity", "strokeDasharray", "strokeDashoffset", "strokeMiterlimit", "strokeOpacity", "strokeWidth"
])

/** A style value as React writes it: numbers get `px` unless the property is unitless or custom. */
export const cssValue = (property: string, value: unknown): string =>
  typeof value === "number" && value !== 0 && !property.startsWith("--") && !UNITLESS.has(property)
    ? `${value}px`
    : String(value)

const definedEntries = (record: Readonly<Record<string, unknown>> | undefined): Record<string, string> => {
  const out: Record<string, string> = {}
  if (!record) return out
  for (const [key, value] of Object.entries(record)) {
    if (value !== undefined && value !== null && value !== false && value !== "") out[key] = cssValue(key, value)
  }
  return out
}

/**
 * Mantine's `useStyles`. `name` is the component name, or several for a
 * component that renders another's classes (`["TextInput", "Input"]`).
 */
export const createStyles = <Selector extends string, P extends StylesApiProps<Selector> & ThemeProps & BoxProps>(config: {
  readonly name: string | ReadonlyArray<string>
  readonly classes: Readonly<Record<string, string>>
  readonly props: P
  readonly varsResolver?: VarsResolver<P> | undefined
  readonly rootSelector?: Selector | undefined
  /** Mantine's `headless`: no classes and no variables. */
  readonly headless?: boolean | undefined
}) => {
  const { classes, props } = config
  const theme = props.theme ?? DEFAULT_THEME
  const themeNames = (typeof config.name === "string" ? [config.name] : config.name).filter((n) => n)
  const rootSelector = config.rootSelector ?? "root"
  const unstyled = props.unstyled === true || config.headless === true
  const themeEntries = themeNames.map((name) => theme.components[name])
  const themeClassNames = themeEntries.map((entry) => resolveThemed(entry?.classNames, theme, props))
  const themeStyles = themeEntries.map((entry) => resolveThemed(entry?.styles, theme, props))
  const vars = config.headless ? [] : [
    config.varsResolver?.(theme, props),
    ...themeEntries.map((entry) => entry?.vars?.(theme, props)),
    props.vars?.(theme, props)
  ]

  return (selector: Selector, options: GetStylesOptions = {}): ResolvedStyles => {
    const className = cx(
      options.focusable && !unstyled && (theme.focusClassName || FOCUS_CLASS_NAMES[theme.focusRing]),
      options.active && !unstyled && theme.activeClassName,
      ...themeClassNames.map((names) => names?.[selector]),
      options.variant && !unstyled ? classes[`${selector}--${options.variant}`] : undefined,
      props.classNames?.[selector],
      selector === rootSelector ? props.className : undefined,
      unstyled ? undefined : classes[selector],
      options.withStaticClass === false ? undefined : cx(...themeNames.map((n) => `mantine-${n}-${selector}`)),
      options.className
    )
    const style: Record<string, string> = {}
    for (const entry of themeStyles) Object.assign(style, definedEntries(entry?.[selector]))
    Object.assign(style, definedEntries(props.styles?.[selector]))
    for (const entry of vars) Object.assign(style, definedEntries(entry?.[selector]))
    if (selector === rootSelector) Object.assign(style, definedEntries(props.style))
    Object.assign(style, definedEntries(options.style))
    return { className, style, attributes: props.attributes?.[selector] ?? {} }
  }
}

export type GetStyles<Selector extends string> = ReturnType<typeof createStyles<Selector, any>>

/** Mantine 9: `data-` plus the key in kebab case, with or without its `data-` prefix. */
const transformModKey = (key: string) =>
  `data-${(key.startsWith("data-") ? key.slice(5) : key).replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}`

/** Mantine's `getBoxMod`: `data-*` attributes from a `mod`. `true` becomes `"true"`. */
export const getBoxMod = (mod: Mod | null | undefined | false): Record<string, string> => {
  if (!mod) return {}
  if (typeof mod === "string") return { [transformModKey(mod)]: "true" }
  if (Array.isArray(mod)) {
    return (mod as ReadonlyArray<Mod | null | undefined | false>).reduce<Record<string, string>>(
      (acc, value) => ({ ...acc, ...getBoxMod(value) }),
      {}
    )
  }
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(mod as Readonly<Record<string, unknown>>)) {
    if (value === undefined || value === "" || value === false || value === null) continue
    out[transformModKey(key)] = String(value)
  }
  return out
}

/** The style props found in a props object. */
export const pickStyleProps = (props: object): MantineStyleProps => {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(props)) {
    if (value !== undefined && STYLE_PROP_KEYS.has(key)) out[key] = value
  }
  return out as MantineStyleProps
}

/** What `Box` adds to an element besides `getStyles`' class and style. */
export interface ApplyBoxOptions {
  readonly variant?: string | undefined
  readonly size?: string | number | undefined
  readonly mod?: Mod | null | undefined | false
  /** Style props and visibility helpers, from the component's props (root only). */
  readonly box?: BoxProps | undefined
  readonly theme?: MantineTheme | undefined
  /** Attributes written last, as Mantine's `...others`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
}

type Builder = {
  class(...tokens: ReadonlyArray<Html.ClassToken>): any
  style(style: Html.Style): any
  attrs(attributes: any): any
}

/**
 * Mantine's `Box`: writes a resolved element's class, style and `data-*`
 * attributes on a builder, and returns the builder with its type intact.
 */
export const applyBox = <B extends Builder>(element: B, styles: ResolvedStyles, options: ApplyBoxOptions = {}): B => {
  const theme = options.theme ?? DEFAULT_THEME
  const box = options.box
  const parsed = box ? parseResponsiveStyleProps(box, theme) : undefined
  const inline = parsed?.inlineStyles ?? {}
  // Responsive style props: classes of the generated rules plus their values
  // as custom properties (see responsive.ts). Mantine adds one generated
  // class and a <style> element instead.
  const responsive = parsed?.hasResponsiveStyles ? resolveResponsive(parsed.byBreakpoint, theme) : undefined
  const className = cx(
    styles.className,
    responsive?.className,
    box?.lightHidden && "mantine-light-hidden",
    box?.darkHidden && "mantine-dark-hidden",
    box?.hiddenFrom && `mantine-hidden-from-${box.hiddenFrom}`,
    box?.visibleFrom && `mantine-visible-from-${box.visibleFrom}`
  )
  const style = { ...styles.style, ...responsive?.style, ...inline }
  const size = options.size
  const attributes: Record<string, string | undefined> = {
    "data-variant": options.variant,
    "data-size": isNumberLike(size) ? undefined : (size as string | undefined) || undefined,
    ...getBoxMod(options.mod),
    ...styles.attributes
  }
  // Attributes written last, as Mantine's `...others`. A component passes
  // its optional attributes through even when unset; `undefined` there
  // mustn't erase one the caller set with `attributes.root`.
  for (const [name, value] of Object.entries(options.attrs ?? {})) {
    if (value !== undefined) attributes[name] = value
  }
  let out = element
  if (className) out = out.class(className)
  if (Object.keys(style).length > 0) out = out.style(style as Html.Style)
  return out.attrs(attributes)
}

/** `getStyles` then `applyBox` with no Box options: for inner elements. */
export const styled = <B extends Builder>(
  element: B,
  getStyles: (selector: any, options?: GetStylesOptions) => ResolvedStyles,
  selector: string,
  options: GetStylesOptions & Omit<ApplyBoxOptions, "box"> = {}
): B => applyBox(element, getStyles(selector, options), options)
