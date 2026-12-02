/**
 * Slider — Mantine `Slider` and `RangeSlider` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Slider`. Same DOM
 * (`root > trackContainer > track > bar + thumb(s) + marks` and the hidden
 * input(s)), classes, data attributes, ARIA (`role="slider"` on the thumb
 * with `aria-valuemin/max/now/text`, `aria-orientation`, `aria-disabled`) and
 * CSS variables, so Mantine's CSS styles it unchanged.
 *
 * The value is controlled: `value` comes in as an option, `onChange` maps
 * each value the user moves to onto the caller's message and `onChangeEnd`
 * the value once the move is done (a key press sends both, as Mantine's).
 *
 *   Slider(h, { value: model.volume, onChange: (volume) => Msg.MovedVolume({ volume }) })
 *   RangeSlider(h, { value: model.range, onChange: (range) => Msg.MovedRange({ range }) })
 *
 * Mantine keeps the hover, focus and drag state in React state; here it is
 * the Model of a headless component (`SliderState`, `RangeSliderState`), and
 * `Slider`/`RangeSlider` draw Mantine's markup with its parts:
 *
 * - `TrackSliderPointer`, a stream mount on the track container, is
 *   Mantine's `useMove` plus the container's mouse handlers: it reports the
 *   pointer entering and leaving (the hover label), a press (with the thumb
 *   under it, and where it is for RangeSlider's nearest thumb), each move
 *   (throttled to animation frames, as `useMove`), the release and, a task
 *   later, the end of the scrub (`onChangeEnd`). A press only starts the drag:
 *   the value comes with the frame it schedules, as in `useMove`.
 * - The keys are Mantine's step rules in `update`; the thumb takes focus
 *   (`HtmlCommand.focus`), as Mantine's `thumb.focus()`.
 * - The value label shows while `labelAlwaysOn`, dragging, the thumb has
 *   focus or (with `showLabelOnHover`) the track is hovered, through
 *   `Transition` with `labelTransitionProps` (Mantine's default: `fade`, 0ms).
 * - Left and Right follow the reading direction of the nearest
 *   `DirectionProvider` (`@effect/ui-kit`), `ltr` without one, as Mantine's
 *   `useDirection`; so does the pointer.
 *
 * Two sliders under one parent need a `key`. `thumbProps` and
 * `hiddenInputProps` take attributes (`RangeSlider`'s `thumbProps` per
 * thumb, as Mantine's function).
 *
 * Declared divergences:
 * - State ownership: the caller owns `value`; `defaultValue` and `ref`
 *   aren't ported.
 */
import { Component, Mount, UiSchema, type View } from "@effect/ui"
import { Html, HtmlCommand } from "@effect/ui/html"
import { DirectionProvider } from "@effect/ui-kit"
import { Effect, Queue, Schema, Stream } from "effect"
import { getThemeColor } from "../core/color.ts"
import { SliderClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type GetStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, getSize, type MantineRadius, type MantineSize, rem } from "../core/units.ts"
import { Transition } from "./Transition.ts"

export type SliderSelector =
  | "root"
  | "label"
  | "thumb"
  | "trackContainer"
  | "track"
  | "bar"
  | "markWrapper"
  | "mark"
  | "markLabel"

export type RangeSliderSelector = SliderSelector

export interface SliderMark<Msg> {
  readonly value: number
  readonly label?: View.Input<Msg> | undefined
  /** Leaves the mark out (it still counts for `restrictToMarks`). */
  readonly hidden?: boolean | undefined
}

/** Mantine's `labelTransitionProps`. */
export interface SliderLabelTransition {
  readonly transition?: string | undefined
  readonly duration?: number | undefined
  readonly exitDuration?: number | undefined
  readonly timingFunction?: string | undefined
  readonly keepMounted?: boolean | undefined
  readonly enterDelay?: number | undefined
  readonly exitDelay?: number | undefined
}

/** What both sliders share. */
interface SliderBaseOptions<Msg> extends BoxProps, StylesApiProps<SliderSelector>, ThemeProps {
  /** Distinguishes two sliders rendered by one parent. */
  readonly key?: string | undefined
  /** Theme color key or any CSS color. */
  readonly color?: string | undefined
  readonly radius?: MantineRadius | undefined
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly min?: number | undefined
  readonly max?: number | undefined
  /** The range the track shows, when wider than `min`…`max`. */
  readonly domain?: readonly [number, number] | undefined
  readonly step?: number | undefined
  /** Decimal places of a value. Defaults to those of `step`. */
  readonly precision?: number | undefined
  readonly name?: string | undefined
  readonly marks?: ReadonlyArray<SliderMark<Msg>> | undefined
  /** The thumb's label, or a function of the value; `null` hides it. Default: the value. */
  readonly label?: ((value: number) => View.Input<Msg>) | View.Input<Msg> | null | undefined
  readonly labelTransitionProps?: SliderLabelTransition | undefined
  /** Shows the label all the time. */
  readonly labelAlwaysOn?: boolean | undefined
  /** Shows the label while the track is hovered. Default `true`. */
  readonly showLabelOnHover?: boolean | undefined
  /** The thumb's `aria-valuetext`, or a function of the value. */
  readonly thumbValueText?: string | ((value: number) => string) | undefined
  readonly thumbSize?: number | string | undefined
  readonly disabled?: boolean | undefined
  readonly inverted?: boolean | undefined
  readonly orientation?: "horizontal" | "vertical" | undefined
  /** Moves only between marks. */
  readonly restrictToMarks?: boolean | undefined
  /** Maps the value to what the thumb, the label and the hidden input show. */
  readonly scale?: ((value: number) => number) | undefined
  /** Attributes on the hidden input(s). */
  readonly hiddenInputProps?: Readonly<Record<string, string | undefined>> | undefined
  readonly variant?: string | undefined
}

export interface SliderOptions<Msg> extends SliderBaseOptions<Msg> {
  readonly value?: number | undefined
  readonly onChange?: ((value: number) => NoInfer<Msg> | undefined) | undefined
  readonly onChangeEnd?: ((value: number) => NoInfer<Msg> | undefined) | undefined
  /** The thumb's `aria-label`. */
  readonly thumbLabel?: string | undefined
  /** Content inside the thumb. */
  readonly thumbChildren?: View.Input<Msg> | undefined
  /** Fills the bar from this value instead of from the start. */
  readonly startPointValue?: number | undefined
  /** Attributes on the thumb. */
  readonly thumbProps?: Readonly<Record<string, string | undefined>> | undefined
}

