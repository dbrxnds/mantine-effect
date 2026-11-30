---
title: Tree
description: Display a Tree structure
group: Navigation
props: Tree
styles: Tree
upstream: core/tree
source: components/Tree.ts
---

## Usage

The `Tree` component is used to display hierarchical data. The `Tree` component
has minimal styling by default; you can customize styles with [Styles API](/styles/styles-api).

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
Mantine's `Tree` keeps its own state when you don't pass `tree`. In the port the
tree's state is always yours: keep a `TreeState` (made by `createTreeState`, Mantine's
`useTree`) in your Model, pass it as `tree`, and store the new state that
`onTreeChange` hands you. The focus ring and a drag in progress live inside the
component.
:::

## Data prop

Data passed to the `data` option should follow these rules:

- Data must be an array
- Each item in the array represents a node in the tree
- Each node must be an object with `value` and `label` keys
- Each node can have a `children` key with an array of child nodes
- The `value` of each node must be unique

Valid data example:

```ts
// ✅ Valid data, all values are unique
const data = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "src/components", label: "components" },
      { value: "src/hooks", label: "hooks" }
    ]
  },
  { value: "package.json", label: "package.json" }
]
```

Invalid data example:

```ts
// ❌ Invalid data, values are not unique (components is used twice)
const data = [
  {
    value: "src",
    label: "src",
    children: [{ value: "components", label: "components" }]
  },
  { value: "components", label: "components" }
]
```

:::Note{tone="port" title="Effect UI"}
Mantine also asks for a stable (memoized) reference. The port has no such rule:
a view function runs on every render anyway, and `data` may be built in it, as the
search demos below do with `filterTreeData`.
:::

## Data type

You can import the `TreeNodeData` type to define the data type for your tree:

```ts
import type { TreeNodeData } from "mantine-effect"

const data: ReadonlyArray<TreeNodeData> = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "src/components", label: "components" },
      { value: "src/hooks", label: "hooks" }
    ]
  },
  { value: "package.json", label: "package.json" }
]
```

`label` is any view input (`TreeNodeData<Msg>`), so a node can carry markup. When
the data lives in your Model, as with drag and drop or children loaded on demand,
describe its nodes with a Schema of your own; the demos below do.

## renderNode

Use the `renderNode` option to customize node rendering.
The `renderNode` function receives an object with the following properties as a single argument:

```ts
export interface RenderTreeNodePayload<Msg> {
  /** Node level in the tree */
  readonly level: number

  /** `true` if the node is expanded, applicable only for nodes with `children` */
  readonly expanded: boolean

  /** `true` if the node has non-empty `children` array or `hasChildren` is set to `true` */
  readonly hasChildren: boolean

  /** `true` if the node is selected */
  readonly selected: boolean

  /** `true` if the node is at the first level */
  readonly isRoot: boolean

  /** `true` if the node's children are currently being loaded */
  readonly isLoading: boolean

  /** Error from the last failed load attempt, or `null` */
  readonly loadError: string | null

  /** Node data from the `data` option of `Tree` */
  readonly node: TreeNodeData<Msg>

  /** The tree's state, the `tree` option of `Tree` */
  readonly tree: TreeState

  /** Puts the label's classes, data attributes and handlers on your element */
  readonly label: (builder) => builder

  /** Makes your element the drag handle when `withDragHandle` is set on `Tree`,
   * `undefined` otherwise */
  readonly dragHandle: ((builder) => builder) | undefined
}
```

:::Note{tone="port" title="Effect UI"}
Mantine's `elementProps` and `dragHandleProps` are props you spread on an element.
In the port they are parts: `label(Group(h, { gap: 6 }))` puts the label's classes,
`data-selected`, `data-value` and its click and drag handlers on the element you
give it, and `dragHandle(h.button)` does the same for the handle. `tree` is your
`TreeState`; read it with the pure functions named like `useTree`'s methods
(`isNodeChecked(tree, data, value)`, …).
:::

::Demo{id="render-node"}

## useTree hook

Mantine's `useTree` hook controls the selected and expanded state of the tree.
In the port it is a value, `TreeState`, made by `createTreeState`, kept in your
Model and changed with pure functions.

`createTreeState(options, data)` accepts an object with the following properties
and, optionally, the data to initialize the state for (as Mantine's `Tree` does
with `initialize` when it mounts):

