/**
 * Tree — Mantine `Tree`, `FlatTreeNode` and `useTree` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Tree`. Same DOM (`ul[role=tree]` >
 * `li[role=treeitem]` > label `div` + `ul[role=group]` subtree; a flat
 * node is a `div[role=treeitem]` with its line markers), classes, data
 * attributes (`data-tree-root`, `data-with-lines`, `data-value`,
 * `data-selected`, `data-level`, `data-focus-ring`, `data-dragging`,
 * `data-drag-over`) and CSS variables (`--level-offset`, `--label-offset`,
 * `--flat-line-column`).
 *
 * Mantine's `useTree` controller is state its caller owns: here it is the
 * `TreeState` Schema, made by `createTreeState`, kept in the caller's Model
 * and changed with pure functions named like the controller's methods
 * (`toggleExpanded`, `expand`, `select`, `checkNode`, `isNodeChecked`…).
 * `Tree` draws it and asks for every change as a whole new state:
 *
 *   Tree(h, {
 *     data,
 *     tree: model.tree,
 *     onTreeChange: (tree) => Msg.ChangedTree({ tree }),
 *     renderNode: ({ node, expanded, label }) =>
 *       label(h.div).children(expanded ? "▾ " : "▸ ", node.label)
 *   })
 *
 * The headless `TreeController` behind it owns what the caller never
 * stores: the keyboard focus ring, the press that tells a click outside, a
 * drag in progress. It moves focus as Mantine does (the arrow keys; Space
 * expands or checks) and emits `RequestedState`, `ExpandedNode`,
 * `CollapsedNode`, `RequestedLoadChildren` and `RequestedDragDrop`.
 * Children loaded on demand (`hasChildren` without `children`) ask for
 * `onLoadChildren` as they expand; the caller marks the node loading with
 * `startNodeLoading`, merges the result with `mergeAsyncChildren` and calls
 * `finishNodeLoading`.
 *
 * Declared divergences:
 * - State ownership: `useTree`'s state is the caller's `TreeState`; its
 *   `onExpandedStateChange`, `onSelectedStateChange`,
 *   `onCheckedStateChange` callbacks are `onTreeChange`, and the async
 *   `onLoadChildren` is a request the caller answers with its own Command.
 *   Focus ring, click-outside press and drag state live in the
 *   `TreeController` Model.
 * - Composition: `renderNode`'s `elementProps` and `dragHandleProps` are
 *   parts (`label(builder)`, `dragHandle(builder)`) that put Mantine's
 *   attributes and handlers on the caller's element; `tree` in the payload
 *   is the `TreeState`. `FlatTreeNode` takes the parts of a
 *   `TreeController` the caller mounts around its rows, in place of `tree`.
 *   The controller's closure returns one node, so nothing extra is drawn:
 *   the root `ul` is that node.
 * - `keepMounted`: Mantine keeps a collapsed subtree in React's
 *   `<Activity mode="hidden">` (React's own mechanism: nothing on the
 *   server, `display: none` in the browser); the port draws it with
 *   `display: none` everywhere, as `Transition` does for `"activity"`.
 */
import { Command, UiSchema, type View } from "@effect/ui"
import { Html, HtmlCommand, HtmlSubscription } from "@effect/ui/html"
import { Schema } from "effect"
import { TreeClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getSpacing, type MantineSpacing } from "../core/units.ts"
import { Loader } from "./Loader.ts"

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The shape of a node the helpers read: its value and its children. */
export interface TreeNodeShape {
  readonly value: string
  readonly hasChildren?: boolean | undefined
  readonly children?: ReadonlyArray<TreeNodeShape> | undefined
}

/** Mantine's `TreeNodeData`. */
export interface TreeNodeData<Msg = never> extends TreeNodeShape {
  readonly label: View.Input<Msg>
  readonly children?: ReadonlyArray<TreeNodeData<Msg>> | undefined
  readonly nodeProps?: Readonly<Record<string, any>> | undefined
}

export const TreeNodeShape: Schema.Codec<TreeNodeShape> = Schema.Struct({
  value: Schema.String,
  hasChildren: Schema.optional(Schema.Boolean),
  children: Schema.optional(Schema.Array(Schema.suspend((): Schema.Codec<TreeNodeShape> => TreeNodeShape)))
}) as any

const toShape = (node: TreeNodeShape): TreeNodeShape => ({
  value: node.value,
  ...(node.hasChildren === undefined ? {} : { hasChildren: node.hasChildren }),
  ...(Array.isArray(node.children) ? { children: node.children.map(toShape) } : {})
})

/** Only the values and children of `data`: what `TreeController` takes. */
export const treeShape = (data: ReadonlyArray<TreeNodeShape>): ReadonlyArray<TreeNodeShape> => data.map(toShape)

/** Mantine's `findTreeNode`. */
export const findTreeNode = <N extends TreeNodeShape>(value: string, data: ReadonlyArray<N>): N | null => {
  for (const node of data) {
    if (node.value === value) return node
    if (Array.isArray(node.children)) {
      const child = findTreeNode(value, node.children as ReadonlyArray<N>)
      if (child) return child
    }
  }
  return null
}

/** Mantine's `getChildrenNodesValues`: the leaves under a node (the node itself for a leaf). */
export const getChildrenNodesValues = (
  value: string,
  data: ReadonlyArray<TreeNodeShape>,
  acc: Array<string> = []
): Array<string> => {
  const node = findTreeNode(value, data)
  if (!node) return acc
  if (!Array.isArray(node.children) || node.children.length === 0) return [node.value]
  node.children.forEach((child) => {
    if (Array.isArray(child.children) && child.children.length > 0) getChildrenNodesValues(child.value, data, acc)
    else acc.push(child.value)
  })
  return acc
}

/** Mantine's `getAllChildrenNodes`: every leaf. */
export const getAllChildrenNodes = (data: ReadonlyArray<TreeNodeShape>): Array<string> =>
  data.reduce<Array<string>>((acc, node) => {
    if (Array.isArray(node.children) && node.children.length > 0) acc.push(...getAllChildrenNodes(node.children))
    else acc.push(node.value)
    return acc
  }, [])

const getAllNodeValues = (data: ReadonlyArray<TreeNodeShape>): Array<string> => {
  const acc: Array<string> = []
  for (const node of data) {
    acc.push(node.value)
    if (Array.isArray(node.children) && node.children.length > 0) acc.push(...getAllNodeValues(node.children))
  }
  return acc
}

export interface CheckedNodeStatus {
  readonly checked: boolean
  readonly indeterminate: boolean
  readonly value: string
  readonly hasChildren: boolean
}

