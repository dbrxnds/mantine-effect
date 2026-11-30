/**
 * FloatingWindow, FloatingWindowState — Mantine `FloatingWindow` and
 * `FloatingWindow.ResizeHandle` on Effect UI.
 *
 * Upstream: `@mantine/core/components/FloatingWindow` and `@mantine/hooks`'
 * `useFloatingWindow`. Same DOM (a `Paper` root with the FloatingWindow
 * classes, `[resize handle div]` inside), classes, `data-dragging`, ARIA and
 * CSS variables (`--floating-window-z-index`, `--floating-window-width`,
 * `--floating-window-height`), and the same math, ported line by line: the
 * initial position from `initialPosition` or the element's own
 * `left`/`right`/`top`/`bottom`, `constrainToViewport` with
 * `constrainOffset`, `axis` locking, `dragHandleSelector` and
 * `excludeDragHandleSelector`, re-constraining when the window resizes, and
 * the handle's pointer and keyboard resizing (arrows by Mantine's
 * `KEYBOARD_STEP` of 10px, Home/End to the min/max) clamped to `dimensions`
 * and the viewport.
 *
 * The position, the drag, the resize and the measured sizes are interaction
 * state the caller would never store, so they live in `FloatingWindowState`,
 * a headless component, and reach the caller as events:
 * `onPositionChange({ x, y })`, `onDragStart`, `onDragEnd`,
 * `onSizeChange({ width, height })`, `onResizeStart`, `onResizeEnd`.
 * Mantine writes the position and size on the element by hand; here the
 * Model holds them and the view writes the same `left`/`top`/`right: unset`/
 * `bottom: unset` and `width`/`height`, once the element has been measured
 * (Mantine's effects run after mount, so the server HTML has none of them).
 * Two mounts read the DOM and report facts: `TrackFloatingWindow` on the
 * root (its size and computed position, a `ResizeObserver`, the viewport,
 * presses on a drag handle and the pointer's moves until release, with
 * Mantine's mouse and touch listeners), and `TrackResizeHandle` on the
 * handle. While a drag or a resize runs, the document body gets Mantine's
 * `user-select: none`.
 *
 *   FloatingWindow(h, {
 *     dragHandleSelector: ".title",
 *     excludeDragHandleSelector: "button",
 *     initialPosition: { top: 80, left: 40 },
 *     dimensions: { initialWidth: 320, minWidth: 200, maxWidth: 600 },
 *     onPositionChange: (position) => Msg.MovedNotes(position),
 *     shadow: "md",
 *     p: "md",
 *     view: (floatingWindow) => [
 *       h.div.class("title").children("Notes", CloseButton(h, { onPress: Msg.ClickedCloseNotes() })),
 *       notes,
 *       floatingWindow.resizeHandle({ style: { position: "absolute", right: 0, bottom: 0 } })
 *     ]
 *   })
 *
 * `FloatingWindow.ResizeHandle` is `floatingWindow.resizeHandle(options)`
 * in the `view` closure (Mantine's context becomes the closure's argument),
 * returning the handle's `<div>` for `.children(…)`. `floatingWindow` also
 * has `isDragging` and `size`. Without a handle, `children` takes the
 * content. Two FloatingWindows under one parent need a `key`.
 *
 * `setPositionRef` (Mantine's imperative `setPosition`) is the `moveTo`
 * option, a target the window moves to: `{ top?, left?, right?, bottom? }`
 * in px, clamped as Mantine's `setPosition` clamps, reported through
 * `onPositionChange`. The window moves when `moveTo` changes value, and on a
 * fresh mount once it's placed; the same target again does nothing, so to
 * send it back to a place it was moved to before, clear `moveTo` (for
 * example on `onDragStart`) and set it again. `initialPosition` keeps
 * Mantine's name and behavior: it places the window when it's first measured
 * and again whenever it (or `constrainToViewport`/`constrainOffset`)
 * changes, as Mantine's effect does.
 *
 * Portals: Mantine renders the root through `OptionalPortal`; as the
 * `Affix` port, the window renders where it's called, as Mantine's
 * `withinPortal={false}`, and `position: fixed` places it against the
 * viewport either way.
 *
 * Declared divergences:
 * - `setPositionRef` becomes the `moveTo` target (PORTING 1, state
 *   ownership: no refs; a prop naming a target, as AGENTS.md's "Who owns the
 *   state" allows).
 * - `FloatingWindow.ResizeHandle` is a part handed to the `view` closure
 *   (PORTING 2, composition: React context becomes the closure's argument).
 */
