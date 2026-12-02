// @vitest-environment happy-dom
import { Checkbox as MCheckbox, Group as MGroup, Tree as MTree, useTree } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html, HtmlCommand } from "@effect/ui/html"
import { HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, Story, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { createElement } from "react"
import {
  checkAllNodes,
  checkNode,
  collapseAllNodes,
  createTreeState,
  dropPositionOf,
  expandAllNodes,
  filterTreeData,
  flattenTreeData,
  FlatTree,
  FlatTreeNode,
  getCheckedNodes,
  getTreeExpandedState,
  isNodeChecked,
  isNodeIndeterminate,
  mergeAsyncChildren,
  moveTreeNode,
  Tree,
  TreeController,
  TreeControllerEvents,
  TreeControllerMessage,
  treeShape,
  type TreeNodeData,
  TreeState,
  uncheckNode
} from "../src/components/Tree.ts"
import { Checkbox } from "../src/components/Checkbox.ts"
import { Group } from "../src/components/Group.ts"
import { expectParity, m, renderEffect } from "./parity.ts"

const data: ReadonlyArray<TreeNodeData<never>> = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "src/components", label: "components", children: [{ value: "src/components/Tree.ts", label: "Tree.ts" }] },
      { value: "src/index.ts", label: "index.ts" }
    ]
  },
  { value: "package.json", label: "package.json" },
  { value: "lazy", label: "lazy", hasChildren: true }
]

/** Mantine's Tree with a `useTree` controller built from these options. */
const MTreeWith = ({ treeOptions, ...props }: any) => createElement(MTree, { ...props, tree: useTree(treeOptions) })

const mtree = (props: Record<string, unknown>, treeOptions: Record<string, unknown> = {}) =>
  m(MTreeWith, { data, treeOptions, ...props })

