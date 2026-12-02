/**
 * ScrollArea, ScrollAreaAutosize — Mantine `ScrollArea` and
 * `ScrollArea.Autosize` on Effect UI.
 *
 * Upstream: `@mantine/core/components/ScrollArea` (a fork of Radix's scroll
 * area). Same DOM (`root > viewport > content`, then one
 * `scrollbar > [thumb]` per axis and the `corner`), classes, data attributes
 * and CSS variables (`--scrollarea-scrollbar-size`,
 * `--scrollarea-over-scroll-behavior`, `--sa-corner-width`,
 * `--sa-corner-height`, `--sa-thumb-width`, `--sa-thumb-height`,
 * `--thumb-opacity`), so Mantine's CSS styles it unchanged.
 *
 * Mantine keeps everything it measures in React state and refs: the
 * viewport's and content's sizes, each scrollbar's size and padding, the
 * hover and scroll visibility timers, the drag's pointer offset, the edges
 * already reached. Here that state is the Model of a small component,
 * `ScrollAreaFrame`:
 *
 * - `MeasureScrollAreaViewport`, a stream mount on the viewport, reports its
 *   scroll offsets and sizes on every scroll and resize (of the viewport or
 *   its content), applies `startScrollPosition` once, and stops a
 *   shift+wheel at a vertical edge from reaching the page, as Mantine's
 *   `onWheel`.
 * - `TrackScrollAreaScrollbar`, a stream mount on each scrollbar, reports
 *   its size and padding, a press on the thumb (the pointer's offset in it),
 *   and the pointer's position along the track during a drag (with pointer
 *   capture); the frame turns that into a scroll offset with Mantine's
 *   `getScrollPositionFromPointer` and scrolls the viewport with the
 *   `ScrollViewport` Command. A wheel over the scrollbar scrolls the viewport
 *   in the mount, which must decide at once whether to cancel the wheel.
 * - `hover` visibility follows `pointerenter`/`pointerleave` on the root,
 *   and hides after `scrollHideDelay`; `scroll` visibility follows the
 *   scroll offsets (`scrolling` → `idle` after 100ms → `hidden` after
 *   `scrollHideDelay`, `interacting` while the pointer is on the scrollbar);
 *   `auto` shows a scrollbar while its axis overflows. The thumb shows when
 *   the viewport is smaller than the content, sized and placed from the
 *   Model.
 *
 * The caller's callbacks are message options: `onScrollPositionChange`,
 * `onTopReached`, `onBottomReached`, `onLeftReached`, `onRightReached`
 * (and `onOverflowChange` on the autosize variant). Content is the
 * `children` option, placed in the frame's slot, so its handlers still send
 * the caller's messages. Two scroll areas under one parent need a `key`.
 *
 *   ScrollArea(h, {
 *     h: 250,
 *     type: "always",
 *     onBottomReached: Msg.ReachedListEnd(),
 *     children: h.div.children(rows)
 *   })
 *
 * Server HTML and the first render are Mantine's server render: nothing
 * measured yet, so the viewport's overflow is `hidden` on both axes and no
 * thumb or corner shows; the first viewport report turns on the scrolling
 * axes, as Mantine's scrollbar effects do.
 *
 * Declared divergences:
 * - `viewportRef` isn't ported (no refs; State ownership). `viewportProps`
 *   takes `id`, `style` and `attributes` (React's other DOM props).
 * - The thumb math reads the `dir` option, where Mantine reads its
 *   `DirectionProvider` context (Composition: context becomes an option).
 */