import { Mount, Subscription, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import { FloatingWindowClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  pickStyleProps,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineRadius, MantineShadow } from "../core/units.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"
import { Paper } from "./Paper.ts"

// ---------------------------------------------------------------------------
// useFloatingWindow's math
// ---------------------------------------------------------------------------

/** A position in px from the viewport's top left corner. */
export interface FloatingWindowPosition {
  readonly x: number
  readonly y: number
}

/** A place in the viewport, in px from its edges: Mantine's `FloatingWindowPositionConfig`. */
export interface FloatingWindowPositionConfig {
  readonly top?: number | undefined
  readonly left?: number | undefined
  readonly right?: number | undefined
  readonly bottom?: number | undefined
}

/** Mantine's `FloatingWindowDimensions`, in px. */
export interface FloatingWindowDimensions {
  readonly initialWidth?: number | undefined
  readonly minWidth?: number | undefined
  readonly maxWidth?: number | undefined
  readonly initialHeight?: number | undefined
  readonly minHeight?: number | undefined
  readonly maxHeight?: number | undefined
}

export interface FloatingWindowSize {
  readonly width: number
  readonly height: number
}

export interface FloatingWindowConstraints {
  readonly constrainToViewport?: boolean | undefined
  readonly constrainOffset?: number | undefined
}

/** Mantine's `px`: a computed `…px` length as a number, anything else `0`. */
export const parsePx = (value: string): number => value.endsWith("px") ? parseFloat(value) : 0

/** Mantine's `clampToViewport`. */
export const clampToViewport = (
  position: FloatingWindowPosition,
  size: FloatingWindowSize,
  viewport: FloatingWindowSize,
  offset = 0
): FloatingWindowPosition => {
  const maxX = viewport.width - size.width - offset
  const maxY = viewport.height - size.height - offset
  return {
    x: Math.min(Math.max(offset, position.x), maxX),
    y: Math.min(Math.max(offset, position.y), maxY)
  }
}

/** Mantine's `getConstrainedPosition`: the position kept in the viewport when `constrainToViewport`. */
export const getConstrainedPosition = (
  position: FloatingWindowPosition,
  size: FloatingWindowSize,
  viewport: FloatingWindowSize,
  options: FloatingWindowConstraints
): FloatingWindowPosition =>
  options.constrainToViewport ? clampToViewport(position, size, viewport, options.constrainOffset ?? 0) : position

/** The element's computed `left`/`top`/`right`/`bottom`, in px (`0` for non-px values). */
export interface FloatingWindowInsets {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
}

/** Mantine's `calculateInitialPosition`: `initialPosition` if given, else the element's own insets. */
export const calculateInitialPosition = (
  measured: { readonly size: FloatingWindowSize; readonly viewport: FloatingWindowSize; readonly insets: FloatingWindowInsets },
  options: FloatingWindowConstraints & { readonly initialPosition?: FloatingWindowPositionConfig | undefined }
): FloatingWindowPosition => {
  const { size, viewport, insets } = measured
  const offset = options.constrainOffset ?? 0
  const { top, left, right, bottom } = options.initialPosition ?? {}
  const x = left != null
    ? left
    : right != null
    ? viewport.width - size.width - right
    : insets.left || viewport.width - size.width - insets.right || offset
  const y = top != null
    ? top
    : bottom != null
    ? viewport.height - size.height - bottom
    : insets.top || viewport.height - size.height - insets.bottom || offset
  return options.constrainToViewport
    ? clampToViewport({ x, y }, size, viewport, options.constrainOffset)
    : { x, y }
}

/** Mantine's `setPosition`: where a `moveTo` target puts the window. */
export const resolveMoveTo = (
  target: FloatingWindowPositionConfig,
  current: FloatingWindowPosition,
  size: FloatingWindowSize,
  viewport: FloatingWindowSize,
  options: FloatingWindowConstraints
): FloatingWindowPosition => {
  const offset = options.constrainOffset ?? 0
  let x: number | undefined
  let y: number | undefined
  if (target.left != null) x = target.left
  else if (target.right != null) x = viewport.width - size.width - target.right
  if (target.top != null) y = target.top
  else if (target.bottom != null) y = viewport.height - size.height - target.bottom
  const position = { x: x ?? current.x, y: y ?? current.y }
  return options.constrainToViewport ? clampToViewport(position, size, viewport, offset) : position
}

/** Mantine's drag `onMove`: the position for a pointer, from where the press grabbed the window. */
export const dragPosition = (input: {
  readonly pointer: FloatingWindowPosition
  /** Where the press grabbed the window, from its top left corner. */
  readonly grab: FloatingWindowPosition
  readonly current: FloatingWindowPosition
  readonly size: FloatingWindowSize
  readonly viewport: FloatingWindowSize
  readonly axis?: "x" | "y" | undefined
} & FloatingWindowConstraints): FloatingWindowPosition => {
  const constrained = getConstrainedPosition(
    { x: input.pointer.x - input.grab.x, y: input.pointer.y - input.grab.y },
    input.size,
    input.viewport,
    input
  )
  if (input.axis === "x") return { x: constrained.x, y: input.current.y }
  if (input.axis === "y") return { x: input.current.x, y: constrained.y }
  return constrained
}

/** Mantine's `matchesExcludeSelector` and `getHandle`: whether a press on `target` starts a drag. */
export const isDragHandle = (
  root: Element,
  target: unknown,
  options: { readonly dragHandleSelector?: string | undefined; readonly excludeDragHandleSelector?: string | undefined }
): boolean => {
  const view = root.ownerDocument.defaultView as (typeof globalThis & Window) | null
  if (view === null || !(target instanceof view.Node)) return false
  const excluded = (node: Node) =>
    options.excludeDragHandleSelector !== undefined && options.excludeDragHandleSelector !== "" &&
    node instanceof view.Element && node.closest(options.excludeDragHandleSelector) !== null
  if (options.dragHandleSelector === undefined || options.dragHandleSelector === "") return !excluded(target)
  return Array.from(root.querySelectorAll(options.dragHandleSelector)).some((handle) =>
    handle.contains(target) && !excluded(target)
  )
}

/** Mantine's `clampDimension` (FloatingWindow and its resize handle). */
export const clampDimension = (
  value: number,
  min: number | undefined,
  max: number | undefined,
  viewportMax?: number | undefined
): number => {
  let v = value
  if (min != null) v = Math.max(v, min)
  if (max != null) v = Math.min(v, max)
  if (viewportMax != null) v = Math.min(v, viewportMax)
  return v
}

/** Mantine's `getViewportLimits`: the largest size that keeps the window in the viewport. */
export const getViewportLimits = (
  position: FloatingWindowPosition,
  viewport: FloatingWindowSize,
  options: FloatingWindowConstraints
): { readonly maxWidth: number | undefined; readonly maxHeight: number | undefined } => {
  if (!options.constrainToViewport) return { maxWidth: undefined, maxHeight: undefined }
  const offset = options.constrainOffset ?? 0
  return { maxWidth: viewport.width - position.x - offset, maxHeight: viewport.height - position.y - offset }
}

/** Mantine's `KEYBOARD_STEP`: px per arrow key on the resize handle. */
export const KEYBOARD_STEP = 10

/** Whether `dimensions` makes the width (`"width"`) or the height resizable, as Mantine's `hasWidth`/`hasHeight`. */
export const resizable = (dimensions: FloatingWindowDimensions | undefined, axis: "width" | "height"): boolean =>
  axis === "width"
    ? dimensions?.initialWidth != null || dimensions?.minWidth != null || dimensions?.maxWidth != null
    : dimensions?.initialHeight != null || dimensions?.minHeight != null || dimensions?.maxHeight != null

/** Mantine's handle `onKeyDown`: the size a key asks for, `null` per dimension it leaves, or `null` for a key it ignores. */
export const keyboardResize = (
  key: string,
  size: FloatingWindowSize,
  dimensions: FloatingWindowDimensions | undefined
): { readonly width: number | null; readonly height: number | null } | null => {
  const hasWidth = resizable(dimensions, "width")
  const hasHeight = resizable(dimensions, "height")
  let width: number | null = null
  let height: number | null = null
  if (key === "ArrowRight" && hasWidth) width = size.width + KEYBOARD_STEP
  else if (key === "ArrowLeft" && hasWidth) width = size.width - KEYBOARD_STEP
  else if (key === "ArrowDown" && hasHeight) height = size.height + KEYBOARD_STEP
  else if (key === "ArrowUp" && hasHeight) height = size.height - KEYBOARD_STEP
  else if (key === "Home") {
    if (hasWidth) width = dimensions?.minWidth ?? size.width
    if (hasHeight) height = dimensions?.minHeight ?? size.height
  } else if (key === "End") {
    if (hasWidth) width = dimensions?.maxWidth ?? size.width
    if (hasHeight) height = dimensions?.maxHeight ?? size.height
  }
  return width === null && height === null ? null : { width, height }
}

/** Mantine's handle `applySize`: the size written on the window, clamped to `dimensions` and the viewport. */
export const applySize = (
  request: { readonly width: number | null; readonly height: number | null },
  position: FloatingWindowPosition,
  viewport: FloatingWindowSize,
  dimensions: FloatingWindowDimensions | undefined,
  options: FloatingWindowConstraints
): { readonly width: number | null; readonly height: number | null } => {
  const limits = getViewportLimits(position, viewport, options)
  return {
    width: request.width === null
      ? null
      : clampDimension(request.width, dimensions?.minWidth, dimensions?.maxWidth, limits.maxWidth),
    height: request.height === null
      ? null
      : clampDimension(request.height, dimensions?.minHeight, dimensions?.maxHeight, limits.maxHeight)
  }
}

// ---------------------------------------------------------------------------
// FloatingWindowState: the headless component
// ---------------------------------------------------------------------------

const Px = Schema.optional(Schema.Number)

export const FloatingWindowPositionConfigSchema = Schema.Struct({ top: Px, left: Px, right: Px, bottom: Px })

export const FloatingWindowDimensionsSchema = Schema.Struct({
  initialWidth: Px,
  minWidth: Px,
  maxWidth: Px,
  initialHeight: Px,
  minHeight: Px,
  maxHeight: Px
})

export const FloatingWindowStateProps = Schema.Struct({
  /** `false` turns dragging off. */
  enabled: Schema.Boolean,
  constrainToViewport: Schema.Boolean,
  constrainOffset: Schema.optional(Schema.Number),
  dragHandleSelector: Schema.optional(Schema.String),
  excludeDragHandleSelector: Schema.optional(Schema.String),
  axis: Schema.optional(Schema.Literals(["x", "y"])),
  initialPosition: Schema.optional(FloatingWindowPositionConfigSchema),
  /** A target the window moves to when it changes (Mantine's `setPosition`). */
  moveTo: Schema.optional(FloatingWindowPositionConfigSchema),
  dimensions: Schema.optional(FloatingWindowDimensionsSchema)
})
export type FloatingWindowStateProps = typeof FloatingWindowStateProps.Type

const ResizeStart = Schema.Struct({ x: Schema.Number, y: Schema.Number, width: Schema.Number, height: Schema.Number })

export const FloatingWindowStateModel = Schema.Struct({
  /** Whether the window has been measured and placed (Mantine's `initialized`). */
  placed: Schema.Boolean,
  x: Schema.Number,
  y: Schema.Number,
  width: Schema.Number,
  height: Schema.Number,
  viewportWidth: Schema.Number,
  viewportHeight: Schema.Number,
  dragging: Schema.Boolean,
  /** Where the press grabbed the window, from its top left corner. */
  grabX: Schema.Number,
  grabY: Schema.Number,
  /** The pointer and the size a handle press started from, while a resize runs. */
  resize: Schema.NullOr(ResizeStart),
  /** The size the handle wrote on the window, per dimension. */
  styleWidth: Schema.NullOr(Schema.Number),
  styleHeight: Schema.NullOr(Schema.Number),
  /** The handle's `aria-valuenow` after a resize. */
  valueNow: Schema.NullOr(Schema.Number),
  /** A `moveTo` that arrived before the window was placed. */
  pendingMoveTo: Schema.NullOr(FloatingWindowPositionConfigSchema)
})
export type FloatingWindowStateModel = typeof FloatingWindowStateModel.Type

const Viewport = { viewportWidth: Schema.Number, viewportHeight: Schema.Number }

export const FloatingWindowStateMessage = UiSchema.TaggedEnum({
  MeasuredWindow: {
    width: Schema.Number,
    height: Schema.Number,
    ...Viewport,
    left: Schema.Number,
    top: Schema.Number,
    right: Schema.Number,
    bottom: Schema.Number
  },
  ResizedWindow: { width: Schema.Number, height: Schema.Number, ...Viewport },
  ResizedViewport: { ...Viewport },
  PressedDragHandle: { x: Schema.Number, y: Schema.Number, left: Schema.Number, top: Schema.Number },
  MovedPointer: { x: Schema.Number, y: Schema.Number, width: Schema.Number, height: Schema.Number, ...Viewport },
  ReleasedPointer: {},
  ChangedMoveTo: { target: FloatingWindowPositionConfigSchema },
  PressedResizeHandle: { x: Schema.Number, y: Schema.Number },
  MovedResizePointer: { x: Schema.Number, y: Schema.Number, ...Viewport },
  ReleasedResizeHandle: {},
  PressedResizeKey: { key: Schema.String }
})
export type FloatingWindowStateMessage = typeof FloatingWindowStateMessage.Type

export const FloatingWindowStateEvents = UiSchema.TaggedEnum({
  /** The window moved, by a drag or `moveTo` (Mantine's `onPositionChange`). */
  Moved: { x: Schema.Number, y: Schema.Number },
  /** Mantine's `onDragStart`. */
  StartedDrag: {},
  /** Mantine's `onDragEnd`. */
  EndedDrag: {},
  /** The handle resized the window (Mantine's `onSizeChange`). */
  Resized: { width: Schema.Number, height: Schema.Number },
  /** A pointer resize began on the handle (Mantine's `onResizeStart`; not for keys). */
  StartedResize: {},
  /** A pointer resize ended (Mantine's `onResizeEnd`; not for keys). */
  EndedResize: {}
})
export type FloatingWindowStateEvents = typeof FloatingWindowStateEvents.Type

type Point = { readonly clientX: number; readonly clientY: number }

const pointOf = (event: Event): Point | undefined =>
  "touches" in event ? (event as unknown as { touches: ArrayLike<Point> }).touches[0] : event as unknown as Point

const isSecondaryButton = (event: Event) => "button" in event && (event as MouseEvent).button !== 0

const viewportOf = (node: Element) => {
  const view = node.ownerDocument.defaultView
  return { viewportWidth: view?.innerWidth ?? 0, viewportHeight: view?.innerHeight ?? 0 }
}

/**
 * Follows the pointer through the document after a press, as Mantine's
 * mouse and touch listeners do. Returns the function that stops following.
 */
const followPress = (
  document: Document,
  onMove: (event: Event) => void,
  onEnd: () => void
): () => void => {
  const listening = new AbortController()
  const { signal } = listening
  document.addEventListener("mousemove", onMove, { signal })
  document.addEventListener("mouseup", onEnd, { signal })
  document.addEventListener("touchmove", onMove, { signal, passive: false })
  document.addEventListener("touchend", onEnd, { signal })
  document.addEventListener("touchcancel", onEnd, { signal })
  return () => listening.abort()
}

/**
 * The root's mount: reports the window's size and computed insets (again
 * when `placement` changes, as Mantine's placement effect reruns), its
 * resizes (`ResizeObserver`), the viewport's, and a drag from a press on a
 * drag handle (`enabled`, the primary button, `dragHandleSelector` and
 * `excludeDragHandleSelector`) to the release.
 */
export const TrackFloatingWindow = Mount.makeStream(
  "TrackFloatingWindow",
  {
    args: {
      enabled: Schema.Boolean,
      dragHandleSelector: Schema.NullOr(Schema.String),
      excludeDragHandleSelector: Schema.NullOr(Schema.String),
      /** A key of what places the window: `initialPosition`, `constrainToViewport`, `constrainOffset`. */
      placement: Schema.String
    }
  },
  (node: HTMLElement, args, changes) =>
    Stream.callback<FloatingWindowStateMessage>((queue) =>
      Effect.gen(function*() {
        const document = node.ownerDocument
        const view = document.defaultView
        let current = args
        let stopDrag: (() => void) | null = null
        const offer = (message: FloatingWindowStateMessage) => Queue.offerUnsafe(queue, message)
        const measure = () => {
          const rect = node.getBoundingClientRect()
          const style = view?.getComputedStyle(node)
          offer(FloatingWindowStateMessage.MeasuredWindow({
            width: rect.width,
            height: rect.height,
            ...viewportOf(node),
            left: parsePx(style?.left ?? ""),
            top: parsePx(style?.top ?? ""),
            right: parsePx(style?.right ?? ""),
            bottom: parsePx(style?.bottom ?? "")
          }))
        }
        const onMove = (event: Event) => {
          const point = pointOf(event)
          if (stopDrag === null || point === undefined) return
          event.preventDefault()
          const rect = node.getBoundingClientRect()
          offer(FloatingWindowStateMessage.MovedPointer({
            x: point.clientX,
            y: point.clientY,
            width: rect.width,
            height: rect.height,
            ...viewportOf(node)
          }))
        }
        const onEnd = () => {
          if (stopDrag === null) return
          stopDrag()
          stopDrag = null
          offer(FloatingWindowStateMessage.ReleasedPointer())
        }
        const onStart = (event: Event) => {
          if (!current.enabled) return
          const point = pointOf(event)
          if (point === undefined || isSecondaryButton(event)) return
          const options = {
            ...(current.dragHandleSelector === null ? {} : { dragHandleSelector: current.dragHandleSelector }),
            ...(current.excludeDragHandleSelector === null
              ? {}
              : { excludeDragHandleSelector: current.excludeDragHandleSelector })
          }
          if (stopDrag !== null || !isDragHandle(node, event.target, options)) return
          const rect = node.getBoundingClientRect()
          stopDrag = followPress(document, onMove, onEnd)
          offer(FloatingWindowStateMessage.PressedDragHandle({
            x: point.clientX,
            y: point.clientY,
            left: rect.left,
            top: rect.top
          }))
        }
        const onViewport = () => offer(FloatingWindowStateMessage.ResizedViewport(viewportOf(node)))
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            node.addEventListener("mousedown", onStart)
            node.addEventListener("touchstart", onStart, { passive: false })
            view?.addEventListener("resize", onViewport)
            measure()
            const observer = typeof ResizeObserver === "undefined"
              ? null
              : new ResizeObserver(() => {
                const rect = node.getBoundingClientRect()
                offer(FloatingWindowStateMessage.ResizedWindow({
                  width: rect.width,
                  height: rect.height,
                  ...viewportOf(node)
                }))
              })
            observer?.observe(node)
            return observer
          }),
          (observer) =>
            Effect.sync(() => {
              observer?.disconnect()
              node.removeEventListener("mousedown", onStart)
              node.removeEventListener("touchstart", onStart)
              view?.removeEventListener("resize", onViewport)
              stopDrag?.()
              stopDrag = null
            })
        )
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            const replace = next.placement !== current.placement
            current = next
            if (replace) measure()
          })).pipe(Effect.forkScoped)
      })
    )
)

