/**
 * AngleSlider — Mantine `AngleSlider` on Effect UI.
 *
 * Upstream: `@mantine/core/components/AngleSlider` (with `useRadialMove`
 * from `@mantine/hooks`). Same DOM (`root > [marks > mark*] [label] thumb`
 * and the hidden input), classes, data attributes, ARIA and CSS variables,
 * so Mantine's CSS styles it unchanged.
 *
 * The value is controlled: `value` comes in as an option, `onChange` maps
 * each angle the user moves to onto the caller's message and `onChangeEnd`
 * the angle a move ends on.
 *
 *   AngleSlider(h, { value: model.angle, onChange: (angle) => Msg.TurnedDial({ angle }) })
 *
 * Mantine's behaviour needs the element: `useRadialMove` measures the
 * pointer against the root's centre, and its key handler reports the new
 * angle twice (`setValue` and `onChangeEnd`). Both are the `TrackAngleSlider`
 * stream mount on the root, which reports what Mantine's callbacks get, in
 * Mantine's order: `StartedScrub`, `Moved`, `Ended` (`onChangeEnd`) and
 * `EndedScrub`. A view function holds no state here: Mantine's AngleSlider
 * keeps none besides the value.
 *
 * `hiddenInputProps` takes the hidden input's attributes.
 *
 * Declared divergences:
 * - State ownership: the caller owns `value`; `defaultValue` and `ref`
 *   aren't ported.
 */