export type RangeSliderValue = readonly [number, number]

export interface RangeSliderOptions<Msg> extends SliderBaseOptions<Msg> {
  readonly value?: RangeSliderValue | undefined
  readonly onChange?: ((value: RangeSliderValue) => NoInfer<Msg> | undefined) | undefined
  readonly onChangeEnd?: ((value: RangeSliderValue) => NoInfer<Msg> | undefined) | undefined
  /** The smallest distance between the thumbs. Default 10. */
  readonly minRange?: number | undefined
  readonly maxRange?: number | undefined
  /** Pushes the other thumb instead of stopping at it. Default `true`. */
  readonly pushOnOverlap?: boolean | undefined
  readonly thumbFromLabel?: string | undefined
  readonly thumbToLabel?: string | undefined
  /** Content inside both thumbs, or one per thumb. */
  readonly thumbChildren?: View.Input<Msg> | readonly [View.Input<Msg>, View.Input<Msg>] | undefined
  /** Attributes on each thumb. */
  readonly thumbProps?: ((index: 0 | 1) => Readonly<Record<string, string | undefined>>) | undefined
}

export const sliderVars = (
  theme: MantineTheme,
  props: {
    readonly size?: unknown
    readonly color?: string | undefined
    readonly thumbSize?: number | string | undefined
    readonly radius?: MantineRadius | undefined
  }
) => ({
  root: {
    "--slider-size": getSize(props.size, "slider-size"),
    "--slider-color": props.color ? getThemeColor(props.color, theme) : undefined,
    "--slider-radius": props.radius === undefined ? undefined : getRadius(props.radius),
    "--slider-thumb-size": props.thumbSize !== undefined ? rem(props.thumbSize) : "calc(var(--slider-size) * 2)"
  }
})

// ---------------------------------------------------------------------------
// Mantine's slider utilities
// ---------------------------------------------------------------------------

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

export const getPosition = ({ value, min, max }: { value: number; min: number; max: number }) =>
  Math.min(Math.max(((value - min) / (max - min)) * 100, 0), 100)

export const getPrecision = (step: number | undefined) => {
  if (!step) return 0
  const split = step.toString().split(".")
  return split.length > 1 ? split[1]!.length : 0
}

export const getFloatingValue = (value: number, precision: number) => parseFloat(value.toFixed(precision))

/** Mantine's `getChangeValue`: the value at `value` (a fraction, or px of `containerWidth`) of the track. */
export const getChangeValue = (
  { value, containerWidth, min, max, step, precision }: {
    value: number
    containerWidth?: number | undefined
    min: number
    max: number
    step: number
    precision?: number | undefined
  }
) => {
  const dx = (!containerWidth ? value : Math.min(Math.max(value, 0), containerWidth) / containerWidth) * (max - min)
  const next = (dx !== 0 ? Math.round(dx / step) * step : 0) + min
  const withinStep = Math.max(next, min)
  return precision !== undefined ? Number(withinStep.toFixed(precision)) : withinStep
}

/** Mantine's `findClosestNumber`. */
export const findClosestNumber = (value: number, numbers: ReadonlyArray<number>) =>
  numbers.reduce((prev, curr) => Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev)

type Marks = ReadonlyArray<number>
const ascending = (marks: Marks) => [...marks].sort((a, b) => a - b)
export const getNextMarkValue = (value: number, marks: Marks) => ascending(marks).find((mark) => mark > value) ?? value
export const getPreviousMarkValue = (value: number, marks: Marks) =>
  [...marks].sort((a, b) => b - a).find((mark) => mark < value) ?? value
export const getFirstMarkValue = (marks: Marks) => ascending(marks)[0] ?? 0
export const getLastMarkValue = (marks: Marks) => ascending(marks).at(-1) ?? 100

/** Mantine's `isMarkFilled`. */
export const isMarkFilled = (
  { mark, offset, value, inverted = false, startPointValue }: {
    mark: number
    offset?: number | undefined
    value: number
    inverted?: boolean | undefined
    startPointValue?: number | undefined
  }
) => {
  if (typeof startPointValue === "number" && !inverted) {
    return (mark >= startPointValue && mark <= value) || (mark <= startPointValue && mark >= value)
  }
  return inverted
    ? typeof offset === "number" ? mark <= offset || mark >= value : mark >= value
    : typeof offset === "number"
    ? mark >= offset && mark <= value
    : mark <= value
}

// ---------------------------------------------------------------------------
// Pointer
// ---------------------------------------------------------------------------

/** What the pointer did on the track container. */
export const SliderPointer = UiSchema.TaggedEnum({
  /**
   * A press: `x` as `useMove` reports it (0…1, along the reading direction,
   * from the bottom when vertical), `along` from the left (from the bottom
   * when vertical) for RangeSlider's nearest thumb, and the thumb pressed
   * (`-1` for none).
   */
  PressedTrack: { x: Schema.Number, along: Schema.Number, thumb: Schema.Number, touch: Schema.optional(Schema.Boolean) },
  MovedPointer: { x: Schema.Number },
  /**
   * The release (`mouseup`, `touchend`, `touchcancel`); `onTrack` when it
   * happened on the track container, where RangeSlider's capture handlers
   * forget the dragged thumb.
   */
  ReleasedPointer: { onTrack: Schema.optional(Schema.Boolean) },
  /** `useMove`'s `onScrubEnd`, a task after the release. */
  EndedScrub: {},
  EnteredTrack: {},
  LeftTrack: {}
})
export type SliderPointer = typeof SliderPointer.Type

/**
 * Mantine's `useMove` and the track container's mouse handlers: a press
 * (mouse or touch) starts a drag that follows the pointer on the document
 * until it's released; each position is read on the next animation frame
 * against the container's box. `hover` reports the mouse entering and
 * leaving.
 */