/**
 * The resize handle's mount: a press (primary button) that isn't the
 * window's drag, then the pointer's moves until the release. `active` is
 * whether `dimensions` makes anything resizable; a press is still kept from
 * the window when it isn't, as Mantine's.
 */
export const TrackResizeHandle = Mount.makeStream(
  "TrackResizeHandle",
  { args: { active: Schema.Boolean } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<FloatingWindowStateMessage>((queue) =>
      Effect.gen(function*() {
        const document = node.ownerDocument
        let active = args.active
        let stopResize: (() => void) | null = null
        const offer = (message: FloatingWindowStateMessage) => Queue.offerUnsafe(queue, message)
        const onMove = (event: Event) => {
          const point = pointOf(event)
          if (stopResize === null || point === undefined) return
          event.preventDefault()
          offer(FloatingWindowStateMessage.MovedResizePointer({ x: point.clientX, y: point.clientY, ...viewportOf(node) }))
        }
        const onEnd = () => {
          if (stopResize === null) return
          stopResize()
          stopResize = null
          offer(FloatingWindowStateMessage.ReleasedResizeHandle())
        }
        const onStart = (event: Event) => {
          if (isSecondaryButton(event)) return
          event.stopPropagation()
          event.preventDefault()
          const point = pointOf(event)
          if (!active || point === undefined || stopResize !== null) return
          stopResize = followPress(document, onMove, onEnd)
          offer(FloatingWindowStateMessage.PressedResizeHandle({ x: point.clientX, y: point.clientY }))
        }
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            node.addEventListener("mousedown", onStart)
            node.addEventListener("touchstart", onStart, { passive: false })
          }),
          () =>
            Effect.sync(() => {
              node.removeEventListener("mousedown", onStart)
              node.removeEventListener("touchstart", onStart)
              stopResize?.()
              stopResize = null
            })
        )
        yield* Stream.runForEach(changes, (next) => Effect.sync(() => (active = next.active))).pipe(Effect.forkScoped)
      })
    )
)

