/**
 * Box — Mantine `Box` on Effect UI: an element with style props, `mod`,
 * `variant`, `size` and the visibility helpers (`hiddenFrom`, `lightHidden`…).
 *
 * Upstream: `@mantine/core/core/Box`. Same DOM, classes and attributes.
 * `component` picks the element, as Mantine's polymorphic `component` prop
 * does for a tag name (`Box(h, { component: "section" })`). The returned
 * builder is the root: `.children(...)` lands in it.
 *
 *   Box(h, { component: "section", p: "md", bg: "gray.1", mod: { active: true } }).children("…")
 *
 * Declared divergences: `component` takes an HTML tag name, not a React
 * component; responsive (object) style prop values aren't supported (see
 * `core/styleProps.ts`), so Box never writes the `__m__-*` class and
 * `<style>` element Mantine adds for them; no `renderRoot`.
 *
 * Also exports `boxElement`, the polymorphic `h[tag]` lookup the other
 * layout ports share.
 */
import type { Html } from "@effect/ui/html"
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
