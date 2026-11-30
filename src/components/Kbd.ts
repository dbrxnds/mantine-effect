/**
 * Kbd — Mantine `Kbd` on Effect UI: a keyboard key.
 *
 * Upstream: `@mantine/core/components/Kbd`. Same DOM (`<kbd>`), classes,
 * data attributes and CSS variables. The returned builder is the root:
 * `.children(...)` lands in it.
 *
 *   Kbd(h, { size: "sm" }).children("⌘")
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { KbdClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSize, type MantineSize } from "../core/units.ts"

export type KbdSelector = "root"

export interface KbdOptions extends BoxProps, StylesApiProps<KbdSelector>, ThemeProps {
  /** Font size: a theme key, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly variant?: string | undefined
}

export const kbdVars = (_theme: unknown, { size }: KbdOptions) => ({
  root: { "--kbd-fz": getSize(size, "kbd-fz") }
})

export const Kbd = <Msg>(h: Html.H<Msg>, options: KbdOptions = {}) => {
  const props = useProps("Kbd", null, options)
  const getStyles = createStyles<KbdSelector, typeof props>({
    name: "Kbd",
    classes: KbdClasses,
    props,
    varsResolver: kbdVars
  })
  return applyBox(h.kbd, getStyles("root"), {
    variant: props.variant,
    size: props.size,
    mod: props.mod,
    box: props,
    theme: props.theme
  })
}
