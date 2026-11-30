import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { VirtualList } from "@effect/ui-kit"
import { Schema } from "effect"
import {
  createTreeState,
  FlatTree,
  FlatTreeNode,
  flattenTreeData,
  getTreeExpandedState,
  type TreeNodeData,
  TreeState
} from "mantine-effect"

const ITEM_HEIGHT = 30

// A seeded random, so the server and the browser build the same tree.
const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

function generateTreeData(count: number): Array<TreeNodeData> {
  const next = random(42)
  const result: Array<TreeNodeData> = []
  let id = 0

  function addChildren(parent: Array<TreeNodeData>, depth: number, remaining: { count: number }) {
    const childCount = depth === 0 ? 20 : Math.floor(next() * 8) + 2

    for (let i = 0; i < childCount && remaining.count > 0; i++) {
      id++
      remaining.count--
      const hasChild = depth < 3 && remaining.count > 0 && next() > 0.3
      const label = `${hasChild ? "Folder" : "File"} ${id}`
      const value = `node-${id}`
      const children: Array<TreeNodeData> = []

      if (hasChild) {
        addChildren(children, depth + 1, remaining)
      }

      parent.push(hasChild ? { label, value, children } : { label, value })
    }
  }

  addChildren(result, 0, { count })
  return result
}

const largeData = generateTreeData(2000)
const initialExpandedState = getTreeExpandedState(largeData, "*")

const Msg = UiSchema.TaggedEnum({ ChangedTree: { tree: TreeState } })

export const Demo = Html.component({
  name: "TreeVirtualizedDemo",
  model: Schema.Struct({ tree: TreeState }),
  message: Msg
}).make({
  init: () => ({ tree: createTreeState({ initialExpandedState }, largeData) }),
  update: ($, message) => Msg.match(message, { ChangedTree: ({ tree }) => $.evolve({ tree }) }),
  view: (h, model) => {
    const flatList = flattenTreeData(largeData, model.tree.expandedState)

    // `FlatTree` owns the tree's keyboard and clicks, `VirtualList` (from
    // @effect/ui-kit) renders only the rows in view.
    return FlatTree(h, {
      data: largeData,
      tree: model.tree,
      onTreeChange: (tree) => Msg.ChangedTree({ tree }),
      expandOnClick: true,
      selectOnClick: true,
      view: (treeController) =>
        VirtualList(h, {
          props: {
            keys: flatList.map((row) => row.node.value),
            itemSize: ITEM_HEIGHT,
            overscan: 20,
            layout: "absolute"
          },
          view: (virtualList) =>
            virtualList.viewport(h.div.style({ height: "400px", overflow: "auto" })).children(
              treeController.flatRoot(
                virtualList.list(h.div.attrs({ "data-tree-root": "true", "data-with-lines": "true", role: "tree" }))
              ).children(
                virtualList.items.map((index) =>
                  virtualList.item({
                    element: FlatTreeNode(h, treeController, {
                      ...flatList[index]!,
                      tree: model.tree,
                      tabIndex: index === 0 ? 0 : -1,
                      style: { height: `${ITEM_HEIGHT}px` }
                    }),
                    index
                  })
                )
              )
            )
        })
    })
  }
})

export const meta = { defaultExpanded: false }