import { Command, Mount, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as Renderer from "@effect/ui/Renderer"
import { Duration, Effect, Option, Queue, Schema, Stream } from "effect"
import { ScrollAreaClasses } from "../core/classes.ts"
import {
  applyBox,
  type ApplyBoxOptions,
  type BoxProps,
  createStyles,
  type ResolvedStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { rem } from "../core/units.ts"

export type ScrollAreaSelector = "root" | "viewport" | "viewportInner" | "scrollbar" | "thumb" | "corner" | "content"

export type ScrollAreaType = "auto" | "always" | "scroll" | "hover" | "never"
export type ScrollAreaScrollbars = "x" | "y" | "xy" | false
export type ScrollAreaOffsetScrollbars = boolean | "xy" | "x" | "y" | "present"

export interface ScrollPosition {
  readonly x: number
  readonly y: number
}

/** Mantine's `viewportProps`: what the port writes on the viewport besides its own. */
export interface ScrollAreaViewportProps {
  readonly id?: string | undefined
  /** Merged after the viewport's own style, as Mantine's `viewportProps.style`. */
  readonly style?: Html.Style | undefined
  /** Other attributes, written before the viewport's own (Mantine's spread order). */
  readonly attributes?: Readonly<Record<string, string | undefined>> | undefined
}

export interface ScrollAreaOptions<Msg> extends BoxProps, StylesApiProps<ScrollAreaSelector>, ThemeProps {
  /** Scrollbar width/height; numbers are px, converted to rem. Mantine's CSS defaults to 12px. */
  readonly scrollbarSize?: number | string | undefined
  /** When scrollbars show. Defaults to `hover`. */
  readonly type?: ScrollAreaType | undefined
  /** Ms before scrollbars hide, for `hover` and `scroll`. Defaults to 1000. */
  readonly scrollHideDelay?: number | undefined
  /** Axes that get a scrollbar. Defaults to `xy`. */
  readonly scrollbars?: ScrollAreaScrollbars | undefined
  /** Pads the viewport so scrollbars don't cover content: both axes, one, or only while one shows (`present`). */
  readonly offsetScrollbars?: ScrollAreaOffsetScrollbars | undefined
  /** `overscroll-behavior` of the viewport. */
  readonly overscrollBehavior?: string | undefined
  /** Scroll offsets applied once the viewport is in the page. */
  readonly startScrollPosition?: { readonly x?: number | undefined; readonly y?: number | undefined } | undefined
  /** Pins the vertical scrollbar to a side. */
  readonly verticalScrollbarPosition?: "left" | "right" | undefined
  readonly viewportProps?: ScrollAreaViewportProps | undefined
  /** Maps each scroll's offsets to the caller's message. */
  readonly onScrollPositionChange?: ((position: ScrollPosition) => NoInfer<Msg> | undefined) | undefined
  readonly onTopReached?: NoInfer<Msg> | undefined
  readonly onBottomReached?: NoInfer<Msg> | undefined
  readonly onLeftReached?: NoInfer<Msg> | undefined
  readonly onRightReached?: NoInfer<Msg> | undefined
  /** Written on the root, and the direction the thumb math follows. */
  readonly dir?: "ltr" | "rtl" | undefined
  readonly variant?: string | undefined
  readonly children?: View.Input<Msg> | undefined
  /** Names this child among its parent's scroll areas. */
  readonly key?: string | undefined
}

// ---------------------------------------------------------------------------
// Mantine's scroll math (`ScrollArea/utils`).

export interface ScrollbarSizes {
  readonly content: number
  readonly viewport: number
  readonly scrollbar: { readonly size: number; readonly paddingStart: number; readonly paddingEnd: number }
}

export const linearScale = (input: readonly [number, number], output: readonly [number, number]) => (value: number) => {
  if (input[0] === input[1] || output[0] === output[1]) return output[0]
  const ratio = (output[1] - output[0]) / (input[1] - input[0])
  return output[0] + ratio * (value - input[0])
}

export const getThumbRatio = (viewportSize: number, contentSize: number): number => {
  const ratio = viewportSize / contentSize
  return Number.isNaN(ratio) ? 0 : ratio
}

export const getThumbSize = (sizes: ScrollbarSizes): number => {
  const ratio = getThumbRatio(sizes.viewport, sizes.content)
  const scrollbarPadding = sizes.scrollbar.paddingStart + sizes.scrollbar.paddingEnd
  const thumbSize = (sizes.scrollbar.size - scrollbarPadding) * ratio
  return Math.max(thumbSize, 18)
}

export const getThumbOffsetFromScroll = (scrollPos: number, sizes: ScrollbarSizes, dir: "ltr" | "rtl" = "ltr") => {
  const thumbSizePx = getThumbSize(sizes)
  const scrollbarPadding = sizes.scrollbar.paddingStart + sizes.scrollbar.paddingEnd
  const scrollbar = sizes.scrollbar.size - scrollbarPadding
  const maxScrollPos = sizes.content - sizes.viewport
  const maxThumbPos = scrollbar - thumbSizePx
  const [min, max] = dir === "ltr" ? [0, maxScrollPos] : [maxScrollPos * -1, 0]
  const scrollWithoutMomentum = Math.min(max, Math.max(min, scrollPos))
  return linearScale([0, maxScrollPos], [0, maxThumbPos])(scrollWithoutMomentum)
}

export const getScrollPositionFromPointer = (
  pointerPos: number,
  pointerOffset: number,
  sizes: ScrollbarSizes,
  dir: "ltr" | "rtl" = "ltr"
) => {
  const thumbSizePx = getThumbSize(sizes)
  const thumbCenter = thumbSizePx / 2
  const offset = pointerOffset || thumbCenter
  const thumbOffsetFromEnd = thumbSizePx - offset
  const minPointerPos = sizes.scrollbar.paddingStart + offset
  const maxPointerPos = sizes.scrollbar.size - sizes.scrollbar.paddingEnd - thumbOffsetFromEnd
  const maxScrollPos = sizes.content - sizes.viewport
  const scrollRange: readonly [number, number] = dir === "ltr" ? [0, maxScrollPos] : [maxScrollPos * -1, 0]
  return linearScale([minPointerPos, maxPointerPos], scrollRange)(pointerPos)
}

export const isScrollingWithinScrollbarBounds = (scrollPos: number, maxScrollPos: number) =>
  scrollPos > 0 && scrollPos < maxScrollPos

const toInt = (value: string | null | undefined) => (value ? parseInt(value, 10) : 0)

// ---------------------------------------------------------------------------
// Mounts and Commands.

export const ViewportSample = Schema.Struct({
  scrolled: Schema.Boolean,
  scrollTop: Schema.Number,
  scrollLeft: Schema.Number,
  scrollHeight: Schema.Number,
  scrollWidth: Schema.Number,
  clientHeight: Schema.Number,
  clientWidth: Schema.Number,
  offsetHeight: Schema.Number,
  offsetWidth: Schema.Number
})
export type ViewportSample = typeof ViewportSample.Type

const StartPosition = Schema.Struct({ x: Schema.optional(Schema.Number), y: Schema.optional(Schema.Number) })

/**
 * Reports the viewport's offsets and sizes on every scroll and every resize of
 * the viewport or its content, applies `start` once, and stops a shift+wheel
 * at a vertical edge from reaching the page while `horizontal` scrolling is
 * on (Mantine's `ScrollAreaViewport` `onWheel`).
 */
export const MeasureScrollAreaViewport = Mount.makeStream(
  "MeasureScrollAreaViewport",
  { args: { start: Schema.NullOr(StartPosition), horizontal: Schema.Boolean } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<ViewportSample>((queue) =>
      Effect.gen(function*() {
        let horizontal = args.horizontal
        const sample = (scrolled: boolean): ViewportSample => ({
          scrolled,
          scrollTop: node.scrollTop,
          scrollLeft: node.scrollLeft,
          scrollHeight: node.scrollHeight,
          scrollWidth: node.scrollWidth,
          clientHeight: node.clientHeight,
          clientWidth: node.clientWidth,
          offsetHeight: node.offsetHeight,
          offsetWidth: node.offsetWidth
        })
        const onScroll = () => Queue.offerUnsafe(queue, sample(true))
        const onWheel = (event: WheelEvent) => {
          if (!horizontal || !event.shiftKey) return
          const { clientHeight, clientWidth, scrollHeight, scrollTop, scrollWidth } = node
          const isAtTop = scrollTop < 1
          const isAtBottom = scrollTop >= scrollHeight - clientHeight - 1
          if (scrollWidth > clientWidth && (isAtTop || isAtBottom)) event.stopPropagation()
        }
        let frame = 0
        const observer = new ResizeObserver(() => {
          cancelAnimationFrame(frame)
          frame = requestAnimationFrame(() => Queue.offerUnsafe(queue, sample(false)))
        })
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            node.addEventListener("scroll", onScroll)
            node.addEventListener("wheel", onWheel)
            observer.observe(node)
            if (node.firstElementChild) observer.observe(node.firstElementChild)
            Queue.offerUnsafe(queue, sample(false))
            if (args.start !== null) node.scrollTo({ left: args.start.x ?? 0, top: args.start.y ?? 0 })
          }),
          () =>
            Effect.sync(() => {
              cancelAnimationFrame(frame)
              observer.disconnect()
              node.removeEventListener("scroll", onScroll)
              node.removeEventListener("wheel", onWheel)
            })
        )
        yield* Stream.runForEach(changes, (next) => Effect.sync(() => (horizontal = next.horizontal)))
      })
    )
)

