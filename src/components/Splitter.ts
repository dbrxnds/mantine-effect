/**
 * Splitter, SplitterState — Mantine `Splitter` and `Splitter.Pane` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Splitter` and `@mantine/hooks`'
 * `useSplitter`. Same DOM (`root > pane (handle > thumb > svg) pane …`),
 * classes, data attributes, ARIA and CSS variables, and the same resize
 * math, ported line by line: percent and pixel modes (`px`/`rem` sizes),
 * `min`/`max`, collapsible panes with `collapseThreshold`, `redistribute`
 * (`nearest`, `equal` or a function), keyboard steps (`step`, `shiftStep`,
 * Home, End, Enter to collapse or expand), double-click reset, RTL.
 *
 * The caller owns the sizes: `sizes` (each pane's `defaultSize` when left
 * out) and `onSizeChange(sizes)` with the sizes a drag, a key or a reset
 * asks for. What the caller would never store lives in `SplitterState`, a
 * headless component: the handle being dragged, the press it started from,
 * the container's measured size (a `ResizeObserver` mount,
 * `MeasureSplitter`, Mantine's `getBoundingClientRect`) and the sizes a
 * collapsed pane had. A press captures the pointer on its handle, so the
 * moves and the release reach it wherever the pointer goes; moves are
 * coalesced per animation frame, as Mantine's `requestAnimationFrame` does.
 * While a drag runs, the document body gets Mantine's `user-select: none`
 * and resize cursor.
 *
 * Panes are data, as Mantine's `Splitter.Pane` children:
 *
 *   Splitter(h, {
 *     sizes: model.sizes,
 *     onSizeChange: (sizes) => Msg.ResizedPanes({ sizes }),
 *     panes: [
 *       { defaultSize: 30, min: 10, children: Sidebar(h) },
 *       { defaultSize: 70, children: Editor(h) }
 *     ]
 *   })
 *
 * The Splitter is a child component: two under one parent need a `key`.
 *
 * Declared divergences:
 * - Uncontrolled sizes aren't ported (PORTING 1, state ownership): the
 *   caller owns `sizes`; without them the panes keep their `defaultSize`.
 * - `splitterRef` (Mantine's imperative `setSizes`/`collapse`/`expand`/
 *   `reset`) isn't ported (PORTING 1, no refs): the caller changes `sizes`.
 * - `Splitter.Pane` children become the `panes` list, and the direction
 *   Mantine reads from `DirectionProvider` is the `dir` option (PORTING 2,
 *   composition).
 */
