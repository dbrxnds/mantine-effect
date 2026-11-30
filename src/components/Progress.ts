/**
 * Progress, ProgressRoot, ProgressSection and ProgressLabel — Mantine
 * `Progress` and its compound parts (`Progress.Root`, `Progress.Section`,
 * `Progress.Label`) on Effect UI.
 *
 * Upstream: `@mantine/core/components/Progress`. Same DOM, classes, data
 * attributes, ARIA and CSS variables. `Progress` is the root with one
 * section and returns the root builder. The compound parts return their
 * own element: `ProgressRoot(h).children(ProgressSection(h, { value: 40 }).children(ProgressLabel(h).children("40%")))`.
 *
 * Declared divergences: Mantine's sections and labels read the root's
 * Styles API (`classNames`, `styles`, `unstyled`, `attributes`) and
 * `autoContrast` from React context. Here each compound part takes them in
 * its own options (keyed by its own selector); `Progress` passes its own to
 * its section, as Mantine does. Mantine passes the root's `radius` through
 * to the DOM as a `radius` attribute; the port doesn't write it.
 */
import type { Html } from "@effect/ui/html"
import { getAutoContrastValue, getContrastColor, getThemeColor } from "../core/color.ts"
import { ProgressClasses } from "../core/classes.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type GetStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, getSize, type MantineRadius, type MantineSize } from "../core/units.ts"

export type ProgressSelector = "root" | "section" | "label"

export interface ProgressRootOptions extends BoxProps, StylesApiProps<ProgressSelector>, ThemeProps {
  /** `xs`…`xl`, a number of px or any CSS length: the bar's height (width when vertical). */
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** Label color picked by contrast against the section color. */
  readonly autoContrast?: boolean | undefined
  /** Width transition duration, in ms. */
  readonly transitionDuration?: number | undefined
  readonly orientation?: "horizontal" | "vertical" | undefined
}

export interface ProgressSectionOptions extends BoxProps, StylesApiProps<"section">, ThemeProps {
  /** Percentage, 0–100. */
  readonly value: number
  /** Theme color key or any CSS color. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly striped?: boolean | undefined
  /** Animated stripes (implies `striped`). */
  readonly animated?: boolean | undefined
  /** Writes `role="progressbar"` and its `aria-value*` attributes. Defaults to `true`. */
  readonly withAria?: boolean | undefined
  /** The root's `autoContrast`, as Mantine's context gives it. */
  readonly autoContrast?: boolean | undefined
  readonly "aria-label"?: string | undefined
}

export interface ProgressLabelOptions extends BoxProps, StylesApiProps<"label">, ThemeProps {}

export interface ProgressOptions extends ProgressRootOptions {
  /** Percentage, 0–100. */
  readonly value: number
  readonly color?: string | undefined
  readonly striped?: boolean | undefined
  readonly animated?: boolean | undefined
  readonly "aria-label"?: string | undefined
}

export const progressVars = (_: MantineTheme, { size, radius, transitionDuration }: ProgressRootOptions) => ({
  root: {
    "--progress-size": getSize(size, "progress-size"),
    "--progress-radius": radius === undefined ? undefined : getRadius(radius),
    "--progress-transition-duration": typeof transitionDuration === "number" ? `${transitionDuration}ms` : undefined
  }
})

const rootStyles = (props: ProgressRootOptions & { readonly theme: MantineTheme }) =>
  createStyles<ProgressSelector, typeof props>({
    name: "Progress",
    classes: ProgressClasses,
    props,
    varsResolver: progressVars
  })

export const ProgressRoot = <Msg>(h: Html.H<Msg>, options: ProgressRootOptions = {}) => {
  const props = useProps("ProgressRoot", null, options)
  return applyBox(h.div, rootStyles(props)("root"), {
    size: props.size,
    mod: [{ orientation: props.orientation }, props.mod],
    box: props,
    theme: props.theme
  })
}

const section = <Msg>(
  h: Html.H<Msg>,
  getStyles: GetStyles<ProgressSelector>,
  props: ProgressSectionOptions & { readonly theme: MantineTheme }
) => {
  const { value, color, theme, striped, animated, autoContrast } = props
  const aria = props.withAria === false ? {} : {
    role: "progressbar",
    "aria-valuemax": "100",
    "aria-valuemin": "0",
    "aria-valuenow": String(value),
    "aria-valuetext": `${value}%`
  }
  return applyBox(
    h.div,
    getStyles("section", {
      className: props.className,
      style: {
        ...props.style,
        "--progress-section-size": `${value}%`,
        "--progress-section-color": getThemeColor(color, theme),
        "--progress-label-color": getAutoContrastValue(autoContrast, theme)
          ? getContrastColor({ color, theme, autoContrast })
          : undefined
      }
    }),
    {
      mod: [{ striped: striped || animated, animated }, props.mod],
      box: props,
      theme,
      attrs: { "aria-label": props["aria-label"], ...aria }
    }
  )
}

/** One bar segment. Its Styles API props are keyed `section`, as Mantine's root's. */
export const ProgressSection = <Msg>(h: Html.H<Msg>, options: ProgressSectionOptions) => {
  const props = useProps("ProgressSection", { withAria: true }, options)
  const getStyles = createStyles<ProgressSelector, any>({
    name: "Progress",
    classes: ProgressClasses,
    props: { theme: props.theme, classNames: props.classNames, styles: props.styles, unstyled: props.unstyled, attributes: props.attributes, vars: props.vars }
  })
  return section(h, getStyles, props)
}

/** A section's label. Its Styles API props are keyed `label`. */
export const ProgressLabel = <Msg>(h: Html.H<Msg>, options: ProgressLabelOptions = {}) => {
  const props = useProps("ProgressLabel", null, options)
  const getStyles = createStyles<ProgressSelector, any>({
    name: "Progress",
    classes: ProgressClasses,
    props: { theme: props.theme, classNames: props.classNames, styles: props.styles, unstyled: props.unstyled, attributes: props.attributes, vars: props.vars }
  })
  return applyBox(h.div, getStyles("label", { className: props.className, style: props.style }), {
    mod: props.mod,
    box: props,
    theme: props.theme
  })
}

/** A root with one section of `value` percent. */
export const Progress = <Msg>(h: Html.H<Msg>, options: ProgressOptions) => {
  const props = useProps("Progress", null, options)
  const { value, color, striped, animated, "aria-label": label, ...rootOptions } = props
  const root = { ...useProps("ProgressRoot", null, rootOptions), theme: props.theme }
  const getStyles = rootStyles(root)
  return applyBox(h.div, getStyles("root"), {
    size: root.size,
    mod: [{ orientation: root.orientation }, root.mod],
    box: root,
    theme: root.theme
  }).children(
    section(h, getStyles, {
      ...useProps<ProgressSectionOptions>("ProgressSection", { withAria: true }, {
        value,
        color,
        striped,
        animated,
        "aria-label": label
      }),
      theme: props.theme,
      autoContrast: root.autoContrast
    })
  )
}