export type ScrollbarOrientation = "horizontal" | "vertical"

export type ScrollbarSample =
  | {
    readonly _tag: "Measured"
    readonly size: number
    readonly paddingStart: number
    readonly paddingEnd: number
    /** `offsetHeight` of the horizontal scrollbar, `offsetWidth` of the vertical one (the corner's size). */
    readonly offset: number
  }
  | { readonly _tag: "PressedThumb"; readonly offset: number }
  | { readonly _tag: "ReleasedThumb" }
  | { readonly _tag: "Dragged"; readonly position: number }

/**
 * A scrollbar's DOM work: its size and padding, the thumb press offset, the
 * pointer's position along the track during a drag (pointer capture, as
 * Mantine's `Scrollbar`), and the wheel, which scrolls the viewport and is
 * cancelled while the new offset is inside the scroll range.
 */
export const TrackScrollAreaScrollbar = Mount.makeStream(
  "TrackScrollAreaScrollbar",
  { args: { orientation: Schema.Literals(["horizontal", "vertical"]) } },
  (node: HTMLElement, args) =>
    Stream.callback<ScrollbarSample>((queue) =>
      Effect.gen(function*() {
        const vertical = args.orientation === "vertical"
        const viewport = () =>
          node.parentElement?.querySelector<HTMLElement>(":scope > [data-scrollarea-viewport]") ?? null
        const thumb = () => node.firstElementChild as HTMLElement | null
        let rect: DOMRect | null = null
        let userSelect = ""
        const measure = () => {
          const style = getComputedStyle(node)
          Queue.offerUnsafe(queue, {
            _tag: "Measured",
            size: vertical ? node.clientHeight : node.clientWidth,
            paddingStart: toInt(vertical ? style.paddingTop : style.paddingLeft),
            paddingEnd: toInt(vertical ? style.paddingBottom : style.paddingRight),
            offset: vertical ? node.offsetWidth : node.offsetHeight
          })
        }
        const drag = (event: PointerEvent) => {
          if (rect === null) return
          Queue.offerUnsafe(queue, {
            _tag: "Dragged",
            position: vertical ? event.clientY - rect.top : event.clientX - rect.left
          })
        }
        const onWheel = (event: WheelEvent) => {
          const element = viewport()
          if (element === null) return
          const max = vertical
            ? element.scrollHeight - element.offsetHeight
            : element.scrollWidth - element.offsetWidth
          const position = vertical ? element.scrollTop + event.deltaY : element.scrollLeft + event.deltaX
          if (vertical) element.scrollTop = position
          else element.scrollLeft = position
          if (isScrollingWithinScrollbarBounds(position, max)) event.preventDefault()
        }
        const onPointerDown = (event: PointerEvent) => {
          const target = event.target as HTMLElement
          const handle = thumb()
          if (handle !== null && handle.contains(target)) {
            const box = handle.getBoundingClientRect()
            Queue.offerUnsafe(queue, {
              _tag: "PressedThumb",
              offset: vertical ? event.clientY - box.top : event.clientX - box.left
            })
          }
          event.preventDefault()
          if (event.button === 0) {
            target.setPointerCapture(event.pointerId)
            rect = node.getBoundingClientRect()
            userSelect = document.body.style.webkitUserSelect
            document.body.style.webkitUserSelect = "none"
            drag(event)
          }
        }
        const onPointerUp = (event: PointerEvent) => {
          const target = event.target as HTMLElement
          const handle = thumb()
          if (handle !== null && handle.contains(target)) Queue.offerUnsafe(queue, { _tag: "ReleasedThumb" })
          if (target.hasPointerCapture(event.pointerId)) {
            event.preventDefault()
            target.releasePointerCapture(event.pointerId)
          }
        }
        const onLostCapture = () => {
          document.body.style.webkitUserSelect = userSelect
          rect = null
        }
        let frame = 0
        const observer = new ResizeObserver(() => {
          cancelAnimationFrame(frame)
          frame = requestAnimationFrame(measure)
        })
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            node.addEventListener("wheel", onWheel, { passive: false })
            node.addEventListener("pointerdown", onPointerDown)
            node.addEventListener("pointermove", drag)
            node.addEventListener("pointerup", onPointerUp)
            node.addEventListener("lostpointercapture", onLostCapture)
            observer.observe(node)
            const content = viewport()?.firstElementChild
            if (content) observer.observe(content)
            measure()
          }),
          () =>
            Effect.sync(() => {
              cancelAnimationFrame(frame)
              observer.disconnect()
              node.removeEventListener("wheel", onWheel)
              node.removeEventListener("pointerdown", onPointerDown)
              node.removeEventListener("pointermove", drag)
              node.removeEventListener("pointerup", onPointerUp)
              node.removeEventListener("lostpointercapture", onLostCapture)
            })
        )
        yield* Effect.never
      })
    )
)

const ViewportRef = Html.ref("ScrollArea.viewport", "div")