import { Component, Mount, UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import { AngleSliderClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { rem } from "../core/units.ts"
import { findClosestNumber } from "./Slider.ts"

export type AngleSliderSelector = "root" | "marks" | "mark" | "thumb" | "label"

export interface AngleSliderMark {
  readonly value: number
  /** Shown as the mark's `data-label`. */
  readonly label?: string | undefined
}

export interface AngleSliderOptions<Msg> extends BoxProps, StylesApiProps<AngleSliderSelector>, ThemeProps {
  readonly value?: number | undefined
  /** Maps the angle the user moves to onto the caller's message. */
  readonly onChange?: ((value: number) => NoInfer<Msg> | undefined) | undefined
  /** Maps the angle a move ends on onto the caller's message. */
  readonly onChangeEnd?: ((value: number) => NoInfer<Msg> | undefined) | undefined
  readonly onScrubStart?: NoInfer<Msg> | undefined
  readonly onScrubEnd?: NoInfer<Msg> | undefined
  /** Degrees per step. Default `1`. */
  readonly step?: number | undefined
  /** Shows the value in the middle. Default `true`. */
  readonly withLabel?: boolean | undefined
  readonly formatLabel?: ((value: number) => string) | undefined
  readonly marks?: ReadonlyArray<AngleSliderMark> | undefined
  readonly restrictToMarks?: boolean | undefined
  /** Diameter, in px or any CSS length. */
  readonly size?: number | string | undefined
  readonly thumbSize?: number | string | undefined
  readonly disabled?: boolean | undefined
  readonly name?: string | undefined
  readonly hiddenInputProps?: Readonly<Record<string, string | undefined>> | undefined
  readonly "aria-label"?: string | undefined
  readonly tabIndex?: number | undefined
  readonly variant?: string | undefined
}

export const angleSliderVars = (
  _: unknown,
  { size, thumbSize }: { readonly size?: number | string | undefined; readonly thumbSize?: number | string | undefined }
) => ({
  root: { "--slider-size": rem(size), "--thumb-size": rem(thumbSize) }
})

// ---------------------------------------------------------------------------
// Mantine's radial move
// ---------------------------------------------------------------------------

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
const toFixed = (value: number, digits: number) => parseFloat(value.toFixed(digits))
const digitsAfterDot = (value: number) => value.toString().split(".")[1]?.length || 0

/** Mantine's `normalizeRadialValue`. */
export const normalizeRadialValue = (degree: number, step: number) => {
  const normalized = Math.round(clamp(degree, 0, 360) / step) * step
  return toFixed(normalized >= 360 ? 0 : normalized, digitsAfterDot(step))
}

/** Mantine's `getAngle`: the pointer's angle around the centre of `rect`, clockwise from the top. */
export const getAngle = (
  [x, y]: readonly [number, number],
  rect: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }
) => {
  const dx = x - (rect.left + rect.width / 2)
  const dy = y - (rect.top + rect.height / 2)
  return 360 - ((Math.atan2(dx, dy) * 180) / Math.PI + 180)
}

/** Mantine's `handleKeyDown`: the angle after `key`. */
export const angleAfterKey = (
  key: string,
  value: number,
  o: { readonly step: number; readonly marks?: ReadonlyArray<AngleSliderMark> | undefined; readonly restrictToMarks?: boolean | undefined }
): number => {
  let next = value
  if (key === "ArrowLeft" || key === "ArrowDown") next = value === 0 ? 359 : normalizeRadialValue(value - o.step, o.step)
  if (key === "ArrowRight" || key === "ArrowUp") next = value === 359 ? 0 : normalizeRadialValue(value + o.step, o.step)
  if (key === "Home") next = 0
  if (key === "End") next = 359
  if (o.restrictToMarks && o.marks) {
    const values = o.marks.map((mark) => mark.value)
    const index = values.indexOf(value)
    if (index !== -1) {
      if (key === "ArrowLeft" || key === "ArrowDown") next = values[index === 0 ? values.length - 1 : index - 1]!
      else if (key === "ArrowRight" || key === "ArrowUp") next = values[index === values.length - 1 ? 0 : index + 1]!
      else next = findClosestNumber(next, values)
    } else next = findClosestNumber(next, values)
  }
  return next
}

/** What the root reports, in the order Mantine calls its callbacks. */
export const AngleSliderReport = UiSchema.TaggedEnum({
  StartedScrub: {},
  /** Mantine's `setValue` (before `restrictToMarks` for the pointer). */
  Moved: { value: Schema.Number },
  /** Mantine's `onChangeEnd`. */
  Ended: { value: Schema.Number },
  EndedScrub: {}
})
export type AngleSliderReport = typeof AngleSliderReport.Type

const Mark = Schema.Struct({ value: Schema.Number, label: Schema.optional(Schema.String) })

/**
 * `useRadialMove` on the root and the thumb's key handler: a press (mouse or
 * touch) follows the pointer on the document until it's released and
 * reports each angle; a key on the thumb reports the new angle as a move
 * and as its end (every key, as Mantine, which calls both for any key).
 */
export const TrackAngleSlider = Mount.makeStream(
  "TrackAngleSlider",
  {
    args: {
      value: Schema.Number,
      step: Schema.Number,
      marks: Schema.Array(Mark),
      restrictToMarks: Schema.Boolean,
      disabled: Schema.Boolean
    }
  },
  (node: HTMLElement, args, changes) =>
    Stream.callback<AngleSliderReport>((queue) =>
      Effect.gen(function*() {
        let current = args
        const document = node.ownerDocument
        const offer = (report: AngleSliderReport) => Queue.offerUnsafe(queue, report)
        const update = (point: { readonly clientX: number; readonly clientY: number }, done = false) => {
          node.style.userSelect = "none"
          const value = normalizeRadialValue(getAngle([point.clientX, point.clientY], node.getBoundingClientRect()), current.step || 1)
          offer(AngleSliderReport.Moved({ value }))
          if (done) offer(AngleSliderReport.Ended({ value }))
        }
        const onMouseMove = (event: MouseEvent) => update(event)
        const onMouseUp = (event: MouseEvent) => {
          update(event, true)
          end()
        }
        const onTouchMove = (event: TouchEvent) => {
          event.preventDefault()
          const touch = event.touches[0]
          if (touch) update(touch)
        }
        const onTouchEnd = (event: TouchEvent) => {
          const touch = event.changedTouches[0]
          if (touch) update(touch, true)
          end()
        }
        const unbind = () => {
          document.removeEventListener("mousemove", onMouseMove, false)
          document.removeEventListener("mouseup", onMouseUp, false)
          document.removeEventListener("touchmove", onTouchMove, false)
          document.removeEventListener("touchend", onTouchEnd, false)
        }
        const begin = () => {
          offer(AngleSliderReport.StartedScrub())
          document.addEventListener("mousemove", onMouseMove, false)
          document.addEventListener("mouseup", onMouseUp, false)
          document.addEventListener("touchmove", onTouchMove, { passive: false })
          document.addEventListener("touchend", onTouchEnd, false)
        }
        const end = () => {
          offer(AngleSliderReport.EndedScrub())
          unbind()
        }
        const onMouseDown = (event: MouseEvent) => {
          begin()
          update(event)
        }
        const onTouchStart = (event: TouchEvent) => {
          event.preventDefault()
          begin()
          const touch = event.touches[0]
          if (touch) update(touch)
        }
        const onKeyDown = (event: KeyboardEvent) => {
          const target = event.target as Element | null
          if (current.disabled || target?.getAttribute("role") !== "slider") return
          if (["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"].includes(event.key)) event.preventDefault()
          const value = angleAfterKey(event.key, current.value, current)
          offer(AngleSliderReport.Moved({ value }))
          offer(AngleSliderReport.Ended({ value }))
        }
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            node.addEventListener("mousedown", onMouseDown)
            node.addEventListener("touchstart", onTouchStart, { passive: false })
            node.addEventListener("keydown", onKeyDown)
          }),
          () =>
            Effect.sync(() => {
              node.removeEventListener("mousedown", onMouseDown)
              node.removeEventListener("touchstart", onTouchStart)
              node.removeEventListener("keydown", onKeyDown)
              unbind()
            })
        )
        yield* Stream.runForEach(changes, (next) => Effect.sync(() => (current = next))).pipe(Effect.forkScoped)
      })
    )
)

