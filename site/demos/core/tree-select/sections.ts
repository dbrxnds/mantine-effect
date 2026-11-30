import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { type TreeNodeData, TreeSelect } from "mantine-effect"
import { SquaresFourIcon } from "#icons"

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
  PickedItem: { select: Schema.String, value: Schema.NullOr(Schema.String) },
  ToggledFolder: { select: Schema.String, expanded: Schema.Array(Schema.String) },
  RequestedOpen: { select: Schema.String },
  RequestedClose: { select: Schema.String }
})

export const Demo = Html.component({
  name: "TreeSelectSectionsDemo",
  model: Schema.Struct({
    values: Schema.Record(Schema.String, Schema.NullOr(Schema.String)),
    expanded: Schema.Record(Schema.String, Schema.Array(Schema.String)),
    // The open dropdown, if any
    opened: Schema.NullOr(Schema.String)
  }),
  message: Msg
}).make({
  init: () => ({ values: {}, expanded: {}, opened: null }),
  update: {
    PickedItem: ($, { select, value }) => $.evolve({ values: (values) => ({ ...values, [select]: value }) }),
    ToggledFolder: ($, { select, expanded }) =>
      $.evolve({ expanded: (all) => ({ ...all, [select]: expanded }) }),
    RequestedOpen: ($, { select }) => $.evolve({ opened: select }),
    RequestedClose: ($, { select }) => $.evolve({ opened: (opened) => (opened === select ? null : opened) })
  },
  view: (h, model) => {
    const state = (select: "left" | "right") => ({
      key: select,
      data,
      value: model.values[select] ?? null,
      onChange: (value: string | null) => Msg.PickedItem({ select, value }),
      expandedValues: model.expanded[select] ?? [],
      onExpandedChange: (expanded: ReadonlyArray<string>) => Msg.ToggledFolder({ select, expanded }),
      dropdownOpened: model.opened === select,
      onDropdownOpen: Msg.RequestedOpen({ select }),
      onDropdownClose: Msg.RequestedClose({ select })
    })
    const icon = SquaresFourIcon(h, { size: 16 })
    return h.div.children(
      TreeSelect(h, {
        ...state("left"),
        leftSectionPointerEvents: "none",
        leftSection: icon,
        label: "Your favorite item",
        placeholder: "Your favorite item"
      }),
      TreeSelect(h, {
        ...state("right"),
        mt: "md",
        rightSectionPointerEvents: "none",
        rightSection: icon,
        label: "Your favorite item",
        placeholder: "Your favorite item"
      })
    )
  }
})

export const meta = { maxWidth: 340, centered: true }
