/**
 * OverflowList, OverflowListState — Mantine `OverflowList` on Effect UI: a
 * wrapping row of items that shows as many as fit in `maxRows`, and an
 * overflow element (`renderOverflow`) for the rest.
 *
 * Upstream: `@mantine/core/components/OverflowList` (with `use-dimensions`
 * and `get-row-position-data`). Same DOM (`root > [overflow] items…
 * [overflow]`), classes and CSS variables, and the same measuring: every
 * item is rendered and grouped into rows by its top edge, the ones in the
 * first `maxRows` rows stay, then the overflow element is shown and items
 * are taken away one by one until it fits on the last row (or, with
 * `collapseFrom: "start"`, until everything fits by width). A
 * `ResizeObserver` starts it over when the root resizes, and so does a new
 * `data` signature, `maxRows` or `collapseFrom`.
 *
 * The measured counts and the phase are DOM state the caller would never
 * store, so they live in `OverflowListState`, a headless component: its
 * Model holds the phase, the count that fits and how many were taken away
 * for the overflow element, and a mount on the root, `MeasureOverflowList`,
 * measures the rendered items after each commit, as Mantine's layout
 * effects do. The caller's `renderItem` and `renderOverflow` draw the
 * markup in the caller's own closure, so their handlers send the caller's
 * messages.
 *
 *   OverflowList(h, {
 *     data: tags,
 *     renderItem: (tag) => Badge(h).children(tag),
 *     renderOverflow: (rest) => Badge(h).children(`+${rest.length} more`)
 *   })
 *
 * The OverflowList is a child component: two under one parent need a
 * `key`. `renderOverflow` returns one element, as Mantine requires.
 *
 * Declared divergences: Mantine leaks `gap` onto the root as a DOM attribute
 * (PORTING 4, Mantine's own bug); the port only writes `--ol-gap`.
 */
