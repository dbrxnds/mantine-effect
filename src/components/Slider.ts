/**
 * Slider — Mantine `Slider` and `RangeSlider` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Slider`. Same DOM
 * (`root > trackContainer > track > bar + thumb(s) + marks` and the hidden
 * input(s)), classes, data attributes, ARIA (`role="slider"` on the thumb
 * with `aria-valuemin/max/now`) and CSS variables, so Mantine's CSS styles it
 * unchanged.
 *
 * Here: view functions. The value is controlled: `value` comes in as an
 * option, `onChange` maps each value the user moves to onto the caller's
 * message and `onChangeEnd` the value once the move is done.
 *
 *   Slider(h, { value: model.volume, onChange: (volume) => Msg.MovedVolume({ volume }) })
 *   RangeSlider(h, { value: model.range, onChange: (range) => Msg.MovedRange({ range }) })
 *
 * Why not `@effect/ui-kit`'s `Slider`: it draws a visually hidden
 * `<input type="range">` inside each thumb, which takes focus, the keys and
 * the ARIA, and puts `role="group"` and `data-orientation` on the root, so
 * Mantine's markup (a focusable `role="slider"` thumb) can't be kept, and
 * its range rules (no `minRange`, `maxRange`, `pushOnOverlap`) differ from
 * Mantine's. It is also a headless component, so it needs a key per
 * instance. Mantine's own behaviour is small: the keys are handled by plain
 * `keydown` handlers with Mantine's step rules, and the pointer by
 * `TrackSliderPointer`, a stream mount on the track container that follows
 * a press (pointer capture, as Mantine's `useMove`) and reports the thumb
 * and the fraction of the track under the pointer; the view turns it into a
 * value with Mantine's `getChangeValue`. A `Scene` of a caller acknowledges
 * the mount with `expectMount(TrackSliderPointer({ disabled: false }))` and
 * drives it with `mounted(TrackSliderPointer, { index, fraction, end })`.
 *
 * Declared divergences:
 * - The value label shows only with `labelAlwaysOn` (Mantine also shows it
 *   while the thumb is hovered, focused or dragged: React state a view
 *   function doesn't hold), and without Mantine's label transition.
 * - `data-dragging` is written on the thumbs by the pointer mount while a
 *   drag lasts, not by the view.
 * - `onChangeEnd` after a key is sent on the key's `keyup` (Mantine calls it
 *   in the same `keydown` as `onChange`; a handler sends one message).
 * - Keys follow left-to-right order (Mantine swaps Left/Right under an RTL
 *   `DirectionProvider`); the pointer reads the track's CSS `direction`.
 * - On RangeSlider the keys act on the thumb that has focus; Mantine's
 *   fallback to the first thumb when the root has focus isn't ported.
 * - `thumbProps`, `hiddenInputProps` and `labelTransitionProps` aren't ported.
 */
import type { View } from "@effect/ui"
import { Component, Mount } from "@effect/ui"
import type { Html } from "@effect/ui/html"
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
}

/** What both sliders share. */
interface SliderBaseOptions<Msg> extends BoxProps, StylesApiProps<SliderSelector>, ThemeProps {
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
  /** Shows the label. Mantine also shows it on hover, focus and drag (see divergences). */
  readonly labelAlwaysOn?: boolean | undefined
  /** Accepted for API parity: the label shows only with `labelAlwaysOn`. */
  readonly showLabelOnHover?: boolean | undefined
  readonly thumbSize?: number | string | undefined
  readonly disabled?: boolean | undefined
  readonly inverted?: boolean | undefined
  /** Moves only between marks. */
  readonly restrictToMarks?: boolean | undefined
  /** Maps the value to what the thumb, the label and the hidden input show. */
  readonly scale?: ((value: number) => number) | undefined
}

