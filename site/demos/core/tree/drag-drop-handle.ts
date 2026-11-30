import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { createTreeState, Group, InlineStyles, moveTreeNode, type RenderTreeNodePayload, Tree, TreeState } from "mantine-effect"
import { DotsSixVerticalBoldIcon, FileTextIcon, FolderOpenIcon, FolderSimpleIcon } from "#icons"

// The data lives in the Model, so its nodes are a Schema.
interface FileNode {
  readonly label: string
  readonly value: string
  readonly children?: ReadonlyArray<FileNode> | undefined
}

const FileNode: Schema.Codec<FileNode> = Schema.Struct({
  label: Schema.String,
  value: Schema.String,
  children: Schema.optional(Schema.Array(Schema.suspend((): Schema.Codec<FileNode> => FileNode)))
})

const data: ReadonlyArray<FileNode> = [
  {
    label: "Pages",
    value: "pages",
    children: [
      { label: "index.tsx", value: "pages/index.tsx" },
      { label: "about.tsx", value: "pages/about.tsx" }
    ]
  },
  {
    label: "Components",
    value: "components",
    children: [
      { label: "Header.tsx", value: "components/Header.tsx" },
      { label: "Footer.tsx", value: "components/Footer.tsx" }
    ]
  },
  { label: "package.json", value: "package.json" }
]

// Demo.module.css
const css = `
.tree-drag-handle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 22px;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: var(--mantine-radius-sm);
  color: light-dark(var(--mantine-color-gray-5), var(--mantine-color-dark-3));
  cursor: grab;
  transition:
    background-color 100ms ease,
    color 100ms ease;
}

.tree-drag-handle:hover {
  background-color: light-dark(var(--mantine-color-gray-2), var(--mantine-color-dark-5));
  color: light-dark(var(--mantine-color-gray-9), var(--mantine-color-dark-0));
}

.tree-drag-handle:active {
  cursor: grabbing;
  background-color: light-dark(var(--mantine-color-gray-3), var(--mantine-color-dark-4));
}
`

const Leaf = <Msg>(
  h: Html.H<Msg>,
  { node, expanded, hasChildren, label, dragHandle }: RenderTreeNodePayload<Msg>
) => {
  const handle = h.button
    .attr("type", "button")
    .class("tree-drag-handle")
    .attr("aria-label", "Drag to reorder")

  return label(Group(h, { gap: 4 })).children(
    (dragHandle ? dragHandle(handle) : handle).children(DotsSixVerticalBoldIcon(h, { size: 14 })),
    hasChildren
      ? expanded
        ? FolderOpenIcon(h, { size: 14, style: "opacity: 0.75" })
        : FolderSimpleIcon(h, { size: 14, style: "opacity: 0.75" })
      : FileTextIcon(h, { size: 14, style: "opacity: 0.75" }),
    h.span.children(node.label)
  )
}

const Msg = UiSchema.TaggedEnum({
  ChangedTree: { tree: TreeState },
  DroppedNode: {
    draggedNode: Schema.String,
    targetNode: Schema.String,
    position: Schema.Literals(["before", "after", "inside"])
  }
})

export const Demo = Html.component({
  name: "TreeDragDropHandleDemo",
  model: Schema.Struct({ treeData: Schema.Array(FileNode), tree: TreeState }),
  message: Msg
}).make({
  init: () => ({ treeData: data, tree: createTreeState({}, data) }),
  update: ($, message) =>
    Msg.match(message, {
      ChangedTree: ({ tree }) => $.evolve({ tree }),
      DroppedNode: (payload) => $.evolve({ treeData: (current) => moveTreeNode(current, payload) })
    }),
  view: (h, model) =>
    h.div.children(
      InlineStyles(h, css),
      Tree(h, {
        data: model.treeData,
        tree: model.tree,
        onTreeChange: (tree) => Msg.ChangedTree({ tree }),
        withDragHandle: true,
        withLines: true,
        onDragDrop: (payload) => Msg.DroppedNode(payload),
        renderNode: (payload) => Leaf(h, payload)
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
