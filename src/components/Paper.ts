/**
 * Paper — Mantine `Paper` on Effect UI: a surface with background, radius,
 * shadow and an optional border.
 *
 * Upstream: `@mantine/core/components/Paper`. Same DOM, classes, data
 * attributes and CSS variables. `component` picks the element (defaults to
 * `div`). The returned builder is the root: `.children(...)` lands in it.
 *
 *   Paper(h, { shadow: "xs", p: "md", withBorder: true }).children(content)
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { PaperClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, getShadow, type MantineRadius, type MantineShadow } from "../core/units.ts"
import { boxElement, type BoxElement } from "./Box.ts"

export type PaperSelector = "root"

export interface PaperOptions<T extends Html.ContainerTag = "div">
  extends BoxProps, StylesApiProps<PaperSelector>, ThemeProps
{
  readonly component?: T | undefined
  readonly shadow?: MantineShadow | undefined
  readonly radius?: MantineRadius | undefined
  readonly withBorder?: boolean | undefined
  readonly variant?: string | undefined
}

export const paperVars = (_theme: unknown, { radius, shadow }: PaperOptions<Html.ContainerTag>) => ({
  root: {
    "--paper-radius": radius === undefined ? undefined : getRadius(radius),
    "--paper-shadow": getShadow(shadow)
  }
})

export const Paper = <Msg, T extends Html.ContainerTag = "div">(
  h: Html.H<Msg>,
  options: PaperOptions<T> = {}
): BoxElement<Msg, T> => {
  const props = useProps("Paper", null, options)
  const getStyles = createStyles<PaperSelector, typeof props>({
    name: "Paper",
    classes: PaperClasses,
    props,
    varsResolver: paperVars
  })
  return applyBox(boxElement(h, props.component ?? ("div" as T)), getStyles("root"), {
    variant: props.variant,
    mod: [{ "data-with-border": props.withBorder }, props.mod],
    box: props,
    theme: props.theme
  })
}
