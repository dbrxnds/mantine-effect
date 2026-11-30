/**
 * Responsive values (`{ base: 1, sm: 2, lg: 4 }`) the Effect UI way.
 *
 * Mantine writes a `<style>` element per responsive element, with a
 * generated class and one `@media` block per breakpoint (React 19 hoists it
 * into `<head>`). An Effect UI view function returns one builder, can't
 * place a sibling, and the framework has no runtime style injection. So the
 * port splits the same CSS in two:
 *
 * - **Rules, once per theme.** `responsiveCss(theme)` has, for every
 *   responsive property and theme breakpoint, a rule such as
 *   `@media (min-width: 48em) { .mantine-r-sm-margin-top { margin-top: var(--mantine-r-sm-margin-top) } }`.
 *   `styles.css` ships it for the default breakpoints; `createMantine(theme).css`
 *   adds it when a theme changes them.
 * - **Values, per element.** A responsive value writes the class of each
 *   breakpoint it sets and the matching custom property, inline. No CSS is
 *   generated at runtime, server HTML is final, and void elements (`<input>`,
 *   `<img>`) work.
 *
 * The cascade is Mantine's: the base value is a class rule (so plain inline
 * styles still win over it, as in Mantine), and breakpoint rules follow in
 * ascending order, so the largest matching breakpoint wins.
 *
 * Keys that aren't theme breakpoints (`"600px"`) and container queries
 * can't have pre-generated rules; `inlineStyles` renders Mantine's
 * `InlineStyles` CSS for those, and components that need it place it inside
 * their own root.
 */
import type { View } from "@effect/ui"
import { em, px } from "./units.ts"
import type { MantineTheme } from "./theme.ts"

export type MantineBreakpointKey = "xs" | "sm" | "md" | "lg" | "xl"

/** A value, or one per breakpoint: Mantine's `StyleProp<A>`. */
export type StyleProp<A> =
  | A
  | ({ readonly base?: A | undefined } & { readonly [K in MantineBreakpointKey]?: A | undefined })

/**
 * Like `StyleProp`, for component props that also take arbitrary breakpoint
 * keys (`"600px"`, `"40em"`) or container widths, as SimpleGrid and Grid do.
 */
export type ResponsiveProp<A> = A | Readonly<Record<string, A | undefined>>

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/** Mantine's `hasResponsiveStyles`: an object with a key other than `base`. */
export const isResponsive = (value: unknown): value is Readonly<Record<string, unknown>> => {
  if (!isRecord(value)) return false
  const keys = Object.keys(value)
  return !(keys.length === 1 && keys[0] === "base")
}

/** Mantine's `getBaseValue`. */
export const getBaseValue = <A>(value: ResponsiveProp<A> | StyleProp<A> | undefined): A | undefined => {
  if (isRecord(value)) return "base" in value ? value.base as A | undefined : undefined
  return value as A | undefined
}

/** Mantine's `getBreakpointValue`: a theme key's width, or the key itself, in px. */
export const getBreakpointValue = (breakpoint: string | number, breakpoints: MantineTheme["breakpoints"]): number =>
  breakpoint in breakpoints ? px(breakpoints[breakpoint]) as number : px(breakpoint) as number

/** Mantine's `getSortedBreakpoints`. */
export const getSortedBreakpoints = (
  values: ReadonlyArray<string>,
  breakpoints: MantineTheme["breakpoints"]
): Array<{ readonly value: string; readonly px: number }> =>
  values
    .map((value) => ({ value, px: getBreakpointValue(value, breakpoints) }))
    .sort((a, b) => a.px - b.px)

/** The breakpoint keys of a responsive value, without `base`. */
export const getBreakpointKeys = (value: unknown): Array<string> =>
  isRecord(value) ? Object.keys(value).filter((key) => key !== "base") : []

const kebab = (property: string) =>
  property.startsWith("--") ? property : property.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()

const slug = (property: string) => {
  const name = kebab(property)
  return name.startsWith("--") ? `v-${name.slice(2)}` : name
}

/** The class a breakpoint's value of `property` turns on. */
export const responsiveClass = (breakpoint: string, property: string): string =>
  `mantine-r-${breakpoint}-${slug(property)}`

