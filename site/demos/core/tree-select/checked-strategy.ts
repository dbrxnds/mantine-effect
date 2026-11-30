import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { getTreeExpandedState, Stack, type TreeNodeData, TreeSelect } from "mantine-effect"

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

const Strategy = Schema.Literals(["child", "all", "parent"])
type Strategy = typeof Strategy.Type

const Msg = UiSchema.TaggedEnum({
  PickedItems: { strategy: Strategy, value: Schema.Array(Schema.String) },
  ToggledFolder: { strategy: Strategy, expanded: Schema.Array(Schema.String) },
  RequestedOpen: { strategy: Strategy },
  RequestedClose: { strategy: Strategy }
})

const allExpanded = Object.keys(getTreeExpandedState(data, "*"))

export const Demo = Html.component({
  name: "TreeSelectCheckedStrategyDemo",
  model: Schema.Struct({
    values: Schema.Record(Strategy, Schema.Array(Schema.String)),
    expanded: Schema.Record(Strategy, Schema.Array(Schema.String)),
    // The open dropdown, if any
    opened: Schema.NullOr(Strategy)
  }),
  message: Msg
}).make({
  init: () => ({
    values: { child: [], all: [], parent: [] },
    expanded: { child: allExpanded, all: allExpanded, parent: allExpanded },
    opened: null
  }),
  update: {
    PickedItems: ($, { strategy, value }) => $.evolve({ values: (values) => ({ ...values, [strategy]: value }) }),
    ToggledFolder: ($, { strategy, expanded }) =>
      $.evolve({ expanded: (all) => ({ ...all, [strategy]: expanded }) }),
    RequestedOpen: ($, { strategy }) => $.evolve({ opened: strategy }),
    RequestedClose: ($, { strategy }) =>
      $.evolve({ opened: (opened) => (opened === strategy ? null : opened) })
  },
  view: (h, model) => {
    const select = (strategy: Strategy, label: string) =>
      TreeSelect(h, {
        key: strategy,
        label,
        placeholder: "Pick values",
        data,
        mode: "checkbox",
        checkedStrategy: strategy,
        value: model.values[strategy],
        onChange: (value) => Msg.PickedItems({ strategy, value }),
        expandedValues: model.expanded[strategy],
        onExpandedChange: (expanded) => Msg.ToggledFolder({ strategy, expanded }),
        dropdownOpened: model.opened === strategy,
        onDropdownOpen: Msg.RequestedOpen({ strategy }),
        onDropdownClose: Msg.RequestedClose({ strategy })
      })
    return Stack(h).children(
      select("child", "checkedStrategy: child (default)"),
      select("all", "checkedStrategy: all"),
      select("parent", "checkedStrategy: parent")
    )
  }
})

export const meta = { maxWidth: 340, centered: true, defaultExpanded: false }