/** Mantine's `getAllCheckedNodes`. */
export const getAllCheckedNodes = (
  data: ReadonlyArray<TreeNodeShape>,
  checkedState: ReadonlyArray<string>,
  acc: Array<CheckedNodeStatus> = []
): { readonly result: Array<CheckedNodeStatus>; readonly currentTreeChecked: Array<CheckedNodeStatus> } => {
  const currentTreeChecked: Array<CheckedNodeStatus> = []
  for (const node of data) {
    if (Array.isArray(node.children) && node.children.length > 0) {
      const inner = getAllCheckedNodes(node.children, checkedState, acc)
      if (inner.currentTreeChecked.length === node.children.length) {
        const isChecked = inner.currentTreeChecked.every((item) => item.checked)
        const item = { checked: isChecked, indeterminate: !isChecked, value: node.value, hasChildren: true }
        currentTreeChecked.push(item)
        acc.push(item)
      } else if (inner.currentTreeChecked.length > 0) {
        const item = { checked: false, indeterminate: true, value: node.value, hasChildren: true }
        currentTreeChecked.push(item)
        acc.push(item)
      }
    } else if (checkedState.includes(node.value)) {
      const item = { checked: true, indeterminate: false, value: node.value, hasChildren: false }
      currentTreeChecked.push(item)
      acc.push(item)
    }
  }
  return { result: acc, currentTreeChecked }
}

/** Mantine's `isNodeChecked` over data and a checked state. */
export const isNodeCheckedIn = (value: string, data: ReadonlyArray<TreeNodeShape>, checkedState: ReadonlyArray<string>): boolean => {
  if (checkedState.length === 0) return false
  if (checkedState.includes(value)) return true
  return getAllCheckedNodes(data, checkedState).result.some((node) => node.value === value && node.checked)
}

/** Mantine's `isNodeIndeterminate` over data and a checked state. */
export const isNodeIndeterminateIn = (
  value: string,
  data: ReadonlyArray<TreeNodeShape>,
  checkedState: ReadonlyArray<string>
): boolean => {
  if (checkedState.length === 0) return false
  return getAllCheckedNodes(data, checkedState).result.some((node) => node.value === value && node.indeterminate)
}

const initialExpanded = (
  initial: Readonly<Record<string, boolean>>,
  data: ReadonlyArray<TreeNodeShape>,
  acc: Record<string, boolean> = {}
): Record<string, boolean> => {
  data.forEach((node) => {
    acc[node.value] = node.value in initial ? initial[node.value]! : false
    if (Array.isArray(node.children)) initialExpanded(initial, node.children, acc)
  })
  return acc
}

/** Mantine's `getTreeExpandedState`: every node collapsed but the given ones, or all with `"*"`. */
export const getTreeExpandedState = (
  data: ReadonlyArray<TreeNodeShape>,
  expandedNodesValues: ReadonlyArray<string> | "*"
): Record<string, boolean> => {
  const state = initialExpanded({}, data)
  if (expandedNodesValues === "*") {
    const result: Record<string, boolean> = {}
    for (const key of Object.keys(state)) result[key] = true
    return result
  }
  expandedNodesValues.forEach((node) => {
    state[node] = true
  })
  return state
}

/** One row of `flattenTreeData`. */
export interface FlatTreeNodeData<N extends TreeNodeShape = TreeNodeShape> {
  readonly node: N
  readonly level: number
  readonly parent: string | null
  readonly hasChildren: boolean
  readonly expanded: boolean
  readonly linesPath: ReadonlyArray<"none" | "continuing" | "closing">
}

/** Mantine's `flattenTreeData`: the visible nodes in order, for a flat (virtualized) tree. */
export const flattenTreeData = <N extends TreeNodeShape>(
  data: ReadonlyArray<N>,
  expandedState: Readonly<Record<string, boolean>>
): Array<FlatTreeNodeData<N>> => {
  const result: Array<FlatTreeNodeData<N>> = []
  const walk = (nodes: ReadonlyArray<N>, parent: string | null, level: number, ancestorIsLast: ReadonlyArray<boolean>) => {
    nodes.forEach((node, i) => {
      const isLast = i === nodes.length - 1
      const hasLoadedChildren = Array.isArray(node.children) && node.children.length > 0
      const hasChildren = hasLoadedChildren || (!!node.hasChildren && !hasLoadedChildren)
      const expanded = expandedState[node.value] || false
      const linesPath: Array<"none" | "continuing" | "closing"> = []
      for (let l = 2; l <= level; l++) {
        if (l === level) linesPath.push(isLast ? "closing" : "continuing")
        else linesPath.push(ancestorIsLast[l - 1] ? "none" : "continuing")
      }
      result.push({ node, level, parent, hasChildren, expanded, linesPath })
      if (expanded && hasLoadedChildren) walk(node.children as ReadonlyArray<N>, node.value, level + 1, [...ancestorIsLast, isLast])
    })
  }
  walk(data, null, 1, [])
  return result
}

/** Mantine's `defaultTreeNodeFilter`: the label (or value) contains the query. */
export const defaultTreeNodeFilter = (query: string, node: TreeNodeShape & { readonly label?: unknown }): boolean =>
  (typeof node.label === "string" ? node.label : node.value).toLowerCase().includes(query.toLowerCase().trim())

/** Mantine's `filterTreeData`: the nodes that match, with their ancestors. */
export const filterTreeData = <N extends TreeNodeShape>(
  data: ReadonlyArray<N>,
  query: string,
  filter: (query: string, node: N) => boolean = defaultTreeNodeFilter as any
): ReadonlyArray<N> => {
  if (!query.trim()) return data
  const result: Array<N> = []
  for (const node of data) {
    const matches = filter(query, node)
    const children = Array.isArray(node.children) && node.children.length > 0
      ? filterTreeData(node.children as ReadonlyArray<N>, query, filter)
      : []
    if (matches || children.length > 0) result.push(children.length > 0 ? { ...node, children } : { ...node })
  }
  return result
}

/** Mantine's `mergeAsyncChildren`: puts loaded `children` under `parentValue`. */
export const mergeAsyncChildren = <N extends TreeNodeShape>(
  data: ReadonlyArray<N>,
  parentValue: string,
  children: ReadonlyArray<N>
): ReadonlyArray<N> => {
  let changed = false
  const result = data.map((node) => {
    if (node.value === parentValue) {
      changed = true
      const { hasChildren: _, ...merged } = { ...node, children }
      return merged as unknown as N
    }
    if (Array.isArray(node.children)) {
      const updated = mergeAsyncChildren(node.children as ReadonlyArray<N>, parentValue, children)
      if (updated !== node.children) {
        changed = true
        return { ...node, children: updated }
      }
    }
    return node
  })
  return changed ? result : data
}

