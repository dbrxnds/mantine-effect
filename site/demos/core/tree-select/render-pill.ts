import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { getTreeExpandedState, Group, Pill, type TreeNodeData, TreeSelect, type TreeSelectRenderPillInput } from "mantine-effect"
import { FileTextIcon, FolderSimpleIcon } from "#icons"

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

// `onRemove` is the message that removes the value.
const renderTreePill = <Msg>(h: Html.H<Msg>) =>
({ node, onRemove, disabled, readOnly }: TreeSelectRenderPillInput<Msg>) =>
  Pill(h, { withRemoveButton: !readOnly, onRemove, disabled }).children(
    Group(h, { gap: 4, wrap: "nowrap" }).children(
      node.children || node.hasChildren ? FolderSimpleIcon(h, { size: 12 }) : FileTextIcon(h, { size: 12 }),
      node.label
    )
  )

const Msg = UiSchema.TaggedEnum({
  PickedItem: { value: Schema.Array(Schema.String) },
  ToggledFolder: { expanded: Schema.Array(Schema.String) },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "TreeSelectRenderPillDemo",
  model: Schema.Struct({
    value: Schema.Array(Schema.String),
    expanded: Schema.Array(Schema.String),
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: ["phones", "headphones"], expanded: Object.keys(getTreeExpandedState(data, "*")), opened: false }),
  update: {
    PickedItem: ($, { value }) => $.evolve({ value }),
    ToggledFolder: ($, { expanded }) => $.evolve({ expanded }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    TreeSelect(h, {
      data,
      mode: "checkbox",
      checkedStrategy: "parent",
      label: "Categories",
      placeholder: "Pick categories",
      value: model.value,
      onChange: (value) => Msg.PickedItem({ value }),
      expandedValues: model.expanded,
      onExpandedChange: (expanded) => Msg.ToggledFolder({ expanded }),
      renderPill: renderTreePill(h),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { maxWidth: 340, centered: true, defaultExpanded: false }