import { Mount, Subscription, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import { OverflowListClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSpacing, type MantineSpacing } from "../core/units.ts"

// ---------------------------------------------------------------------------
// Measuring (Mantine's countVisibleItems, updateOverflowIndicator,
// getRowPositionsData)
// ---------------------------------------------------------------------------

interface Row {
  readonly elements: Set<Element>
  bottom: number
  readonly top: number
}

const groupNodesByTopPosition = (nodes: ReadonlyArray<Element>): Record<number, Row> => {
  const result: Record<number, Row> = {}
  for (const node of nodes) {
    const rect = node.getBoundingClientRect()
    const top = Math.round(rect.top)
    const bottom = Math.round(rect.bottom)
    const row = result[top]
    if (!row) result[top] = { elements: new Set(), bottom, top }
    else row.bottom = Math.max(row.bottom, bottom)
    result[top]!.elements.add(node)
  }
  return result
}

const getRowPositionsData = (container: Element, overflow: Element | null) => {
  const children = Array.from(container.children).filter((child) => overflow !== child)
  if (children.length === 0) return null
  const itemsSizesMap = groupNodesByTopPosition(children)
  return { itemsSizesMap, rowPositions: Object.keys(itemsSizesMap).map(Number), children }
}

const fitsInRows = (
  itemWidths: ReadonlyArray<number>,
  containerWidth: number,
  columnGap: number,
  maxRows: number,
  startIndex = 0
): boolean => {
  let rows = 1
  let rowWidth = 0
  for (let i = startIndex; i < itemWidths.length; i += 1) {
    const width = itemWidths[i]!
    const needed = rowWidth > 0 ? width + columnGap : width
    if (rowWidth + needed > containerWidth && rowWidth > 0) {
      rows++
      if (rows > maxRows) return false
      rowWidth = width
    } else rowWidth += needed
  }
  return true
}

const columnGapOf = (container: Element) => {
  const view = container.ownerDocument.defaultView
  return view ? parseFloat(view.getComputedStyle(container).columnGap) || 0 : 0
}

export const OverflowPosition = Schema.Literals(["none", "first", "last"])
export type OverflowPosition = typeof OverflowPosition.Type

const MeasureArgs = {
  /** A new number per measuring run, so a run that renders the same args measures again. */
  run: Schema.Number,
  phase: Schema.Literals(["normal", "measuring", "measuring-overflow-indicator"]),
  subtractCount: Schema.Number,
  /** Where the overflow element is among the root's children. */
  overflow: OverflowPosition,
  collapseStart: Schema.Boolean,
  maxRows: Schema.Number,
  /** `null` for no limit. */
  maxVisibleItems: Schema.NullOr(Schema.Number),
  count: Schema.Number
}

type MeasureResult =
  | { readonly _tag: "Resized" }
  | { readonly _tag: "Counted"; readonly visibleCount: number | null }
  | { readonly _tag: "MeasuredOverflow"; readonly overflows: boolean }

type MeasureArgsType = {
  readonly [K in keyof typeof MeasureArgs]: (typeof MeasureArgs)[K]["Type"]
}

const overflowNode = (container: Element, overflow: OverflowPosition): Element | null =>
  overflow === "first" ? container.firstElementChild : overflow === "last" ? container.lastElementChild : null

const countVisibleItems = (container: Element, args: MeasureArgsType): number | null => {
  const maxVisibleItems = args.maxVisibleItems ?? Infinity
  const rowData = getRowPositionsData(container, null)
  if (!rowData) return null
  if (args.collapseStart) {
    const containerWidth = container.getBoundingClientRect().width
    const columnGap = columnGapOf(container)
    const widths = rowData.children.map((child) => child.getBoundingClientRect().width)
    let count = 0
    for (let i = widths.length - 1; i >= 0; i--) {
      if (!fitsInRows(widths, containerWidth, columnGap, args.maxRows, i)) break
      count = widths.length - i
    }
    return Math.min(count, maxVisibleItems)
  }
  if (args.count === 1) {
    const item = rowData.itemsSizesMap[rowData.rowPositions[0]!]!.elements.values().next().value
    const containerWidth = container.getBoundingClientRect().width
    return (item?.getBoundingClientRect().width ?? 0) > containerWidth ? 0 : 1
  }
  const fittingCount = rowData.rowPositions.slice(0, args.maxRows)
    .reduce((acc, position) => acc + rowData.itemsSizesMap[position]!.elements.size, 0)
  return Math.min(fittingCount, maxVisibleItems)
}

const overflowIndicatorOverflows = (container: Element, args: MeasureArgsType): boolean => {
  const overflow = overflowNode(container, args.overflow)
  if (!overflow) return false
  const rowData = getRowPositionsData(container, overflow)
  if (!rowData) return false
  const { rowPositions, itemsSizesMap } = rowData
  if (args.collapseStart) {
    const containerWidth = container.getBoundingClientRect().width
    const itemWidths = [
      overflow.getBoundingClientRect().width,
      ...rowData.children.map((child) => child.getBoundingClientRect().width)
    ]
    return !fitsInRows(itemWidths, containerWidth, columnGapOf(container), args.maxRows)
  }
  const overflowRect = overflow.getBoundingClientRect()
  return overflowRect.top + overflowRect.height / 2 > itemsSizesMap[rowPositions[rowPositions.length - 1]!]!.bottom
}

/**
 * Measures the root's children after each commit that changes the args, in
 * the phase the Model is in, and reports the root's resizes (Mantine's
 * `useDimensions`).
 */
export const MeasureOverflowList = Mount.makeStream(
  "MeasureOverflowList",
  { args: MeasureArgs },
  (node: HTMLElement, _args, changes) =>
    Stream.callback<MeasureResult>((queue) =>
      Effect.gen(function*() {
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            const view = node.ownerDocument.defaultView
            let frame = 0
            const observer = new ResizeObserver(() => {
              if (view) {
                view.cancelAnimationFrame(frame)
                frame = view.requestAnimationFrame(() => Queue.offerUnsafe(queue, { _tag: "Resized" }))
              } else Queue.offerUnsafe(queue, { _tag: "Resized" })
            })
            observer.observe(node)
            return () => {
              view?.cancelAnimationFrame(frame)
              observer.disconnect()
            }
          }),
          (stop) => Effect.sync(stop)
        )
        yield* Stream.runForEach(changes, (args) =>
          Effect.sync(() => {
            if (args.phase === "measuring") {
              Queue.offerUnsafe(queue, { _tag: "Counted", visibleCount: countVisibleItems(node, args) })
            } else if (args.phase === "measuring-overflow-indicator") {
              Queue.offerUnsafe(queue, { _tag: "MeasuredOverflow", overflows: overflowIndicatorOverflows(node, args) })
            }
          })).pipe(Effect.forkScoped)
      })
    )
)