describe("Tree parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>, Record<string, unknown>]> = [
    ["collapsed", {}, {}],
    ["one level expanded", {}, { initialExpandedState: { src: true } }],
    ["all expanded, selected", {}, { initialExpandedState: { src: true, "src/components": true }, initialSelectedState: ["src/index.ts"] }],
    ["multiple", {}, { multiple: true, initialSelectedState: ["src", "package.json"] }],
    ["levelOffset and lines", { levelOffset: 30, withLines: true }, { initialExpandedState: { src: true } }],
    ["levelOffset theme size", { levelOffset: "xl" }, { initialExpandedState: { src: true } }],
    ["keepMounted, expanded", { keepMounted: true }, { initialExpandedState: { src: true, "src/components": true } }],
    ["className, style, classNames", { className: "x", style: { color: "red" }, classNames: { label: "l", node: "n" }, styles: { subtree: { margin: "1px" } } }, { initialExpandedState: { src: true } }],
    ["unstyled", { unstyled: true }, { initialExpandedState: { src: true } }]
  ]
  for (const [name, props, treeOptions] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => Tree(h, { data, tree: createTreeState(treeOptions as any), ...(props as any) }),
        mtree(props, treeOptions)
      ))
  }

  it.effect("renderNode with checkboxes", () => {
    const treeOptions = { initialExpandedState: { src: true, "src/components": true }, initialCheckedState: ["src/components/Tree.ts"] }
    const tree = createTreeState(treeOptions, data)
    const checked = (value: string) => isNodeChecked(tree, data, value)
    const indeterminate = (value: string) => isNodeIndeterminate(tree, data, value)
    return expectParity(
      (h) =>
        Tree(h, {
          data,
          tree,
          renderNode: ({ node, level, expanded, hasChildren, selected, isRoot, label }) =>
            label(Group(h, { gap: "xs" })).children(
              Checkbox(h, { id: `cb-${node.value}`, checked: checked(node.value), indeterminate: indeterminate(node.value), size: "xs" }),
              `${node.label as string} ${level} ${expanded} ${hasChildren} ${selected} ${isRoot}`
            )
        }),
      m(function Wrapped() {
        const controller = useTree(treeOptions)
        return createElement(MTree as any, {
          data,
          tree: controller,
          renderNode: ({ node, level, expanded, hasChildren, selected, isRoot, elementProps }: any) =>
            createElement(
              MGroup,
              { gap: "xs", ...elementProps },
              createElement(MCheckbox, { id: `cb-${node.value}`, checked: checked(node.value), indeterminate: indeterminate(node.value), size: "xs", onChange: () => {} }),
              `${node.label} ${level} ${expanded} ${hasChildren} ${selected} ${isRoot}`
            )
        })
      })
    )
  })

  it.effect("keepMounted: a collapsed subtree stays, hidden", () =>
    Effect.map(renderEffect((h) => Tree(h, { data, tree: createTreeState(), keepMounted: true })), (html) => {
      assert.match(html, /<ul class="m_75f3ecf mantine-Tree-subtree" role="group" data-level="1" style="display:none">/)
      assert.include(html, "components")
    }))

  it.effect("loading children", () => {
    const tree = { ...createTreeState({ initialExpandedState: { lazy: true } }), loadingNodes: ["lazy"] }
    return expectParity(
      (h) => Tree(h, { data, tree }),
      m(function Wrapped() {
        const controller = useTree({ initialExpandedState: { lazy: true } })
        return createElement(MTree as any, { data, tree: { ...controller, isNodeLoading: (v: string) => v === "lazy" } })
      })
    )
  })

  it.effect("flat nodes", () => {
    const tree = createTreeState({ initialExpandedState: { src: true, "src/components": true }, initialSelectedState: ["src/index.ts"] })
    const rows = flattenTreeData(data, tree.expandedState)
    return expectParity(
      (h) =>
        FlatTree(h, {
          data,
          tree,
          view: (treeController) =>
            treeController.flatRoot(h.div.attrs({ role: "tree", "data-tree-root": "true", "data-with-lines": "true" })).children(
              rows.map((row, index) => FlatTreeNode(h, treeController, { ...row, tree, tabIndex: index === 0 ? 0 : -1 }))
            )
        }),
      m(function Wrapped() {
        const { FlatTreeNode: MFlat } = require("@mantine/core")
        const controller = useTree({ initialExpandedState: { src: true, "src/components": true }, initialSelectedState: ["src/index.ts"] })
        return createElement(
          "div",
          { role: "tree", "data-tree-root": true, "data-with-lines": true },
          rows.map((row, index) => createElement(MFlat, { key: row.node.value, ...row, tree: controller, tabIndex: index === 0 ? 0 : -1 }))
        )
      })
    )
  })
})

