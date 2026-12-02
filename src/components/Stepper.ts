/**
 * Stepper — Mantine `Stepper` (with `Stepper.Step` and `Stepper.Completed`)
 * on Effect UI.
 *
 * Upstream: `@mantine/core/components/Stepper`. Same DOM
 * (`root > steps > (step separator)* step`, `root > content`), classes, data
 * attributes and CSS variables, so Mantine's CSS styles it unchanged. Each
 * step is an UnstyledButton (`<button>`) whose click sends `onStepClick` when
 * the step is selectable, as Mantine's. A step's completed icon enters and
 * leaves with Mantine's 200ms `pop` transition (the headless `Transition`),
 * so each step has a Transition child: two Steppers under one parent need a
 * `key`.
 *
 * Mantine reads its steps from `Stepper.Step` children; here they're the
 * `steps` option, one `StepperStepOptions` per `Stepper.Step` (its props, with
 * the step's content as `children`), and `completed` is `Stepper.Completed`'s
 * content, shown once `active` is past the last step. The caller owns
 * `active`:
 *
 *   Stepper(h, {
 *     active: model.step,
 *     onStepClick: (step) => Msg.ClickedStep({ step }),
 *     steps: [
 *       { label: "First step", description: "Create an account", children: "Step 1 content" },
 *       { label: "Second step", loading: model.saving, children: "Step 2 content" }
 *     ],
 *     completed: "Completed, click back button to get to previous step"
 *   })
 *
 * `icon`, `completedIcon`, `progressIcon`, `label` and `description` may be a
 * function of the step index, as Mantine's component-valued fragments
 * (rendered with `step`).
 *
 * Declared divergences:
 * - Composition (rule 2): `Stepper.Step` children are the `steps` list and
 *   `Stepper.Completed` is `completed`; steps take no DOM handlers of their
 *   own, the step click is `onStepClick`.
 * - `keepMounted` keeps every step's content (and the completed content) in
 *   the page, the inactive ones in `display: none` content elements, where
 *   Mantine wraps each in React's `<Activity>`, which leaves hidden content
 *   out of server HTML (see Collapse.ts).
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { StepperClasses, UnstyledButtonClasses } from "../core/classes.ts"
import { getAutoContrastValue, getContrastColor, getThemeColor } from "../core/color.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type GetStyles,
  type Mod,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  getFontSize,
  getRadius,
  getSize,
  getSpacing,
  type MantineRadius,
  type MantineSize,
  type MantineSpacing,
  rem
} from "../core/units.ts"
import { Loader } from "./Loader.ts"
import { Transition } from "./Transition.ts"

export type StepperSelector =
  | "root"
  | "separator"
  | "steps"
  | "content"
  | "step"
  | "stepLoader"
  | "verticalSeparator"
  | "stepWrapper"
  | "stepIcon"
  | "stepIconContent"
  | "stepCompletedIcon"
  | "stepBody"
  | "stepLabel"
  | "stepDescription"

/** A slot, or a function of the step index (Mantine's component-valued fragment). */
export type StepperFragment<Msg> = View.Input<Msg> | ((step: number) => View.Input<Msg>)

/** One `Stepper.Step`: its props, and its content as `children`. */
export interface StepperStepOptions<Msg> {
  readonly label?: StepperFragment<Msg> | undefined
  readonly description?: StepperFragment<Msg> | undefined
  /** The icon of an inactive step. Default: the step number. */
  readonly icon?: StepperFragment<Msg> | undefined
  readonly completedIcon?: StepperFragment<Msg> | undefined
  readonly progressIcon?: StepperFragment<Msg> | undefined
  /** This step's `--step-color`. */
  readonly color?: string | undefined
  readonly withIcon?: boolean | undefined
  readonly loading?: boolean | undefined
  /** Overrides whether this step is selectable. */
  readonly allowStepSelect?: boolean | undefined
  readonly iconPosition?: "left" | "right" | undefined
  /** What the content area shows while this step is active. */
  readonly children?: View.Input<Msg> | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
}