/** The custom property that holds a breakpoint's value of `property`. */
export const responsiveVar = (breakpoint: string, property: string): `--${string}` =>
  `--mantine-r-${breakpoint}-${slug(property)}`

/**
 * Every property a responsive value can set through the generated rules:
 * the style props' CSS properties, Flex's, and the CSS variables of
 * SimpleGrid, Grid and GridCol.
 */
export const RESPONSIVE_PROPERTIES: ReadonlyArray<string> = [
  // Style props (STYLE_PROPS_DATA), deduplicated.
  "margin", "margin-top", "margin-bottom", "margin-left", "margin-right", "margin-inline-start",
  "margin-inline-end", "margin-inline", "margin-block",
  "padding", "padding-top", "padding-bottom", "padding-left", "padding-right", "padding-inline-start",
  "padding-inline-end", "padding-inline", "padding-block",
  "border", "border-radius", "background", "color", "opacity", "font-family", "font-size", "font-weight",
  "letter-spacing", "text-align", "line-height", "font-style", "text-transform", "text-decoration",
  "width", "min-width", "max-width", "height", "min-height", "max-height",
  "background-size", "background-position", "background-repeat", "background-attachment",
  "position", "top", "left", "bottom", "right", "inset", "display", "flex",
  // Flex (FLEX_STYLE_PROPS_DATA).
  "gap", "row-gap", "column-gap", "align-items", "justify-content", "flex-wrap", "flex-direction",
  // SimpleGrid, Grid and GridCol variables.
  "--sg-spacing-x", "--sg-spacing-y", "--sg-cols", "--sg-min-col-width", "--sg-auto-rows",
  "--grid-gap", "--grid-row-gap", "--grid-column-gap",
  "--col-flex-grow", "--col-flex-basis", "--col-width", "--col-max-width", "--col-offset", "--col-order",
  "--col-align-self"
]

const RESPONSIVE_SET: ReadonlySet<string> = new Set(RESPONSIVE_PROPERTIES)

/**
 * The `hiddenFrom` / `visibleFrom` classes for a theme's breakpoints: Mantine's
 * `MantineClasses`, which MantineProvider writes as a `<style>` at runtime.
 * Here they ship with the responsive rules.
 */
export const visibilityCss = (theme: Pick<MantineTheme, "breakpoints">): string =>
  Object.keys(theme.breakpoints).map((breakpoint) => {
    const value = theme.breakpoints[breakpoint]!
    const isPx = value.includes("px")
    const width = px(value) as number
    const max = isPx ? `${width - 0.1}px` : em(width - 0.1)
    const min = isPx ? `${width}px` : em(width)
    return `@media (max-width: ${max}) {.mantine-visible-from-${breakpoint} {display: none !important;}}` +
      `@media (min-width: ${min}) {.mantine-hidden-from-${breakpoint} {display: none !important;}}`
  }).join("")

/**
 * The rules of responsive values for a theme's breakpoints. Bases first, then
 * each breakpoint in ascending width, so a later (wider) rule wins.
 */
export const responsivePropertyCss = (theme: Pick<MantineTheme, "breakpoints">): string => {
  const rule = (breakpoint: string) =>
    RESPONSIVE_PROPERTIES.map((property) =>
      `.${responsiveClass(breakpoint, property)}{${kebab(property)}:var(${responsiveVar(breakpoint, property)})}`
    ).join("")
  const media = getSortedBreakpoints(Object.keys(theme.breakpoints), theme.breakpoints)
    .map(({ value }) => `@media (min-width: ${theme.breakpoints[value]}){${rule(value)}}`)
  return [rule("base"), ...media].join("\n")
}

/**
 * Everything the port generates for a theme's breakpoints: the responsive
 * values' rules, then the `hiddenFrom` / `visibleFrom` classes.
 */
export const responsiveCss = (theme: Pick<MantineTheme, "breakpoints">): string =>
  [responsivePropertyCss(theme), visibilityCss(theme)].join("\n")

/** Declarations per breakpoint: `base` and theme keys (or arbitrary widths). */
export type ResponsiveDeclarations = Readonly<Record<string, Readonly<Record<string, string | undefined>>>>

