/**
 * SegmentedControl — Mantine `SegmentedControl` on Effect UI.
 *
 * Upstream: `@mantine/core/components/SegmentedControl`. Same DOM
 * (`root[role=radiogroup] > [indicator] control > input[type=radio] + label > innerLabel`),
 * classes, data attributes and CSS variables, so Mantine's CSS styles it
 * unchanged. The segments are native radio inputs, as Mantine's.
 *
 * The value is controlled: `value` comes in as an option and picking a
 * segment sends `onChange(value)`. Without `value` the first enabled item
 * shows as active, as Mantine's uncontrolled fallback.
 *
 *   SegmentedControl(h, { data: ["React", "Vue"], value: model.framework, onChange: (framework) => Msg.PickedFramework({ framework }) })
 *
 * The active pill is Mantine's `FloatingIndicator` (see
 * `FloatingIndicator.ts`): once the page has mounted, the root gets
 * `data-initialized` and the indicator `<span>` appears over the active
 * label, measured from the DOM, and slides to the next one with
 * `transitionDuration`/`transitionTimingFunction`. Before that (the server
 * HTML), Mantine's CSS draws the pill as a `::before` on the active label,
 * as Mantine's own server HTML does. When the length of `data` changes the
 * indicator starts over, as Mantine's remount by `key`.
 *
 * Two controls under one parent need a `key`.
 *
 * Declared divergences:
 * - State ownership: the caller owns `value`; `defaultValue` and `ref`
 *   aren't ported.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { SegmentedControlClasses } from "../core/classes.ts"
import { getContrastColor, getThemeColor } from "../core/color.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getFontSize, getRadius, getSize, type MantineRadius, type MantineSize } from "../core/units.ts"
import { FloatingIndicator } from "./FloatingIndicator.ts"

export type SegmentedControlSelector = "root" | "indicator" | "label" | "input" | "control" | "innerLabel"

export interface SegmentedControlItem<Msg> {
  readonly value: string
  readonly label: View.Input<Msg>
  readonly disabled?: boolean | undefined
}

export interface SegmentedControlOptions<Msg>
  extends BoxProps, StylesApiProps<SegmentedControlSelector>, ThemeProps
{
  /** Distinguishes two controls rendered by one parent. */
  readonly key?: string | undefined
  readonly data: ReadonlyArray<string | number | SegmentedControlItem<Msg>>
  /** The active segment's value. */
  readonly value?: string | undefined
  /** Maps the picked segment's value to the caller's message. */
  readonly onChange?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  /** The radio group's `name`; also keys the derived ids. */
  readonly name?: string | undefined
  readonly disabled?: boolean | undefined
  readonly readOnly?: boolean | undefined
  readonly fullWidth?: boolean | undefined
  readonly orientation?: "horizontal" | "vertical" | undefined
  /** Theme color key or any CSS color of the active pill. */
  readonly color?: string | undefined
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** In ms. */
  readonly transitionDuration?: number | undefined
  readonly transitionTimingFunction?: string | undefined
  readonly autoContrast?: boolean | undefined
  /** Borders between segments. Default `true`. */
  readonly withItemsBorders?: boolean | undefined
  readonly variant?: string | undefined
}

export const segmentedControlVars = (
  theme: MantineTheme,
  { radius, color, transitionDuration, size, transitionTimingFunction }: SegmentedControlOptions<unknown>
) => ({
  root: {
    "--sc-radius": radius === undefined ? undefined : getRadius(radius),
    "--sc-color": color ? getThemeColor(color, theme) : undefined,
    "--sc-shadow": color ? undefined : "var(--mantine-shadow-xs)",
    "--sc-transition-duration": transitionDuration === undefined ? undefined : `${transitionDuration}ms`,
    "--sc-transition-timing-function": transitionTimingFunction,
    "--sc-padding": getSize(size, "sc-padding"),
    "--sc-font-size": getFontSize(size)
  }
})

const quote = (value: string) => value.replace(/["\\]/g, "\\$&")

export const SegmentedControl = <Msg>(h: Html.H<Msg>, options: SegmentedControlOptions<Msg>) => {
  const props = useProps(
    "SegmentedControl",
    { withItemsBorders: true } as Partial<SegmentedControlOptions<Msg>>,
    options
  )
  const { theme, disabled, readOnly, orientation } = props
  const getStyles = createStyles<SegmentedControlSelector, typeof props>({
    name: "SegmentedControl",
    classes: SegmentedControlClasses,
    props,
    varsResolver: segmentedControlVars
  })
  if (props.data.length === 0) return h.text("")
  const items = props.data.map((item): SegmentedControlItem<Msg> =>
    typeof item === "object" ? item : { label: `${item}`, value: `${item}` }
  )
  const value = props.value ?? items.find((item) => !item.disabled)?.value ?? items[0]?.value
  const uuid = props.name ?? h.id("mantine-SegmentedControl", props.key)
  const labelColor = props.color !== undefined
    ? getContrastColor({ color: props.color, theme, autoContrast: props.autoContrast })
    : undefined
  const onChange = props.onChange

  const controls = items.map((item) => {
    const active = value === item.value
    const itemDisabled = disabled === true || item.disabled === true
    const id = `${uuid}-${item.value}`
    let input = applyBox(h.input, getStyles("input"), {
      attrs: {
        disabled: itemDisabled ? "" : undefined,
        type: "radio",
        name: uuid,
        value: item.value,
        id,
        "data-focus-ring": theme.focusRing
      }
    }).checked(active)
    if (!itemDisabled && !readOnly && onChange !== undefined) {
      input = input.on("change", () => onChange(item.value))
    }
    return applyBox(h.div, getStyles("control"), { mod: { active, orientation } }).children(
      input,
      applyBox(h.label, getStyles("label", { style: { "--sc-label-color": labelColor } }), {
        mod: { active: active && !itemDisabled, disabled: itemDisabled, "read-only": readOnly },
        attrs: { for: id }
      }).children(applyBox(h.span, getStyles("innerLabel")).children(item.label))
    )
  })

  const indicatorStyles = getStyles("indicator")
  return FloatingIndicator(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    theme,
    // Mantine's indicator has no target (and renders nothing) when the value is no segment's.
    target: value === undefined || !items.some((item) => item.value === value)
      ? null
      : `label[for="${quote(`${uuid}-${value}`)}"]`,
    element: "span",
    transitionDuration: "var(--sc-transition-duration)",
    className: indicatorStyles.className,
    style: indicatorStyles.style as Html.Style,
    generation: props.data.length,
    view: (indicator) =>
      applyBox(indicator.parent(h.div), getStyles("root"), {
        variant: props.variant,
        size: props.size as string | number | undefined,
        theme,
        box: props,
        mod: [{
          "full-width": props.fullWidth,
          orientation,
          initialized: indicator.mounted,
          "with-items-borders": props.withItemsBorders
        }, props.mod],
        attrs: { role: "radiogroup", "data-disabled": disabled ? "true" : undefined }
      }).children(indicator.indicator, ...controls)
  })
}
