import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, type TreeNodeData, TreeSelect } from "mantine-effect"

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
  ClickedToggle: {},
  PickedItem: { value: Schema.NullOr(Schema.String) },
  ToggledFolder: { expanded: Schema.Array(Schema.String) }
})

export const Demo = Html.component({
  name: "TreeSelectDropdownOpenedDemo",
  model: Schema.Struct({
    dropdownOpened: Schema.Boolean,
    value: Schema.NullOr(Schema.String),
    expanded: Schema.Array(Schema.String)
  }),
  message: Msg
}).make({
  init: () => ({ dropdownOpened: false, value: null, expanded: [] }),
  update: {
    ClickedToggle: ($) => $.evolve({ dropdownOpened: (opened) => !opened }),
    PickedItem: ($, { value }) => $.evolve({ value }),
    ToggledFolder: ($, { expanded }) => $.evolve({ expanded })
  },
  // No onDropdownOpen/onDropdownClose: only the button opens and closes the dropdown
  view: (h, model) =>
    h.div.children(
      Button(h, { mb: "md", onPress: Msg.ClickedToggle() }).children("Toggle dropdown"),
      TreeSelect(h, {
        label: "Your favorite item",
        placeholder: "Pick value",
        data,
        value: model.value,
        onChange: (value) => Msg.PickedItem({ value }),
        expandedValues: model.expanded,
        onExpandedChange: (expanded) => Msg.ToggledFolder({ expanded }),
        dropdownOpened: model.dropdownOpened
      })
    )
})

export const meta = { maxWidth: 340, centered: true }
