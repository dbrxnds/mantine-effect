/**
 * ColorPicker — Mantine `ColorPicker`, `HueSlider` and `AlphaSlider` (with
 * Mantine's color converters) on Effect UI.
 *
 * Upstream: `@mantine/core/components/ColorPicker`. Same DOM
 * (`wrapper > [hidden input] [saturation > overlays thumb, body > sliders >
 * hue [alpha], [preview]] [swatches > swatch*]`), classes, data attributes,
 * ARIA and CSS variables, so Mantine's CSS styles it unchanged.
 *
 * The value is controlled: `value` comes in as an option (a color in
 * `format`), `onChange` maps each color the user moves to onto the
 * caller's message and `onChangeEnd` the color a move ends on.
 *
 *   ColorPicker(h, { value: model.color, format: "rgba", onChange: (color) => Msg.PickedColor({ color }) })
 *
 * Mantine keeps the picked color as HSVA in React state (`parsed`), so a
 * hue survives a gray or black value, and it doesn't take the value back
 * while the user drags (and for 200ms after). That's the Model of the
 * headless `ColorPickerState`: it takes a new `value` (a keyed
 * Subscription, as Mantine's `useDidUpdate`) when it's a valid color and no
 * drag is in progress, and a new `format` sends the color converted.
 *
 * The saturation area and the sliders are Mantine's `useMove`: the
 * `TrackColorMove` stream mount reports a drag's start, each position
 * (throttled to animation frames), the end and its stop, and the arrow keys
 * (a move of 5% and its end, as Mantine's `handleArrow`).
 *
 * `HueSlider` and `AlphaSlider` alone are view functions over the same
 * mount: they hold no state besides the value.
 *
 * `hiddenInputProps` takes the hidden input's attributes. Two pickers
 * under one parent need a `key`.
 *
 * Declared divergences:
 * - State ownership: the caller owns `value`; `defaultValue` and `ref`
 *   aren't ported.
 */
import { Command, Component, Mount, Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Duration, Effect, Queue, Schema, Stream } from "effect"
import { ColorPickerClasses, ColorSwatchClasses } from "../core/classes.ts"
import { luminance } from "../core/color.ts"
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
import { getSize, getSpacing, type MantineSize, rem } from "../core/units.ts"
import { CheckIcon } from "./Checkbox.ts"
import { ColorSwatch } from "./ColorSwatch.ts"

export type ColorPickerSelector =
  | "wrapper"
  | "preview"
  | "body"
  | "sliders"
  | "thumb"
  | "swatch"
  | "swatches"
  | "saturation"
  | "saturationOverlay"
  | "slider"
  | "sliderOverlay"

export type ColorFormat = "hex" | "hexa" | "rgba" | "rgb" | "hsl" | "hsla"

// ---------------------------------------------------------------------------
// Converters and parsers (Mantine's `converters.ts` and `parsers.ts`)
// ---------------------------------------------------------------------------

export interface HsvaColor {
  readonly h: number
  readonly s: number
  readonly v: number
  readonly a: number
}

/** Mantine's `round`. */
export const round = (number: number, digits = 0, base = 10 ** digits) => Math.round(base * number) / base

export const hsvaToRgbaObject = ({ h, s, v, a }: HsvaColor) => {
  const _h = (h / 360) * 6
  const _s = s / 100
  const _v = v / 100
  const hh = Math.floor(_h)
  const l = _v * (1 - _s)
  const c = _v * (1 - (_h - hh) * _s)
  const d = _v * (1 - (1 - _h + hh) * _s)
  const module = hh % 6
  return {
    r: round([_v, c, l, l, d, _v][module]! * 255),
    g: round([d, _v, _v, c, l, l][module]! * 255),
    b: round([l, l, d, _v, _v, c][module]! * 255),
    a: round(a, 2)
  }
}

const hsvaToRgba = (color: HsvaColor, includeAlpha: boolean) => {
  const { r, g, b, a } = hsvaToRgbaObject(color)
  return includeAlpha ? `rgba(${r}, ${g}, ${b}, ${round(a, 2)})` : `rgb(${r}, ${g}, ${b})`
}

const hsvaToHsl = ({ h, s, v, a }: HsvaColor, includeAlpha: boolean) => {
  const hh = ((200 - s) * v) / 100
  const result = {
    h: Math.round(h),
    s: Math.round(hh > 0 && hh < 200 ? ((s * v) / 100 / (hh <= 100 ? hh : 200 - hh)) * 100 : 0),
    l: Math.round(hh / 2)
  }
  return includeAlpha
    ? `hsla(${result.h}, ${result.s}%, ${result.l}%, ${round(a, 2)})`
    : `hsl(${result.h}, ${result.s}%, ${result.l}%)`
}

const formatHexPart = (number: number) => {
  const hex = number.toString(16)
  return hex.length < 2 ? `0${hex}` : hex
}