/** Scrolls the viewport to an offset on one axis (Mantine's `viewport.scrollTop = …` during a drag). */
export const ScrollViewport = Command.make(
  "ScrollViewport",
  { args: { ref: Renderer.Ref, top: Schema.optional(Schema.Number), left: Schema.optional(Schema.Number) } },
  ({ left, ref, top }) =>
    Effect.map(Renderer.Refs.use((refs) => refs.lookup(ref)), (element) => {
      if (Option.isNone(element)) return
      const node = element.value as HTMLElement
      if (top !== undefined) node.scrollTop = top
      if (left !== undefined) node.scrollLeft = left
    })
)

const Orientation = Schema.Literals(["horizontal", "vertical"])

export const ScrollAreaFrameMessage = UiSchema.TaggedEnum({
  MeasuredViewport: { sample: ViewportSample },
  ScrolledViewport: { sample: ViewportSample },
  MeasuredScrollbar: {
    orientation: Orientation,
    size: Schema.Number,
    paddingStart: Schema.Number,
    paddingEnd: Schema.Number,
    offset: Schema.Number
  },
  PressedThumb: { orientation: Orientation, offset: Schema.Number },
  ReleasedThumb: { orientation: Orientation },
  DraggedScrollbar: { orientation: Orientation, position: Schema.Number },
  EnteredRoot: {},
  LeftRoot: {},
  EnteredScrollbar: { orientation: Orientation },
  LeftScrollbar: { orientation: Orientation },
  CompletedWaitBeforeHideScrollbars: { run: Schema.Number },
  CompletedWaitForScrollEnd: { orientation: Orientation, run: Schema.Number },
  CompletedWaitBeforeHideScrollbar: { orientation: Orientation, run: Schema.Number }
})
export type ScrollAreaFrameMessage = typeof ScrollAreaFrameMessage.Type

export const ScrollAreaFrameEvents = UiSchema.TaggedEnum({
  Scrolled: { x: Schema.Number, y: Schema.Number },
  ReachedTop: {},
  ReachedBottom: {},
  ReachedLeft: {},
  ReachedRight: {},
  ChangedOverflow: { overflowing: Schema.Boolean }
})
export type ScrollAreaFrameEvents = typeof ScrollAreaFrameEvents.Type

/** Waits before `hover` scrollbars hide. */
export const WaitBeforeHideScrollbars = Command.make(
  "WaitBeforeHideScrollbars",
  { args: { run: Schema.Number, delay: Schema.Number }, mode: "switch" },
  ({ delay, run }) =>
    Effect.as(Effect.sleep(Duration.millis(delay)), ScrollAreaFrameMessage.CompletedWaitBeforeHideScrollbars({ run }))
)

/** Mantine's 100ms scroll-end debounce for `scroll` scrollbars. */
export const WaitForScrollEnd = Command.make(
  "WaitForScrollEnd",
  { args: { orientation: Orientation, run: Schema.Number }, mode: "switch", group: ["orientation"] },
  ({ orientation, run }) =>
    Effect.as(
      Effect.sleep(Duration.millis(100)),
      ScrollAreaFrameMessage.CompletedWaitForScrollEnd({ orientation, run })
    )
)

/** Waits before an idle `scroll` scrollbar hides. */
export const WaitBeforeHideScrollbar = Command.make(
  "WaitBeforeHideScrollbar",
  { args: { orientation: Orientation, run: Schema.Number, delay: Schema.Number }, mode: "switch", group: ["orientation"] },
  ({ delay, orientation, run }) =>
    Effect.as(
      Effect.sleep(Duration.millis(delay)),
      ScrollAreaFrameMessage.CompletedWaitBeforeHideScrollbar({ orientation, run })
    )
)

// ---------------------------------------------------------------------------
// The frame.

const Element = Schema.Struct({
  className: Schema.String,
  style: Schema.Record(Schema.String, Schema.String),
  attributes: Schema.Record(Schema.String, Schema.String)
})
type Element = typeof Element.Type

export const ScrollAreaFrameProps = Schema.Struct({
  type: Schema.Literals(["auto", "always", "scroll", "hover", "never"]),
  scrollHideDelay: Schema.Number,
  scrollbars: Schema.Literals(["x", "y", "xy", "none"]),
  offsetScrollbars: Schema.Literals(["xy", "x", "y", "present", "none"]),
  verticalScrollbarPosition: Schema.NullOr(Schema.Literals(["left", "right"])),
  startScrollPosition: Schema.NullOr(StartPosition),
  dir: Schema.Literals(["ltr", "rtl"]),
  root: Element,
  viewport: Element,
  content: Element,
  scrollbar: Element,
  thumb: Element,
  corner: Element
})
export type ScrollAreaFrameProps = typeof ScrollAreaFrameProps.Type

const Bar = Schema.Struct({
  measured: Schema.Boolean,
  size: Schema.Number,
  paddingStart: Schema.Number,
  paddingEnd: Schema.Number,
  offset: Schema.Number
})
type Bar = typeof Bar.Type

const ScrollState = Schema.Literals(["hidden", "scrolling", "idle", "interacting"])
type ScrollState = typeof ScrollState.Type

const Axes = <S extends Schema.Top>(schema: S) => Schema.Struct({ horizontal: schema, vertical: schema })

export const ScrollAreaFrameModel = Schema.Struct({
  /** The viewport reported once: the scrollbars' effects have run. */
  mounted: Schema.Boolean,
  viewport: ViewportSample,
  bars: Axes(Bar),
  pointerOffset: Axes(Schema.Number),
  hovered: Schema.Boolean,
  hoverRun: Schema.Number,
  scrollbarHovered: Schema.Boolean,
  scrollState: Axes(ScrollState),
  scrollRun: Axes(Schema.Number),
  edges: Schema.Struct({ top: Schema.Boolean, bottom: Schema.Boolean, left: Schema.Boolean, right: Schema.Boolean }),
  corner: Schema.Struct({ width: Schema.Number, height: Schema.Number }),
  overflowing: Schema.Boolean
})
export type ScrollAreaFrameModel = typeof ScrollAreaFrameModel.Type