export interface SliderOptions<Msg> extends SliderBaseOptions<Msg> {
  readonly value?: number | undefined
  readonly onChange?: ((value: number) => Msg | undefined) | undefined
  readonly onChangeEnd?: ((value: number) => Msg | undefined) | undefined
  /** The thumb's `aria-label`. */
  readonly thumbLabel?: string | undefined
  /** Content inside the thumb. */
  readonly thumbChildren?: View.Input<Msg> | undefined
}

export type RangeSliderValue = readonly [number, number]

export interface RangeSliderOptions<Msg> extends SliderBaseOptions<Msg> {
  readonly value?: RangeSliderValue | undefined
  readonly onChange?: ((value: RangeSliderValue) => Msg | undefined) | undefined
  readonly onChangeEnd?: ((value: RangeSliderValue) => Msg | undefined) | undefined
  /** The smallest distance between the thumbs. Default 10. */
  readonly minRange?: number | undefined
  readonly maxRange?: number | undefined
  /** Pushes the other thumb instead of stopping at it. Default `true`. */
  readonly pushOnOverlap?: boolean | undefined
  readonly thumbFromLabel?: string | undefined
  readonly thumbToLabel?: string | undefined
  /** Content inside both thumbs, or one per thumb. */
  readonly thumbChildren?: View.Input<Msg> | readonly [View.Input<Msg>, View.Input<Msg>] | undefined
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

const getFloatingValue = (value: number, precision: number) => parseFloat(value.toFixed(precision))

/** Mantine's `getChangeValue`: the value at `fraction` (0…1) of the track. */
export const getChangeValue = (
  { fraction, min, max, step, precision }: {
    fraction: number
    min: number
    max: number
    step: number
    precision: number | undefined
  }
) => {
  const dx = fraction * (max - min)
  const next = (dx !== 0 ? Math.round(dx / step) * step : 0) + min
  const withinStep = Math.max(next, min)
  return precision !== undefined ? Number(withinStep.toFixed(precision)) : withinStep
}

const findClosestNumber = (value: number, numbers: ReadonlyArray<number>) =>
  numbers.reduce((prev, curr) => Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev)

const sortedMarks = (marks: ReadonlyArray<{ readonly value: number }>) =>
  [...marks].map((mark) => mark.value).sort((a, b) => a - b)
const nextMark = (value: number, marks: ReadonlyArray<{ readonly value: number }>) =>
  sortedMarks(marks).find((mark) => mark > value) ?? value
const previousMark = (value: number, marks: ReadonlyArray<{ readonly value: number }>) =>
  sortedMarks(marks).reverse().find((mark) => mark < value) ?? value
const firstMark = (marks: ReadonlyArray<{ readonly value: number }>) => sortedMarks(marks)[0] ?? 0
const lastMark = (marks: ReadonlyArray<{ readonly value: number }>) => sortedMarks(marks).at(-1) ?? 100

const isMarkFilled = (
  { mark, offset, value, inverted }: { mark: number; offset: number | undefined; value: number; inverted: boolean }
) =>
  inverted
    ? typeof offset === "number" ? mark <= offset || mark >= value : mark >= value
    : typeof offset === "number"
    ? mark >= offset && mark <= value
    : mark <= value

type StepKey = "ArrowUp" | "ArrowRight" | "ArrowDown" | "ArrowLeft" | "Home" | "End"
const stepKeys: ReadonlySet<string> = new Set(["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft", "Home", "End"])

/** The value a key moves to, by Mantine's rules, or `undefined` for a key it ignores. */
const keyValue = (
  key: string,
  value: number,
  o: {
    readonly min: number
    readonly max: number
    readonly step: number
    readonly precision: number
    readonly marks: ReadonlyArray<{ readonly value: number }>
    readonly restrictToMarks: boolean
    readonly withHomeEnd: boolean
  }
): number | undefined => {
  if (!stepKeys.has(key)) return undefined
  const k = key as StepKey
  const restricted = o.restrictToMarks && o.marks.length > 0
  switch (k) {
    case "ArrowUp":
    case "ArrowRight":
      return restricted ? nextMark(value, o.marks) : getFloatingValue(clamp(value + o.step, o.min, o.max), o.precision)
    case "ArrowDown":
    case "ArrowLeft":
      return restricted
        ? previousMark(value, o.marks)
        : getFloatingValue(clamp(value - o.step, o.min, o.max), o.precision)
    case "Home":
      return !o.withHomeEnd ? undefined : restricted ? firstMark(o.marks) : o.min
    case "End":
      return !o.withHomeEnd ? undefined : restricted ? lastMark(o.marks) : o.max
  }
}

// ---------------------------------------------------------------------------
// Pointer
// ---------------------------------------------------------------------------

/** One reading of a pointer drag: the thumb it moves, where it is on the track (0…1), and whether it ended. */
export const SliderPointerSample = Schema.Struct({
  index: Schema.Number,
  fraction: Schema.Number,
  end: Schema.Boolean
})
export type SliderPointerSample = typeof SliderPointerSample.Type

/**
 * Follows a press on the track container, as Mantine's `useMove`: the press
 * picks the thumb under it or else the nearest one, and each move and the
 * release report the fraction of the track under the pointer.
 */
export const TrackSliderPointer = Mount.makeStream(
  "TrackSliderPointer",
  { args: { disabled: Schema.Boolean } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<SliderPointerSample>((queue) =>
      Effect.gen(function*() {
        let disabled = args.disabled
        let stop: (() => void) | null = null
        let index = 0
        let fraction = 0
        const thumbs = () => Array.from(node.querySelectorAll<HTMLElement>("[role=\"slider\"]"))
        const fractionAt = (event: PointerEvent) => {
          const rect = node.getBoundingClientRect()
          const x = rect.width <= 0 ? 0 : clamp((event.clientX - rect.left) / rect.width, 0, 1)
          return getComputedStyle(node).direction === "rtl" ? 1 - x : x
        }
        const setDragging = (on: boolean) => {
          for (const thumb of thumbs()) {
            if (on) thumb.setAttribute("data-dragging", "true")
            else thumb.removeAttribute("data-dragging")
          }
        }
        const release = () => {
          if (stop === null) return
          stop()
          stop = null
          setDragging(false)
          Queue.offerUnsafe(queue, { index, fraction, end: true })
        }
        const onMove = (event: PointerEvent) => {
          if (event.pointerId !== pointer) return
          if (event.buttons === 0) return release()
          fraction = fractionAt(event)
          Queue.offerUnsafe(queue, { index, fraction, end: false })
        }
        const onUp = (event: Event) => {
          if (event instanceof PointerEvent && event.pointerId !== pointer) return
          release()
        }
        let pointer = -1
        const onDown = (event: PointerEvent) => {
          if (disabled || stop !== null || event.button !== 0) return
          const all = thumbs()
          const hit = all.findIndex((thumb) => thumb.contains(event.target as Node | null))
          if (hit >= 0) index = hit
          else {
            // Mantine: the nearest thumb by value, the first on a tie.
            index = 0
            let nearest = Infinity
            all.forEach((thumb, i) => {
              const box = thumb.getBoundingClientRect()
              const distance = Math.abs(event.clientX - (box.left + box.width / 2))
              if (distance < nearest) {
                nearest = distance
                index = i
              }
            })
          }
          event.preventDefault()
          all[index]?.focus({ preventScroll: true })
          pointer = event.pointerId
          try {
            node.setPointerCapture?.(pointer)
          } catch {
            // The pointer is gone already.
          }
          const document = node.ownerDocument
          const listening = new AbortController()
          const options = { signal: listening.signal }
          document.addEventListener("pointermove", onMove, options)
          document.addEventListener("pointerup", onUp, options)
          document.addEventListener("pointercancel", onUp, options)
          document.defaultView?.addEventListener("blur", onUp, options)
          stop = () => {
            listening.abort()
            if (node.hasPointerCapture?.(pointer) === true) node.releasePointerCapture(pointer)
          }
          setDragging(true)
          fraction = fractionAt(event)
          Queue.offerUnsafe(queue, { index, fraction, end: false })
        }
        yield* Effect.acquireRelease(
          Effect.sync(() => node.addEventListener("pointerdown", onDown)),
          () =>
            Effect.sync(() => {
              node.removeEventListener("pointerdown", onDown)
              stop?.()
              stop = null
            })
        )
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            disabled = next.disabled
            if (disabled) release()
          })).pipe(Effect.forkScoped)
      })
    )
)

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

