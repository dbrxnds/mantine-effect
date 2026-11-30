import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  collapseAllNodes,
  createTreeState,
  filterTreeData,
  getTreeExpandedState,
  Group,
  type RenderTreeNodePayload,
  setExpandedState,
  TextInput,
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
          { label: "Button.tsx", value: "src/components/Button.tsx" },
          { label: "Input.tsx", value: "src/components/Input.tsx" }
        ]
      },
      {
        label: "hooks",
        value: "src/hooks",
        children: [
          { label: "use-debounce.ts", value: "src/hooks/use-debounce.ts" },
          { label: "use-media-query.ts", value: "src/hooks/use-media-query.ts" }
        ]
      }
    ]
  },
  {
    label: "public",
    value: "public",
    children: [
      { label: "favicon.ico", value: "public/favicon.ico" },
      { label: "logo.svg", value: "public/logo.svg" }
    ]
  },
  { label: "package.json", value: "package.json" },
  { label: "tsconfig.json", value: "tsconfig.json" }
]

// A fuzzy filter: the query's characters appear in the label in order, as
// "btn" in "Button.tsx". Any matcher, fuse.js included, plugs in the same way.
const fuzzyFilter = (query: string, node: TreeNodeData): boolean => {
  const label = (typeof node.label === "string" ? node.label : node.value).toLowerCase()
  let index = 0
  for (const char of query.toLowerCase().trim()) {
    index = label.indexOf(char, index)
    if (index === -1) {
      return false
    }
    index++
  }
  return true
}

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
  UpdatedSearch: { value: Schema.String }
})

export const Demo = Html.component({
  name: "TreeSearchFuzzyDemo",
  model: Schema.Struct({ search: Schema.String, tree: TreeState }),
  message: Msg
}).make({
  init: () => ({ search: "", tree: createTreeState({}, data) }),
  update: ($, message) =>
    Msg.match(message, {
      ChangedTree: ({ tree }) => $.evolve({ tree }),
      UpdatedSearch: ({ value }) =>
        $.evolve({
          search: value,
          tree: (tree) =>
            value.trim()
              ? setExpandedState(tree, getTreeExpandedState(filterTreeData(data, value, fuzzyFilter), "*"))
              : collapseAllNodes(tree)
        })
    }),
  view: (h, model) =>
    h.div.children(
      TextInput(h, {
        placeholder: "Fuzzy search...",
        mb: "sm",
        value: model.search,
        onChange: (value) => Msg.UpdatedSearch({ value })
      }),
      Tree(h, {
        data: filterTreeData(data, model.search, fuzzyFilter),
        tree: model.tree,
        onTreeChange: (tree) => Msg.ChangedTree({ tree }),
        withLines: true,
        renderNode: (payload) => Leaf(h, payload)
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