import { Mount, Subscription, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import { getThemeColor } from "../core/color.ts"
import { SplitterClasses } from "../core/classes.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type Mod,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { rem } from "../core/units.ts"
import { mergeStylesApi } from "./Box.ts"

// ---------------------------------------------------------------------------
// useSplitter's math
// ---------------------------------------------------------------------------

/** A pane size: a percentage as a number or `"30%"`, or a fixed `"200px"`/`"12rem"`. */
export type SplitterPaneSize = number | string

export interface SplitterPanel {
  readonly defaultSize: SplitterPaneSize
  readonly min?: SplitterPaneSize | undefined
  readonly max?: SplitterPaneSize | undefined
  readonly collapsible?: boolean | undefined
  readonly collapseThreshold?: SplitterPaneSize | undefined
}

/** A panel with its sizes in the working unit (percent, or px in pixel mode). */
export interface SplitterResolvedPanel {
  readonly defaultSize: number
  readonly min: number
  readonly max: number
  readonly collapseThreshold: number | undefined
  readonly collapsible: boolean | undefined
}

export type SplitterRedistribute =
  | "nearest"
  | "equal"
  | ((input: {
    readonly sizes: Array<number>
    readonly panels: ReadonlyArray<SplitterResolvedPanel>
    readonly handleIndex: number
    readonly delta: number
  }) => Array<number>)

const PX_RE = /^(-?[\d.]+)px$/
const REM_RE = /^(-?[\d.]+)rem$/
const PERCENT_RE = /^(-?[\d.]+)%$/

const isFixedSize = (size: unknown): size is string =>
  typeof size === "string" && (PX_RE.test(size) || REM_RE.test(size))

const sizeMagnitude = (size: SplitterPaneSize): number => typeof size === "number" ? size : parseFloat(size)

export const detectPixelMode = (options: {
  readonly panels: ReadonlyArray<SplitterPanel>
  readonly step?: SplitterPaneSize | undefined
  readonly shiftStep?: SplitterPaneSize | undefined
  readonly sizes?: ReadonlyArray<SplitterPaneSize> | undefined
}): boolean =>
  options.panels.some((panel) =>
    isFixedSize(panel.defaultSize) || isFixedSize(panel.min) || isFixedSize(panel.max) ||
    isFixedSize(panel.collapseThreshold)
  ) || isFixedSize(options.step) || isFixedSize(options.shiftStep) || (options.sizes?.some(isFixedSize) ?? false)

const resolveSize = (size: SplitterPaneSize, pixelMode: boolean, containerPx: number, rootFontSize: number): number => {
  if (!pixelMode) return sizeMagnitude(size)
  if (typeof size === "number") return size / 100 * containerPx
  const percent = PERCENT_RE.exec(size)
  if (percent) return parseFloat(percent[1]!) / 100 * containerPx
  const remMatch = REM_RE.exec(size)
  if (remMatch) return parseFloat(remMatch[1]!) * rootFontSize
  const pxMatch = PX_RE.exec(size)
  if (pxMatch) return parseFloat(pxMatch[1]!)
  return 0
}

const getFixedScale = (
  sizes: ReadonlyArray<SplitterPaneSize>,
  pixelMode: boolean,
  containerPx: number,
  rootFontSize: number
): number => {
  if (!pixelMode) return 1
  let fixedTotal = 0
  sizes.forEach((size) => {
    if (isFixedSize(size)) fixedTotal += resolveSize(size, true, containerPx, rootFontSize)
  })
  return fixedTotal > containerPx && fixedTotal > 0 ? containerPx / fixedTotal : 1
}

const resolveWorkingSizes = (
  sizes: ReadonlyArray<SplitterPaneSize>,
  pixelMode: boolean,
  containerPx: number,
  rootFontSize: number
): Array<number> => {
  if (!pixelMode) return sizes.map((size) => sizeMagnitude(size))
  let fixedTotal = 0
  let flexibleWeight = 0
  sizes.forEach((size) => {
    if (isFixedSize(size)) fixedTotal += resolveSize(size, true, containerPx, rootFontSize)
    else flexibleWeight += sizeMagnitude(size)
  })
  const leftover = Math.max(0, containerPx - fixedTotal)
  const fixedScale = getFixedScale(sizes, pixelMode, containerPx, rootFontSize)
  return sizes.map((size) => {
    if (isFixedSize(size)) return resolveSize(size, true, containerPx, rootFontSize) * fixedScale
    return flexibleWeight > 0 ? sizeMagnitude(size) / flexibleWeight * leftover : 0
  })
}

const encodeSize = (
  value: number,
  original: SplitterPaneSize,
  pixelMode: boolean,
  containerPx: number,
  rootFontSize: number,
  fixedScale = 1
): SplitterPaneSize => {
  if (!pixelMode) return typeof original === "string" && PERCENT_RE.test(original) ? `${value}%` : value
  if (typeof original === "number") return containerPx > 0 ? value / containerPx * 100 : original
  if (PERCENT_RE.test(original)) return `${containerPx > 0 ? value / containerPx * 100 : parseFloat(original)}%`
  const absolute = fixedScale > 0 ? value / fixedScale : value
  if (REM_RE.test(original)) return `${rootFontSize > 0 ? absolute / rootFontSize : 0}rem`
  return `${absolute}px`
}

const encodeWorkingSizes = (
  nextWorking: ReadonlyArray<number>,
  baseWorking: ReadonlyArray<number>,
  baseRaw: ReadonlyArray<SplitterPaneSize>,
  pixelMode: boolean,
  containerPx: number,
  rootFontSize: number
): Array<SplitterPaneSize> => {
  const fixedScale = getFixedScale(baseRaw, pixelMode, containerPx, rootFontSize)
  let fixedWorkingSum = 0
  nextWorking.forEach((value, i) => {
    if (isFixedSize(baseRaw[i])) fixedWorkingSum += value
  })
  const overflowCleared = fixedScale < 1 && fixedWorkingSum < containerPx - 1e-6
  const encodeScale = overflowCleared ? 1 : fixedScale
  return nextWorking.map((value, i) =>
    overflowCleared || Math.abs(value - baseWorking[i]!) > 1e-6
      ? encodeSize(value, baseRaw[i]!, pixelMode, containerPx, rootFontSize, encodeScale)
      : baseRaw[i]!
  )
}

const resolvePanel = (
  panel: SplitterPanel,
  pixelMode: boolean,
  containerPx: number,
  rootFontSize: number
): SplitterResolvedPanel => ({
  defaultSize: resolveSize(panel.defaultSize, pixelMode, containerPx, rootFontSize),
  min: panel.min != null ? resolveSize(panel.min, pixelMode, containerPx, rootFontSize) : 0,
  max: panel.max != null ? resolveSize(panel.max, pixelMode, containerPx, rootFontSize) : pixelMode ? containerPx : 100,
  collapseThreshold: panel.collapseThreshold != null
    ? resolveSize(panel.collapseThreshold, pixelMode, containerPx, rootFontSize)
    : undefined,
  collapsible: panel.collapsible
})

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
const getMin = (panel: SplitterResolvedPanel | undefined) => panel?.min ?? 0
const getMax = (panel: SplitterResolvedPanel | undefined) => panel?.max ?? Infinity
const getCollapseThreshold = (panel: SplitterResolvedPanel) => panel.collapseThreshold ?? getMin(panel)

const checkCollapse = (
  sizes: ReadonlyArray<number>,
  panels: ReadonlyArray<SplitterResolvedPanel>,
  handleIndex: number,
  delta: number
): Array<number> | null => {
  const beforeIdx = handleIndex
  const afterIdx = handleIndex + 1
  const beforePanel = panels[beforeIdx]!
  const afterPanel = panels[afterIdx]!
  const rawBefore = sizes[beforeIdx]! + delta
  const rawAfter = sizes[afterIdx]! - delta
  if (beforePanel.collapsible && rawBefore < getCollapseThreshold(beforePanel) && rawBefore < sizes[beforeIdx]!) {
    const result = [...sizes]
    result[afterIdx]! += result[beforeIdx]!
    result[beforeIdx] = 0
    return result
  }
  if (afterPanel.collapsible && rawAfter < getCollapseThreshold(afterPanel) && rawAfter < sizes[afterIdx]!) {
    const result = [...sizes]
    result[beforeIdx]! += result[afterIdx]!
    result[afterIdx] = 0
    return result
  }
  return null
}

const applyAdjacentOnly = (
  sizes: ReadonlyArray<number>,
  panels: ReadonlyArray<SplitterResolvedPanel>,
  handleIndex: number,
  delta: number
): Array<number> => {
  const result = [...sizes]
  const beforeIdx = handleIndex
  const afterIdx = handleIndex + 1
  const total = result[beforeIdx]! + result[afterIdx]!
  const effectiveBeforeMax = Math.min(getMax(panels[beforeIdx]), total - getMin(panels[afterIdx]))
  const effectiveBeforeMin = Math.max(getMin(panels[beforeIdx]), total - getMax(panels[afterIdx]))
  const newBefore = clamp(result[beforeIdx]! + delta, effectiveBeforeMin, effectiveBeforeMax)
  result[beforeIdx] = newBefore
  result[afterIdx] = total - newBefore
  return result
}

const redistributeNearest = (
  sizes: ReadonlyArray<number>,
  panels: ReadonlyArray<SplitterResolvedPanel>,
  handleIndex: number,
  delta: number
): Array<number> => {
  const result = [...sizes]
  if (delta > 0) {
    const growIdx = handleIndex
    const wantedGrow = Math.min(delta, getMax(panels[growIdx]) - result[growIdx]!)
    let taken = 0
    for (let i = handleIndex + 1; i < result.length && taken < wantedGrow; i += 1) {
      const take = Math.min(result[i]! - getMin(panels[i]), wantedGrow - taken)
      result[i]! -= take
      taken += take
    }
    result[growIdx]! += taken
  } else if (delta < 0) {
    const growIdx = handleIndex + 1
    const wantedGrow = Math.min(Math.abs(delta), getMax(panels[growIdx]) - result[growIdx]!)
    let taken = 0
    for (let i = handleIndex; i >= 0 && taken < wantedGrow; i -= 1) {
      const take = Math.min(result[i]! - getMin(panels[i]), wantedGrow - taken)
      result[i]! -= take
      taken += take
    }
    result[growIdx]! += taken
  }
  return result
}

const takeEqually = (
  result: Array<number>,
  panels: ReadonlyArray<SplitterResolvedPanel>,
  donors: Array<number>,
  wantedGrow: number
): number => {
  let remaining = wantedGrow
  while (remaining > .001 && donors.length > 0) {
    const perDonor = remaining / donors.length
    const exhausted: Array<number> = []
    for (let d = 0; d < donors.length; d += 1) {
      const idx = donors[d]!
      const canGive = result[idx]! - getMin(panels[idx])
      const take = Math.min(canGive, perDonor)
      result[idx]! -= take
      remaining -= take
      if (canGive <= perDonor + .001) exhausted.push(d)
    }
    for (let i = exhausted.length - 1; i >= 0; i -= 1) donors.splice(exhausted[i]!, 1)
    if (exhausted.length === 0) break
  }
  return remaining
}

const redistributeEqual = (
  sizes: ReadonlyArray<number>,
  panels: ReadonlyArray<SplitterResolvedPanel>,
  handleIndex: number,
  delta: number
): Array<number> => {
  const result = [...sizes]
  if (delta > 0) {
    const growIdx = handleIndex
    const wantedGrow = Math.min(delta, getMax(panels[growIdx]) - result[growIdx]!)
    const donors: Array<number> = []
    for (let i = handleIndex + 1; i < result.length; i += 1) if (result[i]! > getMin(panels[i])) donors.push(i)
    const remaining = takeEqually(result, panels, donors, wantedGrow)
    result[growIdx]! += wantedGrow - remaining
  } else if (delta < 0) {
    const growIdx = handleIndex + 1
    const wantedGrow = Math.min(Math.abs(delta), getMax(panels[growIdx]) - result[growIdx]!)
    const donors: Array<number> = []
    for (let i = handleIndex; i >= 0; i -= 1) if (result[i]! > getMin(panels[i])) donors.push(i)
    const remaining = takeEqually(result, panels, donors, wantedGrow)
    result[growIdx]! += wantedGrow - remaining
  }
  return result
}

export const applySplitterConstraints = (
  sizes: ReadonlyArray<number>,
  panels: ReadonlyArray<SplitterResolvedPanel>,
  handleIndex: number,
  delta: number,
  redistribute: SplitterRedistribute | undefined
): Array<number> => {
  if (typeof redistribute === "function") return redistribute({ sizes: [...sizes], panels, handleIndex, delta })
  if (redistribute === "nearest" || redistribute === "equal") {
    const result = (redistribute === "nearest" ? redistributeNearest : redistributeEqual)(sizes, panels, handleIndex, delta)
    const beforeIdx = handleIndex
    const afterIdx = handleIndex + 1
    const beforePanel = panels[beforeIdx]!
    const afterPanel = panels[afterIdx]!
    if (
      beforePanel.collapsible && result[beforeIdx]! < getCollapseThreshold(beforePanel) &&
      result[beforeIdx]! < sizes[beforeIdx]!
    ) {
      result[afterIdx]! += result[beforeIdx]!
      result[beforeIdx] = 0
    } else if (
      afterPanel.collapsible && result[afterIdx]! < getCollapseThreshold(afterPanel) &&
      result[afterIdx]! < sizes[afterIdx]!
    ) {
      result[beforeIdx]! += result[afterIdx]!
      result[afterIdx] = 0
    }
    return result
  }
  return checkCollapse(sizes, panels, handleIndex, delta) ?? applyAdjacentOnly(sizes, panels, handleIndex, delta)
}

/** Mantine's `getPaneFlexStyle`: a pane's flex declarations for its size. */
export const getPaneFlexStyle = (size: SplitterPaneSize, pixelMode: boolean): Record<string, string> => {
  const magnitude = sizeMagnitude(size)
  if (!pixelMode) return { flexBasis: `${magnitude}%` }
  if (isFixedSize(size)) return { flexGrow: "0", flexShrink: "1", flexBasis: size }
  return { flexGrow: `${magnitude}`, flexShrink: "1", flexBasis: "0" }
}

// ---------------------------------------------------------------------------
// SplitterState: the headless component
// ---------------------------------------------------------------------------

const PaneSize = Schema.Union([Schema.Number, Schema.String])

const Panel = Schema.Struct({
  defaultSize: PaneSize,
  min: Schema.optional(PaneSize),
  max: Schema.optional(PaneSize),
  collapsible: Schema.optional(Schema.Boolean),
  collapseThreshold: Schema.optional(PaneSize)
})

const RedistributeFunction = Schema.declare(
  (u: unknown): u is Extract<SplitterRedistribute, Function> => typeof u === "function"
)

export const SplitterStateProps = Schema.Struct({
  panels: Schema.Array(Panel),
  sizes: Schema.Array(PaneSize),
  orientation: Schema.Literals(["horizontal", "vertical"]),
  step: PaneSize,
  shiftStep: PaneSize,
  dir: Schema.Literals(["ltr", "rtl"]),
  resetOnDoubleClick: Schema.Boolean,
  redistribute: Schema.optional(Schema.Union([Schema.Literals(["nearest", "equal"]), RedistributeFunction])),
  /** Per handle: whether it is disabled. */
  disabled: Schema.Array(Schema.Boolean)
})
export type SplitterStateProps = typeof SplitterStateProps.Type

const Drag = Schema.Struct({
  handleIndex: Schema.Number,
  startPointer: Schema.Number,
  containerSize: Schema.Number,
  rootFontSize: Schema.Number,
  pixelMode: Schema.Boolean,
  startSizes: Schema.Array(Schema.Number),
  startRaw: Schema.Array(PaneSize)
})

export const SplitterStateModel = Schema.Struct({
  /** The handle being dragged, or -1. */
  activeHandle: Schema.Number,
  drag: Schema.NullOr(Drag),
  width: Schema.Number,
  height: Schema.Number,
  rootFontSize: Schema.Number,
  /** The sizes before the last collapse, to expand back to. */
  preCollapseSizes: Schema.NullOr(Schema.Array(PaneSize))
})
export type SplitterStateModel = typeof SplitterStateModel.Type

export const SplitterStateMessage = UiSchema.TaggedEnum({
  MeasuredContainer: { width: Schema.Number, height: Schema.Number, rootFontSize: Schema.Number },
  PressedHandle: { index: Schema.Number, x: Schema.Number, y: Schema.Number },
  MovedPointer: { x: Schema.Number, y: Schema.Number },
  ReleasedPointer: { x: Schema.Number, y: Schema.Number },
  PressedHandleKey: { index: Schema.Number, key: Schema.String, shift: Schema.Boolean },
  DoubleClickedHandle: { index: Schema.Number }
})
export type SplitterStateMessage = typeof SplitterStateMessage.Type

export const SplitterStateEvents = UiSchema.TaggedEnum({
  /** The sizes a drag, a key or a reset asks for (Mantine's `onSizeChange`). */
  RequestedSizes: { sizes: Schema.Array(PaneSize) },
  /** A pane a resize asks to collapse or expand (Mantine's `onCollapseChange`). */
  RequestedCollapse: { index: Schema.Number, collapsed: Schema.Boolean },
  /** A drag began on a handle (Mantine's `onResizeStart`). */
  StartedResize: { index: Schema.Number },
  /** A drag ended, with the sizes it ended at (Mantine's `onResizeEnd`). */
  EndedResize: { index: Schema.Number, sizes: Schema.Array(PaneSize) }
})
export type SplitterStateEvents = typeof SplitterStateEvents.Type

/** Reports the container's size and the root font size, as Mantine's `ResizeObserver` and `getRootFontSize`. */
export const MeasureSplitter = Mount.makeStream(
  "MeasureSplitter",
  {},
  (node: HTMLElement) =>
    Stream.callback<{ readonly width: number; readonly height: number; readonly rootFontSize: number }>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const report = () => {
            const rect = node.getBoundingClientRect()
            const view = node.ownerDocument.defaultView
            const fontSize = view ? parseFloat(view.getComputedStyle(node.ownerDocument.documentElement).fontSize) : 16
            Queue.offerUnsafe(queue, {
              width: rect.width,
              height: rect.height,
              rootFontSize: Number.isFinite(fontSize) && fontSize > 0 ? fontSize : 16
            })
          }
          const observer = new ResizeObserver(report)
          observer.observe(node)
          report()
          return observer
        }),
        (observer) => Effect.sync(() => observer.disconnect())
      )
    )
)