describe("useTree helpers", () => {
  it("expand, check, indeterminate, strategies", () => {
    let tree = createTreeState({}, data)
    assert.deepStrictEqual(Object.keys(tree.expandedState).sort(), ["lazy", "package.json", "src", "src/components", "src/components/Tree.ts", "src/index.ts"])
    tree = expandAllNodes(tree)
    assert.isTrue(tree.expandedState["src/components"])
    tree = collapseAllNodes(tree)
    assert.isFalse(tree.expandedState.src)
    tree = checkNode(tree, data, "src/components")
    assert.deepStrictEqual(tree.checkedState, ["src/components/Tree.ts"])
    assert.isTrue(isNodeChecked(tree, data, "src/components"))
    assert.isTrue(isNodeIndeterminate(tree, data, "src"))
    tree = checkNode(tree, data, "src")
    assert.isTrue(isNodeChecked(tree, data, "src"))
    assert.deepStrictEqual(getCheckedNodes(tree, data).filter((n) => n.checked).map((n) => n.value).sort(), ["src", "src/components", "src/components/Tree.ts", "src/index.ts"])
    tree = uncheckNode(tree, data, "src/index.ts")
    assert.isFalse(isNodeChecked(tree, data, "src"))
    tree = checkAllNodes(tree, data)
    assert.deepStrictEqual([...tree.checkedState].sort(), ["lazy", "package.json", "src/components/Tree.ts", "src/index.ts"])
    const strict = checkNode(createTreeState({ checkStrictly: true }), data, "src")
    assert.deepStrictEqual(strict.checkedState, ["src"])
    assert.isFalse(isNodeIndeterminate(strict, data, "src"))
  })

  it("data helpers", () => {
    assert.deepStrictEqual(getTreeExpandedState(data, ["src"]).src, true)
    assert.isTrue(Object.values(getTreeExpandedState(data, "*")).every(Boolean))
    assert.deepStrictEqual(filterTreeData(data, "tree").map((n) => n.value), ["src"])
    const merged = mergeAsyncChildren(data, "lazy", [{ value: "lazy/a", label: "a" }])
    assert.deepStrictEqual(merged[2]!.children!.map((n) => n.value), ["lazy/a"])
    assert.isUndefined((merged[2] as any).hasChildren)
    const moved = moveTreeNode(data, { draggedNode: "package.json", targetNode: "src", position: "inside" })
    assert.deepStrictEqual(moved[0]!.children!.map((n) => n.value), ["src/components", "src/index.ts", "package.json"])
    const before = moveTreeNode(data, { draggedNode: "lazy", targetNode: "src", position: "before" })
    assert.deepStrictEqual(before.map((n) => n.value), ["lazy", "src", "package.json"])
    assert.strictEqual(moveTreeNode(data, { draggedNode: "src", targetNode: "src/index.ts", position: "after" }), data)
    const flat = flattenTreeData(data, { src: true })
    assert.deepStrictEqual(flat.map((r) => [r.node.value, r.level, r.parent, r.linesPath.join(",")]), [
      ["src", 1, null, ""],
      ["src/components", 2, "src", "continuing"],
      ["src/index.ts", 2, "src", "closing"],
      ["package.json", 1, null, ""],
      ["lazy", 1, null, ""]
    ])
  })
})

const FilesMessage = UiSchema.TaggedEnum({
  ChangedTree: { tree: TreeState },
  RequestedLoad: { value: Schema.String },
  DroppedNode: { draggedNode: Schema.String, targetNode: Schema.String, position: Schema.String }
})

const Files = Html.component({
  name: "Files",
  props: Schema.Struct({ selectOnClick: Schema.optional(Schema.Boolean), checkOnSpace: Schema.optional(Schema.Boolean), multiple: Schema.optional(Schema.Boolean) }),
  model: Schema.Struct({ tree: TreeState, loads: Schema.Array(Schema.String), drop: Schema.String }),
  message: FilesMessage
}).make({
  init: ({ props }) => ({ tree: createTreeState({ multiple: props.multiple === true }, data), loads: [], drop: "" }),
  update: {
    ChangedTree: ($, { tree }) => $.evolve({ tree }),
    RequestedLoad: ($, { value }) => $.evolve({ loads: (loads) => [...loads, value] }),
    DroppedNode: ($, { draggedNode, targetNode, position }) => $.evolve({ drop: `${draggedNode}>${position}>${targetNode}` })
  },
  view: (h, model) =>
    h.div(
      h.p(`selected: ${model.tree.selectedState.join(",")}`),
      h.p(`checked: ${model.tree.checkedState.join(",")}`),
      h.p(`loads: ${model.loads.join(",")}`),
      Tree(h, {
        data,
        tree: model.tree,
        onTreeChange: (tree) => FilesMessage.ChangedTree({ tree }),
        onLoadChildren: (value) => FilesMessage.RequestedLoad({ value }),
        onDragDrop: (payload) => FilesMessage.DroppedNode(payload),
        selectOnClick: h.props.selectOnClick,
        checkOnSpace: h.props.checkOnSpace,
        clearSelectionOnOutsideClick: true
      })
    )
})

const focused: Array<string> = []
/** A host that records what the controller focuses (by `data-value`). */
const RecordingHost = Layer.succeed(Html.Host, {
  focus: (element: any) => {
    focused.push(element?.getAttribute?.("data-value") ?? element?.attrs?.["data-value"] ?? "?")
  },
  blur: () => {},
  scrollIntoView: () => {},
  measure: () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }),
  select: () => {},
  requestSubmit: () => false,
  showPicker: () => false
} as any)

