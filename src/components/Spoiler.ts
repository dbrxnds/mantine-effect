/**
 * Spoiler — Mantine `Spoiler` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Spoiler`. Same DOM
 * (`root > [control] content > div`), classes, data attributes, ARIA and CSS
 * variables; the control is Mantine's `Anchor` rendered as a `<button>` (the
 * Anchor port).
 *
 * Mantine measures the content with `useElementSize` to decide whether the
 * control shows and to animate `max-height` to the content's height. That
 * measurement is DOM state the caller would never store, so it lives in a
 * small headless component, `SpoilerMeasure`, whose Model holds the measured
 * height (the `MeasureSpoilerContent` mount: a `ResizeObserver` read in an
 * animation frame, border-box height first, as `useResizeObserver`). The
 * caller owns `expanded` and gets `onExpandedChange(expanded)` when the
 * control is clicked.
 *
 *   Spoiler(h, {
 *     expanded: model.more,
 *     onExpandedChange: (expanded) => Msg.ToggledMore({ expanded }),
 *     showLabel: "Show more",
 *     hideLabel: "Hide",
 *     children: h.p(longText)
 *   })
 *
 * The children are an option: the measurement is a child component, so
 * there's no builder to return. Two Spoilers under one parent need a `key`.
 *
 * Declared divergences:
 * - `defaultExpanded` (uncontrolled) and `controlRef` aren't ported (rule 1):
 *   the caller owns `expanded` (default `false`).
 */
import { Mount, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import { SpoilerClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { rem } from "../core/units.ts"
import { Anchor } from "./Anchor.ts"

export type SpoilerSelector = "root" | "content" | "control"

export interface SpoilerOptions<Msg> extends BoxProps, StylesApiProps<SpoilerSelector>, ThemeProps {
  /** Whether the content shows in full. The caller owns it. Default `false`. */
  readonly expanded?: boolean | undefined
  /** Maps the state the control asks for to the caller's message. */
  readonly onExpandedChange?: ((expanded: boolean) => NoInfer<Msg> | undefined) | undefined
  /** Height in px above which the content is cut and the control shows. Default 100. */
  readonly maxHeight?: number | undefined
  /** The control's label while collapsed; `null` hides the control. */
  readonly showLabel?: View.Input<Msg> | undefined
  /** The control's label while expanded; `null` hides the control. */
  readonly hideLabel?: View.Input<Msg> | undefined
  /** The control's `aria-label` while collapsed. */
  readonly showAriaLabel?: string | undefined
  /** The control's `aria-label` while expanded. */
  readonly hideAriaLabel?: string | undefined
  /** `max-height` transition, in ms. */
  readonly transitionDuration?: number | undefined
  readonly children?: View.Input<Msg> | undefined
  readonly id?: string | undefined
  /** Names this child among its parent's `Spoiler`s. */
  readonly key?: string | undefined
}

const defaultProps: Partial<SpoilerOptions<unknown>> = { maxHeight: 100 }

const isElement = (node: unknown): node is HTMLElement =>
  typeof node === "object" && node !== null && (node as { nodeType?: unknown }).nodeType === 1

/**
 * Reports the content's height, as Mantine's `useElementSize`: on each
 * `ResizeObserver` entry, in the next animation frame, the border-box block
 * size (or the content rect's height).
 */
export const MeasureSpoilerContent = Mount.makeStream(
  "MeasureSpoilerContent",
  {},
  (target: unknown) =>
    Stream.callback<number>((queue) =>
      Effect.gen(function*() {
        if (!isElement(target)) return
        const view = target.ownerDocument.defaultView
        if (view === null || typeof view.ResizeObserver === "undefined") return
        let frame = 0
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            const observer = new view.ResizeObserver((entries) => {
              const entry = entries[0]
              if (entry === undefined) return
              view.cancelAnimationFrame(frame)
              frame = view.requestAnimationFrame(() => {
                const box = entry.borderBoxSize?.[0] ?? entry.contentBoxSize?.[0]
                Queue.offerUnsafe(queue, box?.blockSize ?? entry.contentRect.height)
              })
            })
            observer.observe(target)
            return observer
          }),
          (observer) =>
            Effect.sync(() => {
              observer.disconnect()
              view.cancelAnimationFrame(frame)
            })
        )
      })
    )
)

