/**
 * TreeSelect — Mantine `TreeSelect` on Effect UI: Mantine's `Combobox`
 * (from `Combobox.ts`, on the `@effect/ui-kit` headless `Combobox`) whose
 * options are the visible nodes of a tree (Tree's helpers from `Tree.ts`),
 * with an `InputBase` target in `single` mode and a `PillsInput` with a
 * `Pill` per value in `multiple` and `checkbox` modes.
 *
 * Upstream: `@mantine/core/components/TreeSelect`. Same DOM (the input; then
 * the dropdown, `mantine-TreeSelect-options` with the options wrapper class,
 * Mantine's `ScrollArea.Autosize` around one option per visible node with its
 * guide lines, expand chevron, checkbox indicator, label and check icon;
 * then the hidden input), classes, data attributes and CSS variables.
 *
 * The caller owns the value, the expanded nodes, the dropdown's state and
 * the search text:
 *
 *   TreeSelect(h, {
 *     label: "File",
 *     data,
 *     value: model.file,
 *     onChange: (value) => Msg.PickedFile({ value }),
 *     expandedValues: model.expanded,
 *     onExpandedChange: (expanded) => Msg.ToggledFileFolder({ expanded }),
 *     dropdownOpened: model.open,
 *     onDropdownOpen: Msg.RequestedOpenFile(),
 *     onDropdownClose: Msg.RequestedCloseFile()
 *   })
 *
 * `single` mode asks for a value (or `null`), `multiple` and `checkbox` for
 * the whole new list (`checkbox` resolves it with `checkedStrategy`:
 * `child` leaves, `parent` topmost fully checked nodes, `all`). A chevron,
 * ArrowRight/ArrowLeft on the highlighted option and, with `expandOnClick`,
 * a press (or Enter) on a parent ask for the new expanded nodes; ArrowLeft
 * on a leaf or a collapsed child moves the highlight to its parent. A pill's
 * remove button, like Backspace, asks for the value without it, then sends
 * `onRemove`. The clear button sends `onClear`, then the empty value and
 * search, and focuses the target.
 *
 * Declared divergences:
 * - State ownership: `value`, `expandedValues`, `dropdownOpened` and
 *   `searchValue` are controlled (no `default*` props, `defaultExpandAll`
 *   is `expandedValues` from `getTreeExpandedState(data, "*")`). Mantine
 *   expands the selected nodes' ancestors itself as a searchable select
 *   opens; here the caller does, on its open message, with
 *   `expandedForValue(data, value, expanded)`. `renderPill` gets the remove
 *   message in place of Mantine's `onRemove` function, and `renderNode` gets
 *   the expand request as `expand` (a message) in place of a handler.
 * - Composition and popups: see `Combobox.ts` (the kit's combobox on the
 *   input, its input group on the pills box; top-layer dropdown; a
 *   `display: contents` wrapper around the target, the dropdown and the
 *   hidden input).
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { TreeSelectClasses } from "../core/classes.ts"
import { type BoxProps, createStyles, type StylesApiProps, type ThemeProps, useProps } from "../core/styles.ts"
import { AccordionChevron } from "./Accordion.ts"
import { CheckboxIndicator, CheckIcon } from "./Checkbox.ts"
import {
  Combobox,
  ComboboxChevron,
  ComboboxClearButton,
  type ComboboxClearButtonProps,
  type ComboboxContext,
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
import { Pill, PillGroup } from "./Pill.ts"
import { PillsInput, PillsInputField, PillsInputRequests, PillsInputRequestsEvents } from "./PillsInput.ts"
import { ScrollAreaAutosize } from "./ScrollArea.ts"
import {
  filterTreeData,
  findTreeNode,
  getAllCheckedNodes,
  getChildrenNodesValues,
  getTreeExpandedState,
  isNodeCheckedIn,
  isNodeIndeterminateIn,
  type TreeNodeData,
  type TreeNodeShape
} from "./Tree.ts"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** One option of a TreeSelect: Mantine's `FlatTreeSelectNode`. */
export interface FlatTreeSelectNode<N extends TreeNodeShape = TreeNodeShape> {
  readonly node: N
  readonly level: number
  readonly parent: string | null
  readonly hasChildren: boolean
  readonly expanded: boolean
  readonly isLastChild: boolean
  /** Per ancestor column: whether its guide line continues. */
  readonly lineGuides: ReadonlyArray<boolean>
}

