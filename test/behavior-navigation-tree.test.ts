// @vitest-environment happy-dom
import { DirectionProvider, FlatTreeNode as MFlatTreeNode, flattenTreeData as mFlattenTreeData, Tree as MTree, useTree } from "@mantine/core"
import { afterAll, beforeAll, describe, it } from "@effect/vitest"
import { createElement, useEffect } from "react"
import { createTreeState, FlatTree, FlatTreeNode, flattenTreeData, isNodeChecked, isNodeIndeterminate } from "../src/components/Tree.ts"
import { ARIA_STATES, behaviorParity, click, clickOutside, key, type Scenario, step } from "./behavior.ts"
import { styled } from "./behaviorNavigation.ts"
import { m } from "./parity.ts"

const DATA = [
  {
    value: "src",
    label: "src",
    children: [
      {
        value: "src/components",
        label: "components",
        children: [
          { value: "src/components/Button.tsx", label: "Button.tsx" },
          { value: "src/components/Input.tsx", label: "Input.tsx" }
        ]
      },
      { value: "src/index.ts", label: "index.ts" }
    ]
  },
  { value: "package.json", label: "package.json" },
  { value: "docs", label: "docs", children: [{ value: "docs/intro.md", label: "intro.md" }] }
]

interface TreeCase {
  readonly props?: Record<string, unknown>
  readonly options?: {
    readonly multiple?: boolean
    readonly checkStrictly?: boolean
    readonly initialExpandedState?: Record<string, boolean>
    readonly initialSelectedState?: Array<string>
    readonly initialCheckedState?: Array<string>
  }
  /** Draws each label with its checked state. */
  readonly withChecks?: boolean
  readonly dir?: "ltr" | "rtl"
  readonly steps: Scenario["steps"]
}

const checkMark = (checked: boolean, indeterminate: boolean) => checked ? " [x]" : indeterminate ? " [-]" : " [ ]"

// Mantine's useTree keeps expanded/selected/checked state; the port's
// caller holds the same in a TreeState (a declared divergence: one
// `onTreeChange` in place of the three on*StateChange callbacks). So the
// states are compared through the DOM (aria-expanded, aria-selected,
// data-selected, the drawn checks), and the log holds onNodeExpand and
// onNodeCollapse, which both sides report alike.
// A component of its own, so useTree's state survives the host's renders.
const MantineTree = ({ set, props, options, withChecks }: any) => {
  const tree = useTree({ ...options, onNodeExpand: set("expand"), onNodeCollapse: set("collapse") })
  return m(MTree, {
    data: DATA,
    tree,
    ...props,
    ...(withChecks
      ? {
        renderNode: ({ node, elementProps, tree }: any) =>
          m("div", elementProps, `${node.label}${checkMark(tree.isNodeChecked(node.value), tree.isNodeIndeterminate(node.value))}`)
      }
      : {})
  })
}

const treeScenario = ({ props = {}, options = {}, withChecks = false, dir = "ltr", steps }: TreeCase): Scenario => ({
  initial: { tree: createTreeState(options, DATA) },
  mantine: (_s, set) => {
    const element = createElement(MantineTree, { set, props, options, withChecks })
    return dir === "rtl" ? m(DirectionProvider, { initialDirection: "rtl", detectDirection: false }, element) : element
  },
  port: (M, h, s, set, put) =>
    M.Tree(h, {
      data: DATA,
      tree: s.tree as any,
      onTreeChange: (tree: unknown) => put("tree", tree),
      onNodeExpand: set("expand"),
      onNodeCollapse: set("collapse"),
      dir,
      ...props,
      ...(withChecks
        ? {
          renderNode: ({ node, label, tree }: any) =>
            label(h.div).children(`${node.label}${checkMark(isNodeChecked(tree, DATA, node.value), isNodeIndeterminate(tree, DATA, node.value))}`)
        }
        : {})
    } as any),
  steps: styled(["display"], steps),
  keep: [...ARIA_STATES, "data-focus-ring"]
})

const label = (value: string) => click(`.mantine-Tree-label[data-value="${value}"]`)
const shiftLabel = (value: string) => click(`.mantine-Tree-label[data-value="${value}"]`, 0, { shiftKey: true })
const flatLabel = (value: string) => click(`[role=treeitem] > [data-value="${value}"]`)
const first = { focus: "[role=treeitem]" }
// The harness gives " " the code "Key " (its one-character rule); a browser says "Space", which Mantine reads.
const SPACE = { code: "Space" }