export const hsvaToHex = (color: HsvaColor) => {
  const { r, g, b } = hsvaToRgbaObject(color)
  return `#${formatHexPart(r)}${formatHexPart(g)}${formatHexPart(b)}`
}

export const hsvaToHexa = (color: HsvaColor) => `${hsvaToHex(color)}${formatHexPart(Math.round(color.a * 255))}`

const CONVERTERS: Record<ColorFormat, (color: HsvaColor) => string> = {
  hex: hsvaToHex,
  hexa: hsvaToHexa,
  rgb: (color) => hsvaToRgba(color, false),
  rgba: (color) => hsvaToRgba(color, true),
  hsl: (color) => hsvaToHsl(color, false),
  hsla: (color) => hsvaToHsl(color, true)
}

/** Mantine's `convertHsvaTo`. */
export const convertHsvaTo = (format: string, color: HsvaColor | undefined): string => {
  if (!color) return "#000000"
  if (!(format in CONVERTERS)) return CONVERTERS.hex(color)
  return CONVERTERS[format as ColorFormat](color)
}

const hslaToHsva = ({ h, s, l, a }: { h: number; s: number; l: number; a: number }): HsvaColor => {
  const ss = s * ((l < 50 ? l : 100 - l) / 100)
  return { h, s: ss > 0 ? ((2 * ss) / (l + ss)) * 100 : 0, v: l + ss, a }
}

const angleUnits: Record<string, number> = { grad: 360 / 400, turn: 360, rad: 360 / (Math.PI * 2) }

export const parseHue = (value: string, unit = "deg") => Number(value) * (angleUnits[unit] || 1)

const HSL_REGEXP =
  /hsla?\(?\s*(-?\d*\.?\d+)(deg|rad|grad|turn)?[,\s]+(-?\d*\.?\d+)%?[,\s]+(-?\d*\.?\d+)%?,?\s*[/\s]*(-?\d*\.?\d+)?(%)?\s*\)?/i

export const parseHsla = (color: string): HsvaColor => {
  const match = HSL_REGEXP.exec(color)
  if (!match) return { h: 0, s: 0, v: 0, a: 1 }
  return hslaToHsva({
    h: parseHue(match[1]!, match[2]),
    s: Number(match[3]),
    l: Number(match[4]),
    a: match[5] === undefined ? 1 : Number(match[5]) / (match[6] ? 100 : 1)
  })
}

const rgbaToHsva = ({ r, g, b, a }: { r: number; g: number; b: number; a: number }): HsvaColor => {
  const max = Math.max(r, g, b)
  const delta = max - Math.min(r, g, b)
  const hh = delta ? (max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta) : 0
  return {
    h: round(60 * (hh < 0 ? hh + 6 : hh), 3),
    s: round(max ? (delta / max) * 100 : 0, 3),
    v: round((max / 255) * 100, 3),
    a
  }
}

export const parseHex = (color: string): HsvaColor => {
  const hex = color[0] === "#" ? color.slice(1) : color
  if (hex.length === 3) {
    return rgbaToHsva({
      r: parseInt(hex[0]! + hex[0]!, 16),
      g: parseInt(hex[1]! + hex[1]!, 16),
      b: parseInt(hex[2]! + hex[2]!, 16),
      a: 1
    })
  }
  return rgbaToHsva({
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
    a: 1
  })
}

export const parseHexa = (color: string): HsvaColor => {
  const hex = color[0] === "#" ? color.slice(1) : color
  const roundA = (a: string) => round(parseInt(a, 16) / 255, 3)
  if (hex.length === 4) return { ...parseHex(hex.slice(0, 3)), a: roundA(hex[3]! + hex[3]!) }
  return { ...parseHex(hex.slice(0, 6)), a: roundA(hex.slice(6, 8)) }
}

const RGB_REGEXP =
  /rgba?\(?\s*(-?\d*\.?\d+)(%)?[,\s]+(-?\d*\.?\d+)(%)?[,\s]+(-?\d*\.?\d+)(%)?,?\s*[/\s]*(-?\d*\.?\d+)?(%)?\s*\)?/i

export const parseRgba = (color: string): HsvaColor => {
  const match = RGB_REGEXP.exec(color)
  if (!match) return { h: 0, s: 0, v: 0, a: 1 }
  return rgbaToHsva({
    r: Number(match[1]) / (match[2] ? 100 / 255 : 1),
    g: Number(match[3]) / (match[4] ? 100 / 255 : 1),
    b: Number(match[5]) / (match[6] ? 100 / 255 : 1),
    a: match[7] === undefined ? 1 : Number(match[7]) / (match[8] ? 100 : 1)
  })
}