/** Mantine's `flattenTreeSelectData`. */
export const flattenTreeSelectData = <N extends TreeNodeShape>(
  data: ReadonlyArray<N>,
  expandedState: Readonly<Record<string, boolean>>
): Array<FlatTreeSelectNode<N>> => {
  const result: Array<FlatTreeSelectNode<N>> = []
  const walk = (nodes: ReadonlyArray<N>, parent: string | null, level: number, parentGuides: ReadonlyArray<boolean>) => {
    nodes.forEach((node, i) => {
      const isLast = i === nodes.length - 1
      const hasLoaded = Array.isArray(node.children) && node.children.length > 0
      const hasChildren = hasLoaded || (!!node.hasChildren && !hasLoaded)
      const expanded = expandedState[node.value] || false
      result.push({ node, level, parent, hasChildren, expanded, isLastChild: isLast, lineGuides: parentGuides })
      if (expanded && hasLoaded) {
        walk(node.children as ReadonlyArray<N>, node.value, level + 1, level >= 2 ? [...parentGuides, !isLast] : [])
      }
    })
  }
  walk(data, null, 1, [])
  return result
}

/** Mantine's `expandToLeafChecked`: the leaves under the values. */
export const expandToLeafChecked = (value: ReadonlyArray<string>, data: ReadonlyArray<TreeNodeShape>): Array<string> => {
  const leaves = new Set<string>()
  for (const v of value) for (const leaf of getChildrenNodesValues(v, data)) leaves.add(leaf)
  return Array.from(leaves)
}

const topmostCheckedParents = (data: ReadonlyArray<TreeNodeShape>, checked: ReadonlyArray<string>): Array<string> => {
  const result: Array<string> = []
  for (const node of data) {
    if (isNodeCheckedIn(node.value, data, checked)) result.push(node.value)
    else if (Array.isArray(node.children) && node.children.length > 0) result.push(...topmostCheckedParents(node.children, checked))
  }
  return result
}

export type TreeSelectCheckedStrategy = "child" | "parent" | "all"

/** Mantine's `checkedToValue`: the checked leaves as the value, by strategy. */
export const checkedToValue = (
  checked: ReadonlyArray<string>,
  data: ReadonlyArray<TreeNodeShape>,
  strategy: TreeSelectCheckedStrategy
): Array<string> => {
  if (checked.length === 0) return []
  switch (strategy) {
    case "all":
      return getAllCheckedNodes(data, checked).result.filter((n) => n.checked).map((n) => n.value)
    case "parent":
      return topmostCheckedParents(data, checked)
    default:
      return [...checked]
  }
}

