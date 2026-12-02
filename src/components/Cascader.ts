/**
 * Cascader — Mantine 9 `Cascader` on Effect UI: picks a path in a tree of
 * options, one column per level, or from a flat list of paths while
 * searching (or without `withColumns`). Built on Mantine's `Combobox`
 * (`Combobox.ts`, on the `@effect/ui-kit` headless `Combobox`), an
 * `InputBase` target (`Input.ts`) and `ScrollArea.Autosize` (`ScrollArea.ts`).
 *
 * Upstream: `@mantine/core/components/Cascader` (`Cascader`,
 * `CascaderColumns`, `use-cascader`, `use-cascader-safe-area`). Same DOM
 * (the input with the chevron or the clear button; the dropdown with
 * `columnsList > column > ScrollArea.Autosize[role=listbox] > columnOption`
 * buttons and the overflow controls past `maxDisplayedLevels`, or the flat
 * `Combobox.Options` of `flatOption` paths; the hidden input), classes,
 * ids (`<id>-cascader-list-<level>-<value>`), data attributes
 * (`data-active`, `data-in-path`, `data-selected`, `data-disabled`,
 * `data-last`, `data-position`, `data-cascader-separator`) and CSS variables.
 *
 * The caller owns the value (the picked path, `null` for none), whether the
 * dropdown is open and, with `searchable`, the search text:
 *
 *   Cascader(h, {
 *     label: "Place",
 *     data: places,
 *     value: model.place,
 *     onChange: (place) => Msg.PickedPlace({ place }),
 *     dropdownOpened: model.placeOpen,
 *     onDropdownOpen: Msg.RequestedOpenPlace(),
 *     onDropdownClose: Msg.RequestedClosePlace()
 *   })
 *
 * The interaction state Mantine's `useCascader` keeps (the active path of the
 * columns, keyboard mode, the columns window past `maxDisplayedLevels`, and
 * the safe-area triangle of `expandTrigger: "hover"`) lives in
 * `CascaderStore`, a headless component: it hears the columns' keys,
 * presses and hovers, and asks the caller for a new value, to open, to
 * close and, with `searchable`, for the search text (the picked path's
 * labels once the value changes or the dropdown closes, as Mantine's
 * effects do). A leaf pick asks for the value, then to close when
 * `closeOnSelect` (by default when `allowDeselect` is off). Blur closes; the
 * clear button sends `onClear`, the empty value and search, and focuses the
 * input.
 * `TrackCascaderSafeArea`, a stream mount on the columns, follows the
 * pointer while it crosses towards an open submenu.
 *
 * Declared divergences:
 * - State ownership: `value`, `dropdownOpened` and `searchValue` are
 *   controlled (no `defaultValue`, `defaultDropdownOpened`,
 *   `defaultSearchValue`); `onChange` gets the path, the path's options are
 *   `getCascaderPathOptions(data, path)`.
 * - Composition: the arrow-key direction reads the `dir` option where
 *   Mantine reads its `DirectionProvider` context; option labels are strings
 *   (Schema data the store needs), richer content goes through
 *   `renderOption`; `formatValue` and `renderSearchOption` return the text
 *   or nodes as Mantine's.
 * - Popups use the top layer through the kit (see `Combobox.ts`); the kit
 *   writes `role="combobox"` and its ARIA on the input, and `aria-selected`
 *   on the flat list's options. The columns have the store's keyboard, and
 *   the combobox's is off while they show (Mantine's
 *   `withKeyboardNavigation`). Keyboard mode starts with any key Mantine's
 *   columns hear; here a key that types counts, one that doesn't (Tab,
 *   Shift) doesn't, as only those the store handles are its own.
 */
