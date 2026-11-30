/**
 * Group — Mantine `Group` on Effect UI: a wrapping flex row.
 *
 * Upstream: `@mantine/core/components/Group`. Same DOM, classes, data
 * attributes and CSS variables. The returned builder is the root:
 * `.children(...)` lands in it. With `grow` (and `preventGrowOverflow`, on
 * by default) `--group-child-width` is computed from the number of children
 * once the builder is built, as Mantine counts its non-falsy children.
 *
 *   Group(h, { justify: "space-between", gap: "xs" }).children(a, b)
 *
 * Declared divergences: none.
 *
 * Not portable: Effect UI merges adjacent text children into one text node
 * when they are added (`.children("a", "b")`), before Group can count them,
 * so they count as one child for `--group-child-width` (React counts two;
 * the browser lays them out as one flex item either way).
 */
import { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { GroupClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSpacing, type MantineSpacing } from "../core/units.ts"

export type GroupSelector = "root"

export interface GroupOptions extends BoxProps, StylesApiProps<GroupSelector>, ThemeProps {
  /** `justify-content`. Defaults to `flex-start`. */
  readonly justify?: string | undefined
  /** `align-items`. Defaults to `center`. */
  readonly align?: string | undefined
  /** `flex-wrap`. Defaults to `wrap`. */
  readonly wrap?: "wrap" | "nowrap" | "wrap-reverse" | (string & {}) | undefined
  /** Gap between children. Defaults to `md`. */
  readonly gap?: MantineSpacing | undefined
  /** Children take equal space. */
  readonly grow?: boolean | undefined
  /** With `grow`, caps each child at its share of the row. Defaults to `true`. */
  readonly preventGrowOverflow?: boolean | undefined
  readonly variant?: string | undefined
}

const defaultProps: Partial<GroupOptions> = {
  preventGrowOverflow: true,
  gap: "md",
  align: "center",
  justify: "flex-start",
  wrap: "wrap"
}

export const groupVars = (
  _theme: unknown,
  { grow, preventGrowOverflow, gap, align, justify, wrap }: GroupOptions,
  childWidth?: string
) => ({
  root: {
    // Written by `Group` once it knows the number of children.
    "--group-child-width": grow && preventGrowOverflow ? childWidth : undefined,
    "--group-gap": getSpacing(gap),
    "--group-align": align,
    "--group-justify": justify,
    "--group-wrap": wrap
  }
})

export const Group = <Msg>(h: Html.H<Msg>, options: GroupOptions = {}) => {
  const props = useProps("Group", defaultProps, options)
  const getStyles = createStyles<GroupSelector, typeof props>({
    name: "Group",
    classes: GroupClasses,
    props,
    varsResolver: groupVars
  })
  const root = applyBox(h.div, getStyles("root"), {
    variant: props.variant,
    mod: [{ grow: props.grow }, props.mod],
    box: props,
    theme: props.theme
  })
  if (!(props.grow && props.preventGrowOverflow)) return root
  // `--group-child-width` needs the number of children, known once the
  // builder is built. It goes in front of the root's inline style, so the
  // caller's `style` (option or chained) still wins, as in Mantine.
  return root.forward((node) => {
    const element = View.build(node, [])
    const count = element.children.length
    const gap = getSpacing(props.gap ?? "md")
    const childWidth = `--group-child-width:calc(${100 / count}% - (${gap} - ${gap} / ${count}))`
    const style = element.attrs.style
    return { ...element, attrs: { ...element.attrs, style: style ? `${childWidth};${style}` : childWidth } }
  })
}
