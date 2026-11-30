import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Button,
  collapseAllNodes,
  createTreeState,
  expandAllNodes,
  Group,
  type RenderTreeNodePayload,
  Tree,
  type TreeNodeData,
  TreeState
} from "mantine-effect"
import { FileTextIcon, FolderOpenIcon, FolderSimpleIcon } from "#icons"

const data: ReadonlyArray<TreeNodeData> = [
  {
    label: "src",
    value: "src",
    children: [
      {
        label: "components",
        value: "src/components",
        children: [
          { label: "Accordion.tsx", value: "src/components/Accordion.tsx" },
          { label: "Tree.tsx", value: "src/components/Tree.tsx" },
          { label: "Button.tsx", value: "src/components/Button.tsx" }
        ]
      }
    ]
  },
  {
    label: "node_modules",
    value: "node_modules",
    children: [
      {
        label: "react",
        value: "node_modules/react",
        children: [
          { label: "index.d.ts", value: "node_modules/react/index.d.ts" },
          { label: "package.json", value: "node_modules/react/package.json" }
        ]
      },
      {
        label: "@mantine",
        value: "node_modules/@mantine",
        children: [
          {
            label: "core",
            value: "node_modules/@mantine/core",
            children: [
              { label: "index.d.ts", value: "node_modules/@mantine/core/index.d.ts" },
              { label: "package.json", value: "node_modules/@mantine/core/package.json" }
            ]
          },
          {
            label: "hooks",
            value: "node_modules/@mantine/hooks",
            children: [
              { label: "index.d.ts", value: "node_modules/@mantine/hooks/index.d.ts" },
              { label: "package.json", value: "node_modules/@mantine/hooks/package.json" }
            ]
          },
          {
            label: "form",
            value: "node_modules/@mantine/form",
            children: [
              { label: "index.d.ts", value: "node_modules/@mantine/form/index.d.ts" },
              { label: "package.json", value: "node_modules/@mantine/form/package.json" }
            ]
          }
        ]
      }
    ]
  },
  { label: "package.json", value: "package.json" },
  { label: "tsconfig.json", value: "tsconfig.json" }
]

const Leaf = <Msg>(h: Html.H<Msg>, { node, expanded, hasChildren, label }: RenderTreeNodePayload<Msg>) =>
  label(Group(h, { gap: 6 })).children(
    hasChildren
      ? expanded
        ? FolderOpenIcon(h, { size: 14, style: "opacity: 0.75" })
        : FolderSimpleIcon(h, { size: 14, style: "opacity: 0.75" })
      : FileTextIcon(h, { size: 14, style: "opacity: 0.75" }),
    h.span.children(node.label)
  )

const Msg = UiSchema.TaggedEnum({
  ChangedTree: { tree: TreeState },
  ClickedExpandAll: {},
  ClickedCollapseAll: {}
})

export const Demo = Html.component({
  name: "TreeControllerDemo",
  model: Schema.Struct({ tree: TreeState }),
  message: Msg
}).make({
  // Mantine's `useTree()`: the tree's state, kept in the Model.
  init: () => ({ tree: createTreeState({}, data) }),
  update: ($, message) =>
    Msg.match(message, {
      ChangedTree: ({ tree }) => $.evolve({ tree }),
      ClickedExpandAll: () => $.evolve({ tree: expandAllNodes }),
      ClickedCollapseAll: () => $.evolve({ tree: collapseAllNodes })
    }),
  view: (h, model) =>
    h.div.children(
      Tree(h, {
        data,
        tree: model.tree,
        onTreeChange: (tree) => Msg.ChangedTree({ tree }),
        withLines: true,
        renderNode: (payload) => Leaf(h, payload)
      }),
      Group(h, { mt: "md" }).children(
        Button(h, { onPress: Msg.ClickedExpandAll() }).children("Expand all"),
        Button(h, { onPress: Msg.ClickedCollapseAll() }).children("Collapse all")
      )
    )
})