export const TrackSliderPointer = Mount.makeStream(
  "TrackSliderPointer",
  { args: { vertical: Schema.Boolean, rtl: Schema.Boolean, hover: Schema.Boolean } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<SliderPointer>((queue) =>
      Effect.gen(function*() {
        let current = args
        let sliding = false
        let frame = 0
        const document = node.ownerDocument
        const window = document.defaultView
        const offer = (sample: SliderPointer) => Queue.offerUnsafe(queue, sample)
        const position = (clientX: number, clientY: number) => {
          const rect = node.getBoundingClientRect()
          if (!rect.width || !rect.height) return undefined
          const x = clamp((clientX - rect.left) / rect.width, 0, 1)
          const y = clamp((clientY - rect.top) / rect.height, 0, 1)
          return current.vertical ? 1 - y : current.rtl ? 1 - x : x
        }
        const scrub = (clientX: number, clientY: number) => {
          window?.cancelAnimationFrame(frame)
          frame = window?.requestAnimationFrame(() => {
            node.style.userSelect = "none"
            const x = position(clientX, clientY)
            if (x !== undefined) offer(SliderPointer.MovedPointer({ x }))
          }) ?? 0
        }
        const onMouseMove = (event: MouseEvent) => scrub(event.clientX, event.clientY)
        const onTouchMove = (event: TouchEvent) => {
          if (event.cancelable) event.preventDefault()
          const touch = event.changedTouches[0]
          if (touch) scrub(touch.clientX, touch.clientY)
        }
        let ended: ReturnType<typeof setTimeout> | undefined
        const stop = (event: Event) => {
          if (!sliding) return
          sliding = false
          unbind()
          offer(SliderPointer.ReleasedPointer({ onTrack: node.contains(event.target as Node | null) }))
          // `useMove` calls `onScrubEnd` in a timeout, after a pending frame's move.
          ended = setTimeout(() => offer(SliderPointer.EndedScrub()), 0)
        }
        const bind = () => {
          document.addEventListener("mousemove", onMouseMove)
          document.addEventListener("mouseup", stop)
          document.addEventListener("touchmove", onTouchMove, { passive: false })
          document.addEventListener("touchend", stop)
          document.addEventListener("touchcancel", stop)
        }
        const unbind = () => {
          document.removeEventListener("mousemove", onMouseMove)
          document.removeEventListener("mouseup", stop)
          document.removeEventListener("touchmove", onTouchMove)
          document.removeEventListener("touchend", stop)
          document.removeEventListener("touchcancel", stop)
        }
        const press = (target: EventTarget | null, clientX: number, clientY: number, touch: boolean) => {
          const rect = node.getBoundingClientRect()
          const thumbs = Array.from(node.querySelectorAll("[role=\"slider\"]"))
          const thumb = thumbs.findIndex((element) => element.contains(target as Node | null))
          const along = current.vertical
            ? (rect.height ? (rect.bottom - clientY) / rect.height : 0)
            : (rect.width ? (clientX - rect.left) / rect.width : 0)
          if (!sliding) {
            sliding = true
            bind()
          }
          offer(SliderPointer.PressedTrack({ x: position(clientX, clientY) ?? 0, along, thumb, ...(touch ? { touch } : {}) }))
          scrub(clientX, clientY)
        }
        const onMouseDown = (event: MouseEvent) => {
          event.preventDefault()
          press(event.target, event.clientX, event.clientY, false)
        }
        const onTouchStart = (event: TouchEvent) => {
          if (event.cancelable) event.preventDefault()
          const touch = event.touches[0]
          if (touch) press(event.target, touch.clientX, touch.clientY, true)
        }
        const onEnter = () => current.hover && offer(SliderPointer.EnteredTrack())
        const onLeave = () => current.hover && offer(SliderPointer.LeftTrack())
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            node.addEventListener("mousedown", onMouseDown)
            node.addEventListener("touchstart", onTouchStart, { passive: false })
            node.addEventListener("mouseenter", onEnter)
            node.addEventListener("mouseleave", onLeave)
          }),
          () =>
            Effect.sync(() => {
              node.removeEventListener("mousedown", onMouseDown)
              node.removeEventListener("touchstart", onTouchStart)
              node.removeEventListener("mouseenter", onEnter)
              node.removeEventListener("mouseleave", onLeave)
              unbind()
              window?.cancelAnimationFrame(frame)
              clearTimeout(ended)
            })
        )
        yield* Stream.runForEach(changes, (next) => Effect.sync(() => (current = next))).pipe(Effect.forkScoped)
      })
    )
)

const STEP_KEYS: ReadonlySet<string> = new Set(["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft", "Home", "End"])
const ARROW_KEYS: ReadonlySet<string> = new Set(["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"])

const silent = () => Component.noop

const Direction = { provider: { owner: DirectionProvider, optional: true } } as const

const SliderMark = Schema.Struct({ value: Schema.Number })

// ---------------------------------------------------------------------------
// SliderState
// ---------------------------------------------------------------------------

export const SliderStateProps = Schema.Struct({
  /** The value, clamped. */
  value: Schema.Number,
  min: Schema.Number,
  max: Schema.Number,
  domain: Schema.Tuple([Schema.Number, Schema.Number]),
  step: Schema.Number,
  precision: Schema.Number,
  marks: Schema.Array(SliderMark),
  restrictToMarks: Schema.Boolean,
  disabled: Schema.Boolean,
  vertical: Schema.Boolean,
  showLabelOnHover: Schema.Boolean
})
export type SliderStateProps = typeof SliderStateProps.Type

export const SliderStateModel = Schema.Struct({
  hovered: Schema.Boolean,
  focused: Schema.Boolean,
  dragging: Schema.Boolean,
  /** The last value a drag moved to (Mantine's `valueRef`). */
  scrub: Schema.Number
})
export type SliderStateModel = typeof SliderStateModel.Type

export const SliderStateMessage = UiSchema.TaggedEnum({
  PressedTrack: { x: Schema.Number, along: Schema.Number, thumb: Schema.Number, touch: Schema.optional(Schema.Boolean) },
  MovedPointer: { x: Schema.Number },
  ReleasedPointer: { onTrack: Schema.optional(Schema.Boolean) },
  EndedScrub: {},
  EnteredTrack: {},
  LeftTrack: {},
  PressedKey: { key: Schema.String },
  FocusedThumb: {},
  BlurredThumb: {}
})
export type SliderStateMessage = typeof SliderStateMessage.Type

