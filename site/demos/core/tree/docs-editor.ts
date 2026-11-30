import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  ActionIcon,
  Badge,
  createTreeState,
  filterTreeData,
  getTreeExpandedState,
  Group,
  Highlight,
  InlineStyles,
  Menu,
  MenuDropdown,
  MenuItem,
  MenuTarget,
  moveTreeNode,
  type RenderTreeNodePayload,
  setExpandedState,
  TextInput,
  Tree,
  TreeState
} from "mantine-effect"
import {
  DotsThreeBoldIcon,
  FileTextIcon,
  FolderOpenIcon,
  FolderSimpleIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  TrashIcon
} from "#icons"

// The data lives in the Model, so its nodes are a Schema.
interface DocNode {
  readonly label: string
  readonly value: string
  readonly children?: ReadonlyArray<DocNode> | undefined
}

const DocNode: Schema.Codec<DocNode> = Schema.Struct({
  label: Schema.String,
  value: Schema.String,
  children: Schema.optional(Schema.Array(Schema.suspend((): Schema.Codec<DocNode> => DocNode)))
})

const docsData: ReadonlyArray<DocNode> = [
  {
    label: "Getting started",
    value: "getting-started",
    children: [
      { label: "Introduction", value: "getting-started/introduction" },
      { label: "Installation", value: "getting-started/installation" },
      { label: "Quick start", value: "getting-started/quick-start" }
    ]
  },
  {
    label: "Components",
    value: "components",
    children: [
      {
        label: "Inputs",
        value: "components/inputs",
        children: [
          { label: "Button", value: "components/inputs/button" },
          { label: "TextInput", value: "components/inputs/text-input" },
          { label: "Select", value: "components/inputs/select" }
        ]
      },
      {
        label: "Navigation",
        value: "components/navigation",
        children: [
          { label: "Tabs", value: "components/navigation/tabs" },
          { label: "Menu", value: "components/navigation/menu" }
        ]
      }
    ]
  },
  {
    label: "Hooks",
    value: "hooks",
    children: [
      { label: "use-toggle", value: "hooks/use-toggle" },
      { label: "use-click-outside", value: "hooks/use-click-outside" }
    ]
  }
]

// Demo.module.css
const css = `
.docs-editor-root {
  font-size: 13px;
}

.docs-editor-row {
  padding-block: 3px;
  padding-inline-end: 4px;

  &[data-selected] {
    background-color: var(--mantine-color-blue-light) !important;
    color: var(--mantine-color-bright);
  }

  &:hover {
    background-color: light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6));

    .docs-editor-actions {
      opacity: 1;
    }

    .docs-editor-count {
      opacity: 0;
    }
  }
}

.docs-editor-label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.docs-editor-count {
  transition: opacity 100ms ease;
}

.docs-editor-actions {
  opacity: 0;
  transition: opacity 100ms ease;
}
`

function countPages(node: DocNode): number {
  if (!node.children) {
    return 1
  }
  return node.children.reduce((sum, child) => sum + countPages(child), 0)
}

const Msg = UiSchema.TaggedEnum({
  ChangedTree: { tree: TreeState },
  UpdatedSearch: { value: Schema.String },
  DroppedNode: {
    draggedNode: Schema.String,
    targetNode: Schema.String,
    position: Schema.Literals(["before", "after", "inside"])
  },
  RequestedOpenActions: { value: Schema.String },
  RequestedCloseActions: {}
})
type Msg = typeof Msg.Type

const Leaf = (
  h: Html.H<Msg>,
  { node, expanded, hasChildren, label }: RenderTreeNodePayload<Msg>,
  { search, openedActions }: { readonly search: string; readonly openedActions: string | null }
) => {
  const text = typeof node.label === "string" ? node.label : node.value

  return label(Group(h, { gap: 6, className: "docs-editor-row" })).children(
    hasChildren
      ? expanded
        ? FolderOpenIcon(h, { size: 14, style: "flex-shrink: 0; opacity: 0.75" })
        : FolderSimpleIcon(h, { size: 14, style: "flex-shrink: 0; opacity: 0.75" })
      : FileTextIcon(h, { size: 14, style: "flex-shrink: 0; opacity: 0.75" }),

    Highlight(h, { component: "span", highlight: search, className: "docs-editor-label", children: text }),

    hasChildren &&
      Badge(h, { size: "xs", radius: "sm", variant: "default", className: "docs-editor-count" }).children(
        String(countPages(node as DocNode))
      ),

    Menu(h, {
      key: node.value,
      opened: openedActions === node.value,
      onChange: (opened) => opened ? Msg.RequestedOpenActions({ value: node.value }) : Msg.RequestedCloseActions(),
      position: "bottom-end",
      shadow: "md",
      width: 140,
      items: [{ value: "rename", label: "Rename" }, { value: "delete", label: "Delete" }],
      children: (menu) => [
        ActionIcon(h, {
          variant: "subtle",
          color: "gray",
          size: "xs",
          className: "docs-editor-actions",
          attrs: { draggable: "false" },
          "aria-label": `Actions for ${text}`,
          renderRoot: (root) => MenuTarget(menu, root)
        }).children(DotsThreeBoldIcon(h, { size: 14 })),
        MenuDropdown(menu).children(
          MenuItem(menu, { value: "rename", leftSection: PencilSimpleIcon(h, { size: 14 }) }).children("Rename"),
          MenuItem(menu, { value: "delete", leftSection: TrashIcon(h, { size: 14 }), color: "red" }).children("Delete")
        )
      ]
    })
  )
}

export const Demo = Html.component({
  name: "TreeDocsEditorDemo",
  model: Schema.Struct({
    treeData: Schema.Array(DocNode),
    search: Schema.String,
    tree: TreeState,
    openedActions: Schema.NullOr(Schema.String)
  }),
  message: Msg
}).make({
  init: () => ({
    treeData: docsData,
    search: "",
    tree: createTreeState({
      initialSelectedState: ["components/inputs/button"],
      initialExpandedState: getTreeExpandedState(docsData, ["components", "components/inputs"])
    }, docsData),
    openedActions: null
  }),
  update: ($, message) =>
    Msg.match(message, {
      ChangedTree: ({ tree }) => $.evolve({ tree }),
      UpdatedSearch: ({ value }) =>
        value.trim()
          ? $.evolve({
            search: value,
            tree: (tree) => setExpandedState(tree, getTreeExpandedState(filterTreeData($.model.treeData, value), "*"))
          })
          : $.evolve({ search: value }),
      DroppedNode: (payload) => $.evolve({ treeData: (current) => moveTreeNode(current, payload) }),
      RequestedOpenActions: ({ value }) => $.evolve({ openedActions: value }),
      RequestedCloseActions: () => $.evolve({ openedActions: null })
    }),
  view: (h, model) =>
    h.div.children(
      InlineStyles(h, css),
      TextInput(h, {
        leftSection: MagnifyingGlassIcon(h, { size: 14 }),
        placeholder: "Search docs...",
        mb: "sm",
        value: model.search,
        onChange: (value) => Msg.UpdatedSearch({ value })
      }),
      Tree(h, {
        classNames: { root: "docs-editor-root" },
        data: model.search.trim() ? filterTreeData(model.treeData, model.search) : model.treeData,
        tree: model.tree,
        onTreeChange: (tree) => Msg.ChangedTree({ tree }),
        withLines: true,
        selectOnClick: true,
        clearSelectionOnOutsideClick: true,
        onDragDrop: (payload) => Msg.DroppedNode(payload),
        renderNode: (payload) => Leaf(h, payload, model)
      })
    )
})

export const meta = { centered: true, maxWidth: 360 }
