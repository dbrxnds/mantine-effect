import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { InlineStyles, type TreeNodeData, TreeSelect } from "mantine-effect"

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

// Demo.module.css of Mantine's demo, with the classes passed in `classNames`
const css = `
.demo-dropdown {
  border-top-right-radius: 0;
  border-top-left-radius: 0;
  border-color: light-dark(var(--mantine-color-gray-4), var(--mantine-color-dark-4));
  border-top: 0;
}

.demo-input {
  transition: none;

  &[data-expanded] {
    border-color: light-dark(var(--mantine-color-gray-4), var(--mantine-color-dark-4));
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }
}`

const classes = { dropdown: "demo-dropdown", input: "demo-input" }

const Msg = UiSchema.TaggedEnum({
  PickedItem: { value: Schema.NullOr(Schema.String) },
  ToggledFolder: { expanded: Schema.Array(Schema.String) },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "TreeSelectDropdownOffsetDemo",
  model: Schema.Struct({
    value: Schema.NullOr(Schema.String),
    expanded: Schema.Array(Schema.String),
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: null, expanded: [], opened: false }),
  update: {
    PickedItem: ($, { value }) => $.evolve({ value }),
    ToggledFolder: ($, { expanded }) => $.evolve({ expanded }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    h.div.children(
      InlineStyles(h, css),
      TreeSelect(h, {
        label: "Your favorite item",
        placeholder: "Pick value",
        data,
        value: model.value,
        onChange: (value) => Msg.PickedItem({ value }),
        expandedValues: model.expanded,
        onExpandedChange: (expanded) => Msg.ToggledFolder({ expanded }),
        classNames: classes,
        comboboxProps: { position: "bottom", middlewares: { flip: false, shift: false }, offset: 0 },
        dropdownOpened: model.opened,
        onDropdownOpen: Msg.RequestedOpen(),
        onDropdownClose: Msg.RequestedClose()
      })
    )
})

export const meta = { maxWidth: 340, centered: true }
