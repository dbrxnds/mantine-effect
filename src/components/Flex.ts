/**
 * Flex — Mantine `Flex` on Effect UI: a flex container driven by props.
 *
 * Upstream: `@mantine/core/components/Flex`. Same DOM, classes and inline
 * flex declarations. `component` picks the element (defaults to `div`). The
 * returned builder is the root: `.children(...)` lands in it.
 *
 *   Flex(h, { gap: "md", justify: "center", direction: "column" }).children(a, b)
 *
 * Declared divergences: the flex props take a single value, not responsive
 * objects, so the port never writes Mantine's `__m__-*` class nor the
 * `<style>` element it generates for breakpoints.
 */
import type { Html } from "@effect/ui/html"
import { FlexClasses } from "../core/classes.ts"
import { resolvers } from "../core/styleProps.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineSpacing } from "../core/units.ts"
import { boxElement, type BoxElement } from "./Box.ts"

export type FlexSelector = "root"

export interface FlexOptions<T extends Html.ContainerTag = "div">
  extends BoxProps, StylesApiProps<FlexSelector>, ThemeProps
{
  readonly component?: T | undefined
  readonly gap?: MantineSpacing | undefined
  readonly rowGap?: MantineSpacing | undefined
  readonly columnGap?: MantineSpacing | undefined
  /** `align-items`. */
  readonly align?: string | undefined
  /** `justify-content`. */
  readonly justify?: string | undefined
  /** `flex-wrap`. */
  readonly wrap?: string | undefined
  /** `flex-direction`. */
  readonly direction?: string | undefined
  readonly variant?: string | undefined
}

const FLEX_STYLE_PROPS_DATA = {
  gap: { type: "spacing", property: "gap" },
  rowGap: { type: "spacing", property: "rowGap" },
  columnGap: { type: "spacing", property: "columnGap" },
  align: { type: "identity", property: "alignItems" },
  justify: { type: "identity", property: "justifyContent" },
  wrap: { type: "identity", property: "flexWrap" },
  direction: { type: "identity", property: "flexDirection" }
} as const

export const Flex = <Msg, T extends Html.ContainerTag = "div">(
  h: Html.H<Msg>,
  options: FlexOptions<T> = {}
): BoxElement<Msg, T> => {
  const props = useProps("Flex", null, options)
  const getStyles = createStyles<FlexSelector, typeof props>({ name: "Flex", classes: FlexClasses, props })
  const inline: Record<string, string> = {}
  for (const [key, data] of Object.entries(FLEX_STYLE_PROPS_DATA)) {
    const value = props[key as keyof typeof FLEX_STYLE_PROPS_DATA]
    if (value !== undefined) inline[data.property] = resolvers[data.type]!(value, props.theme)
  }
  return applyBox(boxElement(h, props.component ?? ("div" as T)), getStyles("root", { style: inline }), {
    variant: props.variant,
    mod: props.mod,
    box: props,
    theme: props.theme
  })
}