export type TreeDropPosition = "before" | "after" | "inside"

/** What a drop asks for: Mantine's `TreeDragDropPayload`. */
export interface TreeDragDropPayload {
  readonly draggedNode: string
  readonly targetNode: string
  readonly position: TreeDropPosition
}

const isDescendant = (data: ReadonlyArray<TreeNodeShape>, ancestorValue: string, value: string): boolean => {
  const ancestor = findTreeNode(ancestorValue, data)
  if (!ancestor || !ancestor.children) return false
  const check = (nodes: ReadonlyArray<TreeNodeShape>): boolean => {
    for (const node of nodes) {
      if (node.value === value) return true
      if (node.children && check(node.children)) return true
    }
    return false
  }
  return check(ancestor.children)
}

/** Mantine's `moveTreeNode`: the data with the dragged node moved. */
export const moveTreeNode = <N extends TreeNodeShape>(data: ReadonlyArray<N>, payload: TreeDragDropPayload): ReadonlyArray<N> => {
  const { draggedNode, targetNode, position } = payload
  if (draggedNode === targetNode) return data
  if (!findTreeNode(targetNode, data)) return data
  if (isDescendant(data, draggedNode, targetNode)) return data
  const remove = (nodes: ReadonlyArray<N>): { data: Array<N>; removed: N | null } => {
    let removed: N | null = null
    const out = nodes.reduce<Array<N>>((acc, node) => {
      if (node.value === draggedNode) {
        removed = { ...node }
        return acc
      }
      if (node.children) {
        const result = remove(node.children as ReadonlyArray<N>)
        if (result.removed) {
          removed = result.removed
          acc.push({ ...node, children: result.data })
        } else acc.push(node)
      } else acc.push(node)
      return acc
    }, [])
    return { data: out, removed }
  }
  const insert = (nodes: ReadonlyArray<N>, node: N): Array<N> => {
    if (position === "inside") {
      return nodes.map((item) =>
        item.value === targetNode
          ? { ...item, children: [...(item.children ?? []), node] }
          : item.children
          ? { ...item, children: insert(item.children as ReadonlyArray<N>, node) }
          : item
      )
    }
    const index = nodes.findIndex((item) => item.value === targetNode)
    if (index !== -1) {
      const result = [...nodes]
      result.splice(position === "before" ? index : index + 1, 0, node)
      return result
    }
    return nodes.map((item) => item.children ? { ...item, children: insert(item.children as ReadonlyArray<N>, node) } : item)
  }
  const { data: without, removed } = remove(data)
  if (!removed) return data
  return insert(without, removed)
}

// ---------------------------------------------------------------------------
// TreeState: Mantine's `useTree`
// ---------------------------------------------------------------------------

export const TreeState = Schema.Struct({
  expandedState: Schema.Record(Schema.String, Schema.Boolean),
  selectedState: Schema.Array(Schema.String),
  checkedState: Schema.Array(Schema.String),
  /** The node a range selection starts from. */
  anchorNode: Schema.NullOr(Schema.String),
  multiple: Schema.Boolean,
  checkStrictly: Schema.Boolean,
  /** Nodes whose children are loading. */
  loadingNodes: Schema.Array(Schema.String),
  /** Why a node's children failed to load. */
  loadErrors: Schema.Record(Schema.String, Schema.String)
})
export type TreeState = typeof TreeState.Type

/** `useTree`'s options. */
export interface CreateTreeStateOptions {
  readonly initialExpandedState?: Readonly<Record<string, boolean>> | undefined
  readonly initialSelectedState?: ReadonlyArray<string> | undefined
  readonly initialCheckedState?: ReadonlyArray<string> | undefined
  readonly multiple?: boolean | undefined
  readonly checkStrictly?: boolean | undefined
}

/** Mantine's `initialize(data)`: an entry per node in `expandedState`, checked parents spread to their leaves. */
export const initializeTree = (state: TreeState, data: ReadonlyArray<TreeNodeShape>): TreeState => ({
  ...state,
  expandedState: initialExpanded(state.expandedState, data),
  checkedState: state.checkStrictly
    ? state.checkedState
    : Array.from(new Set(state.checkedState.flatMap((value) => getChildrenNodesValues(value, data))))
})

/** Mantine's `useTree()`: a state for `data` (initialized when given). */
export const createTreeState = (options: CreateTreeStateOptions = {}, data?: ReadonlyArray<TreeNodeShape>): TreeState => {
  const state: TreeState = {
    expandedState: { ...options.initialExpandedState },
    selectedState: [...(options.initialSelectedState ?? [])],
    checkedState: [...(options.initialCheckedState ?? [])],
    anchorNode: null,
    multiple: options.multiple === true,
    checkStrictly: options.checkStrictly === true,
    loadingNodes: [],
    loadErrors: {}
  }
  return data === undefined ? state : initializeTree(state, data)
}

export const toggleExpanded = (state: TreeState, value: string): TreeState => ({
  ...state,
  expandedState: { ...state.expandedState, [value]: !state.expandedState[value] }
})
export const expand = (state: TreeState, value: string): TreeState => ({
  ...state,
  expandedState: { ...state.expandedState, [value]: true }
})
export const collapse = (state: TreeState, value: string): TreeState => ({
  ...state,
  expandedState: { ...state.expandedState, [value]: false }
})
export const expandAllNodes = (state: TreeState): TreeState => ({
  ...state,
  expandedState: Object.fromEntries(Object.keys(state.expandedState).map((key) => [key, true]))
})
export const collapseAllNodes = (state: TreeState): TreeState => ({
  ...state,
  expandedState: Object.fromEntries(Object.keys(state.expandedState).map((key) => [key, false]))
})
export const setExpandedState = (state: TreeState, expandedState: Readonly<Record<string, boolean>>): TreeState => ({
  ...state,
  expandedState: { ...expandedState }
})

export const toggleSelected = (state: TreeState, value: string): TreeState =>
  state.selectedState.includes(value)
    ? { ...state, anchorNode: null, selectedState: state.selectedState.filter((item) => item !== value) }
    : { ...state, anchorNode: value, selectedState: state.multiple ? [...state.selectedState, value] : [value] }