/** Mantine's body styles while a drag or a resize runs, removed when it ends or the window unmounts. */
const lockSelection = Stream.callback<FloatingWindowStateMessage>(() =>
  Effect.acquireRelease(
    Effect.sync(() => {
      if (typeof document === "undefined") return
      document.body.style.userSelect = "none"
      document.body.style.setProperty("-webkit-user-select", "none")
    }),
    () =>
      Effect.sync(() => {
        if (typeof document === "undefined") return
        document.body.style.userSelect = ""
        document.body.style.setProperty("-webkit-user-select", "")
      })
  )
)

const placementKey = (props: FloatingWindowStateProps) =>
  JSON.stringify([
    props.initialPosition?.top ?? null,
    props.initialPosition?.left ?? null,
    props.initialPosition?.right ?? null,
    props.initialPosition?.bottom ?? null,
    props.constrainToViewport,
    props.constrainOffset ?? null
  ])

const definedTarget = (target: {
  readonly [K in keyof FloatingWindowPositionConfig]: number | null | undefined
}): FloatingWindowPositionConfig => ({
  ...(target.top == null ? {} : { top: target.top }),
  ...(target.left == null ? {} : { left: target.left }),
  ...(target.right == null ? {} : { right: target.right }),
  ...(target.bottom == null ? {} : { bottom: target.bottom })
})