import { Mount, Subscription, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import { CascaderClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { AccordionChevron } from "./Accordion.ts"
import { CheckIcon } from "./Checkbox.ts"
import {
  Combobox,
  ComboboxChevron,
  ComboboxClearButton,
  type ComboboxClearButtonProps,
  ComboboxDropdown,
  type ComboboxDropdownProps,
  ComboboxEmpty,
  ComboboxHiddenInput,
  ComboboxOption,
  ComboboxOptions,
  type ComboboxScrollAreaProps,
  type ComboboxSelector,
  ComboboxTarget,
  inputClearSection
} from "./Combobox.ts"
import {
  deriveInputId,
  type InputBaseSelector,
  type InputFrameProps,
  type InputSize,
  type InputVariant,
  type InputWrapperProps,
  present,
  renderInputBase
} from "./Input.ts"
import { ScrollAreaAutosize } from "./ScrollArea.ts"
import { unstyledButtonStyles } from "./UnstyledButton.ts"

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export interface CascaderOption {
  readonly value: string
  readonly label?: string | undefined
  readonly disabled?: boolean | undefined
  readonly children?: ReadonlyArray<CascaderOption> | undefined
}

export const CascaderOptionSchema: Schema.Codec<CascaderOption> = Schema.Struct({
  value: Schema.String,
  label: Schema.optional(Schema.String),
  disabled: Schema.optional(Schema.Boolean),
  children: Schema.optional(Schema.Array(Schema.suspend((): Schema.Codec<CascaderOption> => CascaderOptionSchema)))
}) as any

export type CascaderValue = ReadonlyArray<string>

/** Mantine's `cascaderOptionHasChildren`. */
export const cascaderOptionHasChildren = (option: CascaderOption): boolean =>
  Array.isArray(option.children) && option.children.length > 0

/** Mantine's `findCascaderOption`. */
export const findCascaderOption = (options: ReadonlyArray<CascaderOption>, value: string) =>
  options.find((option) => option.value === value)

/** Mantine's `getCascaderColumns`: the root column, then one per expanded option of the active path. */
export const getCascaderColumns = (
  data: ReadonlyArray<CascaderOption>,
  activePath: ReadonlyArray<string>
): ReadonlyArray<ReadonlyArray<CascaderOption>> => {
  const columns: Array<ReadonlyArray<CascaderOption>> = [data]
  let level = data
  for (let index = 0; index < activePath.length; index += 1) {
    const node = findCascaderOption(level, activePath[index]!)
    if (!node) break
    const isLast = index === activePath.length - 1
    if (cascaderOptionHasChildren(node)) {
      if (!isLast) {
        columns.push(node.children!)
        level = node.children!
      }
    } else break
  }
  return columns
}

/** Mantine's `getCascaderPathOptions`: the options along a path. */
export const getCascaderPathOptions = (
  data: ReadonlyArray<CascaderOption>,
  value: CascaderValue | null | undefined
): ReadonlyArray<CascaderOption> => {
  if (!value || value.length === 0) return []
  const options: Array<CascaderOption> = []
  let level: ReadonlyArray<CascaderOption> | undefined = data
  for (const current of value) {
    if (!level) break
    const node: CascaderOption | undefined = level.find((option) => option.value === current)
    if (!node) break
    options.push(node)
    level = node.children
  }
  return options
}

export interface CascaderFlatPath {
  readonly path: CascaderValue
  readonly options: ReadonlyArray<CascaderOption>
  readonly leaf: boolean
  readonly disabled: boolean
}

/** Mantine's `flattenCascaderPaths`: every path, depth first. */
export const flattenCascaderPaths = (data: ReadonlyArray<CascaderOption>): ReadonlyArray<CascaderFlatPath> => {
  const result: Array<CascaderFlatPath> = []
  const walk = (
    nodes: ReadonlyArray<CascaderOption>,
    parentPath: CascaderValue,
    parentOptions: ReadonlyArray<CascaderOption>,
    parentDisabled: boolean
  ) => {
    for (const node of nodes) {
      const path = [...parentPath, node.value]
      const options = [...parentOptions, node]
      const disabled = parentDisabled || node.disabled === true
      const hasChildren = cascaderOptionHasChildren(node)
      result.push({ path, options, leaf: !hasChildren, disabled })
      if (hasChildren) walk(node.children!, path, options, disabled)
    }
  }
  walk(data, [], [], false)
  return result
}

const optionLabelToString = (option: CascaderOption): string => option.label ?? option.value

const joinPathLabels = (options: ReadonlyArray<CascaderOption>, separator: string): string =>
  options.map(optionLabelToString).join(` ${separator} `)

/** Mantine's `defaultCascaderFilter`: the joined labels contain the trimmed query. */
export const defaultCascaderFilter = (query: string, options: ReadonlyArray<CascaderOption>, separator: string): boolean => {
  const trimmed = query.trim().toLowerCase()
  if (trimmed.length === 0) return true
  return joinPathLabels(options, separator).toLowerCase().includes(trimmed)
}

const pathsEqual = (a: CascaderValue | null | undefined, b: CascaderValue): boolean =>
  !!a && a.length === b.length && a.every((item, index) => item === b[index])

const findEnabledIndex = (options: ReadonlyArray<CascaderOption>, from: number, direction: 1 | -1): number => {
  let index = from + direction
  while (index >= 0 && index < options.length) {
    if (!options[index]!.disabled) return index
    index += direction
  }
  return -1
}

/** The columns shown past `maxDisplayedLevels`, as `CascaderColumns` computes them. */
export const cascaderWindow = (
  data: ReadonlyArray<CascaderOption>,
  activePath: ReadonlyArray<string>,
  maxDisplayedLevels: number | undefined,
  offset: number
) => {
  const allColumns = getCascaderColumns(data, activePath)
  const totalColumns = allColumns.length
  const maxLevels = maxDisplayedLevels && maxDisplayedLevels > 0 ? maxDisplayedLevels : totalColumns
  const maxOffset = Math.max(0, totalColumns - maxLevels)
  const windowStart = Math.max(0, maxOffset - Math.min(offset, maxOffset))
  const windowEnd = Math.min(totalColumns, windowStart + maxLevels)
  return {
    allColumns,
    maxOffset,
    windowStart,
    visibleColumns: allColumns.slice(windowStart, windowEnd),
    hiddenBefore: windowStart,
    hiddenAfter: totalColumns - windowEnd
  }
}

// ---------------------------------------------------------------------------
// TrackCascaderSafeArea: the safe-area triangle of `expandTrigger: "hover"`
// ---------------------------------------------------------------------------

export type CascaderSafeAreaSample =
  | { readonly _tag: "Armed"; readonly column: number }
  | { readonly _tag: "Closed" }

const inTriangle = (
  [px, py]: readonly [number, number],
  [ax, ay]: readonly [number, number],
  [bx, by]: readonly [number, number],
  [cx, cy]: readonly [number, number]
): boolean => {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by)
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy)
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay)
  const negative = d1 < 0 || d2 < 0 || d3 < 0
  const positive = d1 > 0 || d2 > 0 || d3 > 0
  return !(negative && positive)
}

/**
 * Mantine's `useCascaderSafeArea` (Floating UI's `safePolygon`) as a stream
 * mount on the columns list: when the pointer leaves an option whose
 * submenu column is open (`data-in-path`), it reports `Armed` with that
 * option's column, then follows the pointer and reports `Closed` once it
 * leaves both the triangle from where it left to the submenu's near edge
 * and the submenu itself.
 */