export const select = (state: TreeState, value: string): TreeState => ({
  ...state,
  anchorNode: value,
  selectedState: state.multiple
    ? state.selectedState.includes(value) ? state.selectedState : [...state.selectedState, value]
    : [value]
})
export const deselect = (state: TreeState, value: string): TreeState => ({
  ...state,
  anchorNode: state.anchorNode === value ? null : state.anchorNode,
  selectedState: state.selectedState.filter((item) => item !== value)
})
export const clearSelected = (state: TreeState): TreeState => ({ ...state, selectedState: [], anchorNode: null })
export const setSelectedState = (state: TreeState, selectedState: ReadonlyArray<string>): TreeState => ({
  ...state,
  selectedState: [...selectedState]
})

export const checkNode = (state: TreeState, data: ReadonlyArray<TreeNodeShape>, value: string): TreeState =>
  state.checkStrictly
    ? state.checkedState.includes(value) ? state : { ...state, checkedState: [...state.checkedState, value] }
    : { ...state, checkedState: Array.from(new Set([...state.checkedState, ...getChildrenNodesValues(value, data)])) }
export const uncheckNode = (state: TreeState, data: ReadonlyArray<TreeNodeShape>, value: string): TreeState => {
  if (state.checkStrictly) return { ...state, checkedState: state.checkedState.filter((item) => item !== value) }
  const leaves = getChildrenNodesValues(value, data)
  return { ...state, checkedState: state.checkedState.filter((item) => !leaves.includes(item)) }
}
export const checkAllNodes = (state: TreeState, data: ReadonlyArray<TreeNodeShape>): TreeState => ({
  ...state,
  checkedState: state.checkStrictly ? getAllNodeValues(data) : getAllChildrenNodes(data)
})
export const uncheckAllNodes = (state: TreeState): TreeState => ({ ...state, checkedState: [] })
export const setCheckedState = (state: TreeState, checkedState: ReadonlyArray<string>): TreeState => ({
  ...state,
  checkedState: [...checkedState]
})
export const isNodeChecked = (state: TreeState, data: ReadonlyArray<TreeNodeShape>, value: string): boolean =>
  state.checkStrictly ? state.checkedState.includes(value) : isNodeCheckedIn(value, data, state.checkedState)
export const isNodeIndeterminate = (state: TreeState, data: ReadonlyArray<TreeNodeShape>, value: string): boolean =>
  state.checkStrictly ? false : isNodeIndeterminateIn(value, data, state.checkedState)
export const getCheckedNodes = (state: TreeState, data: ReadonlyArray<TreeNodeShape>): ReadonlyArray<CheckedNodeStatus> =>
  state.checkStrictly
    ? state.checkedState.map((value) => {
      const node = findTreeNode(value, data)
      return {
        checked: true,
        indeterminate: false,
        value,
        hasChildren: node ? (Array.isArray(node.children) && node.children.length > 0) || !!node.hasChildren : false
      }
    })
    : getAllCheckedNodes(data, state.checkedState).result

export const isNodeLoading = (state: TreeState, value: string): boolean => state.loadingNodes.includes(value)
export const getNodeLoadError = (state: TreeState, value: string): string | null => state.loadErrors[value] ?? null
/** A node's children started loading (Mantine's `loadNode`). */
export const startNodeLoading = (state: TreeState, value: string): TreeState => {
  const { [value]: _, ...loadErrors } = state.loadErrors
  return {
    ...state,
    loadingNodes: state.loadingNodes.includes(value) ? state.loadingNodes : [...state.loadingNodes, value],
    loadErrors
  }
}
/** A node's children finished loading, with the error when they failed. */
export const finishNodeLoading = (state: TreeState, value: string, error?: string | undefined): TreeState => ({
  ...state,
  loadingNodes: state.loadingNodes.filter((item) => item !== value),
  loadErrors: error === undefined ? state.loadErrors : { ...state.loadErrors, [value]: error }
})
/** Mantine's `invalidateNode`: forgets a load error so the node loads again. */
export const invalidateNode = (state: TreeState, value: string): TreeState => {
  const { [value]: _, ...loadErrors } = state.loadErrors
  return { ...state, loadErrors }
}

const valuesRange = (anchor: string | null, value: string | undefined, flatValues: ReadonlyArray<string>): Array<string> => {
  if (!anchor || !value) return []
  const a = flatValues.indexOf(anchor)
  const b = flatValues.indexOf(value)
  return flatValues.slice(Math.min(a, b), Math.max(a, b) + 1)
}

// ---------------------------------------------------------------------------
// TreeController: the interaction state
// ---------------------------------------------------------------------------

const TreeNodeRef = Html.ref("TreeNode", "li")

export const TreeControllerProps = Schema.Struct({
  state: TreeState,
  data: Schema.Array(TreeNodeShape),
  expandOnClick: Schema.optional(Schema.Boolean),
  selectOnClick: Schema.optional(Schema.Boolean),
  allowRangeSelection: Schema.optional(Schema.Boolean),
  expandOnSpace: Schema.optional(Schema.Boolean),
  checkOnSpace: Schema.optional(Schema.Boolean),
  clearSelectionOnOutsideClick: Schema.optional(Schema.Boolean),
  /** `onLoadChildren` is given: expanding a node with `hasChildren` and no `children` asks for them. */
  loadChildren: Schema.optional(Schema.Boolean),
  /** `onDragDrop` is given. */
  dragDrop: Schema.optional(Schema.Boolean),
  withDragHandle: Schema.optional(Schema.Boolean),
  /** `FlatTreeNode` rows, which expand on click only with children and select no range. */
  flat: Schema.optional(Schema.Boolean),
  dir: Schema.optional(Schema.Literals(["ltr", "rtl"]))
})
export type TreeControllerProps = typeof TreeControllerProps.Type

const DragOver = Schema.Struct({ value: Schema.String, position: Schema.Literals(["before", "after", "inside"]) })

export const TreeControllerModel = Schema.Struct({
  /**
   * The nodes with `data-focus-ring`: Mantine sets it on the node the
   * keyboard moves to and removes it when focus leaves that node's element,
   * so an ancestor keeps it while focus is on one of its descendants.
   */
  focusRing: Schema.Array(Schema.String),
  /** A press inside the tree, for the click-outside check that follows it on the document. */
  pressedInside: Schema.Boolean,
  dragged: Schema.NullOr(Schema.String),
  dragOver: Schema.NullOr(DragOver),
  /** The node whose drag handle is pressed. */
  dragHandle: Schema.NullOr(Schema.String)
})
export type TreeControllerModel = typeof TreeControllerModel.Type