// ---------------------------------------------------------------------------
// OverflowListState: the headless component
// ---------------------------------------------------------------------------

export const OverflowListStateProps = Schema.Struct({
  /** `data.length`. */
  count: Schema.Number,
  /** Mantine's data signature: a change starts the measuring over. */
  signature: Schema.String,
  maxRows: Schema.Number,
  /** `null` for no limit (Mantine's `Infinity`). */
  maxVisibleItems: Schema.NullOr(Schema.Number),
  collapseFrom: Schema.Literals(["start", "end"])
})
export type OverflowListStateProps = typeof OverflowListStateProps.Type

export const OverflowListStateModel = Schema.Struct({
  phase: Schema.Literals(["normal", "measuring", "measuring-overflow-indicator"]),
  visibleCount: Schema.Number,
  subtractCount: Schema.Number,
  run: Schema.Number
})
export type OverflowListStateModel = typeof OverflowListStateModel.Type

export const OverflowListStateMessage = UiSchema.TaggedEnum({
  ChangedData: {},
  ResizedRoot: {},
  CountedItems: { visibleCount: Schema.NullOr(Schema.Number) },
  MeasuredOverflowIndicator: { overflows: Schema.Boolean }
})
export type OverflowListStateMessage = typeof OverflowListStateMessage.Type

export const OverflowListState = Html.component({
  name: "OverflowList",
  props: OverflowListStateProps,
  model: OverflowListStateModel,
  message: OverflowListStateMessage,
  restore: false
}).make({
  // The server renders every item, as Mantine's first render does.
  init: ({ props }) => ({ phase: "normal", visibleCount: props.count, subtractCount: 0, run: 0 }),
  update: ($, message) =>
    OverflowListStateMessage.match(message, {
      ChangedData: () =>
        $.evolve({ phase: "measuring", visibleCount: $.props.count, subtractCount: 0, run: (run) => run + 1 }),
      ResizedRoot: () =>
        $.model.phase === "normal"
          ? $.evolve({ phase: "measuring", subtractCount: 0, run: (run) => run + 1 })
          : $.model,
      CountedItems: ({ visibleCount }) =>
        $.model.phase !== "measuring"
          ? $.model
          : $.evolve({
            phase: "measuring-overflow-indicator",
            visibleCount: visibleCount ?? $.model.visibleCount
          }),
      MeasuredOverflowIndicator: ({ overflows }) =>
        $.model.phase !== "measuring-overflow-indicator"
          ? $.model
          : overflows
          ? $.evolve({ subtractCount: (count) => count + 1 })
          : $.evolve({ phase: "normal" })
    }),
  // Mantine's layout effect on `[dataKey, maxRows, collapseFrom]`, which
  // also runs on mount.
  subscriptions: ({ props }) => [
    Subscription.make(
      "data",
      [props.signature, props.maxRows, props.collapseFrom],
      () => Stream.make(OverflowListStateMessage.ChangedData())
    )
  ],
  parts: (p, model) => {
    const finalVisibleCount = model.visibleCount - model.subtractCount
    return {
      phase: model.phase,
      /** How many items show (Mantine's `finalVisibleCount`). */
      visibleCount: finalVisibleCount,
      showOverflow: p.props.count - finalVisibleCount > 0 && model.phase !== "measuring",
      root: p.part("div", (b, overflow: OverflowPosition) =>
        b.onMount(
          MeasureOverflowList({
            run: model.run,
            phase: model.phase,
            subtractCount: model.subtractCount,
            overflow,
            collapseStart: p.props.collapseFrom === "start",
            maxRows: p.props.maxRows,
            maxVisibleItems: p.props.maxVisibleItems,
            count: p.props.count
          }).pipe(Mount.map((result) => {
            switch (result._tag) {
              case "Resized":
                return OverflowListStateMessage.ResizedRoot()
              case "Counted":
                return OverflowListStateMessage.CountedItems({ visibleCount: result.visibleCount })
              case "MeasuredOverflow":
                return OverflowListStateMessage.MeasuredOverflowIndicator({ overflows: result.overflows })
            }
          }))
        ))
    }
  }
})