const VALIDATION_REGEXP: Record<ColorFormat, RegExp> = {
  hex: /^#?([0-9A-F]{3}){1,2}$/i,
  hexa: /^#?([0-9A-F]{4}){1,2}$/i,
  rgb: /^rgb\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d+(?:\.\d+)?))?\)$/i,
  rgba: /^rgba\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d+(?:\.\d+)?))?\)$/i,
  hsl: /^hsl\(\s*(\d+)\s*,\s*(\d+(?:\.\d+)?%)\s*,\s*(\d+(?:\.\d+)?%)\)$/i,
  hsla: /^hsla\((\d+),\s*([\d.]+)%,\s*([\d.]+)%,\s*(\d*(?:\.\d+)?)\)$/i
}

const PARSERS: Record<ColorFormat, (color: string) => HsvaColor> = {
  hex: parseHex,
  hexa: parseHexa,
  rgb: parseRgba,
  rgba: parseRgba,
  hsl: parseHsla,
  hsla: parseHsla
}

/** Mantine's `isColorValid`. */
export const isColorValid = (color: string) => Object.values(VALIDATION_REGEXP).some((regexp) => regexp.test(color))

/** Mantine's `parseColor`. */
export const parseColor = (color: unknown): HsvaColor => {
  if (typeof color !== "string") return { h: 0, s: 0, v: 0, a: 1 }
  if (color === "transparent") return { h: 0, s: 0, v: 0, a: 0 }
  const trimmed = color.trim()
  for (const [rule, regexp] of Object.entries(VALIDATION_REGEXP)) {
    if (regexp.test(trimmed)) return PARSERS[rule as ColorFormat](trimmed)
  }
  return { h: 0, s: 0, v: 0, a: 1 }
}

// ---------------------------------------------------------------------------
// useMove
// ---------------------------------------------------------------------------

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/** What a saturation area or a color slider reports, in the order Mantine calls its callbacks. */
export const ColorMoveReport = UiSchema.TaggedEnum({
  StartedScrub: {},
  /** A position (`useMove`'s `onChange`, or an arrow key's move). */
  Moved: { x: Schema.Number, y: Schema.Number },
  /** Where a drag or an arrow key ended (`onChangeEnd`). */
  Ended: { x: Schema.Number, y: Schema.Number },
  /** A drag stopped (`onScrubEnd`), after its end. */
  StoppedScrub: {}
})
export type ColorMoveReport = typeof ColorMoveReport.Type

/**
 * Mantine's `useMove` on a saturation area or a color slider, plus its key
 * handler: a press follows the pointer on the document until it's released
 * (positions read on the next animation frame against the element's box);
 * an arrow key moves the position by 5% (`ArrowUp`/`ArrowDown` only on the
 * saturation area) and reports the move and its end.
 */
export const TrackColorMove = Mount.makeStream(
  "TrackColorMove",
  { args: { x: Schema.Number, y: Schema.Number, vertical: Schema.Boolean } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<ColorMoveReport>((queue) =>
      Effect.gen(function*() {
        let current = args
        let sliding = false
        let frame = 0
        let last = { x: args.x, y: args.y }
        const document = node.ownerDocument
        const window = document.defaultView
        const offer = (report: ColorMoveReport) => Queue.offerUnsafe(queue, report)
        const scrub = (clientX: number, clientY: number) => {
          window?.cancelAnimationFrame(frame)
          frame = window?.requestAnimationFrame(() => {
            node.style.userSelect = "none"
            const rect = node.getBoundingClientRect()
            if (rect.width && rect.height) {
              last = {
                x: clamp((clientX - rect.left) / rect.width, 0, 1),
                y: clamp((clientY - rect.top) / rect.height, 0, 1)
              }
              offer(ColorMoveReport.Moved(last))
            }
          }) ?? 0
        }
        const onMouseMove = (event: MouseEvent) => scrub(event.clientX, event.clientY)
        const onTouchMove = (event: TouchEvent) => {
          if (event.cancelable) event.preventDefault()
          const touch = event.changedTouches[0]
          if (touch) scrub(touch.clientX, touch.clientY)
        }
        const stop = () => {
          if (!sliding) return
          sliding = false
          unbind()
          offer(ColorMoveReport.Ended(last))
          offer(ColorMoveReport.StoppedScrub())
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
        const start = (clientX: number, clientY: number) => {
          if (!sliding) {
            sliding = true
            offer(ColorMoveReport.StartedScrub())
            bind()
          }
          scrub(clientX, clientY)
        }
        const onMouseDown = (event: MouseEvent) => {
          event.preventDefault()
          start(event.clientX, event.clientY)
        }
        const onTouchStart = (event: TouchEvent) => {
          if (event.cancelable) event.preventDefault()
          const touch = event.changedTouches[0]
          if (touch) start(touch.clientX, touch.clientY)
        }
        const onKeyDown = (event: KeyboardEvent) => {
          const { x, y } = current
          const next = event.key === "ArrowRight"
            ? { x: x + 0.05, y }
            : event.key === "ArrowLeft"
            ? { x: x - 0.05, y }
            : current.vertical && event.key === "ArrowUp"
            ? { x, y: y - 0.05 }
            : current.vertical && event.key === "ArrowDown"
            ? { x, y: y + 0.05 }
            : undefined
          if (next === undefined) return
          event.preventDefault()
          const position = { x: clamp(next.x, 0, 1), y: clamp(next.y, 0, 1) }
          offer(ColorMoveReport.Moved(position))
          offer(ColorMoveReport.Ended(position))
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
              window?.cancelAnimationFrame(frame)
            })
        )
        yield* Stream.runForEach(changes, (next) => Effect.sync(() => (current = next))).pipe(Effect.forkScoped)
      })
    )
)

