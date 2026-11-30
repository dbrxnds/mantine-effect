import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { getTreeExpandedState, type TreeNodeData, TreeSelect } from "mantine-effect"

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

const Msg = UiSchema.TaggedEnum({
  PickedItem: { value: Schema.Array(Schema.String) },
  ToggledFolder: { expanded: Schema.Array(Schema.String) },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "TreeSelectCheckStrictlyDemo",
  model: Schema.Struct({
    value: Schema.Array(Schema.String),
    expanded: Schema.Array(Schema.String),
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: [], expanded: Object.keys(getTreeExpandedState(data, "*")), opened: false }),
  update: {
    PickedItem: ($, { value }) => $.evolve({ value }),
    ToggledFolder: ($, { expanded }) => $.evolve({ expanded }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    TreeSelect(h, {
      label: "Select items",
      placeholder: "Pick values",
      data,
      mode: "checkbox",
      checkStrictly: true,
      value: model.value,
      onChange: (value) => Msg.PickedItem({ value }),
      expandedValues: model.expanded,
      onExpandedChange: (expanded) => Msg.ToggledFolder({ expanded }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { maxWidth: 340, centered: true }
