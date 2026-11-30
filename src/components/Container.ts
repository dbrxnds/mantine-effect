/**
 * Container — Mantine `Container` on Effect UI: centers content with a max
 * width.
 *
 * Upstream: `@mantine/core/components/Container`. Same DOM, classes, data
 * attributes and CSS variables. The returned builder is the root:
 * `.children(...)` lands in it.
 *
 *   Container(h, { size: "sm" }).children(content)
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { ContainerClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSize, type MantineSize } from "../core/units.ts"

export type ContainerSelector = "root"

export interface ContainerOptions extends BoxProps, StylesApiProps<ContainerSelector>, ThemeProps {
  /** `max-width`: a theme key, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  /** Takes the full width, ignoring `size`. */
  readonly fluid?: boolean | undefined
  /** `block` (max-width with auto margins, the default) or `grid`. */
  readonly strategy?: "block" | "grid" | undefined
  readonly variant?: string | undefined
}

export const containerVars = (_theme: unknown, { size, fluid }: ContainerOptions) => ({
  root: {
    "--container-size": fluid ? undefined : getSize(size, "container-size")
  }
})

export const Container = <Msg>(h: Html.H<Msg>, options: ContainerOptions = {}) => {
  const props = useProps("Container", null, options)
  const getStyles = createStyles<ContainerSelector, typeof props>({
    name: "Container",
    classes: ContainerClasses,
    props,
    varsResolver: containerVars
  })
  return applyBox(h.div, getStyles("root"), {
    variant: props.variant,
    size: props.size,
    mod: [{ fluid: props.fluid, strategy: props.strategy || "block" }, props.mod],
    box: props,
    theme: props.theme
  })
}