// ---------------------------------------------------------------------------
// Markup shared by ColorPicker and the standalone sliders
// ---------------------------------------------------------------------------

const thumbVars = (position: { readonly x: number; readonly y: number }) => ({
  "--thumb-y-offset": `${position.y * 100}%`,
  "--thumb-x-offset": `${position.x * 100}%`
})

const HUE_OVERLAYS: ReadonlyArray<Html.Style> = [
  {
    backgroundImage:
      "linear-gradient(to right,hsl(0,100%,50%),hsl(60,100%,50%),hsl(120,100%,50%),hsl(170,100%,50%),hsl(240,100%,50%),hsl(300,100%,50%),hsl(360,100%,50%))"
  },
  { boxShadow: `rgba(0, 0, 0, .1) 0 0 0 ${rem(1)} inset, rgb(0, 0, 0, .15) 0 0 ${rem(4)} inset` }
]

const alphaOverlays = (color: string): ReadonlyArray<Html.Style> => [
  {
    backgroundImage:
      "linear-gradient(45deg, var(--slider-checkers) 25%, transparent 25%), linear-gradient(-45deg, var(--slider-checkers) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--slider-checkers) 75%), linear-gradient(-45deg, var(--mantine-color-body) 75%, var(--slider-checkers) 75%)",
    backgroundSize: `${rem(8)} ${rem(8)}`,
    backgroundPosition: `0 0, 0 ${rem(4)}, ${rem(4)} ${rem(-4)}, ${rem(-4)} 0`
  },
  { backgroundImage: `linear-gradient(90deg, transparent, ${color})` },
  { boxShadow: `rgba(0, 0, 0, .1) 0 0 0 ${rem(1)} inset, rgb(0, 0, 0, .15) 0 0 ${rem(4)} inset` }
]

/** Mantine's `ColorSlider` markup on `element` (the slider, with its move mount). */
const drawColorSlider = <Msg, B>(h: Html.H<Msg>, getStyles: GetStyles<ColorPickerSelector>, element: B, o: {
  readonly value: number
  readonly maxValue: number
  readonly size: string | number
  readonly focusable: boolean
  readonly thumbColor: string
  readonly overlays: ReadonlyArray<Html.Style>
  readonly theme: MantineTheme
  readonly kind: "hue" | "alpha"
  readonly ariaLabel: string | undefined
  readonly box?: BoxProps | undefined
}): B => {
  const position = { y: 0, x: o.value / o.maxValue }
  const slider = getStyles("slider")
  const overlay = getStyles("sliderOverlay")
  return applyBox(
    element as any,
    { ...slider, style: { ...slider.style, "--cp-thumb-size": `var(--cp-thumb-size-${o.size})` } },
    {
      size: o.size,
      box: o.box,
      theme: o.theme,
      attrs: {
        [o.kind === "hue" ? "data-hue" : "data-alpha"]: "true",
        "aria-label": o.ariaLabel,
        role: "slider",
        "aria-valuenow": String(o.value),
        "aria-valuemax": String(o.maxValue),
        "aria-valuemin": "0",
        tabindex: o.focusable ? "0" : "-1",
        "data-focus-ring": o.theme.focusRing
      }
    }
  ).children(
    ...o.overlays.map((style) => h.div.class(overlay.className).attrs(overlay.attributes).style(style)),
    styled(h.div, getStyles, "thumb", {
      style: { top: rem(1), background: o.thumbColor, ...thumbVars(position) }
    })
  ) as B
}

// ---------------------------------------------------------------------------
// HueSlider and AlphaSlider
// ---------------------------------------------------------------------------

export interface ColorSliderOptions<Msg> extends BoxProps, StylesApiProps<ColorPickerSelector>, ThemeProps {
  readonly value: number
  /** Maps the value the user moves to onto the caller's message. */
  readonly onChange?: ((value: number) => NoInfer<Msg> | undefined) | undefined
  /** Maps the value a move ends on onto the caller's message. */
  readonly onChangeEnd?: ((value: number) => NoInfer<Msg> | undefined) | undefined
  readonly onScrubStart?: NoInfer<Msg> | undefined
  readonly onScrubEnd?: NoInfer<Msg> | undefined
  /** Default `md`. */
  readonly size?: MantineSize | (string & {}) | undefined
  /** Default `true`. */
  readonly focusable?: boolean | undefined
  readonly "aria-label"?: string | undefined
}

