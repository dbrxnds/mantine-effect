import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { getTreeExpandedState, Group, Text, type TreeNodeData, TreeSelect, type TreeSelectRenderNodePayload } from "mantine-effect"
import { FileTextIcon, FolderOpenIcon, FolderSimpleIcon } from "#icons"

const data: ReadonlyArray<TreeNodeData> = [
  {
    value: "electronics",
    label: "Electronics",
    children: [
      {
        value: "phones",
        label: "Phones",
        children: [
          { value: "iphone", label: "iPhone" },
          { value: "samsung", label: "Samsung Galaxy" },
          { value: "pixel", label: "Google Pixel" }
        ]
      },
      {
        value: "laptops",
        label: "Laptops",
        children: [
          { value: "macbook", label: "MacBook" },
          { value: "thinkpad", label: "ThinkPad" }
        ]
      },
      { value: "headphones", label: "Headphones" }
    ]
  },
  {
    value: "groceries",
    label: "Groceries",
    children: [
      {
        value: "fruits",
        label: "Fruits",
        children: [
          { value: "apples", label: "Apples" },
          { value: "bananas", label: "Bananas" }
        ]
      },
      {
        value: "vegetables",
        label: "Vegetables",
        children: [
          { value: "carrots", label: "Carrots" },
          { value: "broccoli", label: "Broccoli" }
        ]
      }
    ]
  },
  { value: "books", label: "Books" },
  { value: "toys", label: "Toys" }
]

const renderTreeNode = <Msg>(h: Html.H<Msg>) =>
({ node, hasChildren, expanded }: TreeSelectRenderNodePayload<Msg>) =>
  Group(h, { gap: "xs" }).children(
    hasChildren
      ? expanded
        ? FolderOpenIcon(h, { color: "var(--mantine-color-yellow-9)", size: 16 })
        : FolderSimpleIcon(h, { color: "var(--mantine-color-yellow-9)", size: 16 })
      : FileTextIcon(h, { size: 16 }),
    Text(h, { size: "sm" }).children(node.label)
  )

const Msg = UiSchema.TaggedEnum({
  PickedItem: { value: Schema.NullOr(Schema.String) },
  ToggledFolder: { expanded: Schema.Array(Schema.String) },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "TreeSelectRenderNodeDemo",
  model: Schema.Struct({
    value: Schema.NullOr(Schema.String),
    expanded: Schema.Array(Schema.String),
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: null, expanded: Object.keys(getTreeExpandedState(data, "*")), opened: false }),
  update: {
    PickedItem: ($, { value }) => $.evolve({ value }),
    ToggledFolder: ($, { expanded }) => $.evolve({ expanded }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    TreeSelect(h, {
      label: "Your favorite item",
      placeholder: "Pick value",
      data,
      value: model.value,
      onChange: (value) => Msg.PickedItem({ value }),
      expandedValues: model.expanded,
      onExpandedChange: (expanded) => Msg.ToggledFolder({ expanded }),
      renderNode: renderTreeNode(h),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { maxWidth: 340, centered: true, defaultExpanded: false }