export const SliderStateEvents = UiSchema.TaggedEnum({
  /** The value the user moved to: `onChange`. */
  Changed: { value: Schema.Number },
  /** The value a move ended on: `onChangeEnd`. */
  ChangedEnd: { value: Schema.Number }
})
export type SliderStateEvents = typeof SliderStateEvents.Type

const SliderRootRef = Html.ref("Slider.root", "div")
const SliderThumbRef = Html.ref("Slider.thumb", "div")

const toMessage = (sample: SliderPointer): SliderStateMessage =>
  SliderPointer.match(sample, {
    PressedTrack: ({ _tag: _, ...press }) => SliderStateMessage.PressedTrack(press),
    MovedPointer: ({ x }) => SliderStateMessage.MovedPointer({ x }),
    ReleasedPointer: ({ onTrack }) => SliderStateMessage.ReleasedPointer(onTrack === undefined ? {} : { onTrack }),
    EndedScrub: () => SliderStateMessage.EndedScrub(),
    EnteredTrack: () => SliderStateMessage.EnteredTrack(),
    LeftTrack: () => SliderStateMessage.LeftTrack()
  })

/** The hover, focus and drag state of a `Slider`, headless. Use `Slider`, which draws Mantine's markup. */
export const SliderState = Html.component({
  name: "Slider",
  props: SliderStateProps,
  model: SliderStateModel,
  message: SliderStateMessage,
  events: SliderStateEvents,
  reads: Direction,
  restore: false
}).make({
  init: ({ props }) => ({ hovered: false, focused: false, dragging: false, scrub: props.value }),
  update: ($, message) => {
    const p = $.props
    const marks = p.marks.map((mark) => mark.value)
    const restricted = p.restrictToMarks && marks.length > 0
    const rtl = $.reads.provider?.direction === "rtl"
    const handleChange = (step: typeof $ | ReturnType<typeof $.evolve>, x: number) => {
      if (p.disabled) return step
      const next = getChangeValue({ value: x, min: p.domain[0], max: p.domain[1], step: p.step, precision: p.precision })
      const clamped = clamp(next, p.min, p.max)
      return step.evolve({ scrub: clamped })
        .emit(SliderStateEvents.Changed({ value: restricted ? findClosestNumber(clamped, marks) : clamped }))
    }
    return SliderStateMessage.match(message, {
      // As `useMove`, a press only starts the drag: the value comes with the
      // frame the press schedules (`MovedPointer`), so it's reported once.
      // The root's `onMouseDownCapture` focuses it; a touch doesn't.
      PressedTrack: ({ touch }) =>
        touch ? $.evolve({ dragging: true }) : $.evolve({ dragging: true }).run(HtmlCommand.focus(SliderRootRef, silent)),
      // As `useMove`'s frame, a move scheduled before the release still lands.
      MovedPointer: ({ x }) => handleChange($, x),
      ReleasedPointer: () => $.evolve({ dragging: false }),
      EndedScrub: () =>
        p.disabled ? $.model : $.emit(
          SliderStateEvents.ChangedEnd({
            value: restricted ? findClosestNumber($.model.scrub, marks) : $.model.scrub
          })
        ),
      EnteredTrack: () => $.evolve({ hovered: true }),
      LeftTrack: () => $.evolve({ hovered: false }),
      FocusedThumb: () => $.evolve({ focused: true }),
      BlurredThumb: () => $.evolve({ focused: false }),
      PressedKey: ({ key }) => {
        if (p.disabled || !STEP_KEYS.has(key)) return $.model
        const minValue = Math.max(p.min, p.domain[0])
        const maxValue = Math.min(p.max, p.domain[1])
        const value = p.value
        const forward = key === "ArrowUp" || (key === "ArrowRight" && !rtl) || (key === "ArrowLeft" && rtl)
        const next = key === "Home"
          ? (p.restrictToMarks ? getFirstMarkValue(marks) : minValue)
          : key === "End"
          ? (p.restrictToMarks ? getLastMarkValue(marks) : maxValue)
          : p.restrictToMarks
          ? (forward ? getNextMarkValue(value, marks) : getPreviousMarkValue(value, marks))
          : getFloatingValue(clamp(forward ? value + p.step : value - p.step, minValue, maxValue), p.precision)
        return $.run(HtmlCommand.focus(SliderThumbRef, silent))
          .emit(SliderStateEvents.Changed({ value: next }))
          .emit(SliderStateEvents.ChangedEnd({ value: next }))
      }
    })
  },
  parts: (p, model) => ({
    dragging: model.dragging,
    focused: model.focused,
    hovered: model.hovered,
    rtl: p.reads.provider?.direction === "rtl",
    root: p.part("div", (b) =>
      b.ref(SliderRootRef).on(
        "keydown",
        ({ key }) => !p.props.disabled && STEP_KEYS.has(key) ? SliderStateMessage.PressedKey({ key }) : undefined,
        { preventDefault: true }
      )),
    trackContainer: p.part("div", (b) =>
      b.onMount(
        TrackSliderPointer({
          vertical: p.props.vertical,
          rtl: p.reads.provider?.direction === "rtl",
          hover: p.props.showLabelOnHover
        }).pipe(Mount.map(toMessage))
      )),
    thumb: p.part("div", (b) =>
      b.ref(SliderThumbRef)
        .on("focus", SliderStateMessage.FocusedThumb())
        .on("blur", SliderStateMessage.BlurredThumb()))
  })
})

// ---------------------------------------------------------------------------
// RangeSliderState
// ---------------------------------------------------------------------------

export const RangeSliderStateProps = Schema.Struct({
  value: Schema.Tuple([Schema.Number, Schema.Number]),
  min: Schema.Number,
  max: Schema.Number,
  domain: Schema.Tuple([Schema.Number, Schema.Number]),
  step: Schema.Number,
  precision: Schema.Number,
  minRange: Schema.Number,
  maxRange: Schema.Number,
  pushOnOverlap: Schema.Boolean,
  marks: Schema.Array(SliderMark),
  restrictToMarks: Schema.Boolean,
  disabled: Schema.Boolean,
  vertical: Schema.Boolean,
  showLabelOnHover: Schema.Boolean
})
export type RangeSliderStateProps = typeof RangeSliderStateProps.Type