/** Mantine's body styles while a drag runs, removed when it ends or the Splitter unmounts. */
const lockBody = (cursor: string) =>
  Stream.callback<SplitterStateMessage>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        if (typeof document === "undefined") return
        document.body.style.userSelect = "none"
        document.body.style.setProperty("-webkit-user-select", "none")
        document.body.style.cursor = cursor
      }),
      () =>
        Effect.sync(() => {
          if (typeof document === "undefined") return
          document.body.style.userSelect = ""
          document.body.style.setProperty("-webkit-user-select", "")
          document.body.style.cursor = ""
        })
    )
  )

type Step = { readonly sizes: ReadonlyArray<SplitterPaneSize>; readonly events: Array<SplitterStateEvents> }

const containerOf = (model: SplitterStateModel, props: SplitterStateProps) =>
  props.orientation === "horizontal" ? model.width : model.height

const defaultSizes = (props: SplitterStateProps) => props.panels.map((panel) => panel.defaultSize)

export const SplitterState = Html.component({
  name: "Splitter",
  props: SplitterStateProps,
  model: SplitterStateModel,
  message: SplitterStateMessage,
  events: SplitterStateEvents,
  restore: false
}).make({
  init: () => ({ activeHandle: -1, drag: null, width: 0, height: 0, rootFontSize: 16, preCollapseSizes: null }),
  update: ($, message) => {
    const props = $.props
    const pixelMode = detectPixelMode(props)
    const current = props.sizes
    let preCollapse: ReadonlyArray<SplitterPaneSize> | null = $.model.preCollapseSizes

    // Mantine's emitCollapseTransitions.
    const collapseTransitions = (
      prev: ReadonlyArray<SplitterPaneSize>,
      next: ReadonlyArray<number>,
      indices: ReadonlyArray<number>,
      snapshot: ReadonlyArray<SplitterPaneSize>,
      events: Array<SplitterStateEvents>
    ) => {
      for (const idx of indices) {
        const wasCollapsed = sizeMagnitude(prev[idx]!) === 0
        const nowCollapsed = next[idx] === 0
        if (!wasCollapsed && nowCollapsed) {
          preCollapse = [...snapshot]
          events.push(SplitterStateEvents.RequestedCollapse({ index: idx, collapsed: true }))
        } else if (wasCollapsed && !nowCollapsed) {
          events.push(SplitterStateEvents.RequestedCollapse({ index: idx, collapsed: false }))
        }
      }
    }

    const finish = (
      fields: Partial<{ activeHandle: number; drag: SplitterStateModel["drag"] }>,
      events: ReadonlyArray<SplitterStateEvents>
    ) => {
      let step = $.evolve({ ...fields, preCollapseSizes: preCollapse })
      for (const event of events) step = step.emit(event)
      return step
    }

    const isDisabled = (index: number) => props.disabled[index] === true

    // Mantine's flushResize: the sizes a pointer position asks for, from the press.
    const flush = (x: number, y: number): Step | undefined => {
      const drag = $.model.drag
      if (drag === null || !drag.containerSize || isDisabled(drag.handleIndex)) return undefined
      const isHorizontal = props.orientation === "horizontal"
      const isRtl = isHorizontal && props.dir === "rtl"
      const pointerPos = isHorizontal ? x : y
      const pixelDelta = (isRtl ? -1 : 1) * (pointerPos - drag.startPointer)
      const delta = drag.pixelMode ? pixelDelta : pixelDelta / drag.containerSize * 100
      const resolvedPanels = props.panels.map((panel) =>
        resolvePanel(panel, drag.pixelMode, drag.containerSize, drag.rootFontSize)
      )
      const newSizes = applySplitterConstraints(
        drag.startSizes,
        resolvedPanels,
        drag.handleIndex,
        delta,
        props.redistribute
      )
      const events: Array<SplitterStateEvents> = []
      collapseTransitions(current, newSizes, [drag.handleIndex, drag.handleIndex + 1], drag.startRaw, events)
      const encoded = encodeWorkingSizes(
        newSizes,
        drag.startSizes,
        drag.startRaw,
        drag.pixelMode,
        drag.containerSize,
        drag.rootFontSize
      )
      events.push(SplitterStateEvents.RequestedSizes({ sizes: encoded }))
      return { sizes: encoded, events }
    }

    const container = pixelMode ? containerOf($.model, props) : 0
    const rootFontSize = $.model.rootFontSize

    // Mantine's collapsePanel / expandPanel.
    const collapsePanel = (panelIndex: number): ReadonlyArray<SplitterStateEvents> => {
      if (!props.panels[panelIndex]?.collapsible) return []
      if (sizeMagnitude(current[panelIndex]!) === 0) return []
      const working = resolveWorkingSizes(current, pixelMode, container, rootFontSize)
      preCollapse = [...current]
      const freedSize = working[panelIndex]!
      working[panelIndex] = 0
      const neighbor = panelIndex === 0 ? 1 : panelIndex - 1
      working[neighbor]! += freedSize
      return [
        SplitterStateEvents.RequestedSizes({
          sizes: working.map((value, i) => encodeSize(value, current[i]!, pixelMode, container, rootFontSize))
        }),
        SplitterStateEvents.RequestedCollapse({ index: panelIndex, collapsed: true })
      ]
    }
    const expandPanel = (panelIndex: number): ReadonlyArray<SplitterStateEvents> => {
      const panel = props.panels[panelIndex]
      if (!panel?.collapsible) return []
      if (sizeMagnitude(current[panelIndex]!) !== 0) return []
      const working = resolveWorkingSizes(current, pixelMode, container, rootFontSize)
      const restored = (preCollapse ?? defaultSizes(props))[panelIndex]
      const restoreSize = resolveSize(
        restored != null && sizeMagnitude(restored) !== 0 ? restored : panel.defaultSize,
        pixelMode,
        container,
        rootFontSize
      )
      const neighbor = panelIndex === 0 ? 1 : panelIndex - 1
      const neighborPanel = props.panels[neighbor]!
      const neighborMin = neighborPanel.min != null ? resolveSize(neighborPanel.min, pixelMode, container, rootFontSize) : 0
      const available = Math.max(0, working[neighbor]! - neighborMin)
      const actualRestore = Math.min(restoreSize, available)
      if (actualRestore <= 0) return []
      working[panelIndex] = actualRestore
      working[neighbor]! -= actualRestore
      return [
        SplitterStateEvents.RequestedSizes({
          sizes: working.map((value, i) => encodeSize(value, current[i]!, pixelMode, container, rootFontSize))
        }),
        SplitterStateEvents.RequestedCollapse({ index: panelIndex, collapsed: false })
      ]
    }
    const toggleCollapsePanel = (panelIndex: number) =>
      sizeMagnitude(current[panelIndex]!) === 0 ? expandPanel(panelIndex) : collapsePanel(panelIndex)

    return SplitterStateMessage.match(message, {
      MeasuredContainer: ({ width, height, rootFontSize }) => $.evolve({ width, height, rootFontSize }),
      PressedHandle: ({ index, x, y }) => {
        if (isDisabled(index)) return $.model
        const isHorizontal = props.orientation === "horizontal"
        const containerSize = isHorizontal ? $.model.width : $.model.height
        const startRaw = [...current]
        return $.evolve({
          activeHandle: index,
          drag: {
            handleIndex: index,
            startPointer: isHorizontal ? x : y,
            containerSize,
            rootFontSize,
            pixelMode,
            startRaw,
            startSizes: resolveWorkingSizes(startRaw, pixelMode, containerSize, rootFontSize)
          }
        }).emit(SplitterStateEvents.StartedResize({ index }))
      },
      MovedPointer: ({ x, y }) => {
        const flushed = flush(x, y)
        return flushed === undefined ? $.model : finish({}, flushed.events)
      },
      ReleasedPointer: ({ x, y }) => {
        const drag = $.model.drag
        if (drag === null) return $.model
        const flushed = flush(x, y)
        const events = flushed?.events ?? []
        return finish({ activeHandle: -1, drag: null }, [
          ...events,
          SplitterStateEvents.EndedResize({ index: drag.handleIndex, sizes: flushed?.sizes ?? current })
        ])
      },
      PressedHandleKey: ({ index, key, shift }) => {
        if (isDisabled(index)) return $.model
        const isHorizontal = props.orientation === "horizontal"
        const isRtl = props.dir === "rtl"
        const liveWorking = resolveWorkingSizes(current, pixelMode, container, rootFontSize)
        const livePanels = props.panels.map((panel) => resolvePanel(panel, pixelMode, container, rootFontSize))
        const liveBeforePanel = livePanels[index]
        const liveAfterPanel = livePanels[index + 1]
        const currentStep = resolveSize(shift ? props.shiftStep : props.step, pixelMode, container, rootFontSize)
        let delta = 0
        switch (key) {
          case "ArrowLeft":
            if (!isHorizontal) return $.model
            delta = isRtl ? currentStep : -currentStep
            break
          case "ArrowRight":
            if (!isHorizontal) return $.model
            delta = isRtl ? -currentStep : currentStep
            break
          case "ArrowUp":
            if (isHorizontal) return $.model
            delta = -currentStep
            break
          case "ArrowDown":
            if (isHorizontal) return $.model
            delta = currentStep
            break
          case "Home":
            delta = -(liveWorking[index]! - getMin(liveBeforePanel))
            break
          case "End":
            delta = getMax(liveBeforePanel) - liveWorking[index]!
            break
          case "Enter": {
            const beforeCollapsible = liveBeforePanel?.collapsible
            const afterCollapsible = liveAfterPanel?.collapsible
            if (beforeCollapsible && liveWorking[index]! <= liveWorking[index + 1]!) {
              return finish({}, toggleCollapsePanel(index))
            }
            if (afterCollapsible) return finish({}, toggleCollapsePanel(index + 1))
            if (beforeCollapsible) return finish({}, toggleCollapsePanel(index))
            return $.model
          }
          default:
            return $.model
        }
        if (delta === 0) return $.model
        const newSizes = applySplitterConstraints(liveWorking, livePanels, index, delta, props.redistribute)
        const events: Array<SplitterStateEvents> = []
        collapseTransitions(current, newSizes, [index, index + 1], current, events)
        events.push(SplitterStateEvents.RequestedSizes({
          sizes: encodeWorkingSizes(newSizes, liveWorking, current, pixelMode, container, rootFontSize)
        }))
        return finish({}, events)
      },
      DoubleClickedHandle: ({ index }) => {
        if (isDisabled(index) || !props.resetOnDoubleClick) return $.model
        // Mantine's reset: the two panes around the handle back to their default ratio.
        const beforeIdx = index
        const afterIdx = index + 1
        if (beforeIdx < 0 || afterIdx >= current.length) return $.model
        const working = resolveWorkingSizes(current, pixelMode, container, rootFontSize)
        const resolvedPanels = props.panels.map((panel) => resolvePanel(panel, pixelMode, container, rootFontSize))
        const total = working[beforeIdx]! + working[afterIdx]!
        const defBefore = resolvedPanels[beforeIdx]!.defaultSize
        const defTotal = defBefore + resolvedPanels[afterIdx]!.defaultSize
        const next = applyAdjacentOnly(
          working,
          resolvedPanels,
          beforeIdx,
          (defTotal === 0 ? total / 2 : total * (defBefore / defTotal)) - working[beforeIdx]!
        )
        const events: Array<SplitterStateEvents> = []
        collapseTransitions(current, next, [beforeIdx, afterIdx], current, events)
        events.push(SplitterStateEvents.RequestedSizes({
          sizes: encodeWorkingSizes(next, working, current, pixelMode, container, rootFontSize)
        }))
        return finish({}, events)
      }
    })
  },
  subscriptions: ({ model, props }) => [
    model.drag !== null &&
    Subscription.make(
      "dragCursor",
      props.orientation === "horizontal" ? "col-resize" : "row-resize",
      lockBody
    )
  ],
  parts: (p, model) => {
    const props = p.props
    const pixelMode = detectPixelMode(props)
    const containerSize = pixelMode ? containerOf(model, props) : 0
    const working = resolveWorkingSizes(props.sizes, pixelMode, containerSize, model.rootFontSize)
    const resolvedPanels = props.panels.map((panel) => resolvePanel(panel, pixelMode, containerSize, model.rootFontSize))
    const isHorizontal = props.orientation === "horizontal"
    const handlesKey = (index: number, key: string) => {
      switch (key) {
        case "ArrowLeft":
        case "ArrowRight":
          return isHorizontal
        case "ArrowUp":
        case "ArrowDown":
          return !isHorizontal
        case "Home":
        case "End":
          return true
        case "Enter":
          return props.panels[index]?.collapsible === true || props.panels[index + 1]?.collapsible === true
        default:
          return false
      }
    }
    return {
      activeHandle: model.activeHandle,
      root: p.part("div", (b) =>
        b.onMount(
          MeasureSplitter().pipe(Mount.map((size) => SplitterStateMessage.MeasuredContainer(size)))
        )),
      handle: p.part("div", (b, index: number) => {
        const disabled = props.disabled[index] === true
        const beforePanel = resolvedPanels[index]
        return b.attrs({
          role: "separator",
          "aria-orientation": props.orientation,
          "aria-valuenow": String(Math.round(working[index] ?? 0)),
          "aria-valuemin": String(Math.round(getMin(beforePanel))),
          "aria-valuemax": String(Math.round(getMax(beforePanel))),
          "aria-disabled": disabled ? "true" : undefined,
          tabindex: disabled ? "-1" : "0",
          "data-active": model.activeHandle === index ? "true" : undefined,
          "data-orientation": props.orientation,
          "data-index": String(index),
          "data-disabled": disabled ? "true" : undefined
        })
          .on(
            "pointerdown",
            ({ button, x, y }) =>
              disabled || button !== 0 ? undefined : SplitterStateMessage.PressedHandle({ index, x, y }),
            { capturePointer: true }
          )
          .on("pointermove", ({ x, y }) =>
            model.drag?.handleIndex === index ? SplitterStateMessage.MovedPointer({ x, y }) : undefined)
          .on("pointerup", ({ x, y }) =>
            model.drag?.handleIndex === index ? SplitterStateMessage.ReleasedPointer({ x, y }) : undefined)
          .on("pointercancel", ({ x, y }) =>
            model.drag?.handleIndex === index ? SplitterStateMessage.ReleasedPointer({ x, y }) : undefined)
          .on(
            "keydown",
            ({ key, shift }) =>
              !disabled && handlesKey(index, key)
                ? SplitterStateMessage.PressedHandleKey({ index, key, shift })
                : undefined,
            { preventDefault: true }
          )
          .on("dblclick", () =>
            disabled || !props.resetOnDoubleClick ? undefined : SplitterStateMessage.DoubleClickedHandle({ index }))
      })
    }
  }
})

