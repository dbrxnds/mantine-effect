/**
 * AspectRatio — Mantine `AspectRatio` on Effect UI: keeps its content at a
 * width/height ratio.
 *
 * Upstream: `@mantine/core/components/AspectRatio`. Same DOM, classes and CSS
 * variables. The returned builder is the root: `.children(...)` lands in it.
 *
 *   AspectRatio(h, { ratio: 16 / 9 }).children(h.img.attr("src", url))
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { AspectRatioClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"

export type AspectRatioSelector = "root"

export interface AspectRatioOptions extends BoxProps, StylesApiProps<AspectRatioSelector>, ThemeProps {
  /** Width / height, e.g. `16 / 9`. */
  readonly ratio?: number | undefined
  readonly variant?: string | undefined
}

export const aspectRatioVars = (_theme: unknown, { ratio }: AspectRatioOptions) => ({
  root: { "--ar-ratio": ratio?.toString() }
})

export const AspectRatio = <Msg>(h: Html.H<Msg>, options: AspectRatioOptions = {}) => {
  const props = useProps("AspectRatio", null, options)
  const getStyles = createStyles<AspectRatioSelector, typeof props>({
    name: "AspectRatio",
    classes: AspectRatioClasses,
    props,
    varsResolver: aspectRatioVars
  })
  return applyBox(h.div, getStyles("root"), { variant: props.variant, mod: props.mod, box: props, theme: props.theme })
}