export const RangeSliderStateModel = Schema.Struct({
  hovered: Schema.Boolean,
  /** Each thumb's own focus (Mantine's Thumb state). */
  thumbFocused: Schema.Tuple([Schema.Boolean, Schema.Boolean]),
  /** The thumb the keys move (Mantine's `focused`), `-1` for none. */
  focused: Schema.Number,
  dragging: Schema.Boolean,
  /** The thumb a drag moves (Mantine's `thumbIndex`), `-1` for none. */
  thumbIndex: Schema.Number,
  /** The value as last set (Mantine's `valueRef`), while a drag lasts. */
  scrub: Schema.NullOr(Schema.Tuple([Schema.Number, Schema.Number]))
})
export type RangeSliderStateModel = typeof RangeSliderStateModel.Type

export const RangeSliderStateMessage = UiSchema.TaggedEnum({
  PressedTrack: { x: Schema.Number, along: Schema.Number, thumb: Schema.Number, touch: Schema.optional(Schema.Boolean) },
  MovedPointer: { x: Schema.Number },
  ReleasedPointer: { onTrack: Schema.optional(Schema.Boolean) },
  EndedScrub: {},
  EnteredTrack: {},
  LeftTrack: {},
  PressedKey: { key: Schema.String },
  PressedRootKey: {},
  FocusedThumb: { index: Schema.Number },
  BlurredThumb: { index: Schema.Number }
})
export type RangeSliderStateMessage = typeof RangeSliderStateMessage.Type

export const RangeSliderStateEvents = UiSchema.TaggedEnum({
  Changed: { value: Schema.Tuple([Schema.Number, Schema.Number]) },
  ChangedEnd: { value: Schema.Tuple([Schema.Number, Schema.Number]) }
})
export type RangeSliderStateEvents = typeof RangeSliderStateEvents.Type

const RangeRootRef = Html.ref("RangeSlider.root", "div")
const RangeThumbRef = Html.ref("RangeSlider.thumb", "div")

export interface RangeRules {
  readonly min: number
  readonly max: number
  readonly minRange: number
  readonly maxRange: number
  readonly pushOnOverlap: boolean
  readonly precision: number
  readonly marks: ReadonlyArray<number>
  readonly restrictToMarks: boolean
}

/** Mantine's `setRangedValue`: the range after moving thumb `index` to `val`. `min`/`max` are the domain-clamped bounds. */
export const moveRangeThumb = (
  current: RangeSliderValue,
  val: number,
  index: 0 | 1,
  o: RangeRules
): RangeSliderValue => {
  const clone: [number, number] = [current[0], current[1]]
  const { min: minValue, max: maxValue, minRange, maxRange, pushOnOverlap, marks } = o
  if (o.restrictToMarks) {
    const closest = findClosestNumber(val, marks)
    const previous = clone[index]
    clone[index] = closest
    const other = index === 0 ? 1 : 0
    const last = getLastMarkValue(marks)
    const first = getFirstMarkValue(marks)
    if (closest === last && clone[other] === last) clone[index] = previous
    else if (closest === first && clone[other] === first) clone[index] = previous
    else if (closest === clone[other]) {
      clone[other] = previous > clone[other] ? getPreviousMarkValue(closest, marks) : getNextMarkValue(closest, marks)
    }
  } else {
    const clamped = clamp(val, minValue, maxValue)
    clone[index] = clamped
    if (index === 0) {
      if (clamped > clone[1] - (minRange - 1e-9)) {
        if (pushOnOverlap) clone[1] = Math.min(clamped + minRange, maxValue)
        else clone[index] = current[index]
      }
      if (clamped > (maxValue - (minRange - 1e-9) || minValue)) clone[index] = current[index]
      if (clone[1] - clamped > maxRange) {
        if (pushOnOverlap) clone[1] = clamped + maxRange
        else clone[index] = current[index]
      }
    } else {
      if (clamped < clone[0] + minRange) {
        if (pushOnOverlap) clone[0] = Math.max(clamped - minRange, minValue)
        else clone[index] = current[index]
      }
      if (clamped < clone[0] + minRange) clone[index] = current[index]
      if (clamped - clone[0] > maxRange) {
        if (pushOnOverlap) clone[0] = clamped - maxRange
        else clone[index] = current[index]
      }
    }
  }
  clone[0] = getFloatingValue(clone[0], o.precision)
  clone[1] = getFloatingValue(clone[1], o.precision)
  return clone[0] > clone[1] ? [clone[1], clone[0]] : clone
}

const toRangeMessage = (sample: SliderPointer): RangeSliderStateMessage =>
  SliderPointer.match(sample, {
    PressedTrack: ({ _tag: _, ...press }) => RangeSliderStateMessage.PressedTrack(press),
    MovedPointer: ({ x }) => RangeSliderStateMessage.MovedPointer({ x }),
    ReleasedPointer: ({ onTrack }) => RangeSliderStateMessage.ReleasedPointer(onTrack === undefined ? {} : { onTrack }),
    EndedScrub: () => RangeSliderStateMessage.EndedScrub(),
    EnteredTrack: () => RangeSliderStateMessage.EnteredTrack(),
    LeftTrack: () => RangeSliderStateMessage.LeftTrack()
  })