export const TreeControllerMessage = UiSchema.TaggedEnum({
  ClickedNode: { value: Schema.String, shift: Schema.Boolean },
  PressedNodeKey: { value: Schema.String, key: Schema.String, shift: Schema.Boolean },
  /** Focus arrived on a node, or on an element inside it. */
  FocusedNode: { value: Schema.String },
  /** Focus left the tree. */
  BlurredTree: {},
  PressedTree: {},
  PressedDocument: {},
  PressedDragHandle: { value: Schema.String },
  ReleasedMouse: {},
  StartedNodeDrag: { value: Schema.String },
  DraggedOverNode: { value: Schema.String, position: Schema.Literals(["before", "after", "inside"]) },
  LeftNode: { value: Schema.String },
  DroppedOnNode: { value: Schema.String },
  EndedNodeDrag: {}
})
export type TreeControllerMessage = typeof TreeControllerMessage.Type

export const TreeControllerEvents = UiSchema.TaggedEnum({
  RequestedState: { state: TreeState },
  ExpandedNode: { value: Schema.String },
  CollapsedNode: { value: Schema.String },
  RequestedLoadChildren: { value: Schema.String },
  RequestedDragDrop: { draggedNode: Schema.String, targetNode: Schema.String, position: Schema.Literals(["before", "after", "inside"]) }
})
export type TreeControllerEvents = typeof TreeControllerEvents.Type

const hasChildrenOf = (node: TreeNodeShape | null): boolean =>
  node !== null && ((Array.isArray(node.children) && node.children.length > 0) || !!node.hasChildren)

const flatValuesOf = (data: ReadonlyArray<TreeNodeShape>): Array<string> =>
  data.reduce<Array<string>>((acc, node) => {
    acc.push(node.value)
    if (node.children) acc.push(...flatValuesOf(node.children))
    return acc
  }, [])

/** The values of a node and of the nodes above it. */
const ancestorsOf = (value: string, data: ReadonlyArray<TreeNodeShape>): ReadonlyArray<string> => {
  for (const node of data) {
    if (node.value === value) return [value]
    if (Array.isArray(node.children)) {
      const below = ancestorsOf(value, node.children)
      if (below.length > 0) return [node.value, ...below]
    }
  }
  return []
}

const focusNode = (value: string) => HtmlCommand.Focus.make({ ref: TreeNodeRef.at(value) }).pipe(Command.asNoop)

/** Mantine's `getDragDropPosition`, from the pointer's place in the label's box. */
export const dropPositionOf = (
  y: number,
  height: number,
  hasChildren: boolean,
  isExpanded: boolean
): TreeDropPosition => {
  if (hasChildren) {
    if (isExpanded) return y < height * 0.5 ? "before" : "inside"
    if (y < height * 0.25) return "before"
    if (y > height * 0.75) return "after"
    return "inside"
  }
  return y < height * 0.5 ? "before" : "after"
}

/**
 * The interaction of a `Tree` (or of `FlatTreeNode` rows): keyboard focus,
 * clicks, the click outside and drag and drop. It asks for every change of
 * the caller's `TreeState` with `RequestedState`. Its parts: `root`,
 * `flatRoot`, `node(builder, value, tabIndex)`, `label(builder, value,
 * allowDrop?)` and `dragHandle(builder, value)`.
 */