const ancestorsOf = (value: string, nodes: ReadonlyArray<TreeNodeShape>): Array<string> | null => {
  for (const node of nodes) {
    if (node.value === value) return []
    if (Array.isArray(node.children)) {
      const path = ancestorsOf(value, node.children)
      if (path !== null) return [node.value, ...path]
    }
  }
  return null
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export type TreeSelectMode = "single" | "multiple" | "checkbox"

export type TreeSelectSelector = InputBaseSelector | ComboboxSelector | "pill" | "pillsList" | "inputField"

/** What `renderNode` gets: Mantine's `TreeSelectRenderNodePayload`. */
export interface TreeSelectRenderNodePayload<Msg> {
  readonly node: TreeNodeData<Msg>
  readonly level: number
  readonly expanded: boolean
  readonly hasChildren: boolean
  readonly selected: boolean
  readonly checked: boolean
  readonly indeterminate: boolean
  /** The message that toggles the node's expansion (Mantine's `expand` handler). */
  readonly expand: Msg | undefined
}

/** What `renderPill` gets. */
export interface TreeSelectRenderPillInput<Msg> {
  readonly node: TreeNodeData<Msg>
  readonly value: string
  /** The message that removes this value. */
  readonly onRemove: Msg | undefined
  readonly disabled: boolean | undefined
  readonly readOnly: boolean | undefined
}

export interface TreeSelectOptions<Msg>
  extends
    Omit<InputFrameProps<Msg>, "pointer" | "multiline" | "withAria">,
    Omit<InputWrapperProps<Msg>, "inputContainer">,
    BoxProps,
    StylesApiProps<TreeSelectSelector>,
    ThemeProps
{
  readonly key?: string | undefined
  readonly data: ReadonlyArray<TreeNodeData<Msg>>
  /** `single` by default. */
  readonly mode?: TreeSelectMode | undefined
  /** The value: a node's value or `null` in `single` mode, a list otherwise. The caller owns it. */
  readonly value: string | null | ReadonlyArray<string>
  readonly onChange?: ((value: any) => Msg | undefined) | undefined
  readonly checkStrictly?: boolean | undefined
  /** `child` by default. */
  readonly checkedStrategy?: TreeSelectCheckedStrategy | undefined
  /** The expanded nodes. The caller owns them; none when left out. */
  readonly expandedValues?: ReadonlyArray<string> | undefined
  readonly onExpandedChange?: ((expanded: ReadonlyArray<string>) => Msg | undefined) | undefined
  /** A press on a parent expands it instead of picking it (in `checkbox` mode, also). */
  readonly expandOnClick?: boolean | undefined
  readonly searchable?: boolean | undefined
  /** The search text. The caller owns it; in `single` mode the picked label when left out. */
  readonly searchValue?: string | undefined
  readonly onSearchChange?: ((search: string) => Msg | undefined) | undefined
  /** Mantine's tree node filter. */
  readonly filter?: ((query: string, node: TreeNodeData<Msg>) => boolean) | undefined
  readonly nothingFoundMessage?: View.Input<Msg> | undefined
  /** `true` by default. */
  readonly allowDeselect?: boolean | undefined
  readonly clearable?: boolean | undefined
  readonly clearSectionMode?: "both" | "rightSection" | "clear" | undefined
  readonly clearButtonProps?: ComboboxClearButtonProps<Msg> | undefined
  /** `Infinity` by default. */
  readonly maxValues?: number | undefined
  readonly maxDisplayedValues?: number | undefined
  readonly maxDisplayedValuesContent?: View.Input<Msg> | ((overflow: number) => View.Input<Msg>) | undefined
  readonly onRemove?: ((value: string) => Msg | undefined) | undefined
  readonly onClear?: NoInfer<Msg> | undefined
  readonly renderNode?: ((payload: TreeSelectRenderNodePayload<Msg>) => View.Input<Msg>) | undefined
  readonly renderPill?: ((input: TreeSelectRenderPillInput<Msg>) => View.Input<Msg>) | undefined
  /** `true` by default. */
  readonly withLines?: boolean | undefined
  readonly hiddenInputProps?: Readonly<Record<string, string | undefined>> | undefined
  /** `,` by default. */
  readonly hiddenInputValuesDivider?: string | undefined
  readonly scrollAreaProps?: ComboboxScrollAreaProps<Msg> | undefined
  readonly chevronColor?: string | undefined
  /** `220` by default. */
  readonly maxDropdownHeight?: number | string | undefined
  /** Whether the dropdown is open. The caller owns it. */
  readonly dropdownOpened: boolean
  readonly onDropdownOpen?: NoInfer<Msg> | undefined
  readonly onDropdownClose?: NoInfer<Msg> | undefined
  readonly comboboxProps?: ComboboxDropdownProps<Msg> | undefined
  /** `true` by default. */
  readonly clearSearchOnChange?: boolean | undefined
  /** `true` by default. */
  readonly openOnFocus?: boolean | undefined
  readonly chevronAriaLabels?: { readonly expand?: string | undefined; readonly collapse?: string | undefined } | undefined
  readonly placeholder?: string | undefined
  readonly name?: string | undefined
  readonly form?: string | undefined
  readonly autoComplete?: string | undefined
  readonly readOnly?: boolean | undefined
  readonly size?: InputSize | undefined
  readonly variant?: InputVariant | undefined
  readonly onFocus?: NoInfer<Msg> | undefined
  readonly onBlur?: NoInfer<Msg> | undefined
  /** The direction ArrowRight/ArrowLeft expand and collapse in. */
  readonly dir?: "ltr" | "rtl" | undefined
}

const defaultProps: Partial<TreeSelectOptions<unknown>> = {
  mode: "single",
  allowDeselect: true,
  checkedStrategy: "child",
  maxValues: Infinity,
  hiddenInputValuesDivider: ",",
  clearSearchOnChange: true,
  openOnFocus: true,
  size: "sm",
  withLines: true
}

const clearSectionOffset: Record<string, number> = { xs: 41, sm: 50, md: 60, lg: 72, xl: 89 }
const LEVEL_OFFSET = 20
const BASE_PADDING = 8
const LINE_CONTENT_GAP = 5
const OPTION_GAP = 6

const labelText = (node: TreeNodeData<any> | undefined, value: string): string =>
  node === undefined ? value : typeof node.label === "string" ? node.label : value

// ---------------------------------------------------------------------------
// TreeSelect
// ---------------------------------------------------------------------------

export const TreeSelect = <Msg>(h: Html.H<Msg>, options: TreeSelectOptions<Msg>): View.Node<Msg> => {
  const props = useProps("TreeSelect", defaultProps as Partial<TreeSelectOptions<Msg>>, options)
  const { theme, searchable, disabled, readOnly, data } = props
  const mode = props.mode ?? "single"
  const isMulti = mode === "multiple" || mode === "checkbox"
  const isCheckbox = mode === "checkbox"
  const size = (props.size ?? "sm") as string
  const maxValues = props.maxValues ?? Infinity
  const strategy = props.checkedStrategy ?? "child"
  const canInteract = !readOnly && !disabled
  const inputId = deriveInputId(h, "TreeSelect", props)

  const single = !isMulti && typeof props.value === "string" ? props.value : null
  const values: ReadonlyArray<string> = isMulti && Array.isArray(props.value) ? props.value as ReadonlyArray<string> : []

  const lookup: Record<string, TreeNodeData<Msg>> = {}
  const walk = (nodes: ReadonlyArray<TreeNodeData<Msg>>) => {
    for (const node of nodes) {
      lookup[node.value] = node
      if (Array.isArray(node.children)) walk(node.children)
    }
  }
  walk(data)
  const nodeLabel = (value: string) => labelText(lookup[value], value)
  const singleLabel = single === null ? "" : nodeLabel(single)
  const search = mode === "single"
    ? (searchable ? props.searchValue ?? singleLabel : singleLabel)
    : props.searchValue ?? ""

  const expandedState = getTreeExpandedState(data, props.expandedValues ?? [])
  const expandedList = (state: Readonly<Record<string, boolean>>) =>
    Object.entries(state).filter(([, v]) => v).map(([k]) => k)
  const toggleExpand = (value: string) =>
    props.onExpandedChange?.(expandedList({ ...expandedState, [value]: !expandedState[value] }))

  const internalChecked = isCheckbox ? (props.checkStrictly ? values : expandToLeafChecked(values, data)) : []
  // The kit's selected items, for its `aria-selected`: in checkbox mode every
  // checked node (Mantine's `active`), not only the strategy's value.
  const kitValues = isCheckbox
    ? Object.keys(lookup).filter((v) => props.checkStrictly ? internalChecked.includes(v) : isNodeCheckedIn(v, data, internalChecked))
    : values

  const filteredData = !searchable || !search
    ? data
    : mode === "single" && single !== null && search === singleLabel
    ? data
    : filterTreeData(data, search, props.filter as any)
  const expandedForRender = (() => {
    if (!search || filteredData === data) return expandedState
    const expanded = { ...expandedState }
    const open = (nodes: ReadonlyArray<TreeNodeData<Msg>>) => {
      for (const node of nodes) {
        if (Array.isArray(node.children) && node.children.length > 0) {
          expanded[node.value] = true
          open(node.children)
        }
      }
    }
    open(filteredData)
    return expanded
  })()
  const flatNodes = flattenTreeSelectData(filteredData, expandedForRender)

  const isParent = (value: string) => {
    const node = findTreeNode(value, data)
    return node !== null && Array.isArray(node.children) && node.children.length > 0
  }
  // A parent that only expands (`expandOnClick`, not checkbox mode): its
  // submit is `onOptionSubmit` alone (the store's `submitOnly`), which toggles it.
  const expandsOnly = (value: string) => props.expandOnClick === true && !isCheckbox && isParent(value)

  // Mantine's handleOptionSubmit, the value part.
  const submitted = (val: string): Msg | undefined => {
    if (mode === "single") {
      const next = props.allowDeselect !== false && val === single ? null : val
      return props.onChange?.(next)
    }
    if (mode === "multiple") {
      if (values.includes(val)) return props.onChange?.(values.filter((v) => v !== val))
      return values.length < maxValues ? props.onChange?.([...values, val]) : undefined
    }
    const nodeChecked = props.checkStrictly ? internalChecked.includes(val) : isNodeCheckedIn(val, data, internalChecked)
    let next: Array<string>
    if (props.checkStrictly) next = nodeChecked ? internalChecked.filter((v) => v !== val) : [...internalChecked, val]
    else {
      const leaves = getChildrenNodesValues(val, data)
      next = nodeChecked ? internalChecked.filter((v) => !leaves.includes(v)) : [...new Set([...internalChecked, ...leaves])]
    }
    const value = checkedToValue(next, data, strategy)
    if (!nodeChecked && value.length > maxValues) return undefined
    return props.onChange?.(value)
  }

  const removeValue = (item: string): ReadonlyArray<string> => {
    if (isCheckbox) {
      const leaves = props.checkStrictly ? [item] : getChildrenNodesValues(item, data)
      return checkedToValue(internalChecked.filter((v) => !leaves.includes(v)), data, strategy)
    }
    return values.filter((v) => v !== item)
  }
  const removeMessage = (item: string) =>
    props.onChange !== undefined ? props.onChange(removeValue(item)) : props.onRemove?.(item)

  const hasValue = isMulti ? values.length > 0 : single !== null && single !== ""
  const clearable = props.clearable === true && hasValue && !disabled && !readOnly
  const getStyles = createStyles<"pill" | "pillsList" | "inputField", typeof props>({
    name: "TreeSelect",
    classes: {},
    props
  })
  const keyed = props.key === undefined ? {} : { key: props.key }
  const items = flatNodes.map((flat) => ({
    value: flat.node.value,
    label: labelText(flat.node, flat.node.value),
    ...(flat.node.nodeProps?.disabled === true ? { disabled: true } : {})
  }))

  // ArrowRight/ArrowLeft on the highlighted option (ArrowLeft to the parent is the store's `moveOnKey`).
  const navigationKey = (combobox: ComboboxContext<Msg>, key: string): Msg | undefined => {
    if (!props.dropdownOpened) return undefined
    const current = flatNodes.find((flat) => flat.node.value === combobox.kit.highlighted)
    if (current === undefined) return undefined
    const rtl = props.dir === "rtl"
    if (key === (rtl ? "ArrowLeft" : "ArrowRight") && current.hasChildren && !current.expanded) return toggleExpand(current.node.value)
    if (key === (rtl ? "ArrowRight" : "ArrowLeft") && current.hasChildren && current.expanded) return toggleExpand(current.node.value)
    return undefined
  }

  const option = (combobox: ComboboxContext<Msg>, flat: FlatTreeSelectNode<TreeNodeData<Msg>>) => {
    const { node, level, expanded, hasChildren } = flat
    const selected = mode === "single" ? single === node.value : mode === "multiple" ? values.includes(node.value) : false
    const checked = isCheckbox
      ? props.checkStrictly ? internalChecked.includes(node.value) : isNodeCheckedIn(node.value, data, internalChecked)
      : false
    const indeterminate = isCheckbox && !props.checkStrictly ? isNodeIndeterminateIn(node.value, data, internalChecked) : false
    const withLines = props.withLines !== false
    const expand = hasChildren ? toggleExpand(node.value) : undefined
    const lines = withLines && level > 1
      ? [
        ...flat.lineGuides.map((show, g) =>
          show
            ? h.span.class(TreeSelectClasses.guideLine).style({
              insetInlineStart: `${BASE_PADDING + (g + 1) * LEVEL_OFFSET - LEVEL_OFFSET / 2}px`
            })
            : null
        ),
        h.span.class(TreeSelectClasses.branchVertical).attr("data-last", flat.isLastChild ? "true" : undefined).style({
          insetInlineStart: `${BASE_PADDING + (level - 1) * LEVEL_OFFSET - LEVEL_OFFSET / 2}px`
        }),
        h.span.class(TreeSelectClasses.branchHorizontal).style({
          insetInlineStart: `${BASE_PADDING + (level - 1) * LEVEL_OFFSET - LEVEL_OFFSET / 2}px`,
          width: `${LEVEL_OFFSET / 2}px`
        })
      ]
      : []
    const isActive = selected || checked
    const custom = props.renderNode?.({ node, level, expanded, hasChildren, selected, checked, indeterminate, expand })
    let expandIcon: any = h.span
      .class(TreeSelectClasses.expandIcon)
      .attrs({
        "data-expanded": expanded ? "true" : undefined,
        role: "button",
        tabindex: "-1",
        "aria-label": expanded ? props.chevronAriaLabels?.collapse ?? "Collapse" : props.chevronAriaLabels?.expand ?? "Expand"
      })
      .on("mousedown", () => undefined, { preventDefault: "always" })
    if (expand !== undefined) expandIcon = expandIcon.on("click", expand, { preventDefault: "always" })
    const content = present(custom)
      ? [custom]
      : [
        hasChildren && expandIcon.children(AccordionChevron(h, { size: "80%" })),
        isCheckbox && CheckboxIndicator(h, { theme, checked: checked || indeterminate, indeterminate: !checked && indeterminate, size: "18px" }),
        h.span.class(TreeSelectClasses.label).children(node.label),
        !isCheckbox && isActive && CheckIcon(h, { className: TreeSelectClasses.checkIcon })
      ]
    const element = ComboboxOption(combobox, {
      value: node.value,
      disabled: node.nodeProps?.disabled,
      active: isActive,
      className: TreeSelectClasses.option,
      style: {
        paddingInlineStart: `${
          BASE_PADDING + (level - 1) * LEVEL_OFFSET + (withLines && level > 1 ? LINE_CONTENT_GAP : 0) +
          (!hasChildren ? OPTION_GAP : 0)
        }px`
      },
      attrs: {
        "aria-selected": String(isActive),
        "aria-level": String(level),
        "aria-expanded": hasChildren ? String(expanded) : undefined,
        "aria-checked": isCheckbox ? (indeterminate && !checked ? "mixed" : String(checked)) : undefined
      }
    }) as any
    return element.key(node.value).children(...lines, ...content)
  }

  const dropdown = (combobox: ComboboxContext<Msg>) =>
    ComboboxDropdown(combobox, { hidden: readOnly === true || disabled === true }).children(
      ComboboxOptions(combobox, {
        className: TreeSelectClasses.optionsWrapper,
        attrs: { "aria-multiselectable": isMulti ? "true" : undefined }
      }).children(
        ScrollAreaAutosize(h, {
          mah: props.maxDropdownHeight ?? 220,
          type: "scroll",
          scrollbarSize: "var(--combobox-padding)",
          offsetScrollbars: "y",
          theme,
          ...props.scrollAreaProps,
          children: flatNodes.map((flat) => option(combobox, flat))
        } as any),
        flatNodes.length === 0 && present(props.nothingFoundMessage) &&
          ComboboxEmpty(combobox).children(props.nothingFoundMessage)
      )
    )

  const chevron = ComboboxChevron(h, { size: props.size, error: props.error, unstyled: props.unstyled, color: props.chevronColor, theme })
  const rightSection = (combobox: ComboboxContext<Msg>) =>
    inputClearSection(h, {
      clearable,
      clearSection: combobox.kit.clear({
        element: ComboboxClearButton(h, { theme, inputSize: props.size, ...props.clearButtonProps }),
        keepMounted: true
      }),
      rightSection: props.rightSection,
      defaultRightSection: chevron,
      size,
      mode: props.clearSectionMode
    })

  const comboboxBase = {
    ...keyed,
    staticSelector: "TreeSelect",
    theme,
    classNames: props.classNames as any,
    styles: props.styles as any,
    unstyled: props.unstyled,
    readOnly,
    size,
    ...props.comboboxProps,
    opened: props.dropdownOpened,
    onDropdownOpen: props.onDropdownOpen,
    onDropdownClose: props.onDropdownClose,
    onClear: props.onClear,
    items,
    search,
    onSearchChange: (text: string) => searchable || text === "" ? props.onSearchChange?.(text) : undefined,
    openOnInputClick: canInteract,
    toggleOnInputClick: !searchable,
    // Mantine's clear button: `onClear`, the value, the empty search, then `focusTarget()`.
    clearFirst: true,
    clearFocuses: true,
    // Mantine's store handlers: `updateSelectedOptionIndex("active")` on
    // open, a reset on close and with each search.
    activeOnOpen: true,
    resetOnClose: true,
    resetOnSearch: true,
    openOnFocus: searchable && props.openOnFocus !== false && canInteract,
    // A parent that expands on press only expands (`handleOptionSubmit`).
    submitOnly: flatNodes.filter((flat) => expandsOnly(flat.node.value)).map((flat) => flat.node.value),
    // ArrowLeft (ArrowRight in rtl) on a leaf or a collapsed parent highlights its parent.
    moveOnKey: {
      key: props.dir === "rtl" ? "ArrowRight" : "ArrowLeft",
      to: Object.fromEntries(
        flatNodes.filter((flat) => flat.parent !== null && !(flat.hasChildren && flat.expanded)).map((flat) => [flat.node.value, flat.parent!])
      )
    },
    id: inputId
  }

  const hidden = ComboboxHiddenInput(h, {
    value: isMulti ? values : single,
    valuesDivider: isMulti ? props.hiddenInputValuesDivider : undefined,
    name: props.name,
    form: props.form,
    disabled,
    attrs: props.hiddenInputProps
  })

  if (!isMulti) {
    return Combobox(h, {
      ...comboboxBase,
      value: single,
      closeOnOptionSubmit: true,
      onOptionSubmit: (val: string) => (expandsOnly(val) ? toggleExpand(val) : undefined),
      targetKeys: searchable ? "input" : "button",
      // Mantine's `onBlur`: a searchable one closes; both put the label back.
      closeOnBlur: searchable ? true : "caller",
      ...(searchable ? { blurSearch: singleLabel, valueSearch: singleLabel } : {}),
      // A pick: the value; the kit's label and close requests follow.
      onValueChange: (requested, reason) => {
        if (reason === "clear-press") return props.onChange?.(null)
        if (reason !== "item-press" || typeof requested !== "string") return undefined
        return submitted(requested)
      },
      view: (combobox) => {
        let field: any = ComboboxTarget(combobox, h.input, { autoComplete: props.autoComplete })
          .on("keydown", ({ key }: Html.KeyPayload) => navigationKey(combobox, key), { preventDefault: true })
        if (props.onFocus !== undefined) field = field.on("focus", props.onFocus)
        if (props.onBlur !== undefined) field = field.on("blur", props.onBlur)
        const { root } = renderInputBase(h, field, {
          ...props,
          size,
          rightSection: rightSection(combobox),
          rightSectionPointerEvents: props.rightSectionPointerEvents ?? "none",
          readOnly: readOnly || !searchable,
          id: inputId
        } as any, {
          staticSelector: "TreeSelect",
          frame: { pointer: !searchable },
          fieldAttrs: {
            placeholder: props.placeholder,
            readonly: readOnly || !searchable ? "" : undefined
          }
        })
        return [root, dropdown(combobox), hidden]
      }
    }) as unknown as View.Node<Msg>
  }

  const visible = props.maxDisplayedValues != null ? values.slice(0, props.maxDisplayedValues) : values
  const overflow = props.maxDisplayedValues != null ? Math.max(0, values.length - props.maxDisplayedValues) : 0

  return PillsInputRequests(h, {
    ...keyed,
    onEmit: {
      RequestedValue: ({ value }) => props.onChange?.(value),
      RequestedSearch: ({ search }) => props.onSearchChange?.(search),
      Removed: ({ value }) => props.onRemove?.(value),
      Duplicated: () => undefined,
      ReachedMax: () => undefined,
      Submitted: () => undefined,
      RequestedOpen: () => props.onDropdownOpen,
      RequestedClose: () => undefined
    },
    view: (requests) =>
      Combobox(h, {
        ...comboboxBase,
        value: kitValues,
        multiple: true,
        closeOnBlur: true,
        blurSearch: "",
        spaceToggles: !searchable && canInteract,
        clearSearchAfterSubmit: props.clearSearchOnChange !== false,
        // A pick: the new value (Picked), then, for one that toggled off
        // (`multiple`), `onRemove`, or a parent expanding (`checkbox` with
        // `expandOnClick`).
        onOptionSubmit: (val) => expandsOnly(val) ? toggleExpand(val) : submitted(val),
        onValueChange: (requested, reason) => {
          if (reason === "clear-press") return props.onChange?.([])
          if (reason !== "item-press") return undefined
          const next = requested === null ? [] : typeof requested === "string" ? [requested] : requested
          if (isCheckbox) {
            const val = [...next.filter((v) => !kitValues.includes(v)), ...kitValues.filter((v) => !next.includes(v))][0]
            return val !== undefined && props.expandOnClick === true && isParent(val) && !expandedState[val]
              ? toggleExpand(val)
              : undefined
          }
          const removed = values.find((v) => !next.includes(v))
          return removed !== undefined ? props.onRemove?.(removed) : undefined
        },
        view: (combobox) => {
          const pills: Array<any> = visible.map((item) => {
            const onRemove = removeMessage(item)
            const node = lookup[item] ?? ({ value: item, label: item } as TreeNodeData<Msg>)
            if (props.renderPill) return props.renderPill({ node, value: item, onRemove, disabled, readOnly })
            const pill = getStyles("pill")
            return Pill(h, {
              theme,
              withRemoveButton: !readOnly,
              // Mantine's pill `onRemove`: `onChange` without it, then `onRemove`.
              removePart: (button) =>
                requests.remove(button as any, [
                  PillsInputRequestsEvents.RequestedValue({ value: removeValue(item) }),
                  PillsInputRequestsEvents.Removed({ value: item })
                ]) as typeof button,
              unstyled: props.unstyled,
              disabled,
              group: { size, disabled },
              variant: props.variant === "filled" ? "contrast" : undefined,
              className: pill.className,
              style: pill.style as Html.Style
            }).children(nodeLabel(item))
          })
          if (overflow > 0) {
            const pill = getStyles("pill")
            const content = typeof props.maxDisplayedValuesContent === "function"
              ? props.maxDisplayedValuesContent(overflow)
              : present(props.maxDisplayedValuesContent)
              ? props.maxDisplayedValuesContent
              : `+${overflow} more`
            pills.push(
              Pill(h, {
                theme,
                unstyled: props.unstyled,
                disabled,
                group: { size, disabled },
                variant: props.variant === "filled" ? "contrast" : undefined,
                className: pill.className,
                style: pill.style as Html.Style
              }).children(content as any)
            )
          }
          const list = getStyles("pillsList", {
            style: clearable ? { paddingInlineEnd: `${clearSectionOffset[size] ?? clearSectionOffset.sm}px` } : undefined
          })
          const inputField = getStyles("inputField")
          const box = PillsInput(h, {
            ...props,
            staticSelector: "TreeSelect",
            size,
            id: inputId,
            combobox,
            pointer: !searchable,
            rightSection: rightSection(combobox),
            rightSectionPointerEvents: props.rightSectionPointerEvents ?? "none",
            attrs: { "data-expanded": props.dropdownOpened ? "true" : undefined },
            children: (pillsInput) =>
              PillGroup(h, { theme, size: pillsInput.size as string, disabled, unstyled: props.unstyled, className: list.className, style: list.style as Html.Style }).children(
                pills,
                PillsInputField(h, {
                  theme,
                  pillsInput,
                  unstyled: props.unstyled,
                  className: inputField.className,
                  style: inputField.style as Html.Style,
                  part: (field) =>
                    (requests.field(field as any, {
                      keydown: (key) => {
                        const last = values[values.length - 1]
                        if (key.key === "Backspace" && search.length === 0 && last !== undefined && !key.composing && !readOnly) {
                          return [
                            PillsInputRequestsEvents.Removed({ value: last }),
                            PillsInputRequestsEvents.RequestedValue({ value: values.slice(0, -1) })
                          ]
                        }
                        return undefined
                      }
                    }) as any).on("keydown", ({ key }: Html.KeyPayload) => navigationKey(combobox, key), { preventDefault: true }),
                  id: inputId,
                  placeholder: props.placeholder,
                  type: !searchable && !props.placeholder ? "hidden" : "visible",
                  value: search,
                  autoComplete: props.autoComplete,
                  disabled,
                  readOnly: readOnly || !searchable,
                  pointer: !searchable,
                  onFocus: props.onFocus,
                  onBlur: props.onBlur
                })
              )
          })
          return [box, dropdown(combobox), hidden]
        }
      })
  }) as unknown as View.Node<Msg>
}

/** The nodes a TreeSelect opened on `value` shows: its ancestors expanded (Mantine expands them as the dropdown opens). */
export const expandedForValue = (
  data: ReadonlyArray<TreeNodeShape>,
  value: string | null | ReadonlyArray<string>,
  expandedValues: ReadonlyArray<string> = []
): ReadonlyArray<string> => {
  const targets = value === null ? [] : typeof value === "string" ? [value] : value
  const next = new Set(expandedValues)
  for (const target of targets) for (const ancestor of ancestorsOf(target, data) ?? []) next.add(ancestor)
  return [...next]
}
