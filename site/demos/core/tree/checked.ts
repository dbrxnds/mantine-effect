import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  checkNode,
  CheckboxIndicator,
  createTreeState,
  Group,
  isNodeChecked,
  isNodeIndeterminate,
  toggleExpanded,
  Tree,
  type TreeNodeData,
  TreeState,
  uncheckNode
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

const Msg = UiSchema.TaggedEnum({
  ChangedTree: { tree: TreeState },
  ClickedCheckbox: { value: Schema.String },
  ClickedNodeName: { value: Schema.String }
})

export const Demo = Html.component({
  name: "TreeCheckedDemo",
  model: Schema.Struct({ tree: TreeState }),
  message: Msg
}).make({
  init: () => ({ tree: createTreeState({}, data) }),
  update: ($, message) =>
    Msg.match(message, {
      ChangedTree: ({ tree }) => $.evolve({ tree }),
      ClickedCheckbox: ({ value }) =>
        $.evolve({
          tree: (tree) => isNodeChecked(tree, data, value) ? uncheckNode(tree, data, value) : checkNode(tree, data, value)
        }),
      ClickedNodeName: ({ value }) => $.evolve({ tree: (tree) => toggleExpanded(tree, value) })
    }),
  view: (h, model) =>
    Tree(h, {
      data,
      tree: model.tree,
      onTreeChange: (tree) => Msg.ChangedTree({ tree }),
      levelOffset: 23,
      expandOnClick: false,
      withLines: true,
      renderNode: ({ node, expanded, hasChildren, isRoot, label, tree }) => {
        const checked = isNodeChecked(tree, data, node.value)
        const indeterminate = isNodeIndeterminate(tree, data, node.value)

        return label(Group(h, { gap: "xs" })).children(
          CheckboxIndicator(h, { checked, indeterminate, size: "xs", mis: isRoot ? undefined : 2 })
            .on("click", () => Msg.ClickedCheckbox({ value: node.value })),
          Group(h, { gap: 6 })
            .on("click", () => Msg.ClickedNodeName({ value: node.value }))
            .children(
              hasChildren
                ? expanded
                  ? FolderOpenIcon(h, { size: 14, style: "opacity: 0.75" })
                  : FolderSimpleIcon(h, { size: 14, style: "opacity: 0.75" })
                : FileTextIcon(h, { size: 14, style: "opacity: 0.75" }),
              h.span.children(node.label)
            )
        )
      }
    })
})