// ---------------------------------------------------------------------------
// Splitter: the view function
// ---------------------------------------------------------------------------

export type SplitterSelector = "root" | "pane" | "handle" | "thumb"

export interface SplitterPaneOptions<Msg> extends BoxProps, StylesApiProps<SplitterSelector>, ThemeProps {
  /** The pane's size when `sizes` is left out, and what a double-click resets to. */
  readonly defaultSize: SplitterPaneSize
  readonly min?: SplitterPaneSize | undefined
  readonly max?: SplitterPaneSize | undefined
  /** The pane collapses to `0` when dragged below `collapseThreshold` (its `min` by default). */
  readonly collapsible?: boolean | undefined
  readonly collapseThreshold?: SplitterPaneSize | undefined
  readonly children?: View.Input<Msg> | undefined
  readonly variant?: string | undefined
}

/** What `getHandleProps(index)` returns for a handle: Mantine's handle props. */
export interface SplitterHandleOptions<Msg> extends BoxProps {
  /** Shows the thumb. The Splitter's `withHandle` by default. */
  readonly withHandle?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly tabIndex?: number | undefined
  /** Other attributes on the handle. */
  readonly attributes?: Readonly<Record<string, string | undefined>> | undefined
  readonly onKeyDown?: ((key: Html.KeyPayload) => NoInfer<Msg> | undefined) | undefined
  readonly onDoubleClick?: Msg | undefined
}

