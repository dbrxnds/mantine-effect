/**
 * Progress, ProgressRoot, ProgressSection and ProgressLabel — Mantine
 * `Progress` and its compound parts (`Progress.Root`, `Progress.Section`,
 * `Progress.Label`) on Effect UI.
 *
 * Upstream: `@mantine/core/components/Progress`. Same DOM, classes, data
 * attributes, ARIA and CSS variables. `Progress` is the root with one
 * section and returns the root builder. The compound parts return their
 * own element, and take the root's options as `root`, as Mantine's
 * context gives them:
 *
 *   const root = { size: "xl", autoContrast: true } as const
 *   ProgressRoot(h, root).children(
 *     ProgressSection(h, { root, value: 40, color: "cyan" }).children(ProgressLabel(h, { root }).children("40%"))
 *   )
 *
 * Declared divergences:
 * - Composition (rule 2): Mantine's sections and labels read the root's Styles API
 *   (`classNames`, `styles`, `unstyled`, `attributes`, `vars`) and
 *   `autoContrast` from React context; here they take the root's options as
 *   `root` (a parent options object passed to parts).
 * - Mantine's bug (rule 6): it passes the root's `radius` through to the DOM as a
 *   `radius` attribute; the port doesn't write it.
 */
import type { Html } from "@effect/ui/html"
import { getAutoContrastValue, getContrastColor, getThemeColor } from "../core/color.ts"
import { ProgressClasses } from "../core/classes.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  cx,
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
  readonly variant?: string | undefined
}

/** What a part reads from its root: Mantine's Progress context. */
export type ProgressContext = Pick<
  ProgressRootOptions,
  "classNames" | "styles" | "unstyled" | "attributes" | "vars" | "autoContrast" | "theme"
>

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
  readonly "aria-label"?: string | undefined
  /** The root's options, as Mantine's context gives them. */
  readonly root?: ProgressContext | undefined
}

export interface ProgressLabelOptions extends BoxProps, StylesApiProps<"label">, ThemeProps {
  /** The root's options, as Mantine's context gives them. */
  readonly root?: ProgressContext | undefined
}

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

/** The root's `getStyles`, as a part reads it from context (no root vars resolver: parts use none). */
const contextStyles = (root: ProgressContext | undefined, theme: MantineTheme) =>
  rootStyles({ ...root, theme: root?.theme ?? theme })

const rootElement = <Msg>(
  h: Html.H<Msg>,
  getStyles: GetStyles<ProgressSelector>,
  props: ProgressRootOptions & { readonly theme: MantineTheme }
) =>
  applyBox(h.div, getStyles("root"), {
    variant: props.variant,
    size: props.size,
    mod: [{ orientation: props.orientation }, props.mod],
    box: props,
    theme: props.theme
  })

export const ProgressRoot = <Msg>(h: Html.H<Msg>, options: ProgressRootOptions = {}) => {
  const props = useProps("ProgressRoot", null, options)
  return rootElement(h, rootStyles(props), props)
}

const section = <Msg>(
  h: Html.H<Msg>,
  getStyles: GetStyles<ProgressSelector>,
  props: ProgressSectionOptions & { readonly theme: MantineTheme },
  autoContrast: boolean | undefined
) => {
  const { value, color, theme, striped, animated } = props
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
      className: cx(props.classNames?.section, props.className),
      style: {
        ...props.styles?.section,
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

/** One bar segment. */
export const ProgressSection = <Msg>(h: Html.H<Msg>, options: ProgressSectionOptions) => {
  const props = useProps("ProgressSection", { withAria: true }, options)
  return section(h, contextStyles(props.root, props.theme), props, props.root?.autoContrast)
}

/** A section's label. */
export const ProgressLabel = <Msg>(h: Html.H<Msg>, options: ProgressLabelOptions = {}) => {
  const props = useProps("ProgressLabel", null, options)
  const getStyles = contextStyles(props.root, props.theme)
  return applyBox(
    h.div,
    getStyles("label", {
      className: cx(props.classNames?.label, props.className),
      style: { ...props.styles?.label, ...props.style }
    }),
    { mod: props.mod, box: props, theme: props.theme }
  )
}

/** A root with one section of `value` percent. */
export const Progress = <Msg>(h: Html.H<Msg>, options: ProgressOptions) => {
  const props = useProps("Progress", null, options)
  const { value, color, striped, animated, "aria-label": label, ...rootOptions } = props
  const root = { ...useProps("ProgressRoot", null, rootOptions), theme: props.theme }
  const getStyles = rootStyles(root)
  return rootElement(h, getStyles, root).children(
    section(
      h,
      getStyles,
      {
        ...useProps<ProgressSectionOptions>("ProgressSection", { withAria: true }, {
          value,
          color,
          striped,
          animated,
          "aria-label": label
        }),
        theme: props.theme
      },
      root.autoContrast
    )
  )
}