describe("behavior parity: Tree", () => {
  it.live("a click toggles a node's children (expandOnClick)", () =>
    behaviorParity(treeScenario({ steps: [label("src"), label("src/components"), label("src/components/Button.tsx"), label("src"), label("src")] })))

  it.live("expandOnClick: false, selectOnClick", () =>
    behaviorParity(treeScenario({
      props: { expandOnClick: false, selectOnClick: true },
      steps: [label("src"), label("package.json"), label("package.json")]
    })))

  it.live("selectOnClick with expandOnClick: single selection moves", () =>
    behaviorParity(treeScenario({
      props: { selectOnClick: true },
      steps: [label("src"), label("src/index.ts"), label("docs"), label("docs/intro.md")]
    })))

  it.live("multiple selection adds; shift-click selects a range", () =>
    behaviorParity(treeScenario({
      options: { multiple: true },
      props: { selectOnClick: true },
      steps: [label("src"), label("src/components"), label("src/index.ts"), shiftLabel("src/components/Button.tsx"), shiftLabel("docs")]
    })))

  it.live("allowRangeSelection: false ignores shift", () =>
    behaviorParity(treeScenario({
      options: { multiple: true },
      props: { selectOnClick: true, allowRangeSelection: false },
      steps: [label("package.json"), shiftLabel("src")]
    })))

  it.live("shift-click without an anchor does a plain click", () =>
    behaviorParity(treeScenario({ props: { selectOnClick: true }, steps: [shiftLabel("docs"), shiftLabel("package.json")] })))

  it.live("arrows: right expands then enters, left collapses then leaves, up and down move", () =>
    behaviorParity(treeScenario({
      steps: [
        key("ArrowDown", first),
        key("ArrowUp"),
        key("ArrowRight"),
        key("ArrowRight"),
        key("ArrowRight"),
        key("ArrowRight"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowLeft"),
        key("ArrowLeft"),
        key("ArrowLeft"),
        key("ArrowLeft"),
        key("ArrowLeft"),
        key("ArrowUp")
      ]
    })))

  it.live("ArrowRight on a leaf expands it (reports onNodeExpand)", () =>
    behaviorParity(treeScenario({ steps: [key("ArrowDown", first), key("ArrowRight"), key("ArrowRight"), key("ArrowLeft")] })))

  it.live("down past the end and up past the start stay", () =>
    behaviorParity(treeScenario({ steps: [key("ArrowUp", first), key("End"), key("Home"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown")] })))

  it.live("Space toggles (expandOnSpace); Enter does nothing", () =>
    behaviorParity(treeScenario({ steps: [key(" ", { ...first, ...SPACE }), key("ArrowDown"), key(" ", SPACE), key("Enter"), key("ArrowUp"), key(" ", SPACE)] })))

  it.live("expandOnSpace: false, checkOnSpace checks parents and leaves", () =>
    behaviorParity(treeScenario({
      withChecks: true,
      props: { expandOnSpace: false, checkOnSpace: true },
      steps: [key("ArrowRight", first), key("ArrowDown"), key(" ", SPACE), key("ArrowDown"), key(" ", SPACE), key("ArrowUp"), key(" ", SPACE), key("ArrowUp"), key(" ", SPACE), key(" ", SPACE)]
    })))

  it.live("checkStrictly checks one node", () =>
    behaviorParity(treeScenario({
      withChecks: true,
      options: { checkStrictly: true },
      props: { expandOnSpace: false, checkOnSpace: true },
      steps: [key(" ", { ...first, ...SPACE }), key("ArrowRight"), key("ArrowDown"), key(" ", SPACE), key(" ", SPACE)]
    })))

  it.live("expandOnSpace and checkOnSpace together", () =>
    behaviorParity(treeScenario({ withChecks: true, props: { checkOnSpace: true }, steps: [key(" ", { ...first, ...SPACE }), key(" ", SPACE), key("ArrowDown"), key(" ", SPACE)] })))

  it.live("shift+arrows select a range from the anchor", () =>
    behaviorParity(treeScenario({
      options: { multiple: true, initialExpandedState: { src: true } },
      props: { selectOnClick: true, expandOnClick: false },
      steps: [label("src/components"), key("ArrowDown", { shiftKey: true }), key("ArrowDown", { shiftKey: true }), key("ArrowUp", { shiftKey: true })]
    })))

  it.live("initial expanded, selected and checked states", () =>
    behaviorParity(treeScenario({
      withChecks: true,
      options: { initialExpandedState: { src: true, "src/components": true }, initialSelectedState: ["src/index.ts"], initialCheckedState: ["src/components"] },
      steps: [label("src/components"), label("src")]
    })))

  it.live("clearSelectionOnOutsideClick", () =>
    behaviorParity(treeScenario({
      props: { selectOnClick: true, clearSelectionOnOutsideClick: true },
      steps: [label("docs"), clickOutside(), label("package.json"), label("docs"), clickOutside()]
    })))

  it.live("keepMounted keeps collapsed subtrees, hidden; arrows skip them", () =>
    behaviorParity(treeScenario({
      props: { keepMounted: true },
      steps: [label("src"), key("ArrowDown"), key("ArrowRight"), key("ArrowDown"), key("ArrowLeft"), key("ArrowLeft"), key("ArrowDown"), key("ArrowDown")]
    })))

  it.live("right-to-left: ArrowLeft expands, ArrowRight collapses", () =>
    behaviorParity(treeScenario({ dir: "rtl", steps: [key("ArrowLeft", first), key("ArrowLeft"), key("ArrowRight"), key("ArrowRight")] })))

  it.live("focus leaves the tree with Tab", () =>
    behaviorParity(treeScenario({ steps: [key("ArrowRight", first), key("ArrowRight"), key("Tab")] })))

  it.live("async children: expanding asks for them and shows the loader", () =>
    behaviorParity({
      initial: { tree: createTreeState({}, ASYNC) },
      mantine: (_s, set) => createElement(MantineAsyncTree, { set }),
      port: (M, h, s, set, put) =>
        M.Tree(h, {
          data: ASYNC,
          tree: s.tree as any,
          onTreeChange: (tree) => put("tree", tree),
          onNodeExpand: set("expand"),
          onLoadChildren: set("load")
        }),
      steps: [label("remote"), label("remote"), label("remote"), key("ArrowDown"), key("ArrowRight")],
      keep: [...ARIA_STATES, "data-focus-ring"]
    }))
})

// Nodes whose children load on demand; the load never ends here.
const ASYNC = [{ value: "remote", label: "remote", hasChildren: true }, { value: "other", label: "other", hasChildren: true }]

const MantineAsyncTree = ({ set }: any) => {
  const tree = useTree({ onNodeExpand: set("expand"), onLoadChildren: (value: string) => (set("load")(value), new Promise<void>(() => {})) })
  return m(MTree, { data: ASYNC, tree })
}

// FlatTreeNode rows, as a virtualized tree draws them.
const MantineFlatTree = ({ set, options, props }: any) => {
  const tree = useTree({ ...options, onNodeExpand: set("expand"), onNodeCollapse: set("collapse") })
  useEffect(() => tree.initialize(DATA), [])
  return m(
    "div",
    { role: "tree", "data-tree-root": true },
    ...mFlattenTreeData(DATA as any, tree.expandedState).map((row: any, i: number) =>
      m(MFlatTreeNode, { key: row.node.value, ...row, tree, tabIndex: i === 0 ? 0 : -1, ...props })
    )
  )
}

const flatScenario = (options: Record<string, unknown>, props: Record<string, unknown>, steps: Scenario["steps"]): Scenario => ({
  initial: { tree: createTreeState(options, DATA) },
  mantine: (_s, set) => createElement(MantineFlatTree, { set, options, props }),
  port: (_M, h, s, set, put) => {
    const tree = s.tree as any
    return FlatTree(h, {
      data: DATA,
      tree,
      onTreeChange: (next) => put("tree", next),
      onNodeExpand: set("expand"),
      onNodeCollapse: set("collapse"),
      ...props,
      view: (treeController) =>
        treeController.flatRoot(h.div.attrs({ role: "tree", "data-tree-root": "true" })).children(
          flattenTreeData(DATA, tree.expandedState).map((row, i) => FlatTreeNode(h, treeController, { ...row, tree, tabIndex: i === 0 ? 0 : -1 }))
        )
    })
  },
  steps,
  keep: [...ARIA_STATES, "data-focus-ring", "aria-hidden"]
})

describe("behavior parity: FlatTreeNode", () => {
  it.live("clicks expand parents only; select on click", () =>
    behaviorParity(flatScenario({}, { selectOnClick: true }, [flatLabel("src"), flatLabel("src/index.ts"), flatLabel("src"), flatLabel("package.json"), flatLabel("package.json")])))

  it.live("arrows move, expand and collapse; rings stay per row", () =>
    behaviorParity(flatScenario({}, {}, [
      key("ArrowRight", first),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowDown"),
      key("ArrowLeft"),
      key("ArrowLeft"),
      key("ArrowLeft"),
      key("ArrowUp"),
      key("ArrowDown"),
      key("ArrowDown")
    ])))

  it.live("Space toggles leaves too; checkOnSpace", () =>
    behaviorParity(flatScenario({}, { checkOnSpace: true }, [key(" ", { ...first, ...SPACE }), key("ArrowDown"), key(" ", SPACE), key("ArrowLeft")])))
})

// ---------------------------------------------------------------------------
// Drag and drop
// ---------------------------------------------------------------------------

// happy-dom has no layout: every node label is 20px tall at the top of the
// page, so a pointer's clientY is its offset in the label.
let originalRect: typeof Element.prototype.getBoundingClientRect
beforeAll(() => {
  originalRect = Element.prototype.getBoundingClientRect
  Element.prototype.getBoundingClientRect = function(this: Element) {
    if (!this.matches(".mantine-Tree-label")) return originalRect.call(this)
    return { x: 0, y: 0, left: 0, top: 0, width: 200, height: 20, right: 200, bottom: 20, toJSON: () => ({}) } as DOMRect
  }
})
afterAll(() => {
  Element.prototype.getBoundingClientRect = originalRect
})

/** One drag's `DataTransfer`, shared by its events as a browser's is. */
let transfer: DataTransfer = new DataTransfer()

// happy-dom's DragEvent drops `dataTransfer` and `clientY` from its init:
// a MouseEvent of the drag type carries them instead.
const dragEvent = (type: string, clientY = 0, relatedTarget: EventTarget | null = null) => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, relatedTarget })
  Object.defineProperty(event, "dataTransfer", { value: transfer })
  return event
}

const labelOf = (root: HTMLElement, value: string) => {
  const element = root.querySelector<HTMLElement>(`.mantine-Tree-label[data-value="${value}"]`)
  if (element === null) throw new Error(`no label ${value}`)
  return element
}

const frame = () => new Promise((resolve) => setTimeout(resolve, 40))

const dragStart = (value: string) =>
  step(`start dragging ${value}`, (root) => {
    transfer = new DataTransfer()
    labelOf(root, value).dispatchEvent(dragEvent("dragstart"))
  })

const dragOver = (value: string, y: number) =>
  step(`drag over ${value} at ${y}px`, async (root) => {
    const target = labelOf(root, value)
    target.dispatchEvent(dragEvent("dragenter", y))
    target.dispatchEvent(dragEvent("dragover", y))
    // Effect UI reports the latest dragover once per frame.
    await frame()
  })

const dragLeave = (value: string) =>
  step(`drag out of ${value}`, (root) => {
    labelOf(root, value).dispatchEvent(dragEvent("dragleave", 0, document.body))
  })

/**
 * Drops on `value`, then the source hears `dragend`, in one step as a
 * browser fires them back to back: Mantine leaves `data-dragging` on the
 * source until `dragend`, the port clears it on the drop; nothing paints
 * between the two.
 */
const drop = (value: string, y: number, source: string) =>
  step(`drop on ${value} at ${y}px; ${source}'s drag ends`, (root) => {
    labelOf(root, value).dispatchEvent(dragEvent("drop", y))
    labelOf(root, source).dispatchEvent(dragEvent("dragend"))
  })

const dragEnd = (value: string) =>
  step(`end dragging ${value}`, (root) => {
    labelOf(root, value).dispatchEvent(dragEvent("dragend"))
  })

/** A whole drag: start, over the target, drop and end. */
const dragTo = (from: string, to: string, y: number) => [dragStart(from), dragOver(to, y), drop(to, y, from)]

const dndScenario = (props: Record<string, unknown>, steps: Scenario["steps"], expanded: Record<string, boolean> = { src: true }): Scenario => {
  const scenario = treeScenario({ options: { initialExpandedState: expanded }, props, steps: [] })
  return {
    ...scenario,
    mantine: (_s, set) =>
      createElement(MantineTree, { set, props: { ...props, onDragDrop: set("drop") }, options: { initialExpandedState: expanded } }),
    port: (M, h, s, set, put) =>
      M.Tree(h, {
        data: DATA,
        tree: s.tree as any,
        onTreeChange: (tree: any) => put("tree", tree),
        onNodeExpand: set("expand"),
        onNodeCollapse: set("collapse"),
        ...props,
        onDragDrop: (payload: any) => set("drop")(payload)
      } as any),
    steps,
    keep: [...ARIA_STATES, "data-focus-ring", "draggable"]
  }
}

describe("behavior parity: Tree drag and drop", () => {
  it.live("a leaf dropped before, after and inside nodes", () =>
    behaviorParity(dndScenario({}, [
      ...dragTo("package.json", "src", 2),
      ...dragTo("package.json", "src", 10),
      ...dragTo("package.json", "docs", 18),
      ...dragTo("package.json", "src/index.ts", 15),
      ...dragTo("src/index.ts", "package.json", 4)
    ])))

  it.live("an expanded parent takes a drop inside below its middle", () =>
    behaviorParity(dndScenario({}, [...dragTo("docs", "src", 12), ...dragTo("docs", "src", 8)])))

  it.live("a node can't drop on itself or its descendants", () =>
    behaviorParity(dndScenario({}, [
      dragStart("src"),
      dragOver("src", 10),
      dragOver("src/index.ts", 10),
      dragOver("src/components", 4),
      drop("src/components", 4, "src")
    ])))

  it.live("moving between targets, leaving, and a cancelled drag", () =>
    behaviorParity(dndScenario({}, [
      dragStart("package.json"),
      dragOver("src", 2),
      dragOver("docs", 18),
      dragLeave("docs"),
      dragOver("src/index.ts", 12),
      dragEnd("package.json"),
      ...dragTo("docs", "package.json", 3)
    ])))

  it.live("allowDrop refuses some drops", () =>
    behaviorParity(dndScenario({ allowDrop: ({ position }: { position: string }) => position !== "inside" }, [
      dragStart("package.json"),
      dragOver("src", 10),
      drop("src", 10, "package.json"),
      ...dragTo("package.json", "src", 2)
    ])))

  it.live("withDragHandle: only a node whose handle is held drags", () =>
    behaviorParity({
      ...dndScenario({}, []),
      mantine: (_s, set) =>
        createElement(MantineTree, {
          set,
          options: { initialExpandedState: { src: true } },
          props: {
            withDragHandle: true,
            onDragDrop: set("drop"),
            renderNode: ({ node, elementProps, dragHandleProps }: any) =>
              m("div", elementProps, m("span", { ...dragHandleProps, "data-handle": node.value }, "::"), node.label)
          }
        }),
      port: (M, h, s, set, put) =>
        M.Tree(h, {
          data: DATA,
          tree: s.tree as any,
          onTreeChange: (tree: any) => put("tree", tree),
          withDragHandle: true,
          onDragDrop: (payload: any) => set("drop")(payload),
          renderNode: ({ node, label, dragHandle }: any) =>
            label(h.div).children(dragHandle(h.span.attr("data-handle", node.value)).children("::"), node.label)
        } as any),
      steps: [
        dragStart("docs"),
        dragOver("package.json", 4),
        drop("package.json", 4, "docs"),
        pressHandle("package.json"),
        ...dragTo("package.json", "src", 3),
        pressHandle("docs"),
        releaseMouse,
        dragStart("docs"),
        dragOver("src", 18),
        dragEnd("docs")
      ]
    }))
})

const pressHandle = (value: string) =>
  step(`press ${value}'s drag handle`, (root) => {
    root.querySelector(`[data-handle="${value}"]`)!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }))
  })

const releaseMouse = step("release the mouse", () => {
  document.body.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }))
})