export interface AlphaSliderOptions<Msg> extends ColorSliderOptions<Msg> {
  /** The color the alpha fades to. */
  readonly color: string
}

const colorSlider = <Msg>(
  h: Html.H<Msg>,
  staticSelector: "HueSlider" | "AlphaSlider",
  options: ColorSliderOptions<Msg> & { readonly color?: string | undefined }
) => {
  const props = useProps(staticSelector, null, options)
  const getStyles = createStyles<ColorPickerSelector, typeof props>({
    name: staticSelector,
    classes: ColorPickerClasses,
    props,
    rootSelector: "slider"
  })
  const hue = staticSelector === "HueSlider"
  const maxValue = hue ? 360 : 1
  const valueOf = (x: number) => hue ? Math.round(x * maxValue) : round(x * maxValue, 2)
  const report = (sample: ColorMoveReport): Msg | Component.Noop => {
    const message: Msg | undefined = sample._tag === "StartedScrub"
      ? props.onScrubStart
      : sample._tag === "Moved"
      ? props.onChange?.(valueOf(sample.x))
      : sample._tag === "Ended"
      ? props.onChangeEnd?.(valueOf(sample.x))
      : props.onScrubEnd
    return message === undefined ? Component.noop : message
  }
  const element = h.div.onMount(
    TrackColorMove({ x: props.value / maxValue, y: 0, vertical: false }).pipe(Mount.map(report))
  )
  return drawColorSlider(h, getStyles, element, {
    value: props.value,
    maxValue,
    size: props.size ?? "md",
    focusable: props.focusable !== false,
    thumbColor: hue ? `hsl(${props.value}, 100%, 50%)` : "transparent",
    overlays: hue ? HUE_OVERLAYS : alphaOverlays(props.color ?? ""),
    theme: props.theme,
    kind: hue ? "hue" : "alpha",
    ariaLabel: props["aria-label"],
    box: props
  })
}

/** Mantine's `HueSlider`: a hue (0–360) slider. Returns the slider. */
export const HueSlider = <Msg>(h: Html.H<Msg>, options: ColorSliderOptions<Msg>) => colorSlider(h, "HueSlider", options)

/** Mantine's `AlphaSlider`: an alpha (0–1) slider over `color`. Returns the slider. */
export const AlphaSlider = <Msg>(h: Html.H<Msg>, options: AlphaSliderOptions<Msg>) =>
  colorSlider(h, "AlphaSlider", options)

// ---------------------------------------------------------------------------
// ColorPickerState
// ---------------------------------------------------------------------------

const Hsva = Schema.Struct({ h: Schema.Number, s: Schema.Number, v: Schema.Number, a: Schema.Number })

export const ColorPickerStateProps = Schema.Struct({
  value: Schema.String,
  format: Schema.String,
  /**
   * The dropdown a `ColorInput` draws the picker in is open: each opening
   * starts the picker over from `value` and `format`, as Mantine mounts a
   * fresh `ColorPicker` in its dropdown. A standalone picker leaves it out.
   */
  opened: Schema.optional(Schema.Boolean)
})
export type ColorPickerStateProps = typeof ColorPickerStateProps.Type

export const ColorPickerStateModel = Schema.Struct({
  /** The color as HSVA (Mantine's `parsed`). */
  parsed: Hsva,
  /** A drag is in progress, or ended less than 200ms ago. */
  scrubbing: Schema.Boolean,
  run: Schema.Number,
  /** The format the last value was sent in (Mantine's `formatRef`). */
  format: Schema.String
})
export type ColorPickerStateModel = typeof ColorPickerStateModel.Type

const Control = Schema.Literals(["saturation", "hue", "alpha"])

export const ColorPickerStateMessage = UiSchema.TaggedEnum({
  StartedScrub: {},
  StoppedScrub: {},
  CompletedScrubDelay: { run: Schema.Number },
  Moved: { control: Control, x: Schema.Number, y: Schema.Number },
  Ended: { control: Control, x: Schema.Number, y: Schema.Number },
  ClickedSwatch: { color: Schema.String },
  ChangedValue: { value: Schema.String },
  ChangedFormat: { format: Schema.String },
  OpenedDropdown: {}
})
export type ColorPickerStateMessage = typeof ColorPickerStateMessage.Type

export const ColorPickerStateEvents = UiSchema.TaggedEnum({
  /** A new color: `onChange`. */
  Changed: { value: Schema.String },
  /** The color a move ended on: `onChangeEnd`. */
  ChangedEnd: { value: Schema.String },
  /** A swatch was picked: `onColorSwatchClick`. */
  PickedSwatch: { value: Schema.String }
})
export type ColorPickerStateEvents = typeof ColorPickerStateEvents.Type

