/**
 * Center — Mantine `Center` on Effect UI: centers its content on both axes.
 *
 * Upstream: `@mantine/core/components/Center`. Same DOM, classes and data
 * attributes. `component` picks the element (defaults to `div`). The
 * returned builder is the root: `.children(...)` lands in it.
 *
 *   Center(h, { inline: true }).children(icon, "Label")
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { CenterClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { boxElement, type BoxElement } from "./Box.ts"

export type CenterSelector = "root"

export interface CenterOptions<T extends Html.ContainerTag = "div">
  extends BoxProps, StylesApiProps<CenterSelector>, ThemeProps
{
  readonly component?: T | undefined
  /** `inline-flex` instead of `flex`. */
  readonly inline?: boolean | undefined
  readonly variant?: string | undefined
}

export const Center = <Msg, T extends Html.ContainerTag = "div">(
  h: Html.H<Msg>,
  options: CenterOptions<T> = {}
): BoxElement<Msg, T> => {
  const props = useProps("Center", null, options)
  const getStyles = createStyles<CenterSelector, typeof props>({ name: "Center", classes: CenterClasses, props })
  return applyBox(boxElement(h, props.component ?? ("div" as T)), getStyles("root"), {
    variant: props.variant,
    mod: [{ inline: props.inline }, props.mod],
    box: props,
    theme: props.theme
  })
}