// ---------------------------------------------------------------------------
// AngleSlider
// ---------------------------------------------------------------------------

/** Mantine's `AngleSlider`. Returns the root. */
export const AngleSlider = <Msg>(h: Html.H<Msg>, options: AngleSliderOptions<Msg> = {}) => {
  const props = useProps("AngleSlider", { step: 1, withLabel: true } as Partial<AngleSliderOptions<Msg>>, options)
  const getStyles = createStyles<AngleSliderSelector, typeof props>({
    name: "AngleSlider",
    classes: AngleSliderClasses,
    props,
    varsResolver: angleSliderVars
  })
  const value = props.value ?? 0
  const step = props.step ?? 1
  const marks = props.marks ?? []
  const disabled = props.disabled === true
  const restrict = (angle: number) =>
    props.restrictToMarks && props.marks ? findClosestNumber(angle, props.marks.map((mark) => mark.value)) : angle
  const messageOf = (sample: AngleSliderReport): Msg | undefined => {
    switch (sample._tag) {
      case "StartedScrub":
        return props.onScrubStart
      case "Moved":
        return disabled ? undefined : props.onChange?.(restrict(sample.value))
      case "Ended":
        return props.onChangeEnd?.(sample.value)
      case "EndedScrub":
        return props.onScrubEnd
    }
  }
  const report = (sample: AngleSliderReport): Msg | Component.Noop => {
    const message = messageOf(sample)
    return message === undefined ? Component.noop : message
  }
  return applyBox(
    h.div.onMount(
      TrackAngleSlider({
        value,
        step,
        marks: marks.map((mark) => mark.label === undefined ? { value: mark.value } : { value: mark.value, label: mark.label }),
        // Mantine restricts only when `marks` is given (`Array.isArray(marks)`).
        restrictToMarks: props.restrictToMarks === true && Array.isArray(props.marks),
        disabled
      }).pipe(Mount.map(report))
    ),
    getStyles("root", { focusable: true }),
    {
      variant: props.variant,
      size: props.size,
      theme: props.theme,
      box: props,
      mod: [{ disabled: props.disabled }, props.mod]
    }
  ).children(
    marks.length > 0 &&
      styled(h.div, getStyles, "marks").children(
        ...marks.map((mark) =>
          applyBox(h.div, getStyles("mark", { style: { "--angle": `${mark.value}deg` } }), {
            attrs: { "data-label": mark.label || undefined }
          })
        )
      ),
    props.withLabel !== false &&
      styled(h.div, getStyles, "label").children(
        typeof props.formatLabel === "function" ? props.formatLabel(value) : String(value)
      ),
    applyBox(h.div, getStyles("thumb", { style: { transform: `rotate(${value}deg)` } }), {
      attrs: {
        tabindex: String(props.tabIndex ?? (disabled ? -1 : 0)),
        role: "slider",
        "aria-valuemax": "360",
        "aria-valuemin": "0",
        "aria-valuenow": String(value),
        "aria-disabled": props.disabled === undefined ? undefined : String(props.disabled),
        "aria-label": props["aria-label"]
      }
    }),
    h.input.attrs({ type: "hidden", name: props.name, value: String(value), ...props.hiddenInputProps })
  )
}