/** Mantine's 200ms after a drag before the picker takes `value` back. */
export const WaitAfterScrub = Command.make(
  "WaitAfterScrub",
  { args: { run: Schema.Number }, mode: "switch" },
  ({ run }) => Effect.as(Effect.sleep(Duration.millis(200)), ColorPickerStateMessage.CompletedScrubDelay({ run }))
)

const changeOf = (control: "saturation" | "hue" | "alpha", x: number, y: number): Partial<HsvaColor> =>
  control === "saturation"
    ? { s: Math.round(x * 100), v: Math.round((1 - y) * 100) }
    : control === "hue"
    ? { h: Math.round(x * 360) }
    : { a: round(x, 2) }

/** The picked color of a `ColorPicker`, headless. Use `ColorPicker`, which draws Mantine's markup. */
export const ColorPickerState = Html.component({
  name: "ColorPicker",
  props: ColorPickerStateProps,
  model: ColorPickerStateModel,
  message: ColorPickerStateMessage,
  events: ColorPickerStateEvents,
  restore: false
}).make({
  init: ({ props }) => ({ parsed: parseColor(props.value), scrubbing: false, run: 0, format: props.format }),
  update: ($, message) =>
    ColorPickerStateMessage.match(message, {
      StartedScrub: () => $.evolve({ scrubbing: true }).run(Command.interrupt(WaitAfterScrub)),
      StoppedScrub: () => {
        const run = $.model.run + 1
        return $.evolve({ run }).run(WaitAfterScrub.make({ run }))
      },
      CompletedScrubDelay: ({ run }) => run === $.model.run ? $.evolve({ scrubbing: false }) : $.model,
      Moved: ({ control, x, y }) => {
        const parsed = { ...$.model.parsed, ...changeOf(control, x, y) }
        return $.evolve({ parsed }).emit(ColorPickerStateEvents.Changed({ value: convertHsvaTo($.model.format, parsed) }))
      },
      Ended: ({ control, x, y }) =>
        $.emit(
          ColorPickerStateEvents.ChangedEnd({
            value: convertHsvaTo($.model.format, { ...$.model.parsed, ...changeOf(control, x, y) })
          })
        ),
      ClickedSwatch: ({ color }) => {
        const converted = convertHsvaTo($.props.format, parseColor(color))
        return $.emit(ColorPickerStateEvents.Changed({ value: color }))
          .emit(ColorPickerStateEvents.PickedSwatch({ value: converted }))
          .emit(ColorPickerStateEvents.ChangedEnd({ value: converted }))
      },
      ChangedValue: ({ value }) =>
        isColorValid(value) && !$.model.scrubbing ? $.evolve({ parsed: parseColor(value) }) : $.model,
      ChangedFormat: ({ format }) =>
        format === $.model.format
          ? $.model
          // A closed dropdown has no picker in Mantine to convert the value.
          : $.props.opened === false
          ? $.evolve({ format })
          : $.evolve({ format }).emit(ColorPickerStateEvents.Changed({ value: convertHsvaTo(format, $.model.parsed) })),
      OpenedDropdown: () =>
        $.evolve({ parsed: parseColor($.props.value), scrubbing: false, format: $.props.format })
          .run(Command.interrupt(WaitAfterScrub))
    }),
  subscriptions: ({ props }) => [
    Subscription.make(
      "value",
      props.value,
      (value: string) => Stream.make(ColorPickerStateMessage.ChangedValue({ value }))
    ),
    Subscription.make(
      "format",
      props.format,
      (format: string) => Stream.make(ColorPickerStateMessage.ChangedFormat({ format }))
    ),
    Subscription.make(
      "opened",
      props.opened === true,
      (opened: boolean) => opened ? Stream.make(ColorPickerStateMessage.OpenedDropdown()) : Stream.empty
    )
  ],
  parts: (p, model) => {
    const control = (name: "saturation" | "hue" | "alpha", x: number, y: number) =>
      p.part("div", (b) =>
        b.onMount(
          TrackColorMove({ x, y, vertical: name === "saturation" }).pipe(
            Mount.map((sample) =>
              ColorMoveReport.match(sample, {
                StartedScrub: () => ColorPickerStateMessage.StartedScrub(),
                Moved: ({ x, y }) => ColorPickerStateMessage.Moved({ control: name, x, y }),
                Ended: ({ x, y }) => ColorPickerStateMessage.Ended({ control: name, x, y }),
                StoppedScrub: () => ColorPickerStateMessage.StoppedScrub()
              })
            )
          )
        ))
    const { parsed } = model
    return {
      h: parsed.h,
      s: parsed.s,
      v: parsed.v,
      a: parsed.a,
      saturation: control("saturation", parsed.s / 100, 1 - parsed.v / 100),
      hue: control("hue", parsed.h / 360, 0),
      alpha: control("alpha", parsed.a, 0),
      swatch: p.part("button", (b, color: string) => b.on("click", ColorPickerStateMessage.ClickedSwatch({ color })))
    }
  }
})

