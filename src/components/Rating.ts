/**
 * Rating — Mantine `Rating` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Rating` (with `RatingItem`,
 * `StarSymbol`, `StarIcon`). Same DOM (`root > symbolGroup > (input[type=radio]
 * + label > symbolBody > symbol)*`), classes, data attributes, ids and CSS
 * variables, fractions and right-to-left clip paths included, so Mantine's CSS
 * styles it unchanged.
 *
 * The value is controlled: `value` comes in as an option, and picking a
 * symbol sends `onChange(value)`; with `allowClear`, picking the current
 * value sends `0`. The hover preview is interaction state, so it lives in
 * the headless `RatingState` component's Model, as Mantine keeps it in
 * React state:
 *
 * - the `TrackRatingPointer` mount on the root reads the pointer against the
 *   root's box (Mantine's `getRatingFromCoordinates`), so moving over the
 *   symbols previews the value under the pointer (`onHover`), and leaving
 *   ends the preview; a tap (`touchend` without a drag) picks the value
 *   under it and ignores picks for 500ms after it (the click the browser
 *   emulates);
 * - the arrow keys move between the radios natively and preview the value;
 *   Space or Enter, or a click on a symbol, picks it.
 *
 *   Rating(h, { value: model.stars, onChange: (stars) => Msg.RatedRecipe({ stars }), fractions: 2 })
 *
 * Ids: the root takes `id`, else `h.id("mantine-Rating", name ?? key)`; the
 * radios are `<id>-<group>-<fraction>` and share `name`, else `<id>-name`.
 * The reading direction is the nearest `DirectionProvider`'s (`@effect/ui-kit`),
 * `ltr` without one, as Mantine's `useDirection`.
 *
 * Declared divergences:
 * - State ownership: the caller owns `value`; `defaultValue` and `ref`
 *   aren't ported.
 */