const emptyBar: Bar = { measured: false, size: 0, paddingStart: 0, paddingEnd: 0, offset: 0 }
const emptyViewport: ViewportSample = {
  scrolled: false,
  scrollTop: 0,
  scrollLeft: 0,
  scrollHeight: 0,
  scrollWidth: 0,
  clientHeight: 0,
  clientWidth: 0,
  offsetHeight: 0,
  offsetWidth: 0
}

export const initialScrollAreaFrameModel: ScrollAreaFrameModel = {
  mounted: false,
  viewport: emptyViewport,
  bars: { horizontal: emptyBar, vertical: emptyBar },
  pointerOffset: { horizontal: 0, vertical: 0 },
  hovered: false,
  hoverRun: 0,
  scrollbarHovered: false,
  scrollState: { horizontal: "hidden", vertical: "hidden" },
  scrollRun: { horizontal: 0, vertical: 0 },
  edges: { top: true, bottom: false, left: true, right: false },
  corner: { width: 0, height: 0 },
  overflowing: false
}

const hasAxis = (scrollbars: ScrollAreaFrameProps["scrollbars"], orientation: ScrollbarOrientation) =>
  scrollbars === "xy" || scrollbars === (orientation === "horizontal" ? "x" : "y")

/** Mantine's `sizes` of one scrollbar: the viewport's and content's size on its axis, and its own. */
export const scrollbarSizes = (model: ScrollAreaFrameModel, orientation: ScrollbarOrientation): ScrollbarSizes => {
  const bar = model.bars[orientation]
  if (!bar.measured) return { content: 0, viewport: 0, scrollbar: { size: 0, paddingStart: 0, paddingEnd: 0 } }
  const v = model.viewport
  return {
    content: orientation === "horizontal" ? v.scrollWidth : v.scrollHeight,
    viewport: orientation === "horizontal" ? v.offsetWidth : v.offsetHeight,
    scrollbar: { size: bar.size, paddingStart: bar.paddingStart, paddingEnd: bar.paddingEnd }
  }
}

/** `ScrollAreaScrollbarAuto`'s overflow test. */
const overflows = (model: ScrollAreaFrameModel, orientation: ScrollbarOrientation) =>
  orientation === "horizontal"
    ? model.viewport.offsetWidth < model.viewport.scrollWidth
    : model.viewport.offsetHeight < model.viewport.scrollHeight

/**
 * Whether a scrollbar is in the DOM, per `type` (Mantine's Hover/Scroll/Auto/Visible).
 * Mantine's Hover scrollbar is force-mounted but hands an Auto scrollbar no
 * `forceMount`: it's drawn while its axis overflows, hovered or not, its
 * `data-state` saying whether the pointer is over the root.
 */
export const scrollbarRendered = (
  props: Pick<ScrollAreaFrameProps, "type" | "scrollbars">,
  model: ScrollAreaFrameModel,
  orientation: ScrollbarOrientation
): boolean =>
  hasAxis(props.scrollbars, orientation) &&
  (props.type === "hover" ? overflows(model, orientation) : true)

const cornerActive = (props: ScrollAreaFrameProps, model: ScrollAreaFrameModel) =>
  props.type !== "scroll" && scrollbarRendered(props, model, "horizontal") &&
  scrollbarRendered(props, model, "vertical")

const presentVisible = (model: ScrollAreaFrameModel, orientation: ScrollbarOrientation) =>
  orientation === "horizontal"
    ? model.viewport.scrollWidth > model.viewport.clientWidth
    : model.viewport.scrollHeight > model.viewport.clientHeight

const orientations: ReadonlyArray<ScrollbarOrientation> = ["horizontal", "vertical"]