export const TrackCascaderSafeArea = Mount.makeStream(
  "TrackCascaderSafeArea",
  { args: { enabled: Schema.Boolean, rtl: Schema.Boolean } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<CascaderSafeAreaSample>((queue) =>
      Effect.gen(function*() {
        let enabled = args.enabled
        let rtl = args.rtl
        let disarm = () => {}
        const columnOf = (element: Element): Element | null => {
          let current: Element | null = element
          while (current && current.parentElement !== node) current = current.parentElement
          return current
        }
        const columns = () => Array.from(node.children).filter((child) => child.tagName === "DIV")
        const onMouseOut = (event: MouseEvent) => {
          if (!enabled || !(event.target instanceof Element)) return
          const option = event.target.closest("[role=option]")
          if (!option || !node.contains(option)) return
          if (event.relatedTarget instanceof Node && option.contains(event.relatedTarget)) return
          if (!option.hasAttribute("data-in-path")) return
          const column = columnOf(option)
          const next = column?.nextElementSibling
          if (!column || !next || next.tagName !== "DIV") return
          disarm()
          const rect = next.getBoundingClientRect()
          const origin = [event.clientX, event.clientY] as const
          const nearX = rtl ? rect.right : rect.left
          const onMove = (move: MouseEvent) => {
            const point = [move.clientX, move.clientY] as const
            const inRect = point[0] >= rect.left && point[0] <= rect.right && point[1] >= rect.top &&
              point[1] <= rect.bottom
            if (inRect || inTriangle(point, origin, [nearX, rect.top], [nearX, rect.bottom])) return
            disarm()
            Queue.offerUnsafe(queue, { _tag: "Closed" })
          }
          const document = node.ownerDocument
          document.addEventListener("mousemove", onMove)
          disarm = () => {
            document.removeEventListener("mousemove", onMove)
            disarm = () => {}
          }
          Queue.offerUnsafe(queue, { _tag: "Armed", column: columns().indexOf(column) })
        }
        const onLeave = () => disarm()
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            node.addEventListener("mouseout", onMouseOut)
            node.addEventListener("mouseleave", onLeave)
          }),
          () =>
            Effect.sync(() => {
              disarm()
              node.removeEventListener("mouseout", onMouseOut)
              node.removeEventListener("mouseleave", onLeave)
            })
        )
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            enabled = next.enabled
            rtl = next.rtl
            if (!enabled) disarm()
          }))
      })
    )
)

// ---------------------------------------------------------------------------
// CascaderStore: Mantine's `useCascader`
// ---------------------------------------------------------------------------

export const CascaderStoreProps = Schema.Struct({
  data: Schema.Array(CascaderOptionSchema),
  value: Schema.NullOr(Schema.Array(Schema.String)),
  opened: Schema.Boolean,
  /** The flat list of paths is shown (searching, or without columns). */
  flat: Schema.Boolean,
  searchable: Schema.Boolean,
  /** The caller's search text, and the text the value shows. */
  search: Schema.String,
  display: Schema.String,
  changeOnSelect: Schema.Boolean,
  allowDeselect: Schema.Boolean,
  closeOnSelect: Schema.Boolean,
  expandTrigger: Schema.Literals(["click", "hover"]),
  safeAreaPolygon: Schema.Boolean,
  maxDisplayedLevels: Schema.optional(Schema.Number),
  canInteract: Schema.Boolean,
  rtl: Schema.Boolean
})
export type CascaderStoreProps = typeof CascaderStoreProps.Type

export const CascaderStoreModel = Schema.Struct({
  activePath: Schema.Array(Schema.String),
  keyboardNav: Schema.Boolean,
  /** The keyboard opened the dropdown on an active path of its own. */
  keyOpened: Schema.Boolean,
  windowKey: Schema.String,
  windowOffset: Schema.Number,
  /** The safe area's level: hovering an option at or above it waits. */
  blockedLevel: Schema.NullOr(Schema.Number),
  pending: Schema.NullOr(Schema.Struct({ level: Schema.Number, value: Schema.String }))
})
export type CascaderStoreModel = typeof CascaderStoreModel.Type

export const CascaderStoreMessage = UiSchema.TaggedEnum({
  ChangedOpened: { opened: Schema.Boolean },
  ChangedValue: {},
  /** `opened`: whether the dropdown was open when the key was pressed. */
  PressedInputKey: { key: Schema.String, opened: Schema.Boolean },
  PressedInput: {},
  /** A key that typed in the input (Mantine's columns keyboard hears every key). */
  TypedInput: {},
  ClickedOption: { level: Schema.Number, value: Schema.String },
  EnteredOption: { level: Schema.Number, value: Schema.String },
  LeftOption: { level: Schema.Number, value: Schema.String },
  LeftColumns: {},
  MovedPointer: {},
  ClickedOverflow: { position: Schema.Literals(["start", "end"]) },
  ArmedSafeArea: { column: Schema.Number },
  ClosedSafeArea: {}
})
export type CascaderStoreMessage = typeof CascaderStoreMessage.Type

export const CascaderStoreEvents = UiSchema.TaggedEnum({
  RequestedValue: { value: Schema.NullOr(Schema.Array(Schema.String)) },
  RequestedOpen: {},
  RequestedClose: {},
  RequestedSearch: { search: Schema.String }
})
export type CascaderStoreEvents = typeof CascaderStoreEvents.Type

const keysOf = (props: CascaderStoreProps) => ({
  expandKey: props.rtl ? "ArrowLeft" : "ArrowRight",
  collapseKey: props.rtl ? "ArrowRight" : "ArrowLeft"
})