export interface SplitterOptions<Msg> extends BoxProps, StylesApiProps<SplitterSelector>, ThemeProps {
  /** The panes, as Mantine's `Splitter.Pane` children. */
  readonly panes: ReadonlyArray<SplitterPaneOptions<Msg>>
  /** `horizontal` (side by side, the default) or `vertical`. */
  readonly orientation?: "horizontal" | "vertical" | undefined
  /** The current sizes. The caller owns them; each pane's `defaultSize` when left out. */
  readonly sizes?: ReadonlyArray<SplitterPaneSize> | undefined
  /** Maps the sizes a drag, a key or a reset asks for to the caller's message. */
  readonly onSizeChange?: ((sizes: ReadonlyArray<SplitterPaneSize>) => NoInfer<Msg> | undefined) | undefined
  readonly onResizeStart?: ((handleIndex: number) => NoInfer<Msg> | undefined) | undefined
  readonly onResizeEnd?: ((handleIndex: number, sizes: ReadonlyArray<SplitterPaneSize>) => NoInfer<Msg> | undefined) | undefined
  readonly onCollapseChange?: ((paneIndex: number, collapsed: boolean) => NoInfer<Msg> | undefined) | undefined
  /** How a resize takes space from panes beyond the handle's neighbours. */
  readonly redistribute?: SplitterRedistribute | undefined
  /** Keyboard step. Defaults to `1`. */
  readonly step?: SplitterPaneSize | undefined
  /** Keyboard step with Shift. Defaults to `10`. */
  readonly shiftStep?: SplitterPaneSize | undefined
  /** The handle line's width in px or any CSS length. Defaults to `2`. */
  readonly lineSize?: number | string | undefined
  /** Theme color key or any CSS color. */
  readonly handleColor?: string | undefined
  /** The thumb's icon. A grip by default. */
  readonly handleIcon?: View.Input<Msg> | undefined
  /** Shows the thumbs. Defaults to `true`. */
  readonly withHandle?: boolean | undefined
  /** Props for each handle, by index. */
  readonly getHandleProps?: ((index: number) => SplitterHandleOptions<Msg>) | undefined
  /** Double-clicking a handle resets its panes. Defaults to `true`. */
  readonly resetOnDoubleClick?: boolean | undefined
  /** Text direction, Mantine's `DirectionProvider`. Defaults to `ltr`. */
  readonly dir?: "ltr" | "rtl" | undefined
  /** Names this child among its parent's `Splitter`s. */
  readonly key?: string | undefined
  readonly variant?: string | undefined
  readonly mod?: Mod | undefined
}

