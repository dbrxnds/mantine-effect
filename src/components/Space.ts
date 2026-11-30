/**
 * Space — Mantine `Space` on Effect UI: an empty `div` that adds horizontal
 * (`w`) or vertical (`h`) space.
 *
 * Upstream: `@mantine/core/components/Space`. Same DOM and inline style:
 * `w` also sets `min-width` and `h` also sets `min-height` unless given.
 * Space takes no children; the returned builder is its root.
 *
 *   Space(h, { h: "md" })
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { type BoxProps, type ThemeProps, useProps } from "../core/styles.ts"
import { Box } from "./Box.ts"

export interface SpaceOptions extends BoxProps, ThemeProps {
  readonly variant?: string | undefined
}

export const Space = <Msg>(h: Html.H<Msg>, options: SpaceOptions = {}) => {
  const { w, h: height, miw, mih, ...others } = useProps("Space", null, options)
  return Box(h, { ...others, w, miw: miw ?? w, h: height, mih: mih ?? height })
}
