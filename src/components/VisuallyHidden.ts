/**
 * VisuallyHidden — Mantine `VisuallyHidden` on Effect UI: content for screen
 * readers only.
 *
 * Upstream: `@mantine/core/components/VisuallyHidden`. Same DOM (`<span>`)
 * and classes. The returned builder is the root: `.children(...)` lands in it.
 *
 *   VisuallyHidden(h).children("Close dialog")
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { VisuallyHiddenClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"

export type VisuallyHiddenSelector = "root"

export interface VisuallyHiddenOptions extends BoxProps, StylesApiProps<VisuallyHiddenSelector>, ThemeProps {
  readonly variant?: string | undefined
}

export const VisuallyHidden = <Msg>(h: Html.H<Msg>, options: VisuallyHiddenOptions = {}) => {
  const props = useProps("VisuallyHidden", null, options)
  const getStyles = createStyles<VisuallyHiddenSelector, typeof props>({
    name: "VisuallyHidden",
    classes: VisuallyHiddenClasses,
    props
  })
  return applyBox(h.span, getStyles("root"), { variant: props.variant, mod: props.mod, box: props, theme: props.theme })
}