const defaultProps: Partial<SplitterOptions<unknown>> = {
  orientation: "horizontal",
  lineSize: 2,
  withHandle: true,
  resetOnDoubleClick: true
}

export const splitterVars = (theme: MantineTheme, { lineSize, handleColor }: SplitterOptions<unknown>) => ({
  root: {
    "--splitter-line-size": rem(lineSize),
    "--splitter-handle-color": handleColor ? getThemeColor(handleColor, theme) : undefined
  }
})

const GRIP_ATTRS = {
  xmlns: "http://www.w3.org/2000/svg",
  width: "24",
  height: "24",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "2",
  "stroke-linecap": "round",
  "stroke-linejoin": "round"
}

const grip = <Msg>(h: Html.H<Msg>, dots: ReadonlyArray<readonly [number, number]>) =>
  h.svg.attrs(GRIP_ATTRS as any).children(
    dots.map(([x, y]) => h.path.attr("d", `M${x} ${y}a1 1 0 1 0 2 0a1 1 0 1 0 -2 0`))
  )

/** Mantine's `GripVerticalIcon`: the thumb of a horizontal splitter. */
export const GripVerticalIcon = <Msg>(h: Html.H<Msg>) =>
  grip(h, [[8, 5], [8, 12], [8, 19], [14, 5], [14, 12], [14, 19]])

