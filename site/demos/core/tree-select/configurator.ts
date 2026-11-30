import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { type TreeNodeData, TreeSelect } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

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
  RequestedOpen: {},
  RequestedClose: {}
})

// The configured TreeSelect, with a Model of its own so the dropdown opens
const Picker = Html.component({
  name: "TreeSelectConfiguratorDemo",
  props: Schema.Struct({
    variant: Schema.String,
    size: Schema.String,
    radius: Schema.String,
    label: Schema.String,
    withAsterisk: Schema.Boolean,
    description: Schema.String,
    error: Schema.String
  }),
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
    TreeSelect(h, {
      ...h.props,
      placeholder: "Pick value",
      data,
      value: model.value,
      onChange: (value) => Msg.PickedItem({ value }),
      expandedValues: model.expanded,
      onExpandedChange: (expanded) => Msg.ToggledFolder({ expanded }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Picker(h, {
      props: {
        variant: props.variant,
        size: props.size,
        radius: props.radius,
        label: props.label,
        withAsterisk: props.withAsterisk,
        description: props.description,
        error: props.error
      }
    }),
  code: `
import { TreeSelect } from "mantine-effect"

// \`data\`, the Model and the messages as in the usage demo
const view = (h, model) =>
  TreeSelect(h, {
    placeholder: "Pick value",
    data{{, props}},
    value: model.value,
    onChange: (value) => Msg.PickedItem({ value }),
    expandedValues: model.expanded,
    onExpandedChange: (expanded) => Msg.ToggledFolder({ expanded }),
    dropdownOpened: model.opened,
    onDropdownOpen: Msg.RequestedOpen(),
    onDropdownClose: Msg.RequestedClose()
  })
`,
  controls: [
    {
      prop: "variant",
      type: "select",
      initialValue: "default",
      libraryValue: "default",
      data: ["default", "filled", "unstyled"]
    },
    { prop: "size", type: "size", initialValue: "sm", libraryValue: "sm" },
    { prop: "radius", type: "size", initialValue: "sm", libraryValue: "sm" },
    { prop: "label", type: "string", initialValue: "Input label", libraryValue: "" },
    { prop: "withAsterisk", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "description", type: "string", initialValue: "Input description", libraryValue: "" },
    { prop: "error", type: "string", initialValue: "", libraryValue: "" }
  ]
}

export const meta = { maxWidth: 340, centered: true }