export const FloatingWindowState = Html.component({
  name: "FloatingWindow",
  props: FloatingWindowStateProps,
  model: FloatingWindowStateModel,
  message: FloatingWindowStateMessage,
  events: FloatingWindowStateEvents,
  restore: false
}).make({
  init: () => ({
    placed: false,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    viewportWidth: 0,
    viewportHeight: 0,
    dragging: false,
    grabX: 0,
    grabY: 0,
    resize: null,
    styleWidth: null,
    styleHeight: null,
    valueNow: null,
    pendingMoveTo: null
  }),
  update: ($, message) => {
    const props = $.props
    const model = $.model
    const constraints = { constrainToViewport: props.constrainToViewport, constrainOffset: props.constrainOffset }
    const size = { width: model.width, height: model.height }
    const viewport = { width: model.viewportWidth, height: model.viewportHeight }

    // Mantine's handle applySize: writes the size, reports what it became.
    const resizeTo = (
      request: { readonly width: number | null; readonly height: number | null },
      viewportNow: FloatingWindowSize
    ) => {
      const next = applySize(request, { x: model.x, y: model.y }, viewportNow, props.dimensions, constraints)
      const width = next.width ?? model.width
      const height = next.height ?? model.height
      return $.evolve({
        width,
        height,
        viewportWidth: viewportNow.width,
        viewportHeight: viewportNow.height,
        styleWidth: next.width ?? model.styleWidth,
        styleHeight: next.height ?? model.styleHeight,
        valueNow: next.width === null ? model.valueNow : Math.round(next.width)
      }).emit(FloatingWindowStateEvents.Resized({ width, height }))
    }

    return FloatingWindowStateMessage.match(message, {
      MeasuredWindow: (measured) => {
        const measuredSize = { width: measured.width, height: measured.height }
        const measuredViewport = { width: measured.viewportWidth, height: measured.viewportHeight }
        const placed = calculateInitialPosition(
          { size: measuredSize, viewport: measuredViewport, insets: measured },
          { ...constraints, initialPosition: props.initialPosition }
        )
        const step = $.evolve({
          placed: true,
          x: placed.x,
          y: placed.y,
          ...measuredSize,
          viewportWidth: measured.viewportWidth,
          viewportHeight: measured.viewportHeight,
          pendingMoveTo: null
        })
        if (model.pendingMoveTo === null) return step
        const moved = resolveMoveTo(model.pendingMoveTo, placed, measuredSize, measuredViewport, constraints)
        return step.evolve({ x: moved.x, y: moved.y }).emit(FloatingWindowStateEvents.Moved(moved))
      },
      ResizedWindow: ({ width, height, viewportWidth, viewportHeight }) => {
        if (!model.placed) return $.evolve({ width, height, viewportWidth, viewportHeight })
        const constrained = getConstrainedPosition(
          { x: model.x, y: model.y },
          { width, height },
          { width: viewportWidth, height: viewportHeight },
          constraints
        )
        return $.evolve({ width, height, viewportWidth, viewportHeight, x: constrained.x, y: constrained.y })
      },
      ResizedViewport: ({ viewportWidth, viewportHeight }) => $.evolve({ viewportWidth, viewportHeight }),
      PressedDragHandle: ({ x, y, left, top }) =>
        !props.enabled || model.dragging
          ? model
          : $.evolve({ dragging: true, grabX: x - left, grabY: y - top }).emit(FloatingWindowStateEvents.StartedDrag()),
      MovedPointer: ({ x, y, width, height, viewportWidth, viewportHeight }) => {
        if (!model.dragging) return model
        const next = dragPosition({
          pointer: { x, y },
          grab: { x: model.grabX, y: model.grabY },
          current: { x: model.x, y: model.y },
          size: { width, height },
          viewport: { width: viewportWidth, height: viewportHeight },
          axis: props.axis,
          ...constraints
        })
        return $.evolve({ x: next.x, y: next.y, width, height, viewportWidth, viewportHeight })
          .emit(FloatingWindowStateEvents.Moved(next))
      },
      ReleasedPointer: () =>
        model.dragging ? $.evolve({ dragging: false }).emit(FloatingWindowStateEvents.EndedDrag()) : model,
      ChangedMoveTo: ({ target }) => {
        if (!model.placed) return $.evolve({ pendingMoveTo: target })
        const moved = resolveMoveTo(target, { x: model.x, y: model.y }, size, viewport, constraints)
        return $.evolve({ x: moved.x, y: moved.y }).emit(FloatingWindowStateEvents.Moved(moved))
      },
      PressedResizeHandle: ({ x, y }) =>
        !model.placed || model.resize !== null
          ? model
          : $.evolve({ resize: { x, y, width: model.width, height: model.height } })
            .emit(FloatingWindowStateEvents.StartedResize()),
      MovedResizePointer: ({ x, y, viewportWidth, viewportHeight }) => {
        const start = model.resize
        if (start === null) return model
        const request = {
          width: resizable(props.dimensions, "width") ? start.width + x - start.x : null,
          height: resizable(props.dimensions, "height") ? start.height + y - start.y : null
        }
        return request.width === null && request.height === null
          ? $.evolve({ viewportWidth, viewportHeight })
          : resizeTo(request, { width: viewportWidth, height: viewportHeight })
      },
      ReleasedResizeHandle: () =>
        model.resize === null ? model : $.evolve({ resize: null }).emit(FloatingWindowStateEvents.EndedResize()),
      PressedResizeKey: ({ key }) => {
        if (!model.placed) return model
        const request = keyboardResize(key, size, props.dimensions)
        return request === null ? model : resizeTo(request, viewport)
      }
    })
  },
  subscriptions: ({ model, props }) => [
    (model.dragging || model.resize !== null) && Subscription.make("lockSelection", lockSelection),
    props.moveTo !== undefined &&
    Subscription.make(
      "moveTo",
      [props.moveTo.top ?? null, props.moveTo.left ?? null, props.moveTo.right ?? null, props.moveTo.bottom ?? null],
      ([top, left, right, bottom]) =>
        Stream.make(FloatingWindowStateMessage.ChangedMoveTo({ target: definedTarget({ top, left, right, bottom }) }))
    )
  ],
  parts: (p, model) => {
    const props = p.props
    const dimensions = props.dimensions
    const hasWidth = resizable(dimensions, "width")
    const hasHeight = resizable(dimensions, "height")
    const size = { width: model.width, height: model.height }
    // Mantine sets `aria-valuenow` in an effect: the initial width once
    // mounted, then the width each resize leaves.
    const valueNow = !hasWidth || !model.placed
      ? undefined
      : model.valueNow !== null
      ? model.valueNow
      : dimensions?.initialWidth != null
      ? Math.round(clampDimension(dimensions.initialWidth, dimensions.minWidth, dimensions.maxWidth))
      : undefined
    const style: Record<string, string> = {}
    if (model.placed) {
      style.left = `${model.x}px`
      style.top = `${model.y}px`
      style.right = "unset"
      style.bottom = "unset"
    }
    if (model.styleWidth !== null) style.width = `${model.styleWidth}px`
    if (model.styleHeight !== null) style.height = `${model.styleHeight}px`
    return {
      isDragging: model.dragging,
      placed: model.placed,
      position: { x: model.x, y: model.y } as FloatingWindowPosition,
      size: size as FloatingWindowSize,
      /** What Mantine writes on the element by hand: the position once placed, the size a resize left. */
      style: style as Html.Style,
      root: p.part("div", (b) =>
        b.onMount(TrackFloatingWindow({
          enabled: props.enabled,
          dragHandleSelector: props.dragHandleSelector ?? null,
          excludeDragHandleSelector: props.excludeDragHandleSelector ?? null,
          placement: placementKey(props)
        }))),
      resizeHandle: p.part("div", (b) =>
        b.attrs({
          role: "separator",
          "aria-label": "Resize window",
          "aria-valuemin": dimensions?.minWidth === undefined ? undefined : String(dimensions.minWidth),
          "aria-valuemax": dimensions?.maxWidth === undefined ? undefined : String(dimensions.maxWidth),
          "aria-valuenow": valueNow === undefined ? undefined : String(valueNow),
          tabindex: "0"
        })
          .on(
            "keydown",
            ({ key }) =>
              model.placed && keyboardResize(key, size, dimensions) !== null
                ? FloatingWindowStateMessage.PressedResizeKey({ key })
                : undefined,
            { preventDefault: true }
          )
          .onMount(TrackResizeHandle({ active: hasWidth || hasHeight })))
    }
  }
})