const treeitem = (value: string) => Locator.attr("data-value", value)
const node = (value: string) => Locator.and(Locator.tag("li"), treeitem(value))

describe("TreeController", () => {
  const shape = treeShape(data)
  const base = { data: shape, expandOnClick: true, allowRangeSelection: true, expandOnSpace: true, selectOnClick: true }

  it.effect("shift-click selects the range from the anchor", () =>
    Effect.gen(function*() {
      const tree = { ...createTreeState({ multiple: true }, data), anchorNode: "src" }
      const s = yield* Story.make(TreeController as any, { ...base, state: tree })
      s.send(TreeControllerMessage.ClickedNode({ value: "package.json", shift: true }))
        .emitted(TreeControllerEvents.RequestedState({
          state: { ...tree, selectedState: ["src", "src/components", "src/components/Tree.ts", "src/index.ts", "package.json"] }
        }))
        .resolve(HtmlCommand.Focus, { found: true })
    }))

  it.effect("shift+ArrowDown selects the range to the next node", () =>
    Effect.gen(function*() {
      const tree = { ...createTreeState({ multiple: true }, data), anchorNode: "src" }
      const s = yield* Story.make(TreeController as any, { ...base, state: tree })
      s.send(TreeControllerMessage.PressedNodeKey({ value: "src", key: "ArrowDown", shift: true }))
        .emitted(TreeControllerEvents.RequestedState({ state: { ...tree, selectedState: ["src", "src/components", "src/components/Tree.ts", "src/index.ts", "package.json"] } }))
        .resolve(HtmlCommand.Focus, { found: true })
      assert.deepStrictEqual((s.model as any).focusRing, ["package.json"])
    }))

  it.effect("a press outside clears the selection, a press inside doesn't", () =>
    Effect.gen(function*() {
      const tree = { ...createTreeState({}, data), selectedState: ["src"], anchorNode: "src" }
      const s = yield* Story.make(TreeController as any, { ...base, state: tree, clearSelectionOnOutsideClick: true })
      s.send(TreeControllerMessage.PressedTree()).send(TreeControllerMessage.PressedDocument())
      assert.isFalse((s.model as any).pressedInside)
      s.send(TreeControllerMessage.PressedDocument())
        .emitted(TreeControllerEvents.RequestedState({ state: { ...tree, selectedState: [], anchorNode: null } }))
    }))

  it.effect("drag and drop asks to move the node", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(TreeController as any, { ...base, state: createTreeState({}, data), dragDrop: true })
      s.send(TreeControllerMessage.StartedNodeDrag({ value: "package.json" }))
        .send(TreeControllerMessage.DraggedOverNode({ value: "src", position: "inside" }))
      assert.deepStrictEqual((s.model as any).dragOver, { value: "src", position: "inside" })
      s.send(TreeControllerMessage.DroppedOnNode({ value: "src" }))
        .emitted(TreeControllerEvents.RequestedDragDrop({ draggedNode: "package.json", targetNode: "src", position: "inside" }))
      assert.isNull((s.model as any).dragged)
      // A node can't go inside its own descendant.
      s.send(TreeControllerMessage.StartedNodeDrag({ value: "src" }))
        .send(TreeControllerMessage.DraggedOverNode({ value: "src/index.ts", position: "after" }))
      assert.isNull((s.model as any).dragOver)
    }))

  it.effect("expanding a lazy node marks it loading and asks for its children", () =>
    Effect.gen(function*() {
      const tree = createTreeState({}, data)
      const s = yield* Story.make(TreeController as any, { ...base, selectOnClick: false, state: tree, loadChildren: true })
      s.send(TreeControllerMessage.ClickedNode({ value: "lazy", shift: false }))
        .emitted(TreeControllerEvents.ExpandedNode({ value: "lazy" }))
        .emitted(TreeControllerEvents.RequestedState({
          state: { ...tree, expandedState: { ...tree.expandedState, lazy: true }, loadingNodes: ["lazy"] }
        }))
        .emitted(TreeControllerEvents.RequestedLoadChildren({ value: "lazy" }))
        .resolve(HtmlCommand.Focus, { found: true })
    }))

  it("drop positions follow Mantine's thirds and halves", () => {
    assert.strictEqual(dropPositionOf(1, 20, true, false), "before")
    assert.strictEqual(dropPositionOf(10, 20, true, false), "inside")
    assert.strictEqual(dropPositionOf(19, 20, true, false), "after")
    assert.strictEqual(dropPositionOf(19, 20, true, true), "inside")
    assert.strictEqual(dropPositionOf(12, 20, false, false), "after")
  })
})