// ---------------------------------------------------------------------------
// ColorPicker
// ---------------------------------------------------------------------------

export interface ColorPickerOptions<Msg> extends BoxProps, StylesApiProps<ColorPickerSelector>, ThemeProps {
  /** Distinguishes two pickers rendered by one parent. */
  readonly key?: string | undefined
  /** A color in `format`. Default `#FFFFFF`. */
  readonly value?: string | undefined
  /** Maps the color the user moves to onto the caller's message. */
  readonly onChange?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  /** Maps the color a move ends on (or a picked swatch) onto the caller's message. */
  readonly onChangeEnd?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  /** Maps a picked swatch's color (in `format`) onto the caller's message. */
  readonly onColorSwatchClick?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  /** Default `hex`. */
  readonly format?: ColorFormat | undefined
  /** Shows the saturation area and the sliders. Default `true`. */
  readonly withPicker?: boolean | undefined
  readonly swatches?: ReadonlyArray<string> | undefined
  /** Default `7`. */
  readonly swatchesPerRow?: number | undefined
  /** Default `md`. */
  readonly size?: MantineSize | (string & {}) | undefined
  readonly fullWidth?: boolean | undefined
  /** The controls take focus with Tab. Default `true`. */
  readonly focusable?: boolean | undefined
  readonly saturationLabel?: string | undefined
  readonly hueLabel?: string | undefined
  readonly alphaLabel?: string | undefined
  /** The hidden input's `name`; without it there's no hidden input. */
  readonly name?: string | undefined
  readonly hiddenInputProps?: Readonly<Record<string, string | undefined>> | undefined
  readonly variant?: string | undefined
  /** Mantine's `__staticSelector`: the static class prefix (`ColorInput` uses its own). */
  readonly staticSelector?: string | undefined
}

export const colorPickerVars = (
  _: unknown,
  { size, swatchesPerRow }: { readonly size?: unknown; readonly swatchesPerRow?: number | undefined }
) => ({
  wrapper: {
    "--cp-preview-size": getSize(size, "cp-preview-size"),
    "--cp-width": getSize(size, "cp-width"),
    "--cp-body-spacing": getSpacing(size),
    "--cp-swatch-size": `${100 / (swatchesPerRow ?? 7)}%`,
    "--cp-thumb-size": getSize(size, "cp-thumb-size"),
    "--cp-saturation-height": getSize(size, "cp-saturation-height")
  }
})

const defaultProps = {
  swatchesPerRow: 7,
  withPicker: true,
  focusable: true,
  size: "md",
  staticSelector: "ColorPicker"
} as const

/** Mantine's `ColorSwatch` as a `component="button"` swatch, on `button` (a part). */
const drawSwatch = <Msg, B>(h: Html.H<Msg>, button: B, o: {
  readonly color: string
  readonly theme: MantineTheme
  readonly unstyled: boolean | undefined
  readonly swatch: { readonly className: string; readonly style: Readonly<Record<string, string>> }
  readonly focusable: boolean
  readonly checked: boolean
}): B => {
  const getStyles = createStyles<"root" | "alphaOverlay" | "shadowOverlay" | "colorOverlay" | "childrenOverlay", any>({
    name: "ColorSwatch",
    classes: ColorSwatchClasses,
    props: {
      theme: o.theme,
      unstyled: o.unstyled,
      className: o.swatch.className,
      style: o.swatch.style
    },
    varsResolver: () => ({ root: { "--cs-radius": "var(--mantine-radius-sm)", "--cs-size": undefined } })
  })
  return applyBox(button as any, getStyles("root", { focusable: true }), {
    theme: o.theme,
    attrs: { type: "button", "aria-label": o.color, tabindex: o.focusable ? "0" : "-1", "data-swatch": "true" }
  }).children(
    styled(h.span, getStyles, "alphaOverlay"),
    styled(h.span, getStyles, "shadowOverlay"),
    styled(h.span, getStyles, "colorOverlay", { style: { backgroundColor: o.color } }),
    styled(h.span, getStyles, "childrenOverlay").children(
      o.checked && CheckIcon(h, { size: "35%", color: luminance(o.color) < 0.5 ? "white" : "black" })
    )
  ) as B
}

/** The parts of a `ColorPickerState` the markup needs. */
export interface ColorPickerParts {
  readonly h: number
  readonly s: number
  readonly v: number
  readonly a: number
  readonly saturation: <B>(element: B) => B
  readonly hue: <B>(element: B) => B
  readonly alpha: <B>(element: B) => B
  readonly swatch: <B>(element: B, color: string) => B
}

