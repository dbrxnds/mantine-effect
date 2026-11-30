/**
 * Loader — Mantine `Loader` (oval, bars, dots) on Effect UI.
 *
 * Upstream: `@mantine/core/components/Loader`. Same DOM, classes, data
 * attributes and CSS variables.
 *
 * - `children`: a custom loader's content, in a `<div>` with the root's
 *   classes and variables, as Mantine's.
 * - `loaders`: Mantine's map of loader components by `type`. A loader here
 *   is a function from `h` to the element builder it draws; the root's
 *   classes, style, `data-variant` and `data-size` are applied to it, as
 *   Mantine's Box gives them to the loader component. The built-in ones are
 *   `defaultLoaders`.
 *
 *   Loader(h, { type: "dots", color: "teal", size: "sm" })
 *
 * Declared divergences: none.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { getThemeColor } from "../core/color.ts"
import { LoaderClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getSize, type MantineSize } from "../core/units.ts"
import type { AnyElement } from "./UnstyledButton.ts"

export type LoaderType = "oval" | "bars" | "dots" | (string & {})
export type LoaderSelector = "root"

/** A loader drawn by `type`: the element builder, which gets the root's classes and attributes. */
export type MantineLoader = <Msg>(h: Html.H<Msg>) => AnyElement<Msg>

/** Mantine's `Oval`, `Bars` and `Dots`. */
export const defaultLoaders: Readonly<Record<"oval" | "bars" | "dots", MantineLoader>> = {
  oval: (h) => h.span.class(LoaderClasses.ovalLoader),
  bars: (h) =>
    h.span.class(LoaderClasses.barsLoader).children(
      h.span.class(LoaderClasses.bar),
      h.span.class(LoaderClasses.bar),
      h.span.class(LoaderClasses.bar)
    ),
  dots: (h) =>
    h.span.class(LoaderClasses.dotsLoader).children(
      h.span.class(LoaderClasses.dot),
      h.span.class(LoaderClasses.dot),
      h.span.class(LoaderClasses.dot)
    )
}

export interface LoaderOptions<Msg = never> extends BoxProps, StylesApiProps<LoaderSelector>, ThemeProps {
  /** `xs`…`xl`, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  /** Theme color key or any CSS color. */
  readonly color?: string | undefined
  /** A key of `loaders`. Defaults to `"oval"`. */
  readonly type?: LoaderType | undefined
  /** Loaders by `type`. Defaults to `defaultLoaders`. */
  readonly loaders?: Readonly<Record<string, MantineLoader>> | undefined
  readonly variant?: string | undefined
  /** A custom loader: drawn in a `<div>` with the root's classes, instead of `type`. */
  readonly children?: View.Input<Msg> | undefined
}

const defaultProps: Partial<LoaderOptions<unknown>> = { type: "oval", loaders: defaultLoaders }

export const loaderVars = (theme: MantineTheme, { size, color }: LoaderOptions<any>) => ({
  root: {
    "--loader-size": getSize(size, "loader-size"),
    "--loader-color": color ? getThemeColor(color, theme) : undefined
  }
})

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false && input !== ""

export const Loader = <Msg>(h: Html.H<Msg>, options: LoaderOptions<Msg> = {}): AnyElement<Msg> => {
  const props = useProps("Loader", defaultProps as Partial<LoaderOptions<Msg>>, options)
  const getStyles = createStyles<LoaderSelector, typeof props>({
    name: "Loader",
    classes: LoaderClasses,
    props,
    varsResolver: loaderVars
  })
  const styles = getStyles("root")
  if (present(props.children)) {
    return applyBox(h.div, styles, { mod: props.mod, box: props, theme: props.theme }).children(props.children)
  }
  // An unknown `type` leaves Mantine's Box without a component: a bare `<div>`.
  const loaders: Readonly<Record<string, MantineLoader | undefined>> = props.loaders ?? defaultLoaders
  const loader = loaders[props.type ?? "oval"]
  return applyBox(loader === undefined ? h.div : loader(h), styles, {
    variant: props.variant,
    size: props.size,
    mod: props.mod,
    box: props,
    theme: props.theme
  })
}
