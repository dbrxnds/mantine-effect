import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { createTreeState, Group, InlineStyles, type RenderTreeNodePayload, Tree, type TreeNodeData, TreeState } from "mantine-effect"
import { FileCssIcon, FileTsIcon, FolderOpenIcon, FolderSimpleIcon, PackageIcon } from "#icons"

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

// Demo.module.css
const css = `
.files-tree-root {
  font-family: var(--mantine-font-family-monospace);
  font-size: 13px;
}

.files-tree-leaf {
  padding-block: 3px;
  padding-inline-start: calc(var(--label-offset) + 4px);
  padding-inline-end: 4px;

  &[data-selected] {
    font-weight: 700;
    background-color: var(--mantine-color-blue-light) !important;
    color: var(--mantine-color-bright);
  }

  &:hover {
    background-color: light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6));
    color: var(--mantine-color-bright);
  }
}
`

const FileIcon = <Msg>(h: Html.H<Msg>, { name, isFolder, expanded }: {
  readonly name: string
  readonly isFolder: boolean
  readonly expanded: boolean
}) => {
  if (name.endsWith("package.json")) {
    return PackageIcon(h, { size: 14, color: "var(--mantine-color-red-7)" })
  }

  if (name.endsWith(".ts") || name.endsWith(".tsx") || name.endsWith("tsconfig.json")) {
    return FileTsIcon(h, { size: 14, color: "var(--mantine-color-blue-6)" })
  }

  if (name.endsWith(".css")) {
    return FileCssIcon(h, { size: 14, color: "var(--mantine-color-cyan-6)" })
  }

  if (isFolder) {
    return expanded
      ? FolderOpenIcon(h, { color: "var(--mantine-color-yellow-9)", size: 14 })
      : FolderSimpleIcon(h, { color: "var(--mantine-color-yellow-9)", size: 14 })
  }

  return null
}

const Leaf = <Msg>(h: Html.H<Msg>, { node, expanded, hasChildren, label }: RenderTreeNodePayload<Msg>) =>
  label(Group(h, { gap: 6, className: "files-tree-leaf" })).children(
    FileIcon(h, { name: node.value, isFolder: hasChildren, expanded }),
    h.span.children(node.label)
  )

const Msg = UiSchema.TaggedEnum({ ChangedTree: { tree: TreeState } })

export const Demo = Html.component({
  name: "TreeFilesDemo",
  model: Schema.Struct({ tree: TreeState }),
  message: Msg
}).make({
  init: () => ({ tree: createTreeState({}, data) }),
  update: ($, message) => Msg.match(message, { ChangedTree: ({ tree }) => $.evolve({ tree }) }),
  view: (h, model) =>
    h.div.children(
      InlineStyles(h, css),
      Tree(h, {
        classNames: { root: "files-tree-root" },
        selectOnClick: true,
        clearSelectionOnOutsideClick: true,
        withLines: true,
        data,
        tree: model.tree,
        onTreeChange: (tree) => Msg.ChangedTree({ tree }),
        renderNode: (payload) => Leaf(h, payload)
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