/** The hover, focus and drag state of a `RangeSlider`, headless. Use `RangeSlider`, which draws Mantine's markup. */
export const RangeSliderState = Html.component({
  name: "RangeSlider",
  props: RangeSliderStateProps,
  model: RangeSliderStateModel,
  message: RangeSliderStateMessage,
  events: RangeSliderStateEvents,
  reads: Direction,
  restore: false
}).make({
  init: () => ({
    hovered: false,
    thumbFocused: [false, false] as const,
    focused: -1,
    dragging: false,
    thumbIndex: -1,
    scrub: null
  }),
  update: ($, message) => {
    const p = $.props
    const rtl = $.reads.provider?.direction === "rtl"
    const marks = p.marks.map((mark) => mark.value)
    const rules: RangeRules = {
      min: Math.max(p.min, p.domain[0]),
      max: Math.min(p.max, p.domain[1]),
      minRange: p.minRange,
      maxRange: p.maxRange,
      pushOnOverlap: p.pushOnOverlap,
      precision: p.precision,
      marks,
      restrictToMarks: p.restrictToMarks
    }
    const base = $.model.scrub ?? p.value
    const handleChange = (step: typeof $ | ReturnType<typeof $.evolve>, x: number, index: number) => {
      if (p.disabled || (index !== 0 && index !== 1)) return step
      const next = moveRangeThumb(
        base,
        getChangeValue({ value: x, min: p.domain[0], max: p.domain[1], step: p.step, precision: p.precision }),
        index,
        rules
      )
      return step.evolve({ scrub: next }).emit(RangeSliderStateEvents.Changed({ value: next }))
    }
    return RangeSliderStateMessage.match(message, {
      PressedTrack: ({ along, thumb, touch }) => {
        // Mantine's track `mousedown` capture: the nearest thumb by value; a press on a thumb takes that one.
        const changeValue = getChangeValue({ value: along, min: p.min, max: p.max, step: p.step })
        const nearest = Math.abs(p.value[0] - changeValue) > Math.abs(p.value[1] - changeValue) ? 1 : 0
        const thumbIndex = thumb >= 0 ? thumb : p.vertical || !rtl ? nearest : nearest === 1 ? 0 : 1
        // The value comes with the frame the press schedules (`MovedPointer`), as `useMove`'s.
        const pressed = $.evolve({ dragging: true, thumbIndex })
        // The root's `onMouseDownCapture` focuses it; a touch doesn't.
        return touch ? pressed : pressed.run(HtmlCommand.focus(RangeRootRef, silent))
      },
      // As `useMove`'s frame, a move scheduled before the release still lands,
      // unless the release on the track forgot the thumb (Mantine's `onMouseUpCapture`).
      MovedPointer: ({ x }) => handleChange($, x, $.model.thumbIndex),
      ReleasedPointer: ({ onTrack }) => $.evolve(onTrack ? { dragging: false, thumbIndex: -1 } : { dragging: false }),
      EndedScrub: () => {
        const ended = $.evolve({ scrub: null })
        return p.disabled ? ended : ended.emit(RangeSliderStateEvents.ChangedEnd({ value: base }))
      },
      EnteredTrack: () => $.evolve({ hovered: true }),
      LeftTrack: () => $.evolve({ hovered: false }),
      FocusedThumb: ({ index }) =>
        $.evolve({ focused: index, thumbFocused: (f) => index === 0 ? [true, f[1]] as const : [f[0], true] as const }),
      BlurredThumb: ({ index }) =>
        $.evolve({ focused: -1, thumbFocused: (f) => index === 0 ? [false, f[1]] as const : [f[0], false] as const }),
      // Mantine's root `keydown` capture: a key while no thumb has focus focuses the first.
      PressedRootKey: () =>
        $.model.thumbFocused[0] || $.model.thumbFocused[1] ? $.model : $.run(HtmlCommand.focus(RangeThumbRef.at(0), silent)),
      PressedKey: ({ key }) => {
        if (p.disabled || !ARROW_KEYS.has(key)) return $.model
        const index = $.model.focused === 1 ? 1 : 0
        const value = p.value[index]
        const forward = key === "ArrowUp" || (key === "ArrowRight" && !rtl) || (key === "ArrowLeft" && rtl)
        const next = p.restrictToMarks
          ? (forward ? getNextMarkValue(value, marks) : getPreviousMarkValue(value, marks))
          : clamp(forward ? value + p.step : value - p.step, rules.min, rules.max)
        const moved = moveRangeThumb(p.value, getFloatingValue(next, p.precision), index, rules)
        return $.evolve({ focused: index })
          .run(HtmlCommand.focus(RangeThumbRef.at(index), silent))
          .emit(RangeSliderStateEvents.Changed({ value: moved }))
          .emit(RangeSliderStateEvents.ChangedEnd({ value: moved }))
      }
    })
  },
  parts: (p, model) => ({
    dragging: model.dragging,
    thumbFocused: model.thumbFocused,
    hovered: model.hovered,
    rtl: p.reads.provider?.direction === "rtl",
    root: p.part("div", (b) => b.ref(RangeRootRef).on("keydown", RangeSliderStateMessage.PressedRootKey())),
    trackContainer: p.part("div", (b) =>
      b.on(
        "keydown",
        ({ key }) => !p.props.disabled && ARROW_KEYS.has(key) ? RangeSliderStateMessage.PressedKey({ key }) : undefined,
        { preventDefault: true }
      ).onMount(
        TrackSliderPointer({
          vertical: p.props.vertical,
          rtl: p.reads.provider?.direction === "rtl",
          hover: p.props.showLabelOnHover
        }).pipe(Mount.map(toRangeMessage))
      )),
    thumb: p.part("div", (b, index: 0 | 1) =>
      b.ref(RangeThumbRef.at(index))
        .on("focus", RangeSliderStateMessage.FocusedThumb({ index }))
        .on("blur", RangeSliderStateMessage.BlurredThumb({ index })))
  })
})

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

const present = (node: unknown) => node !== undefined && node !== null && node !== false && node !== ""

