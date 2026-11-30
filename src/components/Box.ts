/**
 * Box — Mantine `Box` on Effect UI: an element with style props, `mod`,
 * `variant`, `size` and the visibility helpers (`hiddenFrom`, `lightHidden`…).
 *
 * Upstream: `@mantine/core/core/Box`. Same DOM, classes and attributes.
 * `component` picks the element, as Mantine's polymorphic `component` prop
 * does for a tag name (`Box(h, { component: "section" })`). The returned
 * builder is the root: `.children(...)` lands in it. Style props take
 * responsive values (`mt: { base: "xs", md: "xl" }`) through
 * `core/responsive.ts`'s generated rules.
 *
 *   Box(h, { component: "section", p: "md", bg: "gray.1", mod: { active: true } }).children("…")
 *
 * Portal: Mantine's `Portal`/`OptionalPortal` move popups to `document.body`.
 * Effect UI shows popups in the browser's top layer instead (the kit's
 * `Popover`, `Dialog`, `Menu`…), so there is no `Portal` component; popup
 * ports take Mantine's `withinPortal`/`portalProps` as no-ops.
 *
 * Declared divergences: none. (`component` names an HTML tag, the Effect UI
 * builder for it; `renderRoot` is React's render prop, replaced by
 * returning the builder.)
 *
 * Also exports the helpers the layout ports share: `boxElement` (the
 * polymorphic `h[tag]` lookup), `mergeStylesApi` (a compound part's Styles
 * API) and `responsiveVariables` (Mantine's `*Variables` components).
 */
import type { Html } from "@effect/ui/html"
import {
  getSortedBreakpoints,
  resolveResponsive,
  type ResponsiveDeclarations,
  stylesToString
} from "../core/responsive.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  cx,
  type Mod,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"

/** The builder of an HTML element that takes children, by tag name. */
export type BoxElement<Msg, T extends Html.ContainerTag> = Html.Element<
  Msg,
  never,
  Html.EventsOf<T>,
  HTMLElementTagNameMap[T],
  T
>

/** `h[tag]`: the root builder for a polymorphic `component` option. */
export const boxElement = <Msg, T extends Html.ContainerTag>(h: Html.H<Msg>, tag: T): BoxElement<Msg, T> =>
  (h as unknown as Record<string, BoxElement<Msg, T>>)[tag]!

export type BoxSelector = "root"

export interface BoxOptions<T extends Html.ContainerTag = "div"> extends BoxProps, ThemeProps {
  /** The element to render, as Mantine's `component`. Defaults to `div`. */
  readonly component?: T | undefined
  /** Written as `data-variant`. */
  readonly variant?: string | undefined
  /** Written as `data-size` unless it's a number-like value. */
  readonly size?: string | number | undefined
  readonly mod?: Mod | undefined
}

export const Box = <Msg, T extends Html.ContainerTag = "div">(
  h: Html.H<Msg>,
  options: BoxOptions<T> = {}
): BoxElement<Msg, T> => {
  const props = useProps("Box", null, options)
  // Box has no Styles API of its own: only className and style pass through.
  const styles = createStyles<BoxSelector, BoxProps & ThemeProps & StylesApiProps<BoxSelector>>({
    name: "",
    classes: {},
    props: { theme: props.theme, className: props.className, style: props.style }
  })("root", { withStaticClass: false })
  return applyBox(boxElement(h, props.component ?? ("div" as T)), styles, {
    variant: props.variant,
    size: props.size,
    mod: props.mod,
    box: props,
    theme: props.theme
  })
}

/**
 * A compound part's Styles API: the parent's `classNames` and `styles` for the
 * part's selectors, then the part's own, as Mantine's `ctx.getStyles(selector,
 * { classNames, styles })` merges them.
 */
export const mergeStylesApi = <Selector extends string>(
  parent: StylesApiProps<Selector> | undefined,
  part: StylesApiProps<Selector>
): Pick<StylesApiProps<Selector>, "classNames" | "styles"> => {
  const classNames: Partial<Record<Selector, string>> = { ...parent?.classNames }
  for (const [key, value] of Object.entries(part.classNames ?? {}) as Array<[Selector, string | undefined]>) {
    classNames[key] = cx(classNames[key], value)
  }
  const styles: Partial<Record<Selector, Html.Style>> = { ...parent?.styles }
  for (const [key, value] of Object.entries(part.styles ?? {}) as Array<[Selector, Html.Style | undefined]>) {
    styles[key] = { ...styles[key], ...value }
  }
  return { classNames, styles }
}

const djb2 = (input: string): string => {
  let value = 5381
  for (let i = 0; i < input.length; i++) value = ((value << 5) + value + input.charCodeAt(i)) & 4294967295
  return (value >>> 0).toString(36)
}

/** What a component writes for its responsive variables. */
export interface ResponsiveVariables {
  /** Classes to add to the element. */
  readonly className: string
  /** Inline declarations to add to the element. */
  readonly style: Readonly<Record<string, string>>
  /** CSS for `InlineStyles` (first child of the root), or `""`. */
  readonly css: string
}

/**
 * Mantine's `SimpleGridVariables`/`GridVariables`/`GridColVariables`:
 * declarations per breakpoint (`base` first) applied to one element.
 *
 * - Media queries on the theme's breakpoints use the generated rules of
 *   `core/responsive.ts` (`resolveResponsive`).
 * - `breakpoints` (Grid's own breakpoints) writes
 *   `@media (min-width: <value>)` rules for those widths.
 * - `container` writes `@container <container(key)>` rules instead.
 *
 * The last two are CSS for `InlineStyles`, on a class derived from the CSS.
 */
export const responsiveVariables = (
  byBreakpoint: ResponsiveDeclarations,
  theme: Pick<MantineTheme, "breakpoints">,
  options: {
    readonly breakpoints?: Readonly<Record<string, string>> | undefined
    readonly container?: ((breakpoint: string) => string) | undefined
  } = {}
): ResponsiveVariables => {
  const keys = Object.keys(byBreakpoint).filter((key) =>
    key !== "base" && Object.values(byBreakpoint[key] ?? {}).some((value) => value !== undefined)
  )
  if (options.breakpoints === undefined && options.container === undefined) {
    const resolved = resolveResponsive(byBreakpoint, theme)
    return { className: resolved.className, style: resolved.style, css: resolved.css }
  }
  const base = resolveResponsive({ base: byBreakpoint.base ?? {} }, theme)
  if (keys.length === 0) return { className: base.className, style: base.style, css: base.css }
  const breakpoints = options.breakpoints ?? theme.breakpoints
  const queries = keys.map((key) => ({
    query: options.container ? options.container(key) : `(min-width: ${breakpoints[key] ?? key})`,
    styles: byBreakpoint[key]!
  }))
  const body = stylesToString({
    selector: ".x",
    ...(options.container ? { container: queries } : { media: queries })
  })
  const selector = `.mantine-r-${djb2(body)}`
  const css = stylesToString({
    selector,
    ...(options.container ? { container: queries } : { media: queries })
  })
  return {
    className: [base.className, selector.slice(1)].filter((name) => name !== "").join(" "),
    style: base.style,
    css: base.css + css
  }
}

/** The keys of a responsive value, sorted by width (Mantine's `getSortedBreakpoints` order). */
export const sortedKeys = (
  keys: ReadonlyArray<string>,
  breakpoints: MantineTheme["breakpoints"]
): Array<string> => getSortedBreakpoints(keys, breakpoints).map(({ value }) => value)