// ---------------------------------------------------------------------------
// OverflowList: the view function
// ---------------------------------------------------------------------------

export type OverflowListSelector = "root"

export interface OverflowListOptions<Msg, Item> extends BoxProps, StylesApiProps<OverflowListSelector>, ThemeProps {
  readonly data: ReadonlyArray<Item>
  readonly renderItem: (item: Item, index: number) => View.Input<Msg>
  /** The element shown for the items that don't fit; one element. */
  readonly renderOverflow?: ((items: ReadonlyArray<Item>) => View.Input<Msg>) | undefined
  /** Rows the items may take. Defaults to `1`. */
  readonly maxRows?: number | undefined
  /** At most this many items show. Defaults to `Infinity`. */
  readonly maxVisibleItems?: number | undefined
  /** Which end loses items first. Defaults to `end`. */
  readonly collapseFrom?: "start" | "end" | undefined
  /** A key per item: a change of keys starts the measuring over. */
  readonly getItemKey?: ((item: Item, index: number) => string | number) | undefined
  /** Gap between items: a theme key, a number of px or any CSS length. */
  readonly gap?: MantineSpacing | undefined
  /** Names this child among its parent's `OverflowList`s. */
  readonly key?: string | undefined
  readonly variant?: string | undefined
}

const defaultProps = { maxRows: 1, maxVisibleItems: Infinity }

export const overflowListVars = (_theme: unknown, { gap }: { readonly gap?: MantineSpacing | undefined }) => ({
  root: { "--ol-gap": getSpacing(gap) }
})

/** Mantine's `getDataSignature`. */
export const getDataSignature = <Item>(
  data: ReadonlyArray<Item>,
  getItemKey: ((item: Item, index: number) => string | number) | undefined
): string =>
  data.map((item, index) => {
    if (getItemKey) return getItemKey(item, index)
    return item !== null && (typeof item === "object" || typeof item === "function") ? index : String(item)
  }).join("\0")

const present = (value: unknown) => value !== undefined && value !== null && value !== false

export const OverflowList = <Msg, Item>(h: Html.H<Msg>, options: OverflowListOptions<Msg, Item>) => {
  const props = useProps("OverflowList", defaultProps as Partial<OverflowListOptions<Msg, Item>>, options)
  const getStyles = createStyles<OverflowListSelector, typeof props>({
    name: "OverflowList",
    classes: OverflowListClasses,
    props,
    varsResolver: overflowListVars
  })
  const { data } = props
  const maxVisibleItems = props.maxVisibleItems ?? Infinity
  const isCollapseStart = props.collapseFrom === "start"
  return OverflowListState(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      count: data.length,
      signature: getDataSignature(data, props.getItemKey),
      maxRows: props.maxRows ?? 1,
      maxVisibleItems: Number.isFinite(maxVisibleItems) ? maxVisibleItems : null,
      collapseFrom: isCollapseStart ? "start" : "end"
    },
    view: (overflowList) => {
      const finalVisibleCount = overflowList.visibleCount
      const overflowItems = isCollapseStart
        ? data.slice(0, data.length - finalVisibleCount)
        : data.slice(finalVisibleCount)
      const overflowElement = overflowList.showOverflow ? props.renderOverflow?.(overflowItems) : undefined
      const withOverflow = present(overflowElement)
      let finalItems = data
      if (maxVisibleItems) {
        finalItems = isCollapseStart ? finalItems.slice(-maxVisibleItems) : finalItems.slice(0, maxVisibleItems)
      }
      const indexOffset = isCollapseStart ? data.length - finalItems.length : 0
      const measuring = overflowList.phase === "measuring"
      const items = finalItems.map((item, index) =>
        measuring ||
          (isCollapseStart ? index >= finalItems.length - finalVisibleCount : index < finalVisibleCount)
          ? props.renderItem(item, indexOffset + index)
          : undefined
      )
      return overflowList.root(
        applyBox(h.div, getStyles("root"), { variant: props.variant, mod: props.mod, box: props, theme: props.theme }),
        withOverflow ? (isCollapseStart ? "first" : "last") : "none"
      ).children(
        isCollapseStart && withOverflow ? overflowElement : undefined,
        ...items,
        !isCollapseStart && withOverflow ? overflowElement : undefined
      )
    }
  })
}