export interface StepperOptions<Msg> extends BoxProps, StylesApiProps<StepperSelector>, ThemeProps {
  /** The active step's index; `steps.length` shows `completed`. The caller owns it. */
  readonly active: number
  /** Maps a click on a selectable step to the caller's message. Without it no step is selectable. */
  readonly onStepClick?: ((step: number) => NoInfer<Msg> | undefined) | undefined
  /** The steps, in order: Mantine's `Stepper.Step` children. */
  readonly steps: ReadonlyArray<StepperStepOptions<Msg>>
  /** Mantine's `Stepper.Completed` content. */
  readonly completed?: View.Input<Msg> | undefined
  readonly icon?: StepperFragment<Msg> | undefined
  readonly completedIcon?: StepperFragment<Msg> | undefined
  readonly progressIcon?: StepperFragment<Msg> | undefined
  readonly color?: string | undefined
  readonly iconSize?: number | string | undefined
  readonly contentPadding?: MantineSpacing | undefined
  readonly orientation?: "horizontal" | "vertical" | undefined
  readonly iconPosition?: "left" | "right" | undefined
  readonly size?: MantineSize | (string & {}) | undefined
  readonly radius?: MantineRadius | undefined
  /** Steps after the active one are selectable. Default `true`. */
  readonly allowNextStepsSelect?: boolean | undefined
  /** Steps wrap onto several lines (horizontal). Default `true`. */
  readonly wrap?: boolean | undefined
  /** Label beside (`right`, default) or below (`bottom`) the icon, horizontal only. */
  readonly labelPosition?: "right" | "bottom" | undefined
  /** Keeps every step's content in the page, hidden while inactive. */
  readonly keepMounted?: boolean | undefined
  readonly autoContrast?: boolean | undefined
  /** Names this Stepper's step transitions among its parent's children. */
  readonly key?: string | undefined
}

const defaultProps: Partial<StepperOptions<unknown>> = {
  orientation: "horizontal",
  iconPosition: "left",
  allowNextStepsSelect: true,
  wrap: true,
  labelPosition: "right"
}

export const stepperVars = (
  theme: MantineTheme,
  props: Pick<StepperOptions<unknown>, "color" | "iconSize" | "size" | "contentPadding" | "radius" | "autoContrast">
) => ({
  root: {
    "--stepper-color": props.color ? getThemeColor(props.color, theme) : undefined,
    "--stepper-icon-color": getAutoContrastValue(props.autoContrast, theme)
      ? getContrastColor({ color: props.color, theme, autoContrast: props.autoContrast })
      : undefined,
    "--stepper-icon-size": props.iconSize === undefined ? getSize(props.size, "stepper-icon-size") : rem(props.iconSize),
    "--stepper-content-padding": getSpacing(props.contentPadding),
    "--stepper-radius": props.radius === undefined ? undefined : getRadius(props.radius),
    "--stepper-fz": getFontSize(props.size),
    "--stepper-spacing": getSpacing(props.size)
  }
})

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false && input !== ""

const fragment = <Msg>(input: StepperFragment<Msg> | undefined, step: number): View.Input<Msg> =>
  typeof input === "function" ? input(step) : input

/** Mantine's `CheckIcon` (Checkbox), at `size`. */
const CheckIcon = <Msg>(h: Html.H<Msg>, size: number | string = "60%") =>
  h.svg
    .attrs({ viewBox: "0 0 10 7", fill: "none", xmlns: "http://www.w3.org/2000/svg", "aria-hidden": "true" })
    .style({ width: rem(size), height: rem(size) })
    .children(
      h.path.attrs({
        d: "M4 4.586L1.707 2.293A1 1 0 1 0 .293 3.707l3 3a.997.997 0 0 0 1.414 0l5-5A1 1 0 1 0 8.293.293L4 4.586z",
        fill: "currentColor",
        "fill-rule": "evenodd",
        "clip-rule": "evenodd"
      })
    )

type StepState = "stepProgress" | "stepCompleted" | "stepInactive"