// ---------------------------------------------------------------------------
// FloatingWindow: the view function
// ---------------------------------------------------------------------------

export type FloatingWindowSelector = "root"

/** `FloatingWindow.ResizeHandle`'s props: a Box with the handle's ARIA and keys. */
export interface FloatingWindowResizeHandleOptions extends BoxProps, ThemeProps {
  /** `Resize window` by default. */
  readonly "aria-label"?: string | undefined
  readonly variant?: string | undefined
  /** Other attributes on the handle, as Mantine's `...others`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
}

/** What the `view` closure gets: Mantine's FloatingWindow context, as data and parts. */
export interface FloatingWindowParts<Msg> {
  /** Whether a drag runs (Mantine's `isDragging`, the root's `data-dragging`). */
  readonly isDragging: boolean
  /** The window's measured size. */
  readonly size: FloatingWindowSize
  /** The window's position once placed. */
  readonly position: FloatingWindowPosition
  /** `FloatingWindow.ResizeHandle`: the handle's `<div>`, for `.children(…)`. */
  readonly resizeHandle: (options?: FloatingWindowResizeHandleOptions) => Html.Element<
    Msg,
    never,
    Html.EventsOf<"div">,
    HTMLDivElement,
    "div"
  >
}

export interface FloatingWindowOptions<Msg> extends BoxProps, StylesApiProps<FloatingWindowSelector>, ThemeProps {
  /** `false` turns dragging off. */
  readonly enabled?: boolean | undefined
  /** Keeps the window inside the viewport. Default `true`. */
  readonly constrainToViewport?: boolean | undefined
  /** Distance in px kept from the viewport's edges, with `constrainToViewport`. */
  readonly constrainOffset?: number | undefined
  /** Selector of the elements that start a drag. The whole window by default. */
  readonly dragHandleSelector?: string | undefined
  /** Selector of elements inside a drag handle that don't start a drag. */
  readonly excludeDragHandleSelector?: string | undefined
  /** Locks dragging to one axis. */
  readonly axis?: "x" | "y" | undefined
  /** Where the window starts. Without it, the window's own `left`/`right`/`top`/`bottom`. */
  readonly initialPosition?: FloatingWindowPositionConfig | undefined
  /** A target the window moves to when it changes (Mantine's `setPositionRef`). */
  readonly moveTo?: FloatingWindowPositionConfig | undefined
  /** Maps a new position (a drag, a `moveTo`) to the caller's message. */
  readonly onPositionChange?: ((position: FloatingWindowPosition) => NoInfer<Msg> | undefined) | undefined
  readonly onDragStart?: NoInfer<Msg> | undefined
  readonly onDragEnd?: NoInfer<Msg> | undefined
  /** `z-index` of the root. Default `getDefaultZIndex("overlay")` (400). */
  readonly zIndex?: string | number | undefined
  /** Sizes for a resizable window, in px. */
  readonly dimensions?: FloatingWindowDimensions | undefined
  /** Maps the size the resize handle left to the caller's message. */
  readonly onSizeChange?: ((size: FloatingWindowSize) => NoInfer<Msg> | undefined) | undefined
  /** Sent when a pointer resize starts (not for keys). */
  readonly onResizeStart?: NoInfer<Msg> | undefined
  /** Sent when a pointer resize ends (not for keys). */
  readonly onResizeEnd?: NoInfer<Msg> | undefined
  readonly shadow?: MantineShadow | undefined
  readonly radius?: MantineRadius | undefined
  readonly withBorder?: boolean | undefined
  readonly variant?: string | undefined
  /** The content, when it needs no resize handle. */
  readonly children?: View.Input<Msg> | undefined
  /** The content, with the window's parts (`resizeHandle`, `isDragging`). Wins over `children`. */
  readonly view?: ((floatingWindow: FloatingWindowParts<Msg>) => View.Input<Msg>) | undefined
  /** Names this child among its parent's `FloatingWindow`s. */
  readonly key?: string | undefined
}

const defaultProps: Partial<FloatingWindowOptions<unknown>> = {
  constrainToViewport: true,
  zIndex: getDefaultZIndex("overlay")
}

/** The variables Mantine writes with `__vars`. */
export const floatingWindowVars = (
  zIndex: string | number,
  dimensions: FloatingWindowDimensions | undefined
): Record<string, string> => {
  const vars: Record<string, string> = { "--floating-window-z-index": zIndex.toString() }
  if (dimensions?.initialWidth != null) {
    vars["--floating-window-width"] = `${
      clampDimension(dimensions.initialWidth, dimensions.minWidth, dimensions.maxWidth)
    }px`
  }
  if (dimensions?.initialHeight != null) {
    vars["--floating-window-height"] = `${
      clampDimension(dimensions.initialHeight, dimensions.minHeight, dimensions.maxHeight)
    }px`
  }
  return vars
}

export const FloatingWindow = <Msg>(h: Html.H<Msg>, options: FloatingWindowOptions<Msg>) => {
  const props = useProps("FloatingWindow", defaultProps as Partial<FloatingWindowOptions<Msg>>, options)
  const { theme } = props
  const getStyles = createStyles<FloatingWindowSelector, typeof props>({
    name: "FloatingWindow",
    classes: FloatingWindowClasses,
    props
  })
  const root = getStyles("root")
  const vars = floatingWindowVars(props.zIndex ?? getDefaultZIndex("overlay"), props.dimensions)

  return FloatingWindowState(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      enabled: props.enabled !== false,
      constrainToViewport: props.constrainToViewport === true,
      ...(props.constrainOffset === undefined ? {} : { constrainOffset: props.constrainOffset }),
      ...(props.dragHandleSelector === undefined ? {} : { dragHandleSelector: props.dragHandleSelector }),
      ...(props.excludeDragHandleSelector === undefined
        ? {}
        : { excludeDragHandleSelector: props.excludeDragHandleSelector }),
      ...(props.axis === undefined ? {} : { axis: props.axis }),
      ...(props.initialPosition === undefined ? {} : { initialPosition: props.initialPosition }),
      ...(props.moveTo === undefined ? {} : { moveTo: props.moveTo }),
      ...(props.dimensions === undefined ? {} : { dimensions: props.dimensions })
    },
    onEmit: {
      Moved: ({ x, y }) => props.onPositionChange?.({ x, y }),
      StartedDrag: () => props.onDragStart,
      EndedDrag: () => props.onDragEnd,
      Resized: ({ width, height }) => props.onSizeChange?.({ width, height }),
      StartedResize: () => props.onResizeStart,
      EndedResize: () => props.onResizeEnd
    },
    view: (floatingWindow) => {
      const parts: FloatingWindowParts<Msg> = {
        isDragging: floatingWindow.isDragging,
        size: floatingWindow.size,
        position: floatingWindow.position,
        resizeHandle: (handleOptions = {}) => {
          const handle = useProps("FloatingWindowResizeHandle", null, handleOptions)
          const box = applyBox(
            h.div,
            {
              className: handle.className ?? "",
              style: { touchAction: "none", ...handle.style } as Record<string, string>,
              attributes: {}
            },
            { variant: handle.variant, mod: handle.mod, box: handle, theme: handle.theme ?? theme }
          )
          const part = floatingWindow.resizeHandle(box)
          // Mantine spreads `...others` after its own ARIA.
          const others: Record<string, string> = {}
          for (const [name, value] of Object.entries({ "aria-label": handle["aria-label"], ...handle.attrs })) {
            if (value !== undefined) others[name] = value
          }
          return Object.keys(others).length === 0 ? part : part.attrs(others)
        }
      }
      return floatingWindow.root(
        Paper(h, {
          ...pickStyleProps(props),
          theme,
          className: root.className,
          style: { ...root.style, ...vars, ...floatingWindow.style } as Html.Style,
          attributes: props.attributes,
          shadow: props.shadow,
          radius: props.radius,
          withBorder: props.withBorder,
          variant: props.variant,
          hiddenFrom: props.hiddenFrom,
          visibleFrom: props.visibleFrom,
          lightHidden: props.lightHidden,
          darkHidden: props.darkHidden,
          mod: [{ dragging: floatingWindow.isDragging }, props.mod]
        })
      ).children(props.view === undefined ? props.children : props.view(parts))
    }
  })
}