export const ScrollAreaFrame = Html.component({
  name: "ScrollArea",
  props: ScrollAreaFrameProps,
  model: ScrollAreaFrameModel,
  message: ScrollAreaFrameMessage,
  events: ScrollAreaFrameEvents,
  slots: ["content"],
  restore: false
}).make({
  init: () => initialScrollAreaFrameModel,
  update: ($, message) =>
    ScrollAreaFrameMessage.match(message, {
      MeasuredViewport: ({ sample }) => {
        const overflowing = sample.scrollHeight > sample.clientHeight
        const step = $.evolve({ mounted: true, viewport: sample, overflowing })
        return overflowing === $.model.overflowing
          ? step
          : step.emit(ScrollAreaFrameEvents.ChangedOverflow({ overflowing }))
      },
      ScrolledViewport: ({ sample }) => {
        const { clientHeight, clientWidth, scrollHeight, scrollLeft, scrollTop, scrollWidth } = sample
        const bottom = scrollTop - (scrollHeight - clientHeight) >= -1
        const top = scrollTop === 0
        const right = scrollLeft - (scrollWidth - clientWidth) >= -1
        const left = scrollLeft === 0
        const previous = $.model.viewport
        const scrollState = { ...$.model.scrollState }
        const scrollRun = { ...$.model.scrollRun }
        const waits: Array<ReturnType<typeof WaitForScrollEnd.make>> = []
        if ($.props.type === "scroll") {
          for (const orientation of orientations) {
            const changed = orientation === "horizontal"
              ? previous.scrollLeft !== scrollLeft
              : previous.scrollTop !== scrollTop
            if (!changed) continue
            scrollState[orientation] = "scrolling"
            scrollRun[orientation] = scrollRun[orientation] + 1
            waits.push(WaitForScrollEnd.make({ orientation, run: scrollRun[orientation] }))
          }
        }
        let step = $.evolve({
          mounted: true,
          viewport: sample,
          scrollState,
          scrollRun,
          edges: { top, bottom, left, right }
        }).emit(ScrollAreaFrameEvents.Scrolled({ x: scrollLeft, y: scrollTop }))
        if (bottom && !$.model.edges.bottom) step = step.emit(ScrollAreaFrameEvents.ReachedBottom())
        if (top && !$.model.edges.top) step = step.emit(ScrollAreaFrameEvents.ReachedTop())
        if (right && !$.model.edges.right) step = step.emit(ScrollAreaFrameEvents.ReachedRight())
        if (left && !$.model.edges.left) step = step.emit(ScrollAreaFrameEvents.ReachedLeft())
        for (const wait of waits) step = step.run(wait)
        return step
      },
      MeasuredScrollbar: ({ offset, orientation, paddingEnd, paddingStart, size }) => {
        const bars = { ...$.model.bars, [orientation]: { measured: true, size, paddingStart, paddingEnd, offset } }
        const next = { ...$.model, bars }
        // Mantine's Corner observes both scrollbars while they're both in the DOM.
        const corner = cornerActive($.props, next)
        return $.evolve({
          bars,
          corner: corner ? { width: bars.vertical.offset, height: bars.horizontal.offset } : $.model.corner
        })
      },
      PressedThumb: ({ offset, orientation }) =>
        $.evolve({ pointerOffset: { ...$.model.pointerOffset, [orientation]: offset } }),
      ReleasedThumb: ({ orientation }) => $.evolve({ pointerOffset: { ...$.model.pointerOffset, [orientation]: 0 } }),
      DraggedScrollbar: ({ orientation, position }) => {
        const sizes = scrollbarSizes($.model, orientation)
        const offset = $.model.pointerOffset[orientation]
        const scroll = orientation === "horizontal"
          ? { left: getScrollPositionFromPointer(position, offset, sizes, $.props.dir) }
          : { top: getScrollPositionFromPointer(position, offset, sizes) }
        return $.run(ScrollViewport.make({ ref: ViewportRef, ...scroll }).pipe(Command.asNoop))
      },
      EnteredRoot: () => $.evolve({ hovered: true, hoverRun: (run) => run + 1 }),
      LeftRoot: () => {
        const run = $.model.hoverRun + 1
        return $.evolve({ hoverRun: run }).run(WaitBeforeHideScrollbars.make({ run, delay: $.props.scrollHideDelay }))
      },
      CompletedWaitBeforeHideScrollbars: ({ run }) => run === $.model.hoverRun ? $.evolve({ hovered: false }) : $.model,
      EnteredScrollbar: ({ orientation }) =>
        $.props.type === "scroll"
          ? $.evolve({
            scrollbarHovered: true,
            scrollState: { ...$.model.scrollState, [orientation]: "interacting" },
            scrollRun: { ...$.model.scrollRun, [orientation]: $.model.scrollRun[orientation] + 1 }
          })
          : $.evolve({ scrollbarHovered: true }),
      LeftScrollbar: ({ orientation }) => {
        if ($.props.type !== "scroll") return $.evolve({ scrollbarHovered: false })
        const run = $.model.scrollRun[orientation] + 1
        return $.evolve({
          scrollbarHovered: false,
          scrollState: { ...$.model.scrollState, [orientation]: "idle" },
          scrollRun: { ...$.model.scrollRun, [orientation]: run }
        }).run(WaitBeforeHideScrollbar.make({ orientation, run, delay: $.props.scrollHideDelay }))
      },
      CompletedWaitForScrollEnd: ({ orientation, run }) => {
        if (run !== $.model.scrollRun[orientation]) return $.model
        const next = run + 1
        return $.evolve({
          scrollState: { ...$.model.scrollState, [orientation]: "idle" },
          scrollRun: { ...$.model.scrollRun, [orientation]: next }
        }).run(WaitBeforeHideScrollbar.make({ orientation, run: next, delay: $.props.scrollHideDelay }))
      },
      CompletedWaitBeforeHideScrollbar: ({ orientation, run }) =>
        run === $.model.scrollRun[orientation] && $.model.scrollState[orientation] === "idle"
          ? $.evolve({ scrollState: { ...$.model.scrollState, [orientation]: "hidden" } })
          : $.model
    }),
  view: (h, model) => {
    const props = h.props
    const position = props.verticalScrollbarPosition ?? undefined
    const never = props.type === "never"
    const present = props.offsetScrollbars === "present"
    const enabled = (orientation: ScrollbarOrientation) => model.mounted && hasAxis(props.scrollbars, orientation)

    const scrollbar = (orientation: ScrollbarOrientation) => {
      if (!scrollbarRendered(props, model, orientation)) return false
      const sizes = scrollbarSizes(model, orientation)
      const ratio = getThumbRatio(sizes.viewport, sizes.content)
      const hasThumb = ratio > 0 && ratio < 1
      const horizontal = orientation === "horizontal"
      const state = props.type === "always" || props.type === "never"
        ? undefined
        : props.type === "hover"
        ? (model.hovered ? "visible" : "hidden")
        : props.type === "auto"
        ? (overflows(model, orientation) ? "visible" : "hidden")
        : (model.scrollState[orientation] === "hidden" ? "hidden" : "visible")
      const thumbSize = `${getThumbSize(sizes)}px`
      const style = horizontal
        ? { position: "absolute", ...props.scrollbar.style, "--sa-thumb-width": thumbSize }
        : { position: "absolute", "--sa-thumb-height": thumbSize, ...props.scrollbar.style }
      const offset = horizontal
        ? getThumbOffsetFromScroll(model.viewport.scrollLeft, sizes, props.dir)
        : getThumbOffsetFromScroll(model.viewport.scrollTop, sizes)
      // Keyed: a horizontal scrollbar that appears before the vertical one
      // must not take over the vertical one's element (and its mount).
      return h.div
        .key(orientation)
        .class(props.scrollbar.className)
        .style(style as Html.Style)
        .attrs({
          ...props.scrollbar.attributes,
          "data-orientation": orientation,
          "data-state": state,
          "data-vertical-scrollbar-position": position,
          "data-hidden": never || (present && !presentVisible(model, orientation)) ? "true" : undefined,
          "data-mantine-scrollbar": "true"
        })
        .on("pointerenter", ScrollAreaFrameMessage.EnteredScrollbar({ orientation }))
        .on("pointerleave", ScrollAreaFrameMessage.LeftScrollbar({ orientation }))
        .onMount(
          TrackScrollAreaScrollbar({ orientation }).pipe(Mount.map((sample: ScrollbarSample) => {
            switch (sample._tag) {
              case "Measured":
                return ScrollAreaFrameMessage.MeasuredScrollbar({
                  orientation,
                  size: sample.size,
                  paddingStart: sample.paddingStart,
                  paddingEnd: sample.paddingEnd,
                  offset: sample.offset
                })
              case "PressedThumb":
                return ScrollAreaFrameMessage.PressedThumb({ orientation, offset: sample.offset })
              case "ReleasedThumb":
                return ScrollAreaFrameMessage.ReleasedThumb({ orientation })
              case "Dragged":
                return ScrollAreaFrameMessage.DraggedScrollbar({ orientation, position: sample.position })
            }
          }))
        )
        .children(
          hasThumb &&
            h.div
              .class(props.thumb.className)
              .style({
                width: "var(--sa-thumb-width)",
                height: "var(--sa-thumb-height)",
                ...props.thumb.style,
                ...(horizontal ? {} : { "--thumb-opacity": sizes.scrollbar.size === 0 ? "0" : "1" }),
                transform: horizontal ? `translate3d(${offset}px, 0, 0)` : `translate3d(0, ${offset}px, 0)`
              } as Html.Style)
              .attrs({ ...props.thumb.attributes, "data-state": "visible" })
        )
    }

    const showCorner = cornerActive(props, model) && model.bars.vertical.offset > 0 &&
      model.bars.horizontal.offset > 0
    const root = h.div
      .class(props.root.className)
      .style({
        ...props.root.style,
        "--sa-corner-width": props.scrollbars !== "xy" ? "0px" : `${model.corner.width}px`,
        "--sa-corner-height": props.scrollbars !== "xy" ? "0px" : `${model.corner.height}px`
      } as Html.Style)
      .attrs(props.root.attributes)
    const hoverable = props.type === "hover" && props.scrollbars !== "none"
    return (hoverable
      ? root.on("pointerenter", ScrollAreaFrameMessage.EnteredRoot()).on("pointerleave", ScrollAreaFrameMessage.LeftRoot())
      : root).children(
        h.div
          .ref(ViewportRef)
          .class(props.viewport.className)
          .style({
            overflowX: enabled("horizontal") ? "scroll" : "hidden",
            overflowY: enabled("vertical") ? "scroll" : "hidden",
            ...props.viewport.style
          } as Html.Style)
          .attrs({
            ...props.viewport.attributes,
            "data-offset-scrollbars": props.offsetScrollbars === "none" ? undefined : props.offsetScrollbars,
            "data-scrollbars": props.scrollbars === "none" ? undefined : props.scrollbars,
            "data-vertical-scrollbar-position": position,
            "data-horizontal-hidden": present && !presentVisible(model, "horizontal") ? "true" : undefined,
            "data-vertical-hidden": present && !presentVisible(model, "vertical") ? "true" : undefined,
            "data-scrollarea-viewport": "true"
          })
          .onMount(
            MeasureScrollAreaViewport({
              start: props.startScrollPosition,
              horizontal: hasAxis(props.scrollbars, "horizontal")
            }).pipe(Mount.map((sample: ViewportSample) =>
              sample.scrolled
                ? ScrollAreaFrameMessage.ScrolledViewport({ sample })
                : ScrollAreaFrameMessage.MeasuredViewport({ sample })
            ))
          )
          .children(
            h.div.class(props.content.className).style(props.content.style as Html.Style).attrs(
              props.content.attributes
            ).children(h.slots.content)
          ),
        scrollbar("horizontal"),
        scrollbar("vertical"),
        showCorner &&
          h.div
            .class(props.corner.className)
            .style({
              ...props.corner.style,
              width: `${model.bars.vertical.offset}px`,
              height: `${model.bars.horizontal.offset}px`
            } as Html.Style)
            .attrs({
              ...props.corner.attributes,
              "data-vertical-scrollbar-position": position,
              "data-hovered": model.scrollbarHovered ? "true" : undefined,
              "data-hidden": never ? "true" : undefined
            })
      )
  }
})