```ts
export interface CreateTreeStateOptions {
  /** Initial expanded state of all nodes */
  readonly initialExpandedState?: Record<string, boolean>

  /** Initial selected state of nodes */
  readonly initialSelectedState?: ReadonlyArray<string>

  /** Initial checked state of nodes */
  readonly initialCheckedState?: ReadonlyArray<string>

  /** Determines whether multiple node can be selected at a time */
  readonly multiple?: boolean

  /** When `true`, checking a parent does not affect children and vice versa.
   * Each node's checked state is fully independent. @default false
   */
  readonly checkStrictly?: boolean
}
```

The state is a Schema, so it goes in your Model as it is:

```ts
export const TreeState = Schema.Struct({
  /** A record of `node.value` and boolean values that represent nodes expanded state */
  expandedState: Schema.Record(Schema.String, Schema.Boolean),
  /** An array of selected nodes values */
  selectedState: Schema.Array(Schema.String),
  /** An array of checked nodes values */
  checkedState: Schema.Array(Schema.String),
  /** A value of the node that was last clicked
   * Anchor node is used to determine range of selected nodes for multiple selection
   */
  anchorNode: Schema.NullOr(Schema.String),
  /** Determines whether multiple node can be selected at a time */
  multiple: Schema.Boolean,
  /** When `true`, each node's checked state is independent (no parent-child cascading) */
  checkStrictly: Schema.Boolean,
  /** Nodes whose children are currently being loaded */
  loadingNodes: Schema.Array(Schema.String),
  /** The error of the last failed load attempt, by node */
  loadErrors: Schema.Record(Schema.String, Schema.String)
})
```

`useTree`'s methods are functions of the state that return a new state (or a value):

| `useTree` | Port |
| --- | --- |
| `initialize(data)` | `initializeTree(state, data)` |
| `toggleExpanded(value)` | `toggleExpanded(state, value)` |
| `collapse(value)` / `expand(value)` | `collapse(state, value)` / `expand(state, value)` |
| `expandAllNodes()` / `collapseAllNodes()` | `expandAllNodes(state)` / `collapseAllNodes(state)` |
| `setExpandedState(expandedState)` | `setExpandedState(state, expandedState)` |
| `toggleSelected(value)` | `toggleSelected(state, value)` |
| `select(value)` / `deselect(value)` | `select(state, value)` / `deselect(state, value)` |
| `clearSelected()` | `clearSelected(state)` |
| `setSelectedState(selectedState)` | `setSelectedState(state, selectedState)` |
| `checkNode(value)` / `uncheckNode(value)` | `checkNode(state, data, value)` / `uncheckNode(state, data, value)` |
| `checkAllNodes()` / `uncheckAllNodes()` | `checkAllNodes(state, data)` / `uncheckAllNodes(state)` |
| `setCheckedState(checkedState)` | `setCheckedState(state, checkedState)` |
| `getCheckedNodes()` | `getCheckedNodes(state, data)` |
| `isNodeChecked(value)` | `isNodeChecked(state, data, value)` |
| `isNodeIndeterminate(value)` | `isNodeIndeterminate(state, data, value)` |
| `isNodeLoading(value)` | `isNodeLoading(state, value)` |
| `getNodeLoadError(value)` | `getNodeLoadError(state, value)` |
| `loadNode(value)` | `startNodeLoading(state, value)`, then `finishNodeLoading(state, value, error?)` |
| `invalidateNode(value)` | `invalidateNode(state, value)` |

`useTree`'s callbacks are options of `Tree`: `onTreeChange` (for
`onExpandedStateChange`, `onSelectedStateChange` and `onCheckedStateChange`),
`onNodeExpand`, `onNodeCollapse` and `onLoadChildren`. Each returns a message.

Pass the state to the `tree` option of the `Tree` component, and change it in
`update` to control the tree:

::Demo{id="controller"}

## Checked state

`Tree` can be used to display checked state with checkboxes.
To implement checked state, you need to render `CheckboxIndicator` (Mantine's
`Checkbox.Indicator`) in the `renderNode` function:

::Demo{id="checked"}

To check/uncheck nodes, use `checkAllNodes` and `uncheckAllNodes` functions:

::Demo{id="check-all-nodes"}

## Check strictly