export const TreeController = Html.component({
  name: "TreeController",
  props: TreeControllerProps,
  model: TreeControllerModel,
  message: TreeControllerMessage,
  events: TreeControllerEvents,
  restore: false
}).make({
  init: () => ({ focusRing: [], pressedInside: false, dragged: null, dragOver: null, dragHandle: null }),
  update: ($, message) => {
    const props = $.props
    const data = props.data
    const state = props.state
    const requested = (next: TreeState) => TreeControllerEvents.RequestedState({ state: next })
    // Mantine's expand/toggleExpanded with its callbacks and async load.
    const expanding = (step: any, value: string, next: TreeState) => {
      let out = step
      let nextState = next
      const opened = next.expandedState[value] === true
      if (opened && state.expandedState[value] !== true) out = out.emit(TreeControllerEvents.ExpandedNode({ value }))
      if (!opened && state.expandedState[value] !== false) out = out.emit(TreeControllerEvents.CollapsedNode({ value }))
      const node = findTreeNode(value, data)
      const load = opened && props.loadChildren === true && node !== null && !!node.hasChildren &&
        !Array.isArray(node.children) && !state.loadingNodes.includes(value)
      if (load) nextState = startNodeLoading(nextState, value)
      out = out.emit(requested(nextState))
      return load ? out.emit(TreeControllerEvents.RequestedLoadChildren({ value })) : out
    }
    return TreeControllerMessage.match(message, {
      ClickedNode: ({ value, shift }) => {
        const node = findTreeNode(value, data)
        const focus = $.run(focusNode(value))
        if (props.flat !== true && props.allowRangeSelection !== false && shift && state.anchorNode) {
          return focus.emit(requested(setSelectedState(state, valuesRange(state.anchorNode, value, flatValuesOf(data)))))
        }
        const toggles = props.expandOnClick !== false && (props.flat !== true || hasChildrenOf(node))
        let next = toggles ? toggleExpanded(state, value) : state
        if (props.selectOnClick === true) next = select(next, value)
        if (toggles) return expanding(focus, value, next)
        return next === state ? focus : focus.emit(requested(next))
      },
      PressedNodeKey: ({ value, key, shift }) => {
        const rtl = props.dir === "rtl"
        const expandKey = rtl ? "ArrowLeft" : "ArrowRight"
        const collapseKey = rtl ? "ArrowRight" : "ArrowLeft"
        const node = findTreeNode(value, data)
        const hasChildren = hasChildrenOf(node)
        const isExpanded = state.expandedState[value] || false
        const visible = flattenTreeData(data, state.expandedState)
        const index = visible.findIndex((row) => row.node.value === value)
        const moveTo = (target: string | undefined, step: any = $) =>
          target === undefined
            ? step
            : step.evolve({ focusRing: (ring: ReadonlyArray<string>) => ring.includes(target) ? ring : [...ring, target] })
              .run(focusNode(target))
        if (key === expandKey) {
          if (isExpanded) {
            const next = visible[index + 1]
            const child = next !== undefined && next.parent === value ? next.node.value : undefined
            return props.flat === true && !hasChildren ? $.model : moveTo(child)
          }
          if (props.flat === true && !hasChildren) return $.model
          return expanding($, value, expand(state, value))
        }
        if (key === collapseKey) {
          if (isExpanded && hasChildren) return expanding($, value, collapse(state, value))
          const parent = visible[index]?.parent ?? null
          return parent === null ? $.model : moveTo(parent)
        }
        if (key === "ArrowDown" || key === "ArrowUp") {
          const target = visible[key === "ArrowDown" ? index + 1 : index - 1]?.node.value
          const moved = moveTo(target)
          if (shift && props.flat !== true && target !== undefined) {
            return moved.emit(requested(setSelectedState(state, valuesRange(state.anchorNode, target, flatValuesOf(data)))))
          }
          return moved
        }
        if (key === "Space") {
          let next = state
          if (props.expandOnSpace !== false) next = toggleExpanded(next, value)
          if (props.checkOnSpace === true) {
            next = isNodeChecked(next, data, value) ? uncheckNode(next, data, value) : checkNode(next, data, value)
          }
          if (props.expandOnSpace !== false) return expanding($, value, next)
          return next === state ? $.model : $.emit(requested(next))
        }
        return $.model
      },
      // Mantine's onBlur on each node, as React's focusout bubbles through
      // the node and its ancestors: a node keeps its ring only while focus
      // is inside its element. The ring is only ever on the focused node's
      // element and those around it, so that leaves the rings around the
      // newly focused node (for flat rows, only its own).
      FocusedNode: ({ value }) => {
        const around = props.flat === true ? [value] : ancestorsOf(value, data)
        const ring = $.model.focusRing.filter((item) => around.includes(item))
        return ring.length === $.model.focusRing.length ? $.model : $.evolve({ focusRing: ring })
      },
      BlurredTree: () => $.model.focusRing.length === 0 ? $.model : $.evolve({ focusRing: [] }),
      PressedTree: () => $.evolve({ pressedInside: true }),
      PressedDocument: () => {
        if ($.model.pressedInside) return $.evolve({ pressedInside: false })
        return props.clearSelectionOnOutsideClick === true
          ? $.emit(requested(clearSelected(state)))
          : $.model
      },
      PressedDragHandle: ({ value }) => $.evolve({ dragHandle: value, pressedInside: true }),
      ReleasedMouse: () => $.model.dragHandle === null ? $.model : $.evolve({ dragHandle: null }),
      StartedNodeDrag: ({ value }) => $.evolve({ dragged: value }),
      DraggedOverNode: ({ value, position }) => {
        const dragged = $.model.dragged
        if (dragged === null || dragged === value || isDescendant(data, dragged, value)) return $.model
        return $.evolve({ dragOver: { value, position } })
      },
      LeftNode: ({ value }) => $.model.dragOver?.value === value ? $.evolve({ dragOver: null }) : $.model,
      DroppedOnNode: ({ value }) => {
        const dragged = $.model.dragged
        const over = $.model.dragOver
        const cleared = $.evolve({ dragged: null, dragOver: null })
        if (dragged === null || over === null || over.value !== value || dragged === value) return cleared
        return cleared.emit(TreeControllerEvents.RequestedDragDrop({ draggedNode: dragged, targetNode: value, position: over.position }))
      },
      EndedNodeDrag: () =>
        $.evolve({ dragged: null, dragOver: null, dragHandle: props.withDragHandle === true ? null : $.model.dragHandle })
    })
  },
  subscriptions: ({ props, model }) => [
    props.clearSelectionOnOutsideClick === true &&
    HtmlSubscription.onDocument("mousedown", () => TreeControllerMessage.PressedDocument()),
    props.withDragHandle === true && model.dragHandle !== null &&
    HtmlSubscription.onDocument("mouseup", () => TreeControllerMessage.ReleasedMouse())
  ],
  parts: (p, model) => {
    const props = p.props
    const state = props.state
    const press = (b: any) =>
      b.on("mousedown", () => TreeControllerMessage.PressedTree())
        .on("focusout", ({ within }: Html.FocusOutPayload) => within ? undefined : TreeControllerMessage.BlurredTree())
    const nodeOf = (b: any, value: string, tabIndex: number) =>
      b.ref(TreeNodeRef.at(value) as never)
        .attrs({
          tabindex: String(tabIndex),
          "data-focus-ring": model.focusRing.includes(value) ? "true" : undefined,
          "data-dragging": model.dragged === value ? "true" : undefined
        })
        .on("keydown", (payload: Html.KeyPayload) => {
          const key = payload.code === "Space" || payload.key === " " ? "Space" : payload.code || payload.key
          return ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Space"].includes(key) &&
              (key !== "Space" || props.expandOnSpace !== false || props.checkOnSpace === true)
            ? TreeControllerMessage.PressedNodeKey({ value, key, shift: payload.shift })
            : undefined
        }, { preventDefault: true })
        .on("focusin", () => TreeControllerMessage.FocusedNode({ value }))
    return {
      state,
      focusRing: model.focusRing,
      dragged: model.dragged,
      dragOver: model.dragOver,
      root: p.part("ul", (b) => press(b)),
      flatRoot: p.part("div", (b) => press(b)),
      node: p.part("li", (b, value: string, tabIndex: number) => nodeOf(b, value, tabIndex)),
      flatNode: p.part("div", (b, value: string, tabIndex: number) => nodeOf(b, value, tabIndex)),
      label: p.part((b, value: string, allowDrop?: ((payload: TreeDragDropPayload) => boolean) | undefined) => {
        let out: any = b.on("click", (payload: any) =>
          TreeControllerMessage.ClickedNode({ value, shift: payload?.shift === true }))
        if (props.dragDrop !== true) return out
        const node = findTreeNode(value, props.data)
        const hasChildren = hasChildrenOf(node)
        const isExpanded = state.expandedState[value] || false
        const active = props.withDragHandle !== true || model.dragHandle === value
        out = out.attrs({
          "data-dragging": model.dragged === value ? "true" : undefined,
          "data-drag-over": model.dragOver?.value === value ? model.dragOver.position : undefined
        })
        out = active
          ? out.draggable({ "text/plain": value }, { effectAllowed: "move" })
            .on("dragstart", () => TreeControllerMessage.StartedNodeDrag({ value }))
          : out.attr("draggable", "false")
        return out
          .dropTarget({ accepts: ["text/plain"], dropEffect: "move" })
          .on("dragover", ({ y, height }: Html.DragOverPayload) => {
            const dragged = model.dragged
            if (dragged === null || dragged === value) return undefined
            const position = dropPositionOf(y, height, hasChildren, isExpanded)
            if (allowDrop && !allowDrop({ draggedNode: dragged, targetNode: value, position })) {
              return TreeControllerMessage.LeftNode({ value })
            }
            return TreeControllerMessage.DraggedOverNode({ value, position })
          })
          .on("dragleave", () => TreeControllerMessage.LeftNode({ value }))
          .on("drop", () => TreeControllerMessage.DroppedOnNode({ value }))
          .on("dragend", () => TreeControllerMessage.EndedNodeDrag())
      }),
      dragHandle: p.part((b, value: string) => b.on("mousedown", () => TreeControllerMessage.PressedDragHandle({ value })))
    }
  }
})