/** The keys the input hands the store: the columns' keyboard (Mantine's `handleKeyDown`). */
const handledKey = (props: CascaderStoreProps, key: string): boolean => {
  if (props.flat || !props.canInteract) return false
  const { collapseKey, expandKey } = keysOf(props)
  if (!props.opened) {
    return key === "ArrowDown" || key === "ArrowUp" || key === expandKey || key === "Enter" ||
      (!props.searchable && key === " ")
  }
  return key === "ArrowDown" || key === "ArrowUp" || key === expandKey || key === collapseKey || key === "Enter" ||
    (!props.searchable && key === " ")
}

/**
 * Mantine's `useCascader` as a headless component: the active path, the
 * keyboard, presses and hovers on the columns, the columns window and the
 * safe area. Its parts go on the input, the columns list, each option and
 * the overflow controls.
 */
export const CascaderStore = Html.component({
  name: "CascaderStore",
  props: CascaderStoreProps,
  model: CascaderStoreModel,
  message: CascaderStoreMessage,
  events: CascaderStoreEvents,
  restore: false
}).make({
  init: ({ props }) => ({
    activePath: props.value ?? [],
    keyboardNav: false,
    keyOpened: false,
    windowKey: "",
    windowOffset: 0,
    blockedLevel: null,
    pending: null
  }),
  update: ($, message) => {
    const props = $.props
    type Step = ReturnType<typeof $.evolve>
    const selectPath = (step: Step, path: CascaderValue): Step =>
      step.emit(CascaderStoreEvents.RequestedValue({
        value: props.allowDeselect && pathsEqual(props.value, path) ? null : path
      }))
    const leafSelected = (step: Step): Step => props.closeOnSelect ? step.emit(CascaderStoreEvents.RequestedClose()) : step
    const expandPath = (activePath: ReadonlyArray<string>, level: number, option: CascaderOption) => {
      const optionPath = [...activePath.slice(0, level), option.value]
      if (cascaderOptionHasChildren(option)) {
        const first = findEnabledIndex(option.children!, -1, 1)
        return first >= 0 ? [...optionPath, option.children![first]!.value] : optionPath
      }
      return optionPath
    }
    const optionAt = (level: number, value: string) =>
      getCascaderColumns(props.data, $.model.activePath)[level]?.find((option) => option.value === value)
    const choose = (step: Step, level: number, option: CascaderOption): Step => {
      const path = [...$.model.activePath.slice(0, level), option.value]
      if (cascaderOptionHasChildren(option)) {
        const expanded = (props.changeOnSelect ? selectPath(step, path) : step).evolve({
          activePath: expandPath($.model.activePath, level, option)
        })
        return props.changeOnSelect ? leafSelected(expanded) : expanded
      }
      return leafSelected(selectPath(step, path))
    }
    const hover = (step: Step, level: number, value: string): Step => {
      const option = optionAt(level, value)
      const moved = step.evolve({ keyboardNav: false })
      if (props.expandTrigger !== "hover" || option === undefined) return moved
      return moved.evolve({
        activePath: cascaderOptionHasChildren(option)
          ? expandPath($.model.activePath, level, option)
          : [...$.model.activePath.slice(0, level), option.value]
      })
    }
    const syncSearch = (step: Step): Step => {
      if (!props.searchable) return step
      const target = props.value ? props.display : ""
      return props.search === target ? step : step.emit(CascaderStoreEvents.RequestedSearch({ search: target }))
    }
    const windowStart = () =>
      cascaderWindow(props.data, $.model.activePath, props.maxDisplayedLevels, currentOffset()).windowStart
    const currentOffset = () =>
      $.model.windowKey === JSON.stringify($.model.activePath) ? $.model.windowOffset : 0
    const idle = $.evolve({})

    return CascaderStoreMessage.match(message, {
      ChangedOpened: ({ opened }) =>
        opened
          ? $.evolve({ activePath: $.model.keyOpened ? $.model.activePath : props.value ?? [], keyOpened: false })
          : syncSearch($.evolve({ keyOpened: false, blockedLevel: null, pending: null })),
      ChangedValue: () =>
        syncSearch(
          props.value === null
            ? $.evolve({ activePath: [] })
            : props.flat
            ? $.evolve({ activePath: props.value })
            : idle
        ),
      PressedInputKey: ({ key, opened }) => {
        const { collapseKey, expandKey } = keysOf(props)
        if (!opened) {
          const step = $.evolve({ keyboardNav: true, keyOpened: true })
          const rooted = props.value === null && (key === "ArrowDown" || key === "ArrowUp")
            ? (() => {
              const index = key === "ArrowDown"
                ? findEnabledIndex(props.data, -1, 1)
                : findEnabledIndex(props.data, props.data.length, -1)
              return index >= 0 ? step.evolve({ activePath: [props.data[index]!.value] }) : step
            })()
            : step
          return rooted.emit(CascaderStoreEvents.RequestedOpen())
        }
        const step = $.evolve({ keyboardNav: true })
        const activePath = $.model.activePath
        const columns = getCascaderColumns(props.data, activePath)
        const focusedLevel = Math.max(0, activePath.length - 1)
        const column = columns[focusedLevel] ?? columns[0] ?? []
        const focusedIndex = column.findIndex((item) => item.value === activePath[focusedLevel])
        const focused = focusedIndex >= 0 ? column[focusedIndex] : undefined
        switch (key) {
          case "ArrowDown": {
            const next = findEnabledIndex(column, focusedIndex, 1)
            return next >= 0 ? step.evolve({ activePath: [...activePath.slice(0, focusedLevel), column[next]!.value] }) : step
          }
          case "ArrowUp": {
            const prev = findEnabledIndex(column, focusedIndex < 0 ? column.length : focusedIndex, -1)
            return prev >= 0 ? step.evolve({ activePath: [...activePath.slice(0, focusedLevel), column[prev]!.value] }) : step
          }
          case expandKey:
            return focused && cascaderOptionHasChildren(focused)
              ? step.evolve({ activePath: expandPath(activePath, focusedLevel, focused) })
              : step
          case collapseKey:
            return activePath.length > 1 ? step.evolve({ activePath: activePath.slice(0, -1) }) : step
          case "Enter":
            return focused ? choose(step, focusedLevel, focused) : step
          default:
            return step
        }
      },
      PressedInput: () => $.evolve({ keyboardNav: false }),
      // The input's handler checks that the columns show: by now the search
      // this key typed may have turned them into the flat list.
      TypedInput: () => $.model.keyboardNav ? $.model : $.evolve({ keyboardNav: true }),
      ClickedOption: ({ level, value }) => {
        const option = optionAt(level, value)
        return option === undefined || option.disabled ? $.model : choose($.evolve({ keyboardNav: false }), level, option)
      },
      EnteredOption: ({ level, value }) =>
        $.model.blockedLevel !== null && level <= $.model.blockedLevel
          ? $.evolve({ pending: { level, value } })
          : hover(idle, level, value),
      LeftOption: ({ level, value }) =>
        $.model.pending?.level === level && $.model.pending.value === value ? $.evolve({ pending: null }) : $.model,
      LeftColumns: () => {
        const cleared = $.evolve({ blockedLevel: null, pending: null })
        return props.expandTrigger === "hover" ? cleared.evolve({ activePath: props.value ?? [] }) : cleared
      },
      MovedPointer: () => $.evolve({ keyboardNav: false }),
      ClickedOverflow: ({ position }) => {
        const { maxOffset } = cascaderWindow(props.data, $.model.activePath, props.maxDisplayedLevels, currentOffset())
        const offset = currentOffset()
        return $.evolve({
          windowKey: JSON.stringify($.model.activePath),
          windowOffset: position === "start" ? Math.min(maxOffset, offset + 1) : Math.max(0, offset - 1)
        })
      },
      ArmedSafeArea: ({ column }) =>
        props.expandTrigger === "hover" && props.safeAreaPolygon
          ? $.evolve({ blockedLevel: windowStart() + column, pending: null })
          : $.model,
      ClosedSafeArea: () => {
        const pending = $.model.pending
        const cleared = $.evolve({ blockedLevel: null, pending: null })
        return pending === null ? cleared : hover(cleared, pending.level, pending.value)
      }
    })
  },
  subscriptions: ({ props }) => [
    Subscription.make("opened", props.opened, (opened: boolean) =>
      Stream.make(CascaderStoreMessage.ChangedOpened({ opened }))),
    Subscription.make("value", JSON.stringify(props.value), () => Stream.make(CascaderStoreMessage.ChangedValue()))
  ],
  parts: (p, model) => {
    const props = p.props
    const offset = model.windowKey === JSON.stringify(model.activePath) ? model.windowOffset : 0
    const input = p.part("input", (b) =>
      b.on("keydown", ({ composing, key }) =>
        !composing && handledKey(props, key) ? CascaderStoreMessage.PressedInputKey({ key, opened: props.opened }) : undefined, {
        preventDefault: true
      })
        .on("mousedown", ({ button }) => button === 0 ? CascaderStoreMessage.PressedInput() : undefined)
        // Mantine's `handleColumnsKeyDown` starts keyboard mode on any key
        // while the columns show; a typed key is heard by its input, which
        // has no default to cancel.
        .on("input", () => props.opened && !props.flat && props.canInteract ? CascaderStoreMessage.TypedInput() : undefined))
    const columnsList = p.part("div", (b) =>
      b.on("pointerleave", CascaderStoreMessage.LeftColumns())
        .on("pointermove", () => model.keyboardNav ? CascaderStoreMessage.MovedPointer() : undefined)
        .onMount(
          TrackCascaderSafeArea({
            enabled: props.expandTrigger === "hover" && props.safeAreaPolygon,
            rtl: props.rtl
          }).pipe(Mount.map((sample: CascaderSafeAreaSample) =>
            sample._tag === "Armed"
              ? CascaderStoreMessage.ArmedSafeArea({ column: sample.column })
              : CascaderStoreMessage.ClosedSafeArea()
          ))
        ))
    const option = p.part("button", (b, level: number, value: string, disabled: boolean) => {
      const base = b.on("mousedown", () => undefined, { preventDefault: "always" })
      return disabled
        ? base
        : base
          .on("click", CascaderStoreMessage.ClickedOption({ level, value }))
          .on("pointerenter", ({ pointerType }) =>
            pointerType === "touch" ? undefined : CascaderStoreMessage.EnteredOption({ level, value }))
          .on("pointerleave", CascaderStoreMessage.LeftOption({ level, value }))
    })
    const overflow = p.part("button", (b, position: "start" | "end") =>
      b.on("mousedown", () => undefined, { preventDefault: "always" })
        .on("click", CascaderStoreMessage.ClickedOverflow({ position })))
    return {
      activePath: model.activePath,
      keyboardNav: model.keyboardNav,
      window: cascaderWindow(props.data, model.activePath, props.maxDisplayedLevels, offset),
      input,
      columnsList,
      option,
      overflow
    }
  }
})