const drawTrack = <Msg>(h: Html.H<Msg>, getStyles: GetStyles<SliderSelector>, container: Html.Element<Msg, never, any, any, any>, o: {
  readonly filled: number
  readonly offset: number
  readonly marksOffset: number | undefined
  readonly startPointValue: number | undefined
  readonly disabled: boolean | undefined
  readonly inverted: boolean | undefined
  readonly marks: ReadonlyArray<SliderMark<Msg>>
  readonly min: number
  readonly max: number
  readonly value: number
  readonly thumbs: ReadonlyArray<View.Input<Msg>>
}) => {
  const marks = h.div.children(
    ...o.marks.map((mark) =>
      !mark.hidden &&
      styled(h.div, getStyles, "markWrapper", {
        style: { "--mark-offset": `${getPosition({ value: mark.value, min: o.min, max: o.max })}%` }
      }).children(
        styled(h.div, getStyles, "mark", {
          mod: {
            filled: isMarkFilled({
              mark: mark.value,
              value: o.value,
              offset: o.marksOffset,
              inverted: o.inverted,
              startPointValue: o.startPointValue
            }),
            disabled: o.disabled
          }
        }),
        present(mark.label) && styled(h.div, getStyles, "markLabel").children(mark.label)
      )
    )
  )
  return styled(container, getStyles, "trackContainer", { mod: { disabled: o.disabled } }).children(
    styled(h.div, getStyles, "track", { mod: { inverted: o.inverted, disabled: o.disabled } }).children(
      styled(h.div, getStyles, "bar", {
        mod: { inverted: o.inverted, disabled: o.disabled },
        style: {
          "--slider-bar-width": `calc(${o.filled}% + 2 * var(--slider-size))`,
          "--slider-bar-offset": `calc(${o.offset}% - var(--slider-size))`
        }
      }),
      ...o.thumbs,
      marks
    )
  )
}

/** Mantine's `Thumb`, its label through `Transition`. */
const drawThumb = <Msg>(h: Html.H<Msg>, getStyles: GetStyles<SliderSelector>, thumb: Html.Element<Msg, never, any, any, any>, o: {
  readonly key: string
  readonly min: number
  readonly max: number
  readonly value: number
  readonly position: number
  readonly thumbLabel: string | undefined
  readonly thumbValueText: string | ((value: number) => string) | undefined
  readonly disabled: boolean | undefined
  readonly dragging: boolean
  readonly orientation: string
  readonly size?: string | number | undefined
  readonly label: View.Input<Msg> | null | undefined
  readonly labelVisible: boolean
  readonly labelTransitionProps: SliderLabelTransition | undefined
  readonly attrs: Readonly<Record<string, string | undefined>> | undefined
  readonly children: View.Input<Msg> | undefined
}) =>
  applyBox(thumb, getStyles("thumb", { focusable: true, style: { "--slider-thumb-offset": `${o.position}%` } }), {
    size: o.size,
    mod: { dragging: o.dragging, disabled: o.disabled },
    attrs: {
      tabindex: o.disabled ? "-1" : "0",
      role: "slider",
      "aria-label": o.thumbLabel,
      "aria-valuemax": String(o.max),
      "aria-valuemin": String(o.min),
      "aria-valuenow": String(o.value),
      "aria-valuetext": typeof o.thumbValueText === "function" ? o.thumbValueText(o.value) : o.thumbValueText,
      "aria-disabled": o.disabled === undefined ? undefined : String(o.disabled),
      "aria-orientation": o.orientation,
      ...o.attrs
    }
  }).children(
    o.children,
    Transition(h, {
      key: o.key,
      props: {
        mounted: o.label !== null && o.label !== undefined && o.labelVisible,
        transition: o.labelTransitionProps?.transition ?? "fade",
        duration: o.labelTransitionProps?.duration ?? 0,
        ...(o.labelTransitionProps?.exitDuration === undefined ? {} : { exitDuration: o.labelTransitionProps.exitDuration }),
        ...(o.labelTransitionProps?.timingFunction === undefined
          ? {}
          : { timingFunction: o.labelTransitionProps.timingFunction }),
        ...(o.labelTransitionProps?.keepMounted === undefined ? {} : { keepMounted: o.labelTransitionProps.keepMounted }),
        ...(o.labelTransitionProps?.enterDelay === undefined ? {} : { enterDelay: o.labelTransitionProps.enterDelay }),
        ...(o.labelTransitionProps?.exitDelay === undefined ? {} : { exitDelay: o.labelTransitionProps.exitDelay })
      },
      view: (transition) =>
        transition.shouldRender
          ? styled(h.div, getStyles, "label", { style: transition.styles as Record<string, string> }).children(
            o.label as View.Input<Msg>
          )
          : h.text("")
    })
  )

const rootStyles = <Msg>(
  getStyles: GetStyles<SliderSelector>,
  props: SliderBaseOptions<Msg> & { readonly theme: MantineTheme }
) => ({
  styles: getStyles("root"),
  options: {
    variant: props.variant,
    size: props.size as string | number | undefined,
    mod: [{ orientation: props.orientation }, props.mod],
    box: props,
    theme: props.theme,
    attrs: { tabindex: "-1" }
  }
})

// A number label (Mantine's default `(v) => v`) renders as its text.
const labelOf = <Msg>(label: unknown, value: number): View.Input<Msg> | null | undefined => {
  const out = typeof label === "function" ? label(value) : label
  return (typeof out === "number" ? String(out) : out) as View.Input<Msg> | null | undefined
}

const markData = (marks: ReadonlyArray<{ readonly value: number }>) => marks.map((mark) => ({ value: mark.value }))

// ---------------------------------------------------------------------------
// Slider
// ---------------------------------------------------------------------------

const sliderDefaults = {
  radius: "xl",
  min: 0,
  max: 100,
  step: 1,
  thumbLabel: "",
  showLabelOnHover: true,
  size: "md"
} as const