describe("Tree behaviour", () => {
  it.effect("the controller's requests reach the caller", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Files, {})
      const expanded = { ...createTreeState({}, data), expandedState: { ...createTreeState({}, data).expandedState, src: true } }
      s.childEmit(TreeController, TreeControllerEvents.RequestedState({ state: expanded }))
        .expect(Locator.text("components")).toExist()
        .childEmit(TreeController, TreeControllerEvents.RequestedLoadChildren({ value: "lazy" }))
        .expect(Locator.text("loads: lazy")).toExist()
        .childEmit(TreeController, TreeControllerEvents.RequestedDragDrop({ draggedNode: "lazy", targetNode: "src", position: "inside" }))
    }))

  it.layer(Layer.merge(TestHost.layer(), RecordingHost), { buildPerTest: true })("as a Play", (it) => {
    it.effect("click expands and collapses; selectOnClick selects", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Files, { selectOnClick: true })
        yield* play.expect(Locator.text("components")).toBeAbsent()
        yield* play.click(Locator.text("src", { exact: true }))
        yield* play.expect(Locator.text("components")).toExist()
        yield* play.expect(Locator.text("selected: src")).toExist()
        yield* play.expect(node("src")).toHaveAttributes({ "aria-expanded": "true" })
        yield* play.click(Locator.text("src", { exact: true }))
        yield* play.expect(Locator.text("components")).toBeAbsent()
      }))

    it.effect("keyboard: ArrowRight expands then enters, ArrowDown moves, ArrowLeft goes to the parent and collapses, Space toggles", () =>
      Effect.gen(function*() {
        focused.length = 0
        const play = yield* HtmlPlay.make(Files, {})
        const src = node("src")
        yield* play.keydown(src, "ArrowRight")
        yield* play.expect(Locator.text("components")).toExist()
        yield* play.expect(src).toHaveAttributes({ "aria-expanded": "true" })
        yield* play.keydown(src, "ArrowRight")
        yield* play.expect(node("src/components")).toHaveAttributes({ "data-focus-ring": "true" })
        yield* play.keydown(node("src/components"), "ArrowDown")
        yield* play.expect(node("src/index.ts")).toHaveAttributes({ "data-focus-ring": "true" })
        yield* play.keydown(node("src/index.ts"), "ArrowLeft")
        yield* play.expect(src).toHaveAttributes({ "data-focus-ring": "true" })
        yield* play.keydown(src, "ArrowLeft")
        yield* play.expect(Locator.text("components")).toBeAbsent()
        yield* play.keydown(src, " ")
        yield* play.expect(Locator.text("components")).toExist()
        assert.deepStrictEqual(focused, ["src/components", "src/index.ts", "src"])
      }))

    it.effect("checkOnSpace checks the node and its leaves", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Files, { checkOnSpace: true })
        yield* play.keydown(node("src"), " ")
        yield* play.expect(Locator.text("checked: src/components/Tree.ts,src/index.ts")).toExist()
      }))

    it.effect("expanding a lazy node asks to load its children", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Files, {})
        yield* play.click(Locator.text("lazy"))
        yield* play.expect(Locator.text("loads: lazy")).toExist()
        yield* play.expect(Locator.className("mantine-Loader-root")).toExist()
      }))

    it.effect("selectOnClick selects", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Files, { selectOnClick: true })
        yield* play.click(Locator.text("package.json"))
        yield* play.expect(Locator.text("selected: package.json")).toExist()
      }))
  })
})