export interface ResolvedResponsive {
  /** Classes of the generated rules to turn on. */
  readonly className: string
  /** Inline custom properties holding the values. */
  readonly style: Readonly<Record<string, string>>
  /**
   * CSS that generated rules can't express (non-theme keys, properties not
   * in `RESPONSIVE_PROPERTIES`), for `selector`; empty when none.
   */
  readonly css: string
  readonly selector: string | undefined
}

const hash = (input: string): string => {
  let value = 5381
  for (let i = 0; i < input.length; i++) value = ((value << 5) + value + input.charCodeAt(i)) & 4294967295
  return (value >>> 0).toString(36)
}

const declarations = (styles: Readonly<Record<string, string | undefined>>): string =>
  Object.entries(styles).filter(([, value]) => value !== undefined && value !== "")
    .map(([property, value]) => `${kebab(property)}:${value};`).join("")

/**
 * Turns declarations per breakpoint into classes and custom properties for
 * the generated rules, plus fallback CSS for whatever they don't cover.
 */
export const resolveResponsive = (
  byBreakpoint: ResponsiveDeclarations,
  theme: Pick<MantineTheme, "breakpoints">
): ResolvedResponsive => {
  const classes: Array<string> = []
  const style: Record<string, string> = {}
  const fallback: Record<string, Record<string, string>> = {}
  const order = ["base", ...getSortedBreakpoints(Object.keys(byBreakpoint).filter((key) => key !== "base"), theme.breakpoints)
    .map(({ value }) => value)]
  for (const breakpoint of order) {
    const styles = byBreakpoint[breakpoint]
    if (!styles) continue
    const generated = breakpoint === "base" || breakpoint in theme.breakpoints
    for (const [property, value] of Object.entries(styles)) {
      if (value === undefined || value === "") continue
      if (generated && RESPONSIVE_SET.has(kebab(property))) {
        classes.push(responsiveClass(breakpoint, property))
        style[responsiveVar(breakpoint, property)] = value
      } else {
        ;(fallback[breakpoint] ??= {})[property] = value
      }
    }
  }
  if (Object.keys(fallback).length === 0) {
    return { className: classes.join(" "), style, css: "", selector: undefined }
  }
  const selector = `.mantine-r-${hash(JSON.stringify(fallback))}`
  const media = Object.keys(fallback).filter((key) => key !== "base").map((key) => ({
    query: `(min-width: ${key in theme.breakpoints ? theme.breakpoints[key] : em(getBreakpointValue(key, theme.breakpoints))})`,
    styles: fallback[key]!
  }))
  return {
    className: [...classes, selector.slice(1)].join(" "),
    style,
    css: stylesToString({ selector, styles: fallback.base, media }),
    selector
  }
}

/** Mantine's `stylesToString`: the CSS `InlineStyles` writes. */
export const stylesToString = ({ selector, styles, media, container }: {
  readonly selector: string
  readonly styles?: Readonly<Record<string, string | undefined>> | undefined
  readonly media?: ReadonlyArray<{ readonly query: string; readonly styles: Readonly<Record<string, string | undefined>> }> | undefined
  readonly container?: ReadonlyArray<{ readonly query: string; readonly styles: Readonly<Record<string, string | undefined>> }> | undefined
}): string => {
  const base = styles ? declarations(styles) : ""
  const mediaCss = (media ?? []).map((item) => `@media${item.query}{${selector}{${declarations(item.styles)}}}`)
  const containerCss = (container ?? []).map((item) => `@container ${item.query}{${selector}{${declarations(item.styles)}}}`)
  return `${base ? `${selector}{${base}}` : ""}${mediaCss.join("")}${containerCss.join("")}`.trim()
}

/**
 * Mantine's `InlineStyles`: a `<style data-mantine-styles="inline">` with
 * the given CSS. `<style>` isn't in Effect UI's typed vocabulary, so this
 * goes through `h.el`; the CSS comes from props, never from user text.
 * Components place it inside their own root (Mantine places it before).
 */
export const InlineStyles = <Msg>(
  h: { el(tag: string): View.ContainerBuilder<Msg> },
  css: string
): View.ContainerBuilder<Msg> | undefined =>
  css === "" ? undefined : h.el("style").attr("data-mantine-styles", "inline").children(css)
