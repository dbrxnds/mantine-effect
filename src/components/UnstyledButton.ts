/**
 * UnstyledButton — Mantine `UnstyledButton` on Effect UI.
 *
 * Upstream: `@mantine/core/components/UnstyledButton`. A native `<button
 * type="button">` with the focus class, Mantine's reset class and the static
 * `mantine-UnstyledButton-root` class. The returned builder is the root:
 * `.children(...)` lands in it.
 *
 *   UnstyledButton(h, { onPress: Msg.ClickedRow() }).children("Row")
 *
 * Polymorphism, the Effect UI way: `component` takes a tag name
 * (`component: "a"`) or an element builder the component styles and fills
 * (`component: h.a.attr("href", "/docs")`, a kit part such as
 * `menu.trigger(h.button)`), and `renderRoot` maps the styled root builder
 * to the one rendered (`renderRoot: (root) => tooltip.trigger(root)`), as
 * Mantine's `renderRoot(props)`. `href` is a shorthand for `component: "a"`
 * with that `href`.
 *
 * Also exports `unstyledButtonStyles`, which merges a component's root
 * styles with UnstyledButton's, as Mantine's components that render
 * `<UnstyledButton {...getStyles("root")}>` (CloseButton, ActionIcon,
 * Burger…), and the polymorphic helpers the other ports share
 * (`polymorphicRoot`, `PolymorphicComponent`, `RenderRoot`).
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { UnstyledButtonClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type ResolvedStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { boxElement } from "./Box.ts"

/** Any element builder that takes children. */
export type AnyElement<Msg> = Html.Element<Msg, never, any, any, any>

/**
 * Mantine's polymorphic `component`: a tag name, or an element builder the
 * component styles and fills (a link with its `href`, a kit part).
 */
export type PolymorphicComponent<Msg> = Html.ContainerTag | AnyElement<Msg>

/** Mantine's `renderRoot`: maps the styled root builder to the one rendered. */
export type RenderRoot<Msg> = (root: AnyElement<Msg>) => AnyElement<Msg>

/** The options every polymorphic port takes. */
export interface PolymorphicProps<Msg> {
  /** The root element: a tag name or a builder. See `PolymorphicComponent`. */
  readonly component?: PolymorphicComponent<Msg> | undefined
  /** Maps the styled root builder to the one rendered, as Mantine's `renderRoot`. */
  readonly renderRoot?: RenderRoot<Msg> | undefined
}

/** The root builder for a polymorphic `component`, `fallback` when there's none. */
export const polymorphicRoot = <Msg>(
  h: Html.H<Msg>,
  component: PolymorphicComponent<Msg> | undefined,
  fallback: Html.ContainerTag
): AnyElement<Msg> =>
  component === undefined
    ? boxElement(h, fallback)
    : typeof component === "string"
    ? boxElement(h, component)
    : component

/** The tag a polymorphic `component` renders. */
export const polymorphicTag = (component: PolymorphicComponent<unknown> | undefined, fallback: string): string =>
  component === undefined ? fallback : typeof component === "string" ? component : component.tag

/** Applies `renderRoot`, if any. */
export const renderRootWith = <Msg>(root: AnyElement<Msg>, renderRoot: RenderRoot<Msg> | undefined): AnyElement<Msg> =>
  renderRoot === undefined ? root : renderRoot(root)

export type UnstyledButtonSelector = "root"

export interface UnstyledButtonOptions<Msg>
  extends BoxProps, StylesApiProps<UnstyledButtonSelector>, ThemeProps, PolymorphicProps<Msg>
{
  readonly disabled?: boolean | undefined
  /** `button` by default on a `<button>`; other elements get none. */
  readonly type?: "button" | "submit" | "reset" | undefined
  /** The message a press sends. */
  readonly onPress?: NoInfer<Msg> | undefined
  /** Renders the root as a link, as Mantine's `component="a" href=…`. */
  readonly href?: string | undefined
  readonly variant?: string | undefined
  readonly size?: string | number | undefined
  /** Mantine's `__staticSelector`: the component whose static class the root gets. */
  readonly staticSelector?: string | undefined
}

/**
 * The root styles of a component that renders Mantine's UnstyledButton with
 * `getStyles("root")`: UnstyledButton prepends the focus class and appends
 * its own reset class and static class to the component's.
 */
export const unstyledButtonStyles = (
  styles: ResolvedStyles,
  options: { readonly theme: MantineTheme; readonly unstyled?: boolean | undefined }
): ResolvedStyles => {
  const outer = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
    name: "UnstyledButton",
    classes: UnstyledButtonClasses,
    props: { theme: options.theme, unstyled: options.unstyled, className: styles.className }
  })("root", { focusable: true })
  return { ...styles, className: outer.className }
}

/**
 * The root of a component that renders Mantine's `UnstyledButton`: the
 * polymorphic element (a `<button type="button">` by default, an `<a>` with
 * `href`), styled, with `disabled` written as Mantine's Box writes it.
 */
export const unstyledButtonRoot = <Msg>(
  h: Html.H<Msg>,
  options: {
    readonly component?: PolymorphicComponent<Msg> | undefined
    readonly href?: string | undefined
    readonly type?: string | undefined
    readonly disabled?: boolean | undefined
  }
): AnyElement<Msg> => {
  const component = options.component ?? (options.href !== undefined ? "a" : undefined)
  const root = polymorphicRoot(h, component, "button")
  const tag = polymorphicTag(component, "button")
  // Only what's set: a builder's own attributes stay.
  const attrs: Record<string, string> = {}
  const type = tag === "button" && root.elementAttrs.type === undefined ? options.type ?? "button" : options.type
  if (type !== undefined) attrs.type = type
  if (options.href !== undefined) attrs.href = options.href
  if (options.disabled === true) attrs.disabled = ""
  return root.attrs(attrs)
}

export const UnstyledButton = <Msg>(h: Html.H<Msg>, options: UnstyledButtonOptions<Msg> = {}): AnyElement<Msg> => {
  const props = useProps("UnstyledButton", null, options)
  const getStyles = createStyles<UnstyledButtonSelector, typeof props>({
    name: props.staticSelector ?? "UnstyledButton",
    classes: UnstyledButtonClasses,
    props
  })
  const root = applyBox(
    unstyledButtonRoot(h, { component: props.component, href: props.href, type: props.type, disabled: props.disabled }),
    getStyles("root", { focusable: true }),
    { variant: props.variant, size: props.size, mod: props.mod, box: props, theme: props.theme }
  )
  const pressable = props.disabled !== true && props.onPress !== undefined ? root.on("click", props.onPress) : root
  return renderRootWith(pressable, props.renderRoot)
}
