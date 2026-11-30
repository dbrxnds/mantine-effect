import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { createTreeState, Group, moveTreeNode, type RenderTreeNodePayload, Tree, TreeState } from "mantine-effect"
import { FileTextIcon, FolderOpenIcon, FolderSimpleIcon } from "#icons"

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
    label: "Components (locked)",
    value: "components",
    children: [
      { label: "Header.tsx", value: "components/Header.tsx" },
      { label: "Footer.tsx", value: "components/Footer.tsx" }
    ]
  },
  { label: "package.json", value: "package.json" }
]

const isLocked = (value: string) => value === "components" || value.startsWith("components/")

const Leaf = <Msg>(h: Html.H<Msg>, { node, expanded, hasChildren, label }: RenderTreeNodePayload<Msg>) => {
  const locked = isLocked(node.value)
  const element = label(Group(h, { gap: 6 }))

  return (locked ? element.attr("draggable", "false") : element).children(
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
  name: "TreeDragDropAllowDemo",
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
    Tree(h, {
      data: model.treeData,
      tree: model.tree,
      onTreeChange: (tree) => Msg.ChangedTree({ tree }),
      withLines: true,
      // Locked items can't be dragged (also enforced by `draggable="false"` in the
      // Leaf above), items inside the "components" branch can't be drop targets,
      // and the "components" folder itself only accepts siblings before/after — not
      // dropping items inside it.
      allowDrop: ({ draggedNode, targetNode, position }) => {
        if (isLocked(draggedNode)) {
          return false
        }
        if (targetNode === "components" && position === "inside") {
          return false
        }
        return !targetNode.startsWith("components/")
      },
      onDragDrop: (payload) => Msg.DroppedNode(payload),
      renderNode: (payload) => Leaf(h, payload)
    })
})

export const meta = { centered: true, maxWidth: 340 }
