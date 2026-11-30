import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Duration, Effect, Schema } from "effect"
import {
  createTreeState,
  finishNodeLoading,
  Group,
  mergeAsyncChildren,
  type RenderTreeNodePayload,
  Tree,
  TreeState
} from "mantine-effect"
import { FileTextIcon, FolderOpenIcon, FolderSimpleIcon } from "#icons"

// The data lives in the Model, so its nodes are a Schema.
interface FileNode {
  readonly label: string
  readonly value: string
  readonly hasChildren?: boolean | undefined
  readonly children?: ReadonlyArray<FileNode> | undefined
}

const FileNode: Schema.Codec<FileNode> = Schema.Struct({
  label: Schema.String,
  value: Schema.String,
  hasChildren: Schema.optional(Schema.Boolean),
  children: Schema.optional(Schema.Array(Schema.suspend((): Schema.Codec<FileNode> => FileNode)))
})

const initialData: ReadonlyArray<FileNode> = [
  { label: "Documents", value: "documents", hasChildren: true },
  { label: "Photos", value: "photos", hasChildren: true },
  { label: "README.md", value: "readme" }
]

const Msg = UiSchema.TaggedEnum({
  ChangedTree: { tree: TreeState },
  RequestedLoadChildren: { value: Schema.String },
  CompletedFetchChildren: { value: Schema.String, children: Schema.Array(FileNode) }
})

// Simulates an API call to load children
const FetchChildren = Command.make(
  "FetchChildren",
  { args: { parentValue: Schema.String } },
  ({ parentValue }) =>
    Effect.as(
      Effect.sleep(Duration.seconds(1)),
      Msg.CompletedFetchChildren({
        value: parentValue,
        children: [
          { label: `${parentValue}/file-1.txt`, value: `${parentValue}/file-1.txt` },
          { label: `${parentValue}/file-2.txt`, value: `${parentValue}/file-2.txt` },
          { label: `${parentValue}/subfolder`, value: `${parentValue}/subfolder`, hasChildren: true }
        ]
      })
    )
)

const Leaf = <Msg>(h: Html.H<Msg>, { node, expanded, hasChildren, label }: RenderTreeNodePayload<Msg>) =>
  label(Group(h, { gap: 6, wrap: "nowrap" })).children(
    hasChildren
      ? expanded
        ? FolderOpenIcon(h, { size: 14, style: "flex-shrink: 0; opacity: 0.75" })
        : FolderSimpleIcon(h, { size: 14, style: "flex-shrink: 0; opacity: 0.75" })
      : FileTextIcon(h, { size: 14, style: "flex-shrink: 0; opacity: 0.75" }),
    h.span.style({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }).children(node.label)
  )

export const Demo = Html.component({
  name: "TreeAsyncLoadingDemo",
  model: Schema.Struct({ data: Schema.Array(FileNode), tree: TreeState }),
  message: Msg
}).make({
  init: () => ({ data: initialData, tree: createTreeState({}, initialData) }),
  update: ($, message) =>
    Msg.match(message, {
      // Expanding a node with `hasChildren` marks it loading in the new state…
      ChangedTree: ({ tree }) => $.evolve({ tree }),
      // …and asks for its children.
      RequestedLoadChildren: ({ value }) => $.run(FetchChildren.make({ parentValue: value })),
      CompletedFetchChildren: ({ value, children }) =>
        $.evolve({
          data: (data) => mergeAsyncChildren(data, value, children),
          tree: (tree) => finishNodeLoading(tree, value)
        })
    }),
  view: (h, model) =>
    Tree(h, {
      data: model.data,
      tree: model.tree,
      onTreeChange: (tree) => Msg.ChangedTree({ tree }),
      onLoadChildren: (value) => Msg.RequestedLoadChildren({ value }),
      withLines: true,
      renderNode: (payload) => Leaf(h, payload)
    })
})

export const meta = { centered: true, maxWidth: 340 }