// ---------------------------------------------------------------------------
// The view functions.

const definedRecord = (record: Readonly<Record<string, unknown>>): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(record)) {
    if (value !== undefined && value !== null && value !== false) out[key] = String(value)
  }
  return out
}

/** What `applyBox` writes, captured as data for the frame. */
export const boxElementData = (styles: ResolvedStyles, options: ApplyBoxOptions = {}): Element => {
  const out = { className: "", style: {} as Record<string, string>, attributes: {} as Record<string, string> }
  const recorder = {
    class: (className: string) => ((out.className = className), recorder),
    style: (style: Html.Style) => ((out.style = definedRecord(style as Record<string, unknown>)), recorder),
    attrs: (attributes: Record<string, unknown>) => ((out.attributes = definedRecord(attributes)), recorder)
  }
  applyBox(recorder as any, styles, options)
  return out
}

const elementData = (styles: ResolvedStyles): Element => ({
  className: styles.className,
  style: definedRecord(styles.style),
  attributes: definedRecord(styles.attributes)
})

export const scrollAreaVars = (
  _theme: unknown,
  { overscrollBehavior, scrollbarSize, scrollbars }: Pick<
    ScrollAreaOptions<unknown>,
    "overscrollBehavior" | "scrollbarSize" | "scrollbars"
  >
) => {
  let overscroll = overscrollBehavior
  if (overscrollBehavior && scrollbars) {
    if (scrollbars === "x") overscroll = `${overscrollBehavior} auto`
    else if (scrollbars === "y") overscroll = `auto ${overscrollBehavior}`
  }
  return {
    root: {
      "--scrollarea-scrollbar-size": rem(scrollbarSize),
      "--scrollarea-over-scroll-behavior": overscroll,
      "--scrollarea-offset-size": undefined
    }
  }
}