/** Mantine's `GripHorizontalIcon`: the thumb of a vertical splitter. */
export const GripHorizontalIcon = <Msg>(h: Html.H<Msg>) => grip(h, [[4, 9], [4, 15], [11, 9], [11, 15], [18, 9], [18, 15]])

export const Splitter = <Msg>(h: Html.H<Msg>, options: SplitterOptions<Msg>) => {
  const props = useProps("Splitter", defaultProps as Partial<SplitterOptions<Msg>>, options)
  const { theme } = props
  const orientation = props.orientation ?? "horizontal"
  const getStyles = createStyles<SplitterSelector, typeof props>({
    name: "Splitter",
    classes: SplitterClasses,
    props,
    varsResolver: splitterVars
  })
  const panes = props.panes.map((pane) => useProps("SplitterPane", null, pane))
  const panels = panes.map((pane) => ({
    defaultSize: pane.defaultSize,
    ...(pane.min === undefined ? {} : { min: pane.min }),
    ...(pane.max === undefined ? {} : { max: pane.max }),
    ...(pane.collapsible === undefined ? {} : { collapsible: pane.collapsible }),
    ...(pane.collapseThreshold === undefined ? {} : { collapseThreshold: pane.collapseThreshold })
  }))
  const sizes = props.sizes ?? panels.map((panel) => panel.defaultSize)
  const step = props.step ?? 1
  const shiftStep = props.shiftStep ?? 10
  const pixelMode = detectPixelMode({ panels, sizes, step, shiftStep })
  const handles = panes.slice(1).map((_, index) => props.getHandleProps?.(index) ?? {})
  const thumbIcon = props.handleIcon !== undefined
    ? props.handleIcon
    : orientation === "vertical"
    ? GripHorizontalIcon(h)
    : GripVerticalIcon(h)

  return SplitterState(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      panels,
      sizes,
      orientation,
      step,
      shiftStep,
      dir: props.dir ?? "ltr",
      resetOnDoubleClick: props.resetOnDoubleClick !== false,
      ...(props.redistribute === undefined ? {} : { redistribute: props.redistribute }),
      disabled: handles.map((handle) => handle.disabled === true)
    },
    onEmit: {
      RequestedSizes: ({ sizes }) => props.onSizeChange?.(sizes),
      RequestedCollapse: ({ index, collapsed }) => props.onCollapseChange?.(index, collapsed),
      StartedResize: ({ index }) => props.onResizeStart?.(index),
      EndedResize: ({ index, sizes }) => props.onResizeEnd?.(index, sizes)
    },
    view: (splitter) => {
      const items: Array<View.Input<Msg>> = []
      panes.forEach((pane, index) => {
        if (index > 0) {
          const handleIndex = index - 1
          const handleOptions = handles[handleIndex]!
          const { withHandle = props.withHandle, disabled, tabIndex, attributes, onKeyDown, onDoubleClick } =
            handleOptions
          let handle = splitter.handle(
            applyBox(
              h.div,
              getStyles("handle", { className: handleOptions.className, style: handleOptions.style }),
              { mod: handleOptions.mod, box: handleOptions, theme, attrs: attributes }
            ),
            handleIndex
          )
          if (tabIndex !== undefined && disabled !== true) handle = handle.attr("tabindex", String(tabIndex))
          if (onKeyDown !== undefined) handle = handle.on("keydown", onKeyDown)
          if (onDoubleClick !== undefined) handle = handle.on("dblclick", onDoubleClick)
          items.push(
            handle.children(
              withHandle &&
                styled(h.div, getStyles, "thumb")
                  .attrs({
                    "data-orientation": orientation,
                    "data-active": splitter.activeHandle === handleIndex ? "true" : undefined
                  })
                  .children(thumbIcon)
            )
          )
        }
        const paneStyles = createStyles<SplitterSelector, SplitterOptions<Msg>>({
          name: "Splitter",
          classes: SplitterClasses,
          props: { ...props, ...mergeStylesApi(props, pane) },
          varsResolver: splitterVars
        })
        const size = sizes[index] ?? pane.defaultSize
        items.push(
          applyBox(
            h.div,
            paneStyles("pane", {
              className: pane.className,
              style: { ...getPaneFlexStyle(size, pixelMode), ...pane.style }
            }),
            {
              variant: pane.variant,
              mod: [{ collapsed: sizeMagnitude(size) === 0 || undefined }, pane.mod],
              box: pane,
              theme
            }
          ).children(pane.children)
        )
      })
      return splitter.root(
        applyBox(h.div, getStyles("root"), {
          variant: props.variant,
          mod: [{ orientation }, props.mod],
          box: props,
          theme
        })
      ).children(...items)
    }
  })
}