const Step = <Msg>(
  h: Html.H<Msg>,
  getStyles: GetStyles<StepperSelector>,
  options: StepperStepOptions<Msg> & {
    readonly step: number
    readonly state: StepState
    readonly allowStepClick: boolean
    readonly onClick: Msg | undefined
    readonly orientation: "horizontal" | "vertical"
    readonly iconPosition: "left" | "right"
    readonly labelPosition: "right" | "bottom" | undefined
    readonly theme: MantineTheme
    readonly transitionKey: string
  }
) => {
  const { state, step, theme, loading } = options
  const withIcon = options.withIcon ?? true
  const dataAttributes = {
    "data-progress": state === "stepProgress" ? "true" : undefined,
    "data-completed": state === "stepCompleted" ? "true" : undefined
  }
  const icon = state === "stepCompleted" ? undefined : state === "stepProgress" ? options.progressIcon : options.icon
  const stepStyles = getStyles("step", {
    variant: options.orientation,
    className: options.className,
    style: {
      ...options.style,
      "--step-color": options.color ? getThemeColor(options.color, theme) : undefined
    } as Html.Style
  })
  // StepperStep renders UnstyledButton (its own `unstyled` isn't passed on).
  const unstyled = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
    name: "UnstyledButton",
    classes: UnstyledButtonClasses,
    props: { theme, className: stepStyles.className }
  })("root", { focusable: true })
  const label = fragment(options.label, step)
  const description = fragment(options.description, step)
  const stepLoader = (color: string | undefined) => {
    const loader = getStyles("stepLoader")
    return Loader(h, {
      size: "calc(var(--stepper-icon-size) / 2)",
      color,
      theme,
      className: loader.className,
      style: loader.style as Html.Style
    })
  }
  const root = applyBox(h.button, { ...stepStyles, className: unstyled.className }, {
    mod: [{
      iconPosition: options.iconPosition,
      allowClick: options.allowStepClick,
      labelPosition: options.labelPosition
    }, options.mod],
    theme,
    attrs: { ...dataAttributes, type: "button", tabindex: options.allowStepClick ? "0" : "-1" }
  })
    .children(
      withIcon &&
        styled(h.span, getStyles, "stepWrapper").children(
          styled(h.span, getStyles, "stepIcon", { attrs: dataAttributes }).children(
            Transition(h, {
              key: options.transitionKey,
              props: {
                mounted: state === "stepCompleted",
                transition: "pop",
                duration: 200,
                respectReducedMotion: theme.respectReducedMotion === true
              },
              view: (transition) =>
                transition.shouldRender
                  ? styled(h.span, getStyles, "stepCompletedIcon", { style: transition.styles }).children(
                    loading === true
                      ? stepLoader("var(--mantine-color-white)")
                      : present(fragment(options.completedIcon, step))
                      ? fragment(options.completedIcon, step)
                      : CheckIcon(h, "60%")
                  )
                  : h.text("")
            }) as View.Input<Msg>,
            state !== "stepCompleted" &&
              styled(h.span, getStyles, "stepIconContent").children(
                loading === true
                  ? stepLoader(options.color)
                  : present(fragment(icon, step))
                  ? fragment(icon, step)
                  : fragment(options.icon, step)
              )
          ),
          options.orientation === "vertical" &&
            styled(h.span, getStyles, "verticalSeparator", {
              attrs: { "data-active": state === "stepCompleted" ? "true" : undefined }
            })
        ),
      (present(options.label) || present(options.description)) &&
        styled(h.span, getStyles, "stepBody", {
          attrs: { "data-orientation": options.orientation, "data-icon-position": options.iconPosition }
        }).children(
          present(options.label) && styled(h.span, getStyles, "stepLabel").children(label),
          present(options.description) && styled(h.span, getStyles, "stepDescription").children(description)
        )
    )
  return options.onClick === undefined ? root : root.on("click", options.onClick)
}

export const Stepper = <Msg>(h: Html.H<Msg>, options: StepperOptions<Msg>) => {
  const props = useProps("Stepper", defaultProps as Partial<StepperOptions<Msg>>, options)
  const { theme, active, steps } = props
  const orientation = props.orientation ?? "horizontal"
  const iconPosition = props.iconPosition ?? "left"
  const labelPosition = orientation === "vertical" ? undefined : props.labelPosition
  const getStyles = createStyles<StepperSelector, typeof props>({
    name: "Stepper",
    classes: StepperClasses,
    props,
    varsResolver: stepperVars
  })

  const items: Array<View.Input<Msg>> = []
  steps.forEach((item, index) => {
    const state: StepState = active === index ? "stepProgress" : active > index ? "stepCompleted" : "stepInactive"
    const allowStepClick = props.onStepClick === undefined
      ? false
      : typeof item.allowStepSelect === "boolean"
      ? item.allowStepSelect
      : state === "stepCompleted" || props.allowNextStepsSelect === true
    items.push(Step(h, getStyles, {
      ...item,
      icon: present(item.icon) ? item.icon : present(props.icon) ? props.icon : String(index + 1),
      completedIcon: present(item.completedIcon) ? item.completedIcon : props.completedIcon,
      progressIcon: present(item.progressIcon) ? item.progressIcon : props.progressIcon,
      color: item.color || props.color,
      iconPosition: item.iconPosition || iconPosition,
      labelPosition,
      step: index,
      state,
      allowStepClick,
      onClick: allowStepClick ? props.onStepClick?.(index) : undefined,
      orientation,
      theme,
      transitionKey: `${props.key ?? ""}step-${index}`
    }))
    if (orientation === "horizontal" && index !== steps.length - 1) {
      items.push(styled(h.div, getStyles, "separator", {
        attrs: { "data-active": index < active ? "true" : undefined, "data-orientation": orientation }
      }))
    }
  })

  const contentElement = (children: View.Input<Msg>, shown: boolean) =>
    styled(h.div, getStyles, "content", shown ? {} : { style: { display: "none" } }).children(children)
  const completedShown = active > steps.length - 1
  const content = completedShown ? props.completed : steps[active]?.children
  const contentSection = props.keepMounted === true
    ? [
      ...steps.map((step, index) => contentElement(step.children, active === index)),
      props.completed !== undefined && contentElement(props.completed, completedShown)
    ]
    : present(content) && contentElement(content, true)
  return applyBox(h.div, getStyles("root"), { size: props.size, mod: props.mod, box: props, theme }).children(
    applyBox(h.div, getStyles("steps"), {
      mod: {
        orientation,
        iconPosition,
        labelPosition,
        wrap: props.wrap === true && orientation !== "vertical"
      },
      theme
    }).children(...items),
    contentSection
  )
}
