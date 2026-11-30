import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  collapseAllNodes,
  createTreeState,
  defaultTreeNodeFilter,
  getTreeExpandedState,
  Group,
  Highlight,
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

function getMatchingAncestors(nodes: ReadonlyArray<TreeNodeData>, query: string): Array<string> {
  const result: Array<string> = []
  for (const node of nodes) {
    const childMatches = node.children ? getMatchingAncestors(node.children, query) : []
    if (defaultTreeNodeFilter(query, node) || childMatches.length > 0) {
      result.push(node.value, ...childMatches)
    }
  }
  return result
}

const Msg = UiSchema.TaggedEnum({
  ChangedTree: { tree: TreeState },
  UpdatedSearch: { value: Schema.String }
})

export const Demo = Html.component({
  name: "TreeSearchHighlightDemo",
  model: Schema.Struct({ search: Schema.String, tree: TreeState }),
  message: Msg
}).make({
  init: () => ({ search: "", tree: createTreeState({ initialExpandedState: getTreeExpandedState(data, []) }, data) }),
  update: ($, message) =>
    Msg.match(message, {
      ChangedTree: ({ tree }) => $.evolve({ tree }),
      UpdatedSearch: ({ value }) =>
        $.evolve({
          search: value,
          tree: (tree) =>
            value.trim()
              ? setExpandedState(tree, getTreeExpandedState(data, getMatchingAncestors(data, value)))
              : collapseAllNodes(tree)
        })
    }),
  view: (h, model) =>
    h.div.children(
      TextInput(h, {
        placeholder: "Search...",
        mb: "sm",
        value: model.search,
        onChange: (value) => Msg.UpdatedSearch({ value })
      }),
      Tree(h, {
        data,
        tree: model.tree,
        onTreeChange: (tree) => Msg.ChangedTree({ tree }),
        withLines: true,
        renderNode: ({ node, label, hasChildren, expanded }) => {
          const text = typeof node.label === "string" ? node.label : node.value
          return label(Group(h, { gap: 6 })).children(
            hasChildren
              ? expanded
                ? FolderOpenIcon(h, { size: 14, style: "opacity: 0.75" })
                : FolderSimpleIcon(h, { size: 14, style: "opacity: 0.75" })
              : FileTextIcon(h, { size: 14, style: "opacity: 0.75" }),
            Highlight(h, { highlight: model.search, component: "span", children: text })
          )
        }
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