export const SpoilerMeasureMessage = UiSchema.TaggedEnum({
  MeasuredContent: { height: Schema.Number },
  ClickedControl: {}
})

export const SpoilerMeasureEvents = UiSchema.TaggedEnum({
  Toggled: { expanded: Schema.Boolean }
})

/** The Spoiler's measured content height, and its control's click. */
export const SpoilerMeasure = Html.component({
  name: "Spoiler",
  props: Schema.Struct({ expanded: Schema.Boolean }),
  model: Schema.Struct({ height: Schema.Number }),
  message: SpoilerMeasureMessage,
  events: SpoilerMeasureEvents,
  restore: false
}).make({
  init: () => ({ height: 0 }),
  update: {
    MeasuredContent: ($, { height }) => $.evolve({ height }),
    ClickedControl: ($) => $.emit(SpoilerMeasureEvents.Toggled({ expanded: !$.props.expanded }))
  },
  parts: (p, model) => ({
    height: model.height,
    control: p.part("button", (b) => b.on("click", SpoilerMeasureMessage.ClickedControl())),
    measured: p.part("div", (b) =>
      b.onMount(
        MeasureSpoilerContent().pipe(Mount.map((height) => SpoilerMeasureMessage.MeasuredContent({ height })))
      )
    )
  })
})

export const spoilerVars = (_theme: unknown, props: Pick<SpoilerOptions<unknown>, "transitionDuration">) => ({
  root: {
    "--spoiler-transition-duration": props.transitionDuration !== undefined ? `${props.transitionDuration}ms` : undefined
  }
})

export const Spoiler = <Msg>(h: Html.H<Msg>, options: SpoilerOptions<Msg>) => {
  const props = useProps("Spoiler", defaultProps as Partial<SpoilerOptions<Msg>>, options)
  const { theme } = props
  const getStyles = createStyles<SpoilerSelector, typeof props>({
    name: "Spoiler",
    classes: SpoilerClasses,
    props,
    varsResolver: spoilerVars
  })
  const id = props.id ?? h.id("mantine-Spoiler", props.key)
  const regionId = `${id}-region`
  const show = props.expanded === true
  const maxHeight = props.maxHeight ?? 100
  // `options` keeps an explicit `null` label, which `useProps` would treat as set.
  const label = show ? options.hideLabel : options.showLabel
  const ariaLabel = show ? props.hideAriaLabel : props.showAriaLabel
  return SpoilerMeasure(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: { expanded: show },
    onEmit: { Toggled: ({ expanded }) => props.onExpandedChange?.(expanded) },
    view: (spoiler) => {
      const height = spoiler.height
      const withControl = label !== null && maxHeight < height
      const control = getStyles("control")
      return applyBox(h.div, getStyles("root"), {
        mod: props.mod,
        box: props,
        theme,
        attrs: { id, "data-has-spoiler": withControl ? "true" : undefined }
      }).children(
        withControl &&
          spoiler.control(
            Anchor(h, {
              component: "button",
              className: control.className,
              style: control.style as Html.Style,
              theme
            }).attrs({
              type: "button",
              "aria-expanded": show ? "true" : "false",
              "aria-controls": regionId,
              "aria-label": ariaLabel,
              ...control.attributes
            })
          ).children(label),
        applyBox(
          h.div,
          getStyles("content", {
            style: { maxHeight: !show ? rem(maxHeight) : height ? rem(height) : undefined }
          }),
          { attrs: { "data-reduce-motion": "true", role: "region", id: regionId } }
        ).children((spoiler.measured(h.div) as typeof h.div).children(props.children))
      )
    }
  })
}