type AnyPart<Args extends ReadonlyArray<any>> = <B extends View.PartTarget<any>>(builder: B, ...args: Args) => ReturnType<B["attr"]>

/** The parts a `TreeController` hands its closure. */
export interface TreeControllerParts {
  readonly state: TreeState
  readonly focusRing: ReadonlyArray<string>
  readonly dragged: string | null
  readonly dragOver: { readonly value: string; readonly position: TreeDropPosition } | null
  readonly root: AnyPart<[]>
  readonly flatRoot: AnyPart<[]>
  readonly node: AnyPart<[value: string, tabIndex: number]>
  readonly flatNode: AnyPart<[value: string, tabIndex: number]>
  readonly label: AnyPart<[value: string, allowDrop?: ((payload: TreeDragDropPayload) => boolean) | undefined]>
  readonly dragHandle: AnyPart<[value: string]>
}

// ---------------------------------------------------------------------------
// Tree
// ---------------------------------------------------------------------------

export type TreeSelector = "root" | "subtree" | "node" | "label"

/** What `renderNode` gets: Mantine's `RenderTreeNodePayload`, with parts for `elementProps` and `dragHandleProps`. */
export interface RenderTreeNodePayload<Msg> {
  readonly node: TreeNodeData<Msg>
  readonly level: number
  readonly selected: boolean
  readonly isRoot: boolean
  /** The caller's `TreeState`. */
  readonly tree: TreeState
  readonly expanded: boolean
  readonly hasChildren: boolean
  readonly isLoading: boolean
  readonly loadError: string | null
  /** Mantine's `elementProps`: the label's classes, `data-*` and handlers on the caller's element. */
  readonly label: <B extends View.PartTarget<any>>(builder: B) => ReturnType<B["attr"]>
  /** Mantine's `dragHandleProps` (with `withDragHandle`). */
  readonly dragHandle: (<B extends View.PartTarget<any>>(builder: B) => ReturnType<B["attr"]>) | undefined
}

export type RenderTreeNode<Msg> = (payload: RenderTreeNodePayload<Msg>) => View.Input<Msg, any>

export interface TreeOptions<Msg> extends BoxProps, StylesApiProps<TreeSelector>, ThemeProps {
  readonly key?: string | undefined
  readonly data: ReadonlyArray<TreeNodeData<Msg>>
  /** The caller's tree state (Mantine's `tree` controller). */
  readonly tree: TreeState
  readonly onTreeChange?: ((tree: TreeState) => NoInfer<Msg> | undefined) | undefined
  /** `useTree`'s `onNodeExpand`. */
  readonly onNodeExpand?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  /** `useTree`'s `onNodeCollapse`. */
  readonly onNodeCollapse?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  /** `useTree`'s `onLoadChildren`: a node with `hasChildren` and no `children` expanded. */
  readonly onLoadChildren?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  /** `true` by default. */
  readonly expandOnClick?: boolean | undefined
  readonly selectOnClick?: boolean | undefined
  readonly clearSelectionOnOutsideClick?: boolean | undefined
  /** `true` by default. */
  readonly allowRangeSelection?: boolean | undefined
  /** `true` by default. */
  readonly expandOnSpace?: boolean | undefined
  readonly checkOnSpace?: boolean | undefined
  /** Collapsed subtrees stay in the page, hidden. */
  readonly keepMounted?: boolean | undefined
  readonly levelOffset?: MantineSpacing | undefined
  readonly withLines?: boolean | undefined
  readonly renderNode?: RenderTreeNode<Msg> | undefined
  readonly onDragDrop?: ((payload: TreeDragDropPayload) => NoInfer<Msg> | undefined) | undefined
  readonly allowDrop?: ((payload: TreeDragDropPayload) => boolean) | undefined
  readonly withDragHandle?: boolean | undefined
  readonly dir?: "ltr" | "rtl" | undefined
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
}

export const treeVars = (_: MantineTheme, { levelOffset }: { readonly levelOffset?: MantineSpacing | undefined }) => ({
  root: { "--level-offset": getSpacing(levelOffset) }
})

const treeDefaults: Partial<TreeOptions<unknown>> = { expandOnClick: true, allowRangeSelection: true, expandOnSpace: true }

const controllerProps = (props: TreeOptions<any>, flat: boolean): TreeControllerProps => ({
  state: props.tree,
  data: treeShape(props.data),
  expandOnClick: props.expandOnClick !== false,
  selectOnClick: props.selectOnClick === true,
  allowRangeSelection: props.allowRangeSelection !== false,
  expandOnSpace: props.expandOnSpace !== false,
  checkOnSpace: props.checkOnSpace === true,
  clearSelectionOnOutsideClick: props.clearSelectionOnOutsideClick === true,
  loadChildren: props.onLoadChildren !== undefined,
  dragDrop: props.onDragDrop !== undefined,
  withDragHandle: props.withDragHandle === true,
  flat,
  ...(props.dir === undefined ? {} : { dir: props.dir })
})

const controllerEmits = <Msg>(props: TreeOptions<Msg>) => ({
  RequestedState: ({ state }: { readonly state: TreeState }) => props.onTreeChange?.(state),
  ExpandedNode: ({ value }: { readonly value: string }) => props.onNodeExpand?.(value),
  CollapsedNode: ({ value }: { readonly value: string }) => props.onNodeCollapse?.(value),
  RequestedLoadChildren: ({ value }: { readonly value: string }) => props.onLoadChildren?.(value),
  RequestedDragDrop: (payload: TreeDragDropPayload) =>
    props.onDragDrop?.({ draggedNode: payload.draggedNode, targetNode: payload.targetNode, position: payload.position })
})