import { Mount, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { DirectionProvider } from "@effect/ui-kit"
import { Effect, Queue, Schema, Stream } from "effect"
import { RatingClasses } from "../core/classes.ts"
import { getThemeColor } from "../core/color.ts"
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

export type RatingSelector = "root" | "starSymbol" | "symbolGroup" | "symbolBody" | "input" | "label"

export interface RatingOptions<Msg> extends BoxProps, StylesApiProps<RatingSelector>, ThemeProps {
  /** Distinguishes two ratings rendered by one parent. */
  readonly key?: string | undefined
  readonly value?: number | undefined
  /** Maps the picked value to the caller's message. */
  readonly onChange?: ((value: number) => NoInfer<Msg> | undefined) | undefined
  /** Maps the previewed value (`-1` when the preview ends) to the caller's message. */
  readonly onHover?: ((value: number) => NoInfer<Msg> | undefined) | undefined
  readonly id?: string | undefined
  /** The radios' `name`. */
  readonly name?: string | undefined
  /** Symbols. Default `5`. */
  readonly count?: number | undefined
  /** Parts each symbol splits into. Default `1`. */
  readonly fractions?: number | undefined
  readonly readOnly?: boolean | undefined
  /** Picking the current value sends `0`. */
  readonly allowClear?: boolean | undefined
  readonly size?: MantineSize | (string & {}) | number | undefined
  /** Theme color key or any CSS color. Default `yellow`. */
  readonly color?: string | undefined
  /** Each radio's `aria-label`. Default the value. */
  readonly getSymbolLabel?: ((value: number) => string) | undefined
  readonly emptySymbol?: View.Input<Msg> | ((value: number) => View.Input<Msg>) | undefined
  readonly fullSymbol?: View.Input<Msg> | ((value: number) => View.Input<Msg>) | undefined
  /** Fills only the selected symbol. */
  readonly highlightSelectedOnly?: boolean | undefined
  readonly variant?: string | undefined
}

const defaultProps = {
  size: "sm",
  count: 5,
  fractions: 1,
  color: "yellow"
} as const

export const ratingVars = (theme: MantineTheme, { size, color }: RatingOptions<unknown>) => ({
  root: {
    "--rating-size": getSize(size, "rating-size"),
    "--rating-color": getThemeColor(color, theme)
  }
})

/** Mantine's `roundValueTo`. */
export const roundValueTo = (value: number, to: number): number => {
  const rounded = Math.round(value / to) * to
  const precision = `${to}`.split(".")[1]?.length || 0
  return Number(rounded.toFixed(precision))
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/** Mantine's `getRatingFromCoordinates`, from the root's box. */
export const ratingFromCoordinates = (
  x: number,
  box: { readonly left: number; readonly right: number; readonly width: number },
  o: { readonly count: number; readonly fractions: number; readonly rtl: boolean }
): number => {
  const decimalUnit = 1 / o.fractions
  const symbolWidth = box.width / o.count
  const hoverValue = (o.rtl ? box.right - x : x - box.left) / symbolWidth
  return clamp(roundValueTo(hoverValue + decimalUnit / 2, decimalUnit), decimalUnit, o.count)
}

// ---------------------------------------------------------------------------
// RatingState: the hover preview
// ---------------------------------------------------------------------------

export const RatingStateProps = Schema.Struct({
  /** The value, rounded to the fractions. */
  value: Schema.Number,
  count: Schema.Number,
  fractions: Schema.Number,
  readOnly: Schema.Boolean,
  allowClear: Schema.Boolean
})
export type RatingStateProps = typeof RatingStateProps.Type

export const RatingStateModel = Schema.Struct({
  /** The previewed value, `-1` for none. */
  hovered: Schema.Number,
  /** Whether the pointer is outside the root. */
  outside: Schema.Boolean
})
export type RatingStateModel = typeof RatingStateModel.Type

export const RatingStateMessage = UiSchema.TaggedEnum({
  EnteredPointer: {},
  MovedPointer: { value: Schema.Number },
  LeftPointer: {},
  TappedSymbol: { value: Schema.Number },
  ClickedSymbol: { value: Schema.Number },
  PressedSymbolKey: { value: Schema.Number },
  ChangedRadio: { value: Schema.Number },
  BlurredRadio: {}
})
export type RatingStateMessage = typeof RatingStateMessage.Type

export const RatingStateEvents = UiSchema.TaggedEnum({
  /** A value was picked: the caller's `onChange`. */
  Picked: { value: Schema.Number },
  /** The preview changed: the caller's `onHover`, `-1` when it ends. */
  Hovered: { value: Schema.Number }
})
export type RatingStateEvents = typeof RatingStateEvents.Type

/** Clicks the browser emulates after a tap come within this many ms (Mantine's `EMULATED_CLICK_TIMEOUT`). */
const EMULATED_CLICK_TIMEOUT = 500
const TOUCH_MOVE_THRESHOLD = 10

/**
 * Mantine's root handlers: mouse enter, move and leave report the value
 * under the pointer; a tap (a touch that didn't move past 10px) picks it,
 * and picks in the 500ms after it are ignored. It also reports the picks
 * by a press on a label and by Space or Enter on a radio, so they queue
 * after a tap.
 */
export const TrackRatingPointer = Mount.makeStream(
  "TrackRatingPointer",
  { args: { count: Schema.Number, fractions: Schema.Number, rtl: Schema.Boolean, readOnly: Schema.Boolean } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<RatingStateMessage>((queue) =>
      Effect.gen(function*() {
        let current = args
        let touchStart: { x: number; y: number } | null = null
        let lastTouch = 0
        const recentlyTapped = () => Date.now() - lastTouch < EMULATED_CLICK_TIMEOUT
        const valueAt = (x: number) => ratingFromCoordinates(x, node.getBoundingClientRect(), current)
        const offer = (message: RatingStateMessage) => Queue.offerUnsafe(queue, message)
        const listeners: Array<[string, (event: any) => void, AddEventListenerOptions?]> = [
          ["mouseenter", () => offer(RatingStateMessage.EnteredPointer())],
          ["mousemove", (event: MouseEvent) => {
            if (!current.readOnly) offer(RatingStateMessage.MovedPointer({ value: valueAt(event.clientX) }))
          }],
          ["mouseleave", () => offer(RatingStateMessage.LeftPointer())],
          ["touchstart", (event: TouchEvent) => {
            const touch = event.touches[0]
            touchStart = event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null
          }],
          ["touchmove", (event: TouchEvent) => {
            const touch = event.touches[0]
            if (
              touchStart && touch &&
              Math.hypot(touch.clientX - touchStart.x, touch.clientY - touchStart.y) > TOUCH_MOVE_THRESHOLD
            ) touchStart = null
          }],
          ["touchcancel", () => (touchStart = null)],
          ["touchend", (event: TouchEvent) => {
            const start = touchStart
            const touch = event.changedTouches[0]
            touchStart = null
            if (start && touch && !current.readOnly) {
              event.preventDefault()
              lastTouch = Date.now()
              offer(RatingStateMessage.TappedSymbol({ value: valueAt(touch.clientX) }))
            }
          }],
          // RatingItem's label `onClick` and radio `onKeyDown`, here so they
          // queue after a tap: Mantine ignores a pick within 500ms of a tap
          // (the click the browser emulates), and the label still checks its
          // radio, which previews the value.
          ["click", (event: MouseEvent) => {
            const label = (event.target as Element | null)?.closest?.("label")
            if (current.readOnly || !label || !node.contains(label) || recentlyTapped()) return
            const radio = node.ownerDocument.getElementById(label.htmlFor) as HTMLInputElement | null
            if (radio) offer(RatingStateMessage.ClickedSymbol({ value: parseFloat(radio.value) }))
          }],
          ["keydown", (event: KeyboardEvent) => {
            const radio = event.target as HTMLInputElement | null
            if (current.readOnly || radio?.tagName !== "INPUT" || (event.key !== " " && event.key !== "Enter")) return
            if (!recentlyTapped()) offer(RatingStateMessage.PressedSymbolKey({ value: parseFloat(radio.value) }))
          }]
        ]
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            for (const [name, listener, options] of listeners) node.addEventListener(name, listener, options)
          }),
          () =>
            Effect.sync(() => {
              for (const [name, listener, options] of listeners) node.removeEventListener(name, listener, options)
            })
        )
        yield* Stream.runForEach(changes, (next) => Effect.sync(() => (current = next))).pipe(Effect.forkScoped)
      })
    )
)