// ---------------------------------------------------------------------------
// Cascader
// ---------------------------------------------------------------------------

export type CascaderSelector =
  | InputBaseSelector
  | ComboboxSelector
  | keyof typeof CascaderClasses

export interface CascaderOptions<Msg>
  extends
    Omit<InputFrameProps<Msg>, "pointer" | "multiline">,
    Omit<InputWrapperProps<Msg>, "inputContainer">,
    BoxProps,
    StylesApiProps<CascaderSelector>,
    ThemeProps
{
  readonly key?: string | undefined
  readonly data: ReadonlyArray<CascaderOption>
  /** The picked path, `null` for none. The caller owns it. */
  readonly value: CascaderValue | null
  readonly onChange?: ((value: CascaderValue | null) => NoInfer<Msg> | undefined) | undefined
  /** Whether the dropdown is open. The caller owns it. */
  readonly dropdownOpened: boolean
  readonly onDropdownOpen?: NoInfer<Msg> | undefined
  readonly onDropdownClose?: NoInfer<Msg> | undefined
  /** A press on an option with children also picks it. `false` by default. */
  readonly changeOnSelect?: boolean | undefined
  /** Ask to close after a pick. `!allowDeselect` by default. */
  readonly closeOnSelect?: boolean | undefined
  /** `true` by default: picking the value's path again asks for `null`. */
  readonly allowDeselect?: boolean | undefined
  /** `true` by default. */
  readonly withCheckIcon?: boolean | undefined
  /** `right` by default. */
  readonly checkIconPosition?: "left" | "right" | undefined
  /** `true` by default; `false` shows the flat list of paths. */
  readonly withColumns?: boolean | undefined
  /** `click` by default; `hover` opens a submenu under the pointer. */
  readonly expandTrigger?: "click" | "hover" | undefined
  /** `true` by default: with `hover`, moving to an open submenu across other options keeps it. */
  readonly safeAreaPolygon?: boolean | undefined
  readonly searchable?: boolean | undefined
  /** The search text. The caller owns it. */
  readonly searchValue?: string | undefined
  readonly onSearchChange?: ((search: string) => NoInfer<Msg> | undefined) | undefined
  /** Keeps a path while searching; the default matches its joined labels. */
  readonly filter?: ((query: string, options: ReadonlyArray<CascaderOption>) => boolean) | undefined
  readonly renderSearchOption?: ((query: string, options: ReadonlyArray<CascaderOption>) => View.Input<Msg>) | undefined
  /** The input's text for the value; the joined labels by default. */
  readonly formatValue?: ((input: { readonly value: CascaderValue; readonly options: ReadonlyArray<CascaderOption> }) => string) | undefined
  readonly renderOption?: ((option: CascaderOption, level: number) => View.Input<Msg>) | undefined
  /** `/` by default. */
  readonly separator?: string | undefined
  readonly columnWidth?: number | string | undefined
  /** `3` by default. */
  readonly maxDisplayedLevels?: number | undefined
  readonly previousLevelsControlLabel?: string | undefined
  readonly nextLevelsControlLabel?: string | undefined
  /** `260` by default. */
  readonly maxDropdownHeight?: number | string | undefined
  readonly nothingFoundMessage?: View.Input<Msg> | undefined
  readonly clearable?: boolean | undefined
  readonly clearSectionMode?: "both" | "rightSection" | "clear" | undefined
  readonly clearButtonProps?: ComboboxClearButtonProps<Msg> | undefined
  readonly onClear?: NoInfer<Msg> | undefined
  readonly comboboxProps?: ComboboxDropdownProps<Msg> | undefined
  readonly scrollAreaProps?: ComboboxScrollAreaProps<Msg> | undefined
  readonly chevronColor?: string | undefined
  readonly hiddenInputProps?: Readonly<Record<string, string | undefined>> | undefined
  /** Focus on a searchable cascader asks to open. `true` by default. */
  readonly openOnFocus?: boolean | undefined
  /** The writing direction for the arrow keys. `ltr` by default. */
  readonly dir?: "ltr" | "rtl" | undefined
  readonly placeholder?: string | undefined
  readonly name?: string | undefined
  readonly form?: string | undefined
  readonly autoComplete?: string | undefined
  readonly readOnly?: boolean | undefined
  readonly size?: InputSize | undefined
  readonly variant?: InputVariant | undefined
  readonly onFocus?: NoInfer<Msg> | undefined
  readonly onBlur?: NoInfer<Msg> | undefined
}