/** Mantine's `Tree`: the nodes of `data`, drawn from the caller's `TreeState`. Returns the root `ul`. */
export const Tree = <Msg>(h: Html.H<Msg>, options: TreeOptions<Msg>): View.Node<Msg> => {
  const props = useProps("Tree", treeDefaults as Partial<TreeOptions<Msg>>, options)
  const { theme } = props
  const getStyles = createStyles<TreeSelector, typeof props>({
    name: "Tree",
    classes: TreeClasses,
    props,
    varsResolver: treeVars
  })
  const state = props.tree
  return (TreeController as any)(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: controllerProps(props, false),
    onEmit: controllerEmits(props),
    view: (treeController: unknown) => {
      const parts = treeController as any
      const drawNode = (node: TreeNodeData<Msg>, level: number, rootIndex: number | undefined): any => {
        const hasLoaded = Array.isArray(node.children) && node.children.length > 0
        const hasChildren = hasLoaded || (!!node.hasChildren && !hasLoaded)
        const isLoading = isNodeLoading(state, node.value)
        const loadError = getNodeLoadError(state, node.value)
        const isExpanded = state.expandedState[node.value] || false
        const selected = state.selectedState.includes(node.value)
        const nested = (node.children ?? []).map((child) => drawNode(child, level + 1, undefined))
        const labelPart = <B extends View.PartTarget<any>>(builder: B) =>
          parts.label(
            applyBox(builder as any, getStyles("label"), {
              attrs: { "data-selected": selected ? "true" : undefined, "data-value": node.value }
            }),
            node.value,
            props.allowDrop
          )
        const dragHandle = props.onDragDrop !== undefined && props.withDragHandle === true
          ? <B extends View.PartTarget<any>>(builder: B) => parts.dragHandle(builder, node.value)
          : undefined
        const subtree = (children: ReadonlyArray<any>, hidden: boolean) => {
          const ul = applyBox(h.ul, getStyles("subtree"), {
            theme,
            attrs: { role: "group", "data-level": String(level) }
          })
          return (hidden ? ul.style({ display: "none" }) : ul).children(children)
        }
        const loading = isExpanded && isLoading && nested.length === 0
          ? applyBox(h.ul, getStyles("subtree"), { attrs: { role: "group", "data-level": String(level) } }).children(
            applyBox(h.li, getStyles("node", { style: { "--label-offset": `calc(var(--level-offset) * ${level})` } })).children(
              applyBox(h.div, getStyles("label")).children(Loader(h, { size: 16, style: { marginInlineStart: "4px" }, theme }))
            )
          )
          : null
        const li = applyBox(h.li, getStyles("node", { style: { "--label-offset": `calc(var(--level-offset) * ${level - 1})` } }), {
          attrs: {
            role: "treeitem",
            "aria-selected": String(selected),
            "aria-expanded": hasChildren ? String(isExpanded) : undefined,
            "data-value": node.value,
            "data-selected": selected ? "true" : undefined,
            "data-level": String(level)
          }
        }).key(node.value)
        return parts.node(li, node.value, rootIndex === 0 ? 0 : -1).children(
          props.renderNode
            ? props.renderNode({
              node,
              level,
              selected,
              isRoot: level === 1,
              tree: state,
              expanded: isExpanded,
              hasChildren,
              isLoading,
              loadError,
              label: labelPart,
              dragHandle
            })
            : labelPart(h.div).children(node.label),
          loading,
          props.keepMounted === true && nested.length > 0
            ? subtree(nested, !isExpanded)
            : isExpanded && nested.length > 0 && subtree(nested, false)
        )
      }
      return parts.root(
        applyBox(h.ul, getStyles("root"), {
          box: props,
          theme,
          mod: props.mod,
          attrs: {
            ...props.attrs,
            role: "tree",
            "aria-multiselectable": String(state.multiple),
            "data-tree-root": "true",
            "data-with-lines": props.withLines ? "true" : undefined
          }
        })
      ).children(props.data.map((node, index) => drawNode(node, 1, index)))
    }
  })
}

// ---------------------------------------------------------------------------
// Flat nodes
// ---------------------------------------------------------------------------

/**
 * Mantine's flat tree root: a `TreeController` around the caller's rows
 * (`FlatTreeNode`s from `flattenTreeData`), for a virtualized tree. Returns
 * the controller; `view` gets its parts and returns the root, which it
 * marks with `treeController.flatRoot(h.div.attrs({ role: "tree", "data-tree-root": "true" }))`.
 */
export const FlatTree = <Msg>(h: Html.H<Msg>, options: Omit<TreeOptions<Msg>, "renderNode" | "keepMounted" | "levelOffset"> & {
  readonly view: (treeController: TreeControllerParts) => View.Input<Msg, any>
}): View.Node<Msg> => {
  const props = useProps("Tree", treeDefaults as Partial<TreeOptions<Msg>>, options)
  return (TreeController as any)(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: controllerProps(props, true),
    onEmit: controllerEmits(props),
    view: (treeController: unknown) => (options.view(treeController as unknown as TreeControllerParts) as any)
  })
}

export interface FlatTreeNodeOptions<Msg> extends FlatTreeNodeData<TreeNodeData<Msg>> {
  readonly tree: TreeState
  readonly renderNode?: RenderTreeNode<Msg> | undefined
  readonly style?: Html.Style | undefined
  /** `-1` by default; give the first row `0`. */
  readonly tabIndex?: number | undefined
}

/** Mantine's `FlatTreeNode`: one row of a flat tree, with the parts of its `FlatTree`. */
export const FlatTreeNode = <Msg>(h: Html.H<Msg>, treeController: TreeControllerParts, options: FlatTreeNodeOptions<Msg>) => {
  const parts = treeController as any
  const { node, level, hasChildren, expanded, tree, linesPath } = options
  const selected = tree.selectedState.includes(node.value)
  const labelPart = <B extends View.PartTarget<any>>(builder: B) =>
    parts.label(
      (builder as any).class(TreeClasses.label).attrs({ "data-selected": selected ? "true" : undefined, "data-value": node.value }),
      node.value
    )
  const row = h.div.class(TreeClasses.node).style({
    "--label-offset": `calc(var(--level-offset, var(--mantine-spacing-lg)) * ${level - 1})`,
    ...options.style
  } as Html.Style).attrs({
    role: "treeitem",
    "aria-selected": selected ? "true" : "false",
    "aria-expanded": hasChildren ? (expanded ? "true" : "false") : undefined,
    "data-value": node.value,
    "data-selected": selected ? "true" : undefined,
    "data-level": String(level)
  }).key(node.value)
  return parts.flatNode(row, node.value, options.tabIndex ?? -1).children(
    linesPath.map((line, index) =>
      line === "none"
        ? null
        : h.span
          .attr("aria-hidden", "true")
          .class(line === "closing" ? `${TreeClasses.flatLine} ${TreeClasses.flatLineClosing}` : TreeClasses.flatLine)
          .style({ "--flat-line-column": String(index + 2) } as Html.Style)
    ),
    options.renderNode
      ? options.renderNode({
        node,
        level,
        selected,
        isRoot: level === 1,
        tree,
        expanded,
        hasChildren,
        isLoading: isNodeLoading(tree, node.value),
        loadError: getNodeLoadError(tree, node.value),
        label: labelPart,
        dragHandle: undefined
      })
      : labelPart(h.div).children(node.label)
  )
}