const present = (node: unknown) => node !== undefined && node !== null && node !== false && node !== ""

const drawTrack = <Msg>(h: Html.H<Msg>, getStyles: GetStyles<SliderSelector>, o: {
  readonly filled: number
  readonly offset: number
  readonly marksOffset: number | undefined
  readonly disabled: boolean | undefined
  readonly inverted: boolean | undefined
  readonly marks: ReadonlyArray<SliderMark<Msg>>
  readonly min: number
  readonly max: number
  readonly value: number
  readonly thumbs: ReadonlyArray<View.Input<Msg>>
  readonly pointer: ((sample: SliderPointerSample) => Msg | undefined) | undefined
}) => {
  const marks = h.div.children(
    ...o.marks.map((mark) =>
      styled(h.div, getStyles, "markWrapper", {
        style: { "--mark-offset": `${getPosition({ value: mark.value, min: o.min, max: o.max })}%` }
      }).children(
        styled(h.div, getStyles, "mark", {
          mod: {
            filled: isMarkFilled({ mark: mark.value, value: o.value, offset: o.marksOffset, inverted: o.inverted === true }),
            disabled: o.disabled
          }
        }),
        present(mark.label) && styled(h.div, getStyles, "markLabel").children(mark.label)
      )
    )
  )
  const container = styled(h.div, getStyles, "trackContainer", { mod: { disabled: o.disabled } })
  const pointer = o.pointer
  const tracked = pointer === undefined || o.disabled === true
    ? container
    : container.onMount(
      TrackSliderPointer({ disabled: false }).pipe(
        Mount.map((sample: SliderPointerSample) => pointer(sample) ?? Component.noop)
      )
    )
  return tracked.children(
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

const drawThumb = <Msg>(h: Html.H<Msg>, getStyles: GetStyles<SliderSelector>, o: {
  readonly min: number
  readonly max: number
  readonly value: number
  readonly position: number
  readonly thumbLabel: string | undefined
  readonly disabled: boolean | undefined
  readonly label: View.Input<Msg>
  readonly labelVisible: boolean
  readonly children: View.Input<Msg> | undefined
}) =>
  applyBox(h.div, getStyles("thumb", { focusable: true, style: { "--slider-thumb-offset": `${o.position}%` } }), {
    mod: { disabled: o.disabled },
    attrs: {
      tabindex: "0",
      role: "slider",
      "aria-label": o.thumbLabel,
      "aria-valuemax": String(o.max),
      "aria-valuemin": String(o.min),
      "aria-valuenow": String(o.value)
    }
  }).children(
    o.children,
    o.labelVisible && o.label !== null && o.label !== undefined &&
      styled(h.div, getStyles, "label").children(o.label)
  )

const drawRoot = <Msg>(
  h: Html.H<Msg>,
  getStyles: GetStyles<SliderSelector>,
  props: SliderBaseOptions<Msg> & { readonly theme: MantineTheme }
) =>
  applyBox(h.div, getStyles("root"), {
    variant: undefined,
    size: props.size as string | number | undefined,
    mod: props.mod,
    box: props,
    theme: props.theme,
    attrs: { tabindex: "-1" }
  })

// A number label (Mantine's default `(v) => v`) renders as its text.
const labelOf = <Msg>(label: unknown, value: number): View.Input<Msg> => {
  const out = typeof label === "function" ? label(value) : label
  return (typeof out === "number" ? String(out) : out) as View.Input<Msg>
}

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
  const value = typeof props.value === "number" ? clamp(props.value, min, max) : clamp(0, min, max)
  const [domainMin, domainMax] = props.domain ?? [min, max]
  const position = getPosition({ value, min: domainMin, max: domainMax })
  const scaled = scale(value)
  const precision = props.precision ?? getPrecision(step)
  const label = labelOf(props.label === undefined ? (v: number) => v : props.label, scaled) as View.Input<Msg>
  const restricted = props.restrictToMarks === true && marks.length > 0
  const { onChange, onChangeEnd, disabled } = props

  const valueAt = (fraction: number) => {
    const next = clamp(getChangeValue({ fraction, min: domainMin, max: domainMax, step, precision }), min, max)
    return restricted ? findClosestNumber(next, marks.map((mark) => mark.value)) : next
  }
  const pointer = onChange === undefined && onChangeEnd === undefined
    ? undefined
    : (sample: SliderPointerSample) =>
      sample.end ? onChangeEnd?.(valueAt(sample.fraction)) : onChange?.(valueAt(sample.fraction))

  const keyOptions = { min, max, step, precision, marks, restrictToMarks: props.restrictToMarks === true, withHomeEnd: true }
  const thumb = drawThumb(h, getStyles, {
    min: domainMin,
    max: domainMax,
    value: scaled,
    position,
    thumbLabel: props.thumbLabel,
    disabled,
    label,
    labelVisible: props.labelAlwaysOn === true,
    children: props.thumbChildren
  })
  let root: Html.Element<Msg, never, Html.EventsOf<"div">, HTMLDivElement, "div"> = drawRoot(h, getStyles, props)
  if (!disabled && onChange !== undefined) {
    root = root.on("keydown", ({ key }) => {
      const next = keyValue(key, value, keyOptions)
      return next === undefined ? undefined : onChange(next)
    }, { preventDefault: true })
  }
  if (!disabled && onChangeEnd !== undefined) {
    root = root.on("keyup", ({ key }) => stepKeys.has(key) ? onChangeEnd(value) : undefined)
  }
  return root.children(
    drawTrack(h, getStyles, {
      filled: position,
      offset: 0,
      marksOffset: undefined,
      disabled,
      inverted: props.inverted,
      marks,
      min: domainMin,
      max: domainMax,
      value: scaled,
      thumbs: [thumb],
      pointer: disabled ? undefined : pointer
    }),
    h.input.attrs({ type: "hidden", name: props.name, value: String(scaled) })
  )
}

// ---------------------------------------------------------------------------
// RangeSlider
// ---------------------------------------------------------------------------

/** Mantine's `setRangedValue`: the range after moving thumb `index` to `val`. */
export const moveRangeThumb = (
  current: RangeSliderValue,
  val: number,
  index: 0 | 1,
  o: {
    readonly min: number
    readonly max: number
    readonly minRange: number
    readonly maxRange: number
    readonly pushOnOverlap: boolean
    readonly precision: number
    readonly marks: ReadonlyArray<{ readonly value: number }>
    readonly restrictToMarks: boolean
  }
): RangeSliderValue => {
  const clone: [number, number] = [current[0], current[1]]
  const { min, max, minRange, maxRange, pushOnOverlap } = o
  if (o.restrictToMarks && o.marks.length > 0) {
    const closest = findClosestNumber(val, o.marks.map((m) => m.value))
    const previous = clone[index]
    clone[index] = closest
    const other = index === 0 ? 1 : 0
    const last = lastMark(o.marks)
    const first = firstMark(o.marks)
    if (closest === last && clone[other] === last) clone[index] = previous
    else if (closest === first && clone[other] === first) clone[index] = previous
    else if (closest === clone[other]) {
      clone[other] = previous > clone[other] ? previousMark(closest, o.marks) : nextMark(closest, o.marks)
    }
  } else {
    const clamped = clamp(val, min, max)
    clone[index] = clamped
    if (index === 0) {
      if (clamped > clone[1] - (minRange - 1e-9)) {
        if (pushOnOverlap) clone[1] = Math.min(val + minRange, max)
        else clone[index] = current[index]
      }
      if (clamped > (max - (minRange - 1e-9) || min)) clone[index] = current[index]
      if (clone[1] - val > maxRange) {
        if (pushOnOverlap) clone[1] = val + maxRange
        else clone[index] = current[index]
      }
    } else {
      if (clamped < clone[0] + minRange) {
        if (pushOnOverlap) clone[0] = Math.max(val - minRange, min)
        else clone[index] = current[index]
      }
      if (clamped < clone[0] + minRange) clone[index] = current[index]
      if (clamped - clone[0] > maxRange) {
        if (pushOnOverlap) clone[0] = val - maxRange
        else clone[index] = current[index]
      }
    }
  }
  clone[0] = getFloatingValue(clone[0], o.precision)
  clone[1] = getFloatingValue(clone[1], o.precision)
  return clone[0] > clone[1] ? [clone[1], clone[0]] : clone
}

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
  const { onChange, onChangeEnd, disabled } = props
  const rules = {
    min,
    max,
    minRange: props.minRange ?? 10,
    maxRange: props.maxRange ?? Infinity,
    pushOnOverlap: props.pushOnOverlap !== false,
    precision,
    marks,
    restrictToMarks: props.restrictToMarks === true
  }
  const moved = (index: 0 | 1, val: number) => moveRangeThumb(value, val, index, rules)
  const pointer = onChange === undefined && onChangeEnd === undefined
    ? undefined
    : (sample: SliderPointerSample) => {
      const index = sample.index === 1 ? 1 : 0
      const next = moved(index, getChangeValue({ fraction: sample.fraction, min: domainMin, max: domainMax, step, precision }))
      return sample.end ? onChangeEnd?.(next) : onChange?.(next)
    }
  const keyOptions = { min, max, step, precision, marks, restrictToMarks: rules.restrictToMarks, withHomeEnd: false }
  const thumbChildren = props.thumbChildren
  const childrenOf = (index: 0 | 1): View.Input<Msg> | undefined =>
    Array.isArray(thumbChildren) ? (thumbChildren as ReadonlyArray<View.Input<Msg>>)[index] : thumbChildren as View.Input<Msg>
  const label = props.label === undefined ? (v: number) => v : props.label
  const thumb = (index: 0 | 1) => {
    let out = drawThumb(h, getStyles, {
      min,
      max,
      value: scale(value[index]),
      position: positions[index],
      thumbLabel: index === 0 ? props.thumbFromLabel : props.thumbToLabel,
      disabled,
      label: labelOf(label, getFloatingValue(scale(value[index]), precision)) as View.Input<Msg>,
      labelVisible: props.labelAlwaysOn === true,
      children: childrenOf(index)
    })
    if (!disabled && onChange !== undefined) {
      out = out.on("keydown", ({ key }) => {
        const next = keyValue(key, value[index], keyOptions)
        return next === undefined ? undefined : onChange(moved(index, next))
      }, { preventDefault: true })
    }
    if (!disabled && onChangeEnd !== undefined) {
      out = out.on("keyup", ({ key }) => stepKeys.has(key) && key !== "Home" && key !== "End" ? onChangeEnd(value) : undefined)
    }
    return out
  }
  return drawRoot(h, getStyles, props).children(
    drawTrack(h, getStyles, {
      filled: positions[1] - positions[0],
      offset: positions[0],
      marksOffset: value[0],
      disabled,
      inverted: props.inverted,
      marks,
      min: domainMin,
      max: domainMax,
      value: value[1],
      thumbs: [thumb(0), thumb(1)],
      pointer: disabled ? undefined : pointer
    }),
    h.input.attrs({ type: "hidden", name: `${props.name}_from`, value: String(value[0]) }),
    h.input.attrs({ type: "hidden", name: `${props.name}_to`, value: String(value[1]) })
  )
}
