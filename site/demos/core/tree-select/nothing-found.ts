import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { expandedForValue, type TreeNodeData, TreeSelect } from "mantine-effect"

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
  PickedItem: { value: Schema.NullOr(Schema.String) },
  ToggledFolder: { expanded: Schema.Array(Schema.String) },
  UpdatedSearch: { search: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "TreeSelectNothingFoundDemo",
  model: Schema.Struct({
    value: Schema.NullOr(Schema.String),
    expanded: Schema.Array(Schema.String),
    search: Schema.String,
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: null, expanded: [], search: "", opened: false }),
  update: {
    PickedItem: ($, { value }) => $.evolve({ value }),
    ToggledFolder: ($, { expanded }) => $.evolve({ expanded }),
    UpdatedSearch: ($, { search }) => $.evolve({ search }),
    // Mantine expands the picked node's ancestors as a searchable select opens.
    RequestedOpen: ($) =>
      $.evolve({ opened: true, expanded: (expanded) => expandedForValue(data, $.model.value, expanded) }),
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
      searchable: true,
      searchValue: model.search,
      onSearchChange: (search) => Msg.UpdatedSearch({ search }),
      nothingFoundMessage: "Nothing found...",
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { maxWidth: 340, centered: true }
