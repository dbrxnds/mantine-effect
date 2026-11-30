/**
 * Affix — Mantine `Affix` on Effect UI: content fixed at a position of the
 * viewport (a "scroll to top" button, a chat launcher…).
 *
 * Upstream: `@mantine/core/components/Affix`. Same DOM (one `div`), classes
 * and CSS variables (`--affix-z-index`, `--affix-top`, `--affix-left`,
 * `--affix-bottom`, `--affix-right`), so Mantine's CSS fixes it in place. The
 * returned builder is the root: `.children(...)` lands in it.
 *
 *   Affix(h, { position: { bottom: 20, right: 20 } }).children(Button(h, { onPress: ScrolledToTop() }).children("Top"))
 *
 * Portals: Mantine renders the root through `OptionalPortal` (into a shared
 * node at the end of `document.body`, and nothing on the server). Effect UI
 * has no portals, so the root renders where `Affix` is called, as Mantine's
 * `withinPortal={false}` does; `position: fixed` places it against the
 * viewport either way. Popups in this port use the top layer instead of
 * portals; Affix isn't a popup, so it stays in the page. `withinPortal` and
 * `portalProps` are therefore not options here.
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { AffixClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSpacing, type MantineSpacing } from "../core/units.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"

export type AffixSelector = "root"

export interface AffixPosition {
  readonly top?: MantineSpacing | undefined
  readonly left?: MantineSpacing | undefined
  readonly bottom?: MantineSpacing | undefined
  readonly right?: MantineSpacing | undefined
}

export interface AffixOptions extends BoxProps, StylesApiProps<AffixSelector>, ThemeProps {
  /** Where the root is fixed: theme spacing keys, numbers of px or CSS lengths. Defaults to `{ bottom: 0, right: 0 }`. */
  readonly position?: AffixPosition | undefined
  /** `z-index` of the root. Defaults to `getDefaultZIndex("modal")` (200). */
  readonly zIndex?: string | number | undefined
  readonly variant?: string | undefined
}

const defaultProps: Partial<AffixOptions> = {
  position: { bottom: 0, right: 0 },
  zIndex: getDefaultZIndex("modal")
}

export const affixVars = (_theme: unknown, { zIndex, position }: AffixOptions) => ({
  root: {
    "--affix-z-index": zIndex?.toString(),
    "--affix-top": getSpacing(position?.top),
    "--affix-left": getSpacing(position?.left),
    "--affix-bottom": getSpacing(position?.bottom),
    "--affix-right": getSpacing(position?.right)
  }
})

export const Affix = <Msg>(h: Html.H<Msg>, options: AffixOptions = {}) => {
  const props = useProps("Affix", defaultProps, options)
  const getStyles = createStyles<AffixSelector, typeof props>({
    name: "Affix",
    classes: AffixClasses,
    props,
    varsResolver: affixVars
  })
  return applyBox(h.div, getStyles("root"), {
    variant: props.variant,
    mod: props.mod,
    box: props,
    theme: props.theme
  })
}