/** Mantine's `ColorPicker` markup with a `ColorPickerState`'s parts (ColorInput draws it in its dropdown). */
export const drawColorPicker = <Msg>(
  h: Html.H<Msg>,
  options: ColorPickerOptions<Msg>,
  colorPicker: ColorPickerParts
) => {
  const props = useProps("ColorPicker", defaultProps as Partial<ColorPickerOptions<Msg>>, options)
  const staticSelector = props.staticSelector ?? "ColorPicker"
  const getStyles = createStyles<ColorPickerSelector, typeof props>({
    name: staticSelector,
    classes: ColorPickerClasses,
    props,
    rootSelector: "wrapper",
    varsResolver: colorPickerVars
  })
  const format = props.format ?? "hex"
  const value = props.value ?? "#FFFFFF"
  const withAlpha = format === "hexa" || format === "rgba" || format === "hsla"
  const size = props.size ?? "md"
  const focusable = props.focusable !== false
  const swatchStyles = getStyles("swatch")
  const parsed: HsvaColor = { h: colorPicker.h, s: colorPicker.s, v: colorPicker.v, a: colorPicker.a }
  const position = { x: parsed.s / 100, y: 1 - parsed.v / 100 }
  const saturation = applyBox(colorPicker.saturation(h.div), getStyles("saturation"), {
    attrs: {
      role: "slider",
      "aria-label": props.saturationLabel,
      "aria-valuenow": String(position.x),
      "aria-valuetext": convertHsvaTo("rgba", parsed),
      tabindex: focusable ? "0" : "-1"
    }
  }).children(
    styled(h.div, getStyles, "saturationOverlay", { style: { backgroundColor: `hsl(${parsed.h}, 100%, 50%)` } }),
    styled(h.div, getStyles, "saturationOverlay", {
      style: { backgroundImage: "linear-gradient(90deg, #fff, transparent)" }
    }),
    styled(h.div, getStyles, "saturationOverlay", {
      style: { backgroundImage: "linear-gradient(0deg, #000, transparent)" }
    }),
    styled(h.div, getStyles, "thumb", { style: { backgroundColor: value, ...thumbVars(position) } })
  )
  const hue = drawColorSlider(h, getStyles, colorPicker.hue(h.div), {
    value: parsed.h,
    maxValue: 360,
    size,
    focusable,
    thumbColor: `hsl(${parsed.h}, 100%, 50%)`,
    overlays: HUE_OVERLAYS,
    theme: props.theme,
    kind: "hue",
    ariaLabel: props.hueLabel
  })
  const alpha = withAlpha &&
    drawColorSlider(h, getStyles, colorPicker.alpha(h.div), {
      value: parsed.a,
      maxValue: 1,
      size,
      focusable,
      thumbColor: "transparent",
      overlays: alphaOverlays(convertHsvaTo("hex", parsed)),
      theme: props.theme,
      kind: "alpha",
      ariaLabel: props.alphaLabel
    })
  const preview = getStyles("preview")
  return applyBox(h.div, getStyles("wrapper"), {
    variant: props.variant,
    size,
    theme: props.theme,
    box: props,
    mod: [{ "full-width": props.fullWidth }, props.mod]
  }).children(
    props.name && h.input.attrs({ type: "hidden", name: props.name, value, ...props.hiddenInputProps }),
    props.withPicker !== false && saturation,
    props.withPicker !== false &&
      styled(h.div, getStyles, "body").children(
        styled(h.div, getStyles, "sliders").children(hue, alpha),
        withAlpha &&
          ColorSwatch(h, {
            theme: props.theme,
            color: value,
            radius: "sm",
            size: "var(--cp-preview-size)",
            className: preview.className,
            style: preview.style as Html.Style
          })
      ),
    Array.isArray(props.swatches) &&
      styled(h.div, getStyles, "swatches").children(
        ...props.swatches.map((color) =>
          drawSwatch(h, colorPicker.swatch(h.button, color), {
            color,
            theme: props.theme,
            unstyled: props.unstyled,
            swatch: swatchStyles,
            focusable,
            checked: value === color
          })
        )
      )
  )
}

/** Mantine's `ColorPicker`. */
export const ColorPicker = <Msg>(h: Html.H<Msg>, options: ColorPickerOptions<Msg> = {}) => {
  const props = useProps("ColorPicker", defaultProps as Partial<ColorPickerOptions<Msg>>, options)
  return ColorPickerState(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: { value: props.value ?? "#FFFFFF", format: props.format ?? "hex" },
    onEmit: {
      Changed: ({ value }) => props.onChange?.(value),
      ChangedEnd: ({ value }) => props.onChangeEnd?.(value),
      PickedSwatch: ({ value }) => props.onColorSwatchClick?.(value)
    },
    view: (colorPicker) => drawColorPicker(h, options, colorPicker as unknown as ColorPickerParts)
  })
}
