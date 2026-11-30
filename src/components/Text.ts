/**
 * Text — Mantine `Text` on Effect UI: a paragraph (or `span`) with theme font
 * size, line clamp, truncation and gradient.
 *
 * Upstream: `@mantine/core/components/Text`. Same DOM, classes, data
 * attributes and CSS variables. The element is a `<p>`, a `<span>` with
 * `span: true`, or `component`. The returned builder is the root:
 * `.children(...)` lands in it.
 *
 *   Text(h, { size: "sm", c: "dimmed", lineClamp: 2 }).children(description)
 *
 * Declared divergences: Mantine also leaks the deprecated `color` prop onto
 * the element as a DOM `color` attribute; the port only writes
 * `--text-color`. With `span: true` and no `component` the builder's static
 * type is still the `<p>` one.
 */
import type { Html } from "@effect/ui/html"
import { getGradient, getThemeColor } from "../core/color.ts"
import { TextClasses } from "../core/classes.ts"
import type { MantineGradient, MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getFontSize, getLineHeight, type MantineSize } from "../core/units.ts"
import { boxElement, type BoxElement } from "./Box.ts"

export type TextSelector = "root"

export interface TextOptions<T extends Html.ContainerTag = "p">
  extends BoxProps, StylesApiProps<TextSelector>, ThemeProps
{
  readonly component?: T | undefined
  /** Font size and line height: a theme key, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  /** Theme color key or any CSS color (Mantine's deprecated `color`; prefer the `c` style prop). */
  readonly color?: string | undefined
  /** Lines shown before an ellipsis. */
  readonly lineClamp?: number | undefined
  /** Truncates the text with an ellipsis, at the `end` (`true`) or `start`. */
  readonly truncate?: "end" | "start" | boolean | undefined
  /** `line-height: 1`. */
  readonly inline?: boolean | undefined
  /** Inherits font properties from the parent. */
  readonly inherit?: boolean | undefined
  /** With `variant: "gradient"`. Defaults to `theme.defaultGradient`. */
  readonly gradient?: Partial<MantineGradient> | undefined
  /** Renders a `<span>` instead of a `<p>`. */
  readonly span?: boolean | undefined
  readonly variant?: "text" | "gradient" | (string & {}) | undefined
}

const getTextTruncate = (truncate: TextOptions["truncate"]) =>
  truncate === "start" ? "start" : truncate === "end" || truncate ? "end" : undefined

export const textVars = (
  theme: MantineTheme,
  { variant, lineClamp, gradient, size, color }: TextOptions<Html.ContainerTag>
) => ({
  root: {
    "--text-fz": getFontSize(size),
    "--text-lh": getLineHeight(size),
    "--text-gradient": variant === "gradient" ? getGradient(gradient, theme) : undefined,
    "--text-line-clamp": typeof lineClamp === "number" ? lineClamp.toString() : undefined,
    "--text-color": color ? getThemeColor(color, theme) : undefined
  }
})

/** Text's body, shared with Anchor (Mantine's `__staticSelector`). */
export const renderText = <Msg, T extends Html.ContainerTag>(
  h: Html.H<Msg>,
  options: TextOptions<T>,
  staticSelector?: string
): BoxElement<Msg, T> => {
  const props = useProps("Text", { inherit: false }, options)
  const getStyles = createStyles<TextSelector, typeof props>({
    name: staticSelector === undefined ? "Text" : ["Text", staticSelector],
    classes: TextClasses,
    props,
    varsResolver: textVars
  })
  const tag = props.component ?? ((props.span ? "span" : "p") as T)
  return applyBox(boxElement(h, tag), getStyles("root", { focusable: true }), {
    variant: props.variant,
    size: props.size,
    mod: [{
      "data-truncate": getTextTruncate(props.truncate),
      "data-line-clamp": typeof props.lineClamp === "number",
      "data-inline": props.inline,
      "data-inherit": props.inherit
    }, props.mod],
    box: props,
    theme: props.theme
  })
}

export const Text = <Msg, T extends Html.ContainerTag = "p">(
  h: Html.H<Msg>,
  options: TextOptions<T> = {}
): BoxElement<Msg, T> => renderText(h, options)