/**
 * The hover preview of a `Rating`, headless: Mantine's `hovered` and
 * `isOutside` state and the handlers that change them. Use `Rating`, which
 * draws Mantine's markup with its parts.
 */
export const RatingState = Html.component({
  name: "Rating",
  props: RatingStateProps,
  model: RatingStateModel,
  message: RatingStateMessage,
  events: RatingStateEvents,
  reads: { provider: { owner: DirectionProvider, optional: true } },
  restore: false
}).make({
  init: () => ({ hovered: -1, outside: true }),
  update: ($, message) => {
    const { readOnly, allowClear, value } = $.props
    const pick = (next: number) =>
      readOnly ? $.model : $.emit(RatingStateEvents.Picked({ value: allowClear && next === value ? 0 : next }))
    return RatingStateMessage.match(message, {
      EnteredPointer: () => readOnly ? $.model : $.evolve({ outside: false }),
      MovedPointer: ({ value: hovered }) =>
        readOnly
          ? $.model
          : hovered === $.model.hovered
          ? $.evolve({ hovered })
          : $.evolve({ hovered }).emit(RatingStateEvents.Hovered({ value: hovered })),
      LeftPointer: () =>
        readOnly
          ? $.model
          : $.model.hovered === -1
          ? $.evolve({ hovered: -1, outside: true })
          : $.evolve({ hovered: -1, outside: true }).emit(RatingStateEvents.Hovered({ value: -1 })),
      TappedSymbol: ({ value: next }) => pick(next),
      ClickedSymbol: ({ value: next }) => pick(next),
      PressedSymbolKey: ({ value: next }) => pick(next),
      ChangedRadio: ({ value: hovered }) => readOnly ? $.model : $.evolve({ hovered }),
      BlurredRadio: () => $.model.outside ? $.evolve({ hovered: -1 }) : $.model
    })
  },
  parts: (p, model) => {
    const rtl = p.reads.provider?.direction === "rtl"
    return {
      hovered: model.hovered,
      /** The value the symbols show: the preview, else the value. */
      finalValue: model.hovered !== -1 ? model.hovered : p.props.value,
      rtl,
      root: p.part("div", (b) =>
        b.onMount(
          TrackRatingPointer({
            count: p.props.count,
            fractions: p.props.fractions,
            rtl,
            readOnly: p.props.readOnly
          })
        )),
      // Space, Enter and a press on the label pick through `TrackRatingPointer` on the root.
      input: p.part("input", (b, value: number) =>
        b.on("change", RatingStateMessage.ChangedRadio({ value }))
          .on("blur", RatingStateMessage.BlurredRadio())),
      label: p.part("label", (b, _value: number) => b)
    }
  }
})

// ---------------------------------------------------------------------------
// Rating
// ---------------------------------------------------------------------------