const columnsItem = "\u0000cascader-columns"

const defaultProps: Partial<CascaderOptions<unknown>> = {
  expandTrigger: "click",
  safeAreaPolygon: true,
  changeOnSelect: false,
  allowDeselect: true,
  withCheckIcon: true,
  checkIconPosition: "right",
  withColumns: true,
  searchable: false,
  separator: "/",
  maxDisplayedLevels: 3,
  previousLevelsControlLabel: "Show previous levels",
  nextLevelsControlLabel: "Show next levels",
  maxDropdownHeight: 260,
  openOnFocus: true,
  size: "sm"
}

export const Cascader = <Msg>(h: Html.H<Msg>, options: CascaderOptions<Msg>) => {
  const props = useProps("Cascader", defaultProps as Partial<CascaderOptions<Msg>>, options)
  const { theme, data, value, disabled, readOnly } = props
  const size = (props.size ?? "sm") as string
  const searchable = props.searchable === true
  const separator = props.separator ?? "/"
  const inputId = deriveInputId(h, "Cascader", props)
  const listId = `${inputId}-cascader-list`
  const keyPrefix = props.key ?? ""
  const pathOptions = getCascaderPathOptions(data, value)
  const display = pathOptions.length === 0 || !value
    ? ""
    : props.formatValue
    ? props.formatValue({ value, options: pathOptions })
    : joinPathLabels(pathOptions, separator)
  const search = props.searchValue ?? ""
  const isSearching = searchable && search.trim().length > 0 && search !== display
  const flat = isSearching || props.withColumns === false
  const flatListItems = flat
    ? flattenCascaderPaths(data)
      .filter((path) => props.changeOnSelect ? true : path.leaf)
      .filter((path) =>
        !isSearching ||
        (props.filter ? props.filter(search, path.options) : defaultCascaderFilter(search, path.options, separator))
      )
    : []
  const valueKey = value ? JSON.stringify(value) : null
  const selectedIndex = valueKey === null ? -1 : flatListItems.findIndex((item) => JSON.stringify(item.path) === valueKey)
  const canInteract = !readOnly && !disabled
  const allowDeselect = props.allowDeselect !== false
  const shouldClose = props.closeOnSelect ?? !allowDeselect
  const clearable = props.clearable === true && !!value && value.length > 0 && !disabled && !readOnly
  const withCheckIcon = props.withCheckIcon !== false
  const checkLeft = props.checkIconPosition === "left"
  const getStyles = createStyles<keyof typeof CascaderClasses, typeof props>({
    name: "Cascader",
    classes: CascaderClasses,
    props: { ...props, className: undefined, style: undefined }
  })
  const check = () => applyBox(CheckIcon(h), getStyles("columnOptionCheck"))
  const chevron = ComboboxChevron(h, { size: props.size, error: props.error, unstyled: props.unstyled, color: props.chevronColor, theme })

  return CascaderStore(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      data,
      value,
      opened: props.dropdownOpened,
      flat,
      searchable,
      search,
      display,
      changeOnSelect: props.changeOnSelect === true,
      allowDeselect,
      closeOnSelect: shouldClose,
      expandTrigger: props.expandTrigger ?? "click",
      safeAreaPolygon: props.safeAreaPolygon !== false,
      ...(props.maxDisplayedLevels === undefined ? {} : { maxDisplayedLevels: props.maxDisplayedLevels }),
      canInteract,
      rtl: props.dir === "rtl"
    },
    onEmit: {
      RequestedValue: ({ value: next }) => props.onChange?.(next),
      RequestedOpen: () => (props.dropdownOpened || !canInteract ? undefined : props.onDropdownOpen),
      RequestedClose: () => (props.dropdownOpened ? props.onDropdownClose : undefined),
      RequestedSearch: ({ search: next }) => props.onSearchChange?.(next)
    },
    view: (cascader) =>
      Combobox(h, {
        ...(props.key === undefined ? {} : { key: props.key }),
        staticSelector: "Cascader",
        theme,
        classNames: props.classNames as any,
        styles: props.styles as any,
        unstyled: props.unstyled,
        readOnly,
        size,
        width: flat ? "target" : "max-content",
        position: "bottom-start",
        ...props.comboboxProps,
        opened: props.dropdownOpened,
        onDropdownOpen: props.onDropdownOpen,
        onDropdownClose: props.onDropdownClose,
        onValueChange: (requested, reason) => {
          if (reason === "clear-press") return props.onChange?.(null)
          if (reason !== "item-press" || typeof requested !== "string") return undefined
          const flatPath = flatListItems[Number(requested)]
          if (!flatPath || flatPath.disabled) return undefined
          return props.onChange?.(allowDeselect && pathsEqual(value, flatPath.path) ? null : flatPath.path)
        },
        onClear: props.onClear,
        // The columns have their own keyboard (the CascaderStore's), and no
        // options for the combobox's (Mantine's `withKeyboardNavigation`
        // is `showFlatList`).
        withKeyboardNavigation: flat,
        items: flat
          ? flatListItems.map((item, index) => ({
            value: `${index}`,
            label: joinPathLabels(item.options, separator),
            ...(item.disabled ? { disabled: true } : {})
          }))
          : [{ value: columnsItem, label: "" }],
        value: selectedIndex >= 0 ? `${selectedIndex}` : valueKey,
        search: searchable ? search : display,
        onSearchChange: (text) => (searchable ? props.onSearchChange?.(text) : undefined),
        openOnInputClick: canInteract,
        toggleOnInputClick: !searchable,
        // Mantine's `onBlur`: the dropdown closes.
        closeOnBlur: true,
        // Mantine's clear button: `onClear`, the value, the empty search, then `focusTarget()`.
        clearFirst: true,
        clearFocuses: true,
        closeOnOptionSubmit: flat && shouldClose,
        id: inputId,
        view: (combobox) => {
          let field: any = ComboboxTarget(combobox, cascader.input(h.input), { autoComplete: props.autoComplete })
          if (searchable && props.openOnFocus !== false && canInteract && !props.dropdownOpened && props.onDropdownOpen !== undefined) {
            field = field.on("focus", props.onDropdownOpen)
          }
          if (props.onFocus !== undefined) field = field.on("focus", props.onFocus)
          if (props.onBlur !== undefined) field = field.on("blur", props.onBlur)
          const clearButton = combobox.kit.clear({
            element: ComboboxClearButton(h, { theme, inputSize: props.size, ...props.clearButtonProps }),
            keepMounted: true
          })
          const { root } = renderInputBase(h, field, {
            ...props,
            size,
            rightSection: inputClearSection(h, {
              clearable,
              clearSection: clearButton,
              rightSection: props.rightSection,
              defaultRightSection: chevron,
              size,
              mode: props.clearSectionMode
            }),
            rightSectionPointerEvents: props.rightSectionPointerEvents ?? "none",
            readOnly: readOnly || !searchable,
            id: inputId
          } as any, {
            staticSelector: "Cascader",
            frame: { pointer: !searchable },
            fieldAttrs: {
              placeholder: props.placeholder,
              readonly: readOnly || !searchable ? "" : undefined
            }
          })

          const flatList = () => {
            const items = flatListItems.map((flatPath, index) => {
              const active = valueKey !== null && JSON.stringify(flatPath.path) === valueKey
              return ComboboxOption(combobox, { value: `${index}`, active, disabled: flatPath.disabled }).children(
                styled(h.span, getStyles, "flatOption").children(
                  active && withCheckIcon && checkLeft && check(),
                  styled(h.span, getStyles, "columnOptionLabel").children(
                    props.renderSearchOption
                      ? props.renderSearchOption(search, flatPath.options)
                      : flatPath.options.flatMap((option, i) => [
                        i > 0 && h.span.attr("data-cascader-separator", "true").children(` ${separator} `),
                        option.label ?? option.value
                      ])
                  ),
                  active && withCheckIcon && !checkLeft && check()
                )
              )
            })
            return ComboboxOptions(combobox, {
              "aria-label": typeof props.label === "string" ? props.label : undefined
            }).children(
              ScrollAreaAutosize(h, {
                key: `${keyPrefix}cascader-flat`,
                mah: props.maxDropdownHeight ?? 260,
                type: "scroll",
                scrollbarSize: "var(--combobox-padding)",
                offsetScrollbars: "y",
                theme,
                ...props.scrollAreaProps,
                children: items
              }),
              flatListItems.length === 0 && present(props.nothingFoundMessage) &&
                ComboboxEmpty(combobox).children(props.nothingFoundMessage)
            )
          }

          const columns = () => {
            const { activePath, keyboardNav, window } = cascader
            const focusedLevel = activePath.length - 1
            const overflowControl = (position: "start" | "end") => {
              const label = position === "start" ? props.previousLevelsControlLabel : props.nextLevelsControlLabel
              return cascader.overflow(
                applyBox(
                  h.button.attr("type", "button"),
                  unstyledButtonStyles(getStyles("columnsOverflow"), { theme, unstyled: props.unstyled }),
                  { attrs: { "data-position": position, tabindex: "-1", "aria-label": label, title: label } }
                ),
                position
              ).children(AccordionChevron(h))
            }
            const columnScroll = getStyles("columnScroll")
            return cascader.columnsList(styled(h.div, getStyles, "columnsList").attr("role", "presentation")).children(
              window.hiddenBefore > 0 && overflowControl("start"),
              window.visibleColumns.map((column, index) => {
                const level = window.windowStart + index
                const isLast = index === window.visibleColumns.length - 1 && window.hiddenAfter === 0
                const content = column.length === 0
                  ? styled(h.div, getStyles, "columnEmpty").children(props.nothingFoundMessage)
                  : column.map((option) => {
                    const isActive = activePath[level] === option.value
                    const isCurrent = isActive && level === focusedLevel && keyboardNav
                    const isInPath = isActive && level < focusedLevel
                    const isSelected = !!value && value.length === level + 1 && value[level] === option.value
                    const button = applyBox(
                      h.button.attr("type", "button"),
                      unstyledButtonStyles(getStyles("columnOption"), { theme, unstyled: props.unstyled }),
                      {
                        attrs: {
                          id: `${listId}-${level}-${option.value}`,
                          role: "option",
                          "aria-selected": isCurrent ? "true" : undefined,
                          "aria-disabled": option.disabled ? "true" : undefined,
                          "data-active": isCurrent ? "true" : undefined,
                          "data-in-path": isInPath ? "true" : undefined,
                          "data-selected": isSelected ? "true" : undefined,
                          "data-disabled": option.disabled ? "true" : undefined,
                          tabindex: "-1"
                        }
                      }
                    )
                    return cascader.option(button.key(option.value), level, option.value, option.disabled === true).children(
                      isSelected && withCheckIcon && checkLeft && check(),
                      styled(h.span, getStyles, "columnOptionLabel").children(
                        props.renderOption ? props.renderOption(option, level) : option.label ?? option.value
                      ),
                      isSelected && withCheckIcon && !checkLeft && check(),
                      cascaderOptionHasChildren(option) &&
                        styled(h.span, getStyles, "columnOptionIcon").children(AccordionChevron(h))
                    )
                  })
                return applyBox(
                  h.div.key(`${level}`),
                  getStyles("column", {
                    style: props.columnWidth !== undefined
                      ? { width: String(props.columnWidth), minWidth: String(props.columnWidth) }
                      : undefined
                  }),
                  { attrs: { "data-last": isLast ? "true" : undefined } }
                ).children(
                  ScrollAreaAutosize(h, {
                    key: `${keyPrefix}cascader-column-${level}`,
                    mah: props.maxDropdownHeight ?? 260,
                    type: "scroll",
                    scrollbarSize: "var(--combobox-padding)",
                    theme,
                    ...props.scrollAreaProps,
                    className: columnScroll.className,
                    style: columnScroll.style as Html.Style,
                    children: content
                  }).attr("role", "listbox")
                )
              }),
              window.hiddenAfter > 0 && overflowControl("end")
            )
          }

          return [
            root,
            ComboboxDropdown(combobox, {
              hidden: readOnly === true || disabled === true,
              style: flat ? undefined : { padding: "0" }
            }).children(flat ? flatList() : columns()),
            ComboboxHiddenInput(h, { value, name: props.name, form: props.form, disabled, attrs: props.hiddenInputProps })
          ]
        }
      })
  })
}