export const Slider = <Msg>(h: Html.H<Msg>, options: SliderOptions<Msg> = {}) => {
  const props = useProps("Slider", sliderDefaults as Partial<SliderOptions<Msg>>, options)
  const min = props.min ?? 0
  const max = props.max ?? 100
  const step = props.step ?? 1
  const marks = props.marks ?? []
  const scale = props.scale ?? ((v: number) => v)
  const getStyles = createStyles<SliderSelector, typeof props>({
    name: "Slider",
    classes: SliderClasses,
    props,
    varsResolver: sliderVars
  })
  const value = clamp(typeof props.value === "number" ? props.value : 0, min, max)
  const domain = props.domain ?? [min, max]
  const [domainMin, domainMax] = domain
  const position = getPosition({ value, min: domainMin, max: domainMax })
  const scaled = scale(value)
  const precision = props.precision ?? getPrecision(step)
  const label = labelOf<Msg>(props.label === undefined ? (v: number) => v : props.label, scaled)
  const hasStartPoint = typeof props.startPointValue === "number" && !props.inverted
  const startPosition = hasStartPoint
    ? getPosition({ value: props.startPointValue!, min: domainMin, max: domainMax })
    : 0
  const { onChange, onChangeEnd } = props
  const root = rootStyles(getStyles, props)

  return SliderState(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      value,
      min,
      max,
      domain: [domainMin, domainMax],
      step,
      precision,
      marks: markData(marks),
      restrictToMarks: props.restrictToMarks === true,
      disabled: props.disabled === true,
      vertical: props.orientation === "vertical",
      showLabelOnHover: props.showLabelOnHover !== false
    },
    onEmit: {
      Changed: ({ value }) => onChange?.(value),
      ChangedEnd: ({ value }) => onChangeEnd?.(value)
    },
    view: (slider) =>
      applyBox(slider.root(h.div), root.styles, root.options).children(
        drawTrack(h, getStyles, slider.trackContainer(h.div), {
          filled: hasStartPoint ? Math.abs(position - startPosition) : position,
          offset: hasStartPoint ? Math.min(position, startPosition) : 0,
          marksOffset: undefined,
          startPointValue: hasStartPoint ? props.startPointValue : undefined,
          disabled: props.disabled,
          inverted: props.inverted,
          marks,
          min: domainMin,
          max: domainMax,
          value: scaled,
          thumbs: [
            drawThumb(h, getStyles, slider.thumb(h.div), {
              key: `${props.key ?? ""}:label`,
              min: domainMin,
              max: domainMax,
              value: scaled,
              position,
              thumbLabel: props.thumbLabel,
              thumbValueText: props.thumbValueText,
              disabled: props.disabled,
              dragging: slider.dragging,
              orientation: props.orientation ?? "horizontal",
              label,
              labelVisible: props.labelAlwaysOn === true || slider.dragging || slider.focused ||
                (props.showLabelOnHover !== false && slider.hovered),
              labelTransitionProps: props.labelTransitionProps,
              attrs: props.thumbProps,
              children: props.thumbChildren
            })
          ]
        }),
        h.input.attrs({ type: "hidden", name: props.name, value: String(scaled), ...props.hiddenInputProps })
      )
  })
}

// ---------------------------------------------------------------------------
// RangeSlider
// ---------------------------------------------------------------------------

const rangeDefaults = {
  min: 0,
  max: 100,
  minRange: 10,
  step: 1,
  labelAlwaysOn: false,
  showLabelOnHover: true,
  disabled: false,
  pushOnOverlap: true,
  size: "md",
  maxRange: Infinity
} as const

export const RangeSlider = <Msg>(h: Html.H<Msg>, options: RangeSliderOptions<Msg> = {}) => {
  const props = useProps("RangeSlider", rangeDefaults as Partial<RangeSliderOptions<Msg>>, options)
  const min = props.min ?? 0
  const max = props.max ?? 100
  const step = props.step ?? 1
  const marks = props.marks ?? []
  const scale = props.scale ?? ((v: number) => v)
  const getStyles = createStyles<SliderSelector, typeof props>({
    name: "RangeSlider",
    classes: SliderClasses,
    props,
    varsResolver: sliderVars
  })
  const value: RangeSliderValue = props.value ?? [min, max]
  const [domainMin, domainMax] = props.domain ?? [min, max]
  const positions = [
    getPosition({ value: value[0], min: domainMin, max: domainMax }),
    getPosition({ value: value[1], min: domainMin, max: domainMax })
  ] as const
  const precision = props.precision ?? getPrecision(step)
  const { onChange, onChangeEnd } = props
  const thumbChildren = props.thumbChildren
  const childrenOf = (index: 0 | 1): View.Input<Msg> | undefined =>
    Array.isArray(thumbChildren) ? (thumbChildren as ReadonlyArray<View.Input<Msg>>)[index] : thumbChildren as View.Input<Msg>
  const label = props.label === undefined ? (v: number) => v : props.label
  const root = rootStyles(getStyles, props)

  return RangeSliderState(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      value: [value[0], value[1]],
      min,
      max,
      domain: [domainMin, domainMax],
      step,
      precision,
      minRange: props.minRange ?? 10,
      maxRange: props.maxRange ?? Infinity,
      pushOnOverlap: props.pushOnOverlap !== false,
      marks: markData(marks),
      restrictToMarks: props.restrictToMarks === true,
      disabled: props.disabled === true,
      vertical: props.orientation === "vertical",
      showLabelOnHover: props.showLabelOnHover !== false
    },
    onEmit: {
      Changed: ({ value }) => onChange?.(value),
      ChangedEnd: ({ value }) => onChangeEnd?.(value)
    },
    view: (range) => {
      const thumb = (index: 0 | 1) =>
        drawThumb(h, getStyles, range.thumb(h.div, index), {
          key: `${props.key ?? ""}:label:${index}`,
          min,
          max,
          value: scale(value[index]),
          position: positions[index],
          thumbLabel: index === 0 ? props.thumbFromLabel : props.thumbToLabel,
          thumbValueText: props.thumbValueText,
          disabled: props.disabled,
          dragging: range.dragging,
          orientation: props.orientation ?? "horizontal",
          size: props.size as string | number | undefined,
          label: labelOf<Msg>(label, getFloatingValue(scale(value[index]), precision)),
          labelVisible: props.labelAlwaysOn === true || range.dragging || range.thumbFocused[index] ||
            (props.showLabelOnHover !== false && range.hovered),
          labelTransitionProps: props.labelTransitionProps,
          attrs: props.thumbProps?.(index),
          children: childrenOf(index)
        })
      return applyBox(range.root(h.div), root.styles, root.options).children(
        drawTrack(h, getStyles, range.trackContainer(h.div), {
          filled: positions[1] - positions[0],
          offset: positions[0],
          marksOffset: value[0],
          startPointValue: undefined,
          disabled: props.disabled,
          inverted: props.inverted,
          marks,
          min: domainMin,
          max: domainMax,
          value: value[1],
          thumbs: [thumb(0), thumb(1)]
        }),
        h.input.attrs({ type: "hidden", name: `${props.name}_from`, value: String(value[0]), ...props.hiddenInputProps }),
        h.input.attrs({ type: "hidden", name: `${props.name}_to`, value: String(value[1]), ...props.hiddenInputProps })
      )
    }
  })
}
