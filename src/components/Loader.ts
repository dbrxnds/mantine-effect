/**
 * Loader — Mantine `Loader` (oval, bars, dots) on Effect UI.
 *
 * Upstream: `@mantine/core/components/Loader`. Same DOM, classes, data
 * attributes and CSS variables. Custom loaders are a builder passed as
 * `children`, as Mantine's `children` override.
 */
import type { Html } from "@effect/ui/html"
import { getThemeColor } from "../core/color.ts"
import { LoaderClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  cx,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSize, type MantineSize } from "../core/units.ts"

export type LoaderType = "oval" | "bars" | "dots"
export type LoaderSelector = "root"

export interface LoaderOptions extends BoxProps, StylesApiProps<LoaderSelector>, ThemeProps {
  /** `xs`…`xl`, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  /** Theme color key or any CSS color. */
  readonly color?: string | undefined
  readonly type?: LoaderType | undefined
}

const defaultProps: Partial<LoaderOptions> = { type: "oval" }

export const Loader = <Msg>(h: Html.H<Msg>, options: LoaderOptions = {}) => {
  const props = useProps("Loader", defaultProps, options)
  const getStyles = createStyles<LoaderSelector, typeof props>({
    name: "Loader",
    classes: LoaderClasses,
    props,
    varsResolver: (theme, { size, color }) => ({
      root: {
        "--loader-size": getSize(size, "loader-size"),
        "--loader-color": color ? getThemeColor(color, theme) : undefined
      }
    })
  })
  const kind = props.type ?? "oval"
  const styles = getStyles("root")
  // Oval, Bars and Dots put their own class before the root's: cx(classes.ovalLoader, className).
  const kindClass = kind === "bars"
    ? LoaderClasses.barsLoader
    : kind === "dots"
    ? LoaderClasses.dotsLoader
    : LoaderClasses.ovalLoader
  const root = applyBox(h.span, { ...styles, className: cx(kindClass, styles.className) }, {
    size: props.size,
    box: props,
    theme: props.theme
  })
  if (kind === "oval") return root
  const piece = kind === "bars" ? LoaderClasses.bar : LoaderClasses.dot
  return root.children(h.span.class(piece), h.span.class(piece), h.span.class(piece))
}