By default, checking a parent node also checks all of its children (and unchecking works
the same way). Set `checkStrictly: true` in `createTreeState` to make each node's checked state
fully independent – checking a parent does not affect children and vice versa.
In this mode, `isNodeIndeterminate` always returns `false`.

::Demo{id="check-strictly"}

## Initial expanded state

Expanded state is an object of `node.value` and boolean values that represent nodes expanded state.
To change initial expanded state, pass `initialExpandedState` to `createTreeState`.
To generate expanded state from data with expanded nodes, you can use `getTreeExpandedState` function:
it accepts data and an array of expanded nodes values and returns expanded state object.

If `"*"` is passed as the second argument to `getTreeExpandedState`, all nodes will be expanded:

```ts
import { getTreeExpandedState } from "mantine-effect"

// Expand two given nodes
getTreeExpandedState(data, ["src", "src/components"])

// Expand all nodes
getTreeExpandedState(data, "*")
```

::Demo{id="expanded-state"}

## Async loading

`Tree` supports lazy loading of children. Set `hasChildren: true` on a node without providing `children` –
when the node is expanded for the first time, `Tree` sends the message of its `onLoadChildren` option.
Load the children with a Command, then use the `mergeAsyncChildren` utility to splice them into your data:

```ts
// update
Msg.match(message, {
  // The new state already marks the node as loading
  ChangedTree: ({ tree }) => $.evolve({ tree }),
  RequestedLoadChildren: ({ value }) => $.run(FetchChildren.make({ parentValue: value })),
  CompletedFetchChildren: ({ value, children }) =>
    $.evolve({
      data: (data) => mergeAsyncChildren(data, value, children),
      tree: (tree) => finishNodeLoading(tree, value)
    })
})

// view
Tree(h, {
  data: model.data,
  tree: model.tree,
  onTreeChange: (tree) => Msg.ChangedTree({ tree }),
  onLoadChildren: (value) => Msg.RequestedLoadChildren({ value })
})
```

The `renderNode` payload includes `isLoading` and `loadError` fields that you can use
to display a loading indicator or an error message. A failed load is
`finishNodeLoading(tree, value, error)`. Use `invalidateNode(tree, value)` to clear
the error for a node and allow re-fetching on next expand.

:::Note{tone="port" title="Effect UI"}
Mantine's `onLoadChildren` is an async callback that `useTree` awaits. In the port
it is a request: expanding the node marks it loading in the state `onTreeChange`
hands you and sends `onLoadChildren`'s message, and your Command does the fetch.
`loadError` is a string, the one you pass to `finishNodeLoading`.
:::

::Demo{id="async-loading"}

## Search and filter

`Tree` does not include built-in search controls – search input and filtering logic are always external.
Use the `filterTreeData` utility to filter tree data based on a search query. The function
accepts tree data, a query string, and an optional custom filter function:

```ts
import { filterTreeData } from "mantine-effect"

// Filter with default case-insensitive label matching
const filtered = filterTreeData(data, "button")

// Filter with a custom function
const filtered = filterTreeData(data, "btn", (query, node) => node.value.includes(query))
```

The default filter (`defaultTreeNodeFilter`) compares the query against `node.label` (when it is a string) or `node.value` as a fallback.
Matching nodes and their ancestors are preserved in the result. You can provide a custom filter
function for more advanced matching (for example, fuzzy search with fuse.js).

### Highlight matching nodes

In this example, all nodes remain visible and matching text is highlighted using the `Highlight` component
inside `renderNode`. Ancestor nodes of matching nodes are auto-expanded.

::Demo{id="search-highlight"}

### Filter non-matching nodes

In this example, non-matching branches are removed from the tree using `filterTreeData`.
The filtered tree is auto-expanded with `getTreeExpandedState(filteredData, "*")`.

::Demo{id="search-filter"}

### Fuzzy search with fuse.js