const defaultProps: Partial<ScrollAreaOptions<unknown>> = { scrollHideDelay: 1000, type: "hover", scrollbars: "xy" }

interface FrameExtras<Msg> {
  /** Attributes on the root besides the Box ones (`data-autosize`). */
  readonly rootAttributes?: Readonly<Record<string, string>> | undefined
  readonly onOverflowChange?: ((overflowing: boolean) => NoInfer<Msg> | undefined) | undefined
}

const renderScrollArea = <Msg>(
  h: Html.H<Msg>,
  name: string,
  options: ScrollAreaOptions<Msg>,
  extras: FrameExtras<Msg> = {}
) => {
  const props = useProps(name, defaultProps as Partial<ScrollAreaOptions<Msg>>, options)
  const getStyles = createStyles<ScrollAreaSelector, typeof props>({
    name: "ScrollArea",
    classes: ScrollAreaClasses,
    props,
    varsResolver: scrollAreaVars
  })
  const root = boxElementData(getStyles("root"), {
    variant: props.variant,
    mod: props.mod,
    box: props,
    theme: props.theme,
    attrs: { dir: props.dir, ...extras.rootAttributes }
  })
  const viewportStyles = getStyles("viewport", { style: props.viewportProps?.style })
  const viewport = elementData(viewportStyles)
  const viewportProps = props.viewportProps
  const scrollbars = props.scrollbars === false ? "none" : props.scrollbars ?? "xy"
  const offset = props.offsetScrollbars
  return ScrollAreaFrame(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      type: props.type ?? "hover",
      scrollHideDelay: props.scrollHideDelay ?? 1000,
      scrollbars,
      offsetScrollbars: offset === true ? "xy" : offset === false || offset === undefined ? "none" : offset,
      verticalScrollbarPosition: props.verticalScrollbarPosition ?? null,
      startScrollPosition: props.startScrollPosition === undefined ? null : {
        ...(props.startScrollPosition.x === undefined ? {} : { x: props.startScrollPosition.x }),
        ...(props.startScrollPosition.y === undefined ? {} : { y: props.startScrollPosition.y })
      },
      dir: props.dir ?? "ltr",
      root,
      viewport: {
        ...viewport,
        attributes: {
          ...definedRecord({ ...viewportProps?.attributes, id: viewportProps?.id }),
          ...viewport.attributes
        }
      },
      content: elementData(getStyles("content")),
      scrollbar: elementData(getStyles("scrollbar")),
      thumb: elementData(getStyles("thumb")),
      corner: elementData(getStyles("corner"))
    },
    onEmit: {
      Scrolled: ({ x, y }) => props.onScrollPositionChange?.({ x, y }),
      ReachedTop: () => props.onTopReached,
      ReachedBottom: () => props.onBottomReached,
      ReachedLeft: () => props.onLeftReached,
      ReachedRight: () => props.onRightReached,
      ChangedOverflow: ({ overflowing }) => extras.onOverflowChange?.(overflowing)
    },
    slots: { content: props.children }
  })
}

/**
 * Mantine's `ScrollArea`. Returns the frame: the content is the `children`
 * option. Two under one parent need a `key`.
 */
export const ScrollArea = <Msg>(h: Html.H<Msg>, options: ScrollAreaOptions<Msg> = {}) =>
  renderScrollArea(h, "ScrollArea", options)

export interface ScrollAreaAutosizeOptions<Msg>
  extends Omit<ScrollAreaOptions<Msg>, "onLeftReached" | "onRightReached" | "attributes">
{
  /** Maps a change of whether the content overflows vertically to the caller's message. */
  readonly onOverflowChange?: ((overflowing: boolean) => NoInfer<Msg> | undefined) | undefined
}

/**
 * Mantine's `ScrollArea.Autosize`: grows with its content up to the style
 * props' `mah`/`h`, then scrolls. Style props, `className`, `style` and
 * `mod` go on the outer box, as Mantine's.
 */
export const ScrollAreaAutosize = <Msg>(h: Html.H<Msg>, options: ScrollAreaAutosizeOptions<Msg> = {}) => {
  const props = useProps("ScrollAreaAutosize", defaultProps as Partial<ScrollAreaAutosizeOptions<Msg>>, options)
  const {
    children,
    classNames,
    styles,
    scrollbarSize,
    scrollHideDelay,
    type,
    dir,
    offsetScrollbars,
    overscrollBehavior,
    onScrollPositionChange,
    unstyled,
    variant,
    viewportProps,
    scrollbars,
    style,
    vars,
    onBottomReached,
    onTopReached,
    startScrollPosition,
    verticalScrollbarPosition,
    onOverflowChange,
    key,
    theme,
    className,
    mod,
    ...box
  } = props
  const outer = applyBox(h.div, { className: className ?? "", style: { display: "flex", overflow: "hidden", ...definedRecord(style ?? {}) }, attributes: {} }, {
    variant,
    mod,
    box,
    theme
  })
  const inner = h.div.style({
    display: "flex",
    flexDirection: "column",
    flex: "1",
    overflow: "hidden",
    ...(scrollbars === "y" ? { minWidth: "0" } : {}),
    ...(scrollbars === "x" ? { minHeight: "0" } : {}),
    ...(scrollbars === "xy" || scrollbars === false ? { minWidth: "0", minHeight: "0" } : {})
  })
  return outer.children(
    inner.children(
      renderScrollArea(h, "ScrollArea", {
        classNames,
        styles,
        scrollHideDelay,
        scrollbarSize,
        type,
        dir,
        offsetScrollbars,
        overscrollBehavior,
        onScrollPositionChange,
        unstyled,
        variant,
        viewportProps,
        vars,
        scrollbars,
        onBottomReached,
        onTopReached,
        startScrollPosition,
        verticalScrollbarPosition,
        children,
        key,
        theme
      }, { rootAttributes: { "data-autosize": "true" }, onOverflowChange })
    )
  )
}