const STAR_PATH =
  "M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z"

/** Mantine's `Rating`. */
export const Rating = <Msg>(h: Html.H<Msg>, options: RatingOptions<Msg> = {}) => {
  const props = useProps("Rating", defaultProps as Partial<RatingOptions<Msg>>, options)
  const getStyles = createStyles<RatingSelector, typeof props>({
    name: "Rating",
    classes: RatingClasses,
    props,
    varsResolver: ratingVars
  })
  const id = props.id ?? h.id("mantine-Rating", props.name ?? props.key)
  const name = props.name ?? `${id}-name`
  const fractions = Math.floor(props.fractions ?? 1)
  const count = Math.floor(props.count ?? 5)
  const decimalUnit = 1 / fractions
  const stable = roundValueTo(props.value ?? 0, decimalUnit)
  const readOnly = props.readOnly === true
  const getSymbolLabel = props.getSymbolLabel ?? ((v: number) => `${v}`)

  return RatingState(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: { value: stable, count, fractions, readOnly, allowClear: props.allowClear === true },
    onEmit: {
      Picked: ({ value }) => props.onChange?.(value),
      Hovered: ({ value }) => props.onHover?.(value)
    },
    view: (rating) => {
      const { finalValue, hovered } = rating

      const symbol = (symbolValue: number, full: boolean): View.Input<Msg> => {
        const custom = full ? props.fullSymbol : props.emptySymbol
        const resolved = typeof custom === "function" ? custom(symbolValue) : custom
        if (resolved !== undefined && resolved !== null && resolved !== false && resolved !== "") return resolved
        return applyBox(h.svg, getStyles("starSymbol"), {
          attrs: {
            viewBox: "0 0 24 24",
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
            fill: "none",
            xmlns: "http://www.w3.org/2000/svg",
            "data-filled": full ? "true" : undefined
          }
        }).children(h.path.attr("d", STAR_PATH))
      }

      const item = (symbolValue: number, fractionValue: number, itemId: string) => {
        const full = props.highlightSelectedOnly ? symbolValue === finalValue : symbolValue <= finalValue
        const active = symbolValue === finalValue
        const zIndex = fractionValue === 1 ? undefined : active ? "2" : "0"
        const cut = active ? 100 - fractionValue * 100 : 100
        const clipPath = fractionValue === 1
          ? undefined
          : rating.rtl
          ? `inset(0 0 0 ${cut}% )`
          : `inset(0 ${cut}% 0 0)`
        const body = applyBox(h.div, getStyles("symbolBody", { style: { "--rating-symbol-clip-path": clipPath } }))
          .children(symbol(symbolValue, full))
        const labelStyles = getStyles("label", { style: { "--rating-item-z-index": zIndex } })
        if (readOnly) {
          // Mantine renders `htmlFor` on the read-only `div` too.
          return [applyBox(h.div, labelStyles, { attrs: { "data-read-only": "true", for: itemId } }).children(body)]
        }
        const input = applyBox(rating.input(h.input, symbolValue), getStyles("input"), {
          attrs: {
            id: itemId,
            type: "radio",
            "data-active": active ? "true" : undefined,
            "aria-label": getSymbolLabel(symbolValue),
            value: String(symbolValue),
            name
          }
        }).checked(symbolValue === stable)
        const label = applyBox(rating.label(h.label, symbolValue), labelStyles, { attrs: { for: itemId } }).children(body)
        return [input, label]
      }

      const groups = Array.from({ length: count }, (_, index) => {
        const integerValue = index + 1
        const items = Array.from({ length: index === 0 ? fractions + 1 : fractions }, (__, fractionIndex) => {
          const fractionValue = decimalUnit * (index === 0 ? fractionIndex : fractionIndex + 1)
          const symbolValue = roundValueTo(integerValue - 1 + fractionValue, decimalUnit)
          return item(symbolValue, fractionValue, `${id}-${index}-${fractionIndex}`)
        })
        return applyBox(h.div, getStyles("symbolGroup"), {
          attrs: { "data-active": !readOnly && Math.ceil(hovered) === integerValue ? "true" : undefined }
        }).children(...items.flat())
      })

      return applyBox(rating.root(h.div), getStyles("root"), {
        variant: props.variant,
        size: props.size as string | number | undefined,
        theme: props.theme,
        box: props,
        mod: props.mod,
        attrs: { id }
      }).children(...groups)
    }
  })
}
