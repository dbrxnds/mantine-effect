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
 * Declared divergences: adjacent text children merge into one node in Effect
 * UI, so they count as one child for `--group-child-width`; a `style` chained
 * on the builder itself (rather than the `style` option) is replaced when
 * `grow` writes the root's style.
 */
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
    "--group-child-width": grow && preventGrowOverflow ? childWidth : undefined,
    "--group-gap": getSpacing(gap),
    "--group-align": align,
    "--group-justify": justify,
    "--group-wrap": wrap
  }
})

export const Group = <Msg>(h: Html.H<Msg>, options: GroupOptions = {}) => {
  const props = useProps("Group", defaultProps, options)
  const styles = (childWidth: string | undefined) =>
    createStyles<GroupSelector, typeof props>({
      name: "Group",
      classes: GroupClasses,
      props,
      varsResolver: (theme, p) => groupVars(theme, p, childWidth)
    })("root")
  const boxOptions = { variant: props.variant, mod: [{ grow: props.grow }, props.mod], box: props, theme: props.theme }
  if (!(props.grow && props.preventGrowOverflow)) return applyBox(h.div, styles(undefined), boxOptions)
  return h.div.forward((node) => {
    const count = node.content?.length ?? 0
    const gap = getSpacing(props.gap ?? "md")
    const childWidth = `calc(${100 / count}% - (${gap} - ${gap} / ${count}))`
    return applyBox(node, styles(childWidth), boxOptions)
  })
}