You can pass a custom filter function to `filterTreeData` for fuzzy matching. This example
uses [fuse.js](https://www.fusejs.io/):

:::Note{tone="port" title="Effect UI"}
The docs site doesn't depend on fuse.js, so this demo passes a small fuzzy matcher of
its own (the query's characters appear in the label in order). A fuse.js filter plugs
into `filterTreeData` the same way: `(query, node) => fuse.search(query).some((result) => result.item.value === node.value)`.
:::

::Demo{id="search-fuzzy"}

## Drag and drop

`Tree` component supports drag-and-drop reordering of nodes. To enable it, provide the `onDragDrop` option.
It receives an object with `draggedNode` (value of the dragged node), `targetNode` (value of the node it was dropped on),
and `position` (`"before"`, `"after"`, or `"inside"`), and returns your message.

Use `moveTreeNode` utility function to update the data based on the drag-and-drop result:

```ts
// update
DroppedNode: (payload) => $.evolve({ treeData: (current) => moveTreeNode(current, payload) })

// view
Tree(h, {
  data: model.treeData,
  tree: model.tree,
  onTreeChange: (tree) => Msg.ChangedTree({ tree }),
  onDragDrop: (payload) => Msg.DroppedNode(payload)
})
```

When dragging over a node, the drop position is determined by cursor position:

- **Top zone** – drop before the target node (shown as a line above)
- **Middle zone** – drop inside the target node as a child (shown as a background highlight, only for nodes with children)
- **Bottom zone** – drop after the target node (shown as a line below)

Nodes cannot be dropped onto their own descendants.

::Demo{id="drag-drop"}

### Restricting drop targets

Use the `allowDrop` option to forbid certain drops. The callback receives the same payload as
`onDragDrop` (`draggedNode`, `targetNode`, `position`) and should return `false` to reject the drop.
When it returns `false`, the drop indicator is hidden and the browser displays the
"not-allowed" cursor, so the user gets visual feedback before releasing the mouse.

::Demo{id="drag-drop-allow"}

### Drag handle

By default, drag can be initiated from anywhere on a node. Set `withDragHandle` on `Tree` to
restrict drag initiation to an element you pass to the `dragHandle` part of the `renderNode`
payload. This is useful when a node contains interactive controls (inputs, buttons) that
would otherwise interfere with dragging.

::Demo{id="drag-drop-handle"}

## Connecting lines

Set `withLines` option to display connecting lines showing parent-child relationships.
Lines adapt to `levelOffset` spacing automatically.

::Demo{id="lines"}

## Virtualization

`Tree` does not depend on any virtualization library – you supply one yourself.
Use the `flattenTreeData` utility to convert hierarchical data into a flat list of
visible nodes based on the current expanded state, then render each node with
`FlatTreeNode` which provides Tree's styles, aria attributes, click/keyboard
handlers, and `renderNode` support.

```ts
import { FlatTree, FlatTreeNode, flattenTreeData } from "mantine-effect"

const flatList = flattenTreeData(data, model.tree.expandedState)
// flatList is FlatTreeNodeData[] – spread each entry into FlatTreeNode
```

`FlatTreeNode` accepts `renderNode` and a `style` option for virtualizer positioning.
The container element must have `data-tree-root` and `role="tree"` attributes for
keyboard navigation to work.

:::Note{tone="port" title="Effect UI"}
In Mantine every `FlatTreeNode` takes the `tree` controller and the behavioral props
(`expandOnClick`, `selectOnClick`, `expandOnSpace`, `checkOnSpace`). In the port the
interaction state (keyboard focus, clicks) belongs to a `FlatTree` around your rows:
pass it `data`, `tree`, `onTreeChange` and those options, mark your container with
`treeController.flatRoot(...)`, and give each `FlatTreeNode` the `treeController`
and your `tree` state. The demo virtualizes with `VirtualList` from `@effect/ui-kit`
in place of `@tanstack/react-virtual`, and generates its data from a seeded random
so the server and the browser build the same tree.
:::

::Demo{id="virtualized"}

## Example: files tree

:::Note{tone="port" title="Effect UI"}
Mantine's demo uses the npm, TypeScript and CSS logos from `@mantinex/dev-icons`;
this one uses Phosphor's `PackageIcon`, `FileTsIcon` and `FileCssIcon`. Its CSS module
is a `<style>` written with `InlineStyles`.
:::

::Demo{id="files"}

## Example: docs navigation editor

The example below combines drag-and-drop, search with `Highlight`, single-selection,
hover-revealed actions menu, a folder page count badge and `withLines` into a single
documentation-navigation editor. The `renderNode` callback receives every payload field
the component exposes, so most application-level UX can be assembled from these primitives.

::Demo{id="docs-editor"}
