/**
 * Flex — Mantine `Flex` on Effect UI: a flex container driven by props.
 *
 * Upstream: `@mantine/core/components/Flex`. Same DOM, classes and inline
 * flex declarations. `component` picks the element (defaults to `div`). The
 * returned builder is the root: `.children(...)` lands in it.
 *
 * Every flex prop takes a responsive value, as in Mantine
 * (`direction: { base: "column", sm: "row" }`). Mantine writes those into a
 * `<style>` element for a generated class; the port turns them on through
 * `core/responsive.ts`'s generated rules, with the same effect.
 *
 *   Flex(h, { gap: "md", justify: "center", direction: { base: "column", sm: "row" } }).children(a, b)
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { FlexClasses } from "../core/classes.ts"
import { getBaseValue, getBreakpointKeys, InlineStyles, isResponsive, resolveResponsive, type StyleProp } from "../core/responsive.ts"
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
  readonly gap?: StyleProp<MantineSpacing> | undefined
  readonly rowGap?: StyleProp<MantineSpacing> | undefined
  readonly columnGap?: StyleProp<MantineSpacing> | undefined
  /** `align-items`. */
  readonly align?: StyleProp<string> | undefined
  /** `justify-content`. */
  readonly justify?: StyleProp<string> | undefined
  /** `flex-wrap`. */
  readonly wrap?: StyleProp<string> | undefined
  /** `flex-direction`. */
  readonly direction?: StyleProp<string> | undefined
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
  // Mantine's parseStyleProps over FLEX_STYLE_PROPS_DATA.
  const inline: Record<string, string> = {}
  const byBreakpoint: Record<string, Record<string, string>> = {}
  let responsive = false
  for (const [key, data] of Object.entries(FLEX_STYLE_PROPS_DATA)) {
    const value = props[key as keyof typeof FLEX_STYLE_PROPS_DATA] as StyleProp<unknown> | undefined
    if (value === undefined) continue
    const resolve = resolvers[data.type]!
    const base = getBaseValue(value)
    if (!isResponsive(value)) {
      inline[data.property] = resolve(base, props.theme)
      continue
    }
    responsive = true
    if (base != null) (byBreakpoint.base ??= {})[data.property] = resolve(base, props.theme)
    for (const breakpoint of getBreakpointKeys(value)) {
      ;(byBreakpoint[breakpoint] ??= {})[data.property] = resolve((value as Record<string, unknown>)[breakpoint], props.theme)
    }
  }
  const resolved = responsive ? resolveResponsive(byBreakpoint, props.theme) : undefined
  const root = applyBox(
    boxElement(h, props.component ?? ("div" as T)),
    getStyles("root", { className: resolved?.className, style: { ...resolved?.style, ...inline } }),
    { variant: props.variant, mod: props.mod, box: props, theme: props.theme }
  )
  return resolved?.css ? root.children(InlineStyles(h, resolved.css)) as BoxElement<Msg, T> : root
}
