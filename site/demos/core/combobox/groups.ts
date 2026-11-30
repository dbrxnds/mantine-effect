import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Combobox,
  ComboboxChevron,
  ComboboxDropdown,
  ComboboxGroup,
  ComboboxOption,
  ComboboxOptions,
  ComboboxTarget,
  InputBase,
  InputPlaceholder
} from "mantine-effect"

const fruits = ["🍎 Apples", "🍌 Bananas", "🍇 Grape"]
const vegetables = ["🥦 Broccoli", "🥕 Carrots", "🥬 Lettuce"]

const Msg = UiSchema.TaggedEnum({
  RequestedOpenCombobox: {},
  RequestedCloseCombobox: {},
  PickedComboboxOption: { value: Schema.String }
})

export const Demo = Html.component({
  name: "ComboboxGroupsDemo",
  model: Schema.Struct({ opened: Schema.Boolean, value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ opened: false, value: null }),
  update: {
    RequestedOpenCombobox: ($) => $.evolve({ opened: true }),
    RequestedCloseCombobox: ($) => $.evolve({ opened: false }),
    PickedComboboxOption: ($, { value }) => $.evolve({ value, opened: false })
  },
  view: (h, model) =>
    Combobox(h, {
      opened: model.opened,
      onDropdownOpen: Msg.RequestedOpenCombobox(),
      onDropdownClose: Msg.RequestedCloseCombobox(),
      onOptionSubmit: (value) => Msg.PickedComboboxOption({ value }),
      // The options the keyboard walks, with their groups
      items: [
        ...fruits.map((item) => ({ value: item, label: item, group: "Fruits" })),
        ...vegetables.map((item) => ({ value: item, label: item, group: "Vegetables" }))
      ],
      value: model.value,
      targetType: "button",
      view: (combobox) => [
        InputBase(h, {
          component: ComboboxTarget(combobox, h.button),
          type: "button",
          pointer: true,
          rightSection: ComboboxChevron(h),
          rightSectionPointerEvents: "none",
          children: model.value || InputPlaceholder(h).children("Pick value")
        }),
        ComboboxDropdown(combobox).children(
          ComboboxOptions(combobox).children(
            ComboboxGroup(combobox, { label: "Fruits" }).children(
              fruits.map((item) => ComboboxOption(combobox, { value: item }).children(item))
            ),
            ComboboxGroup(combobox, { label: "Vegetables" }).children(
              vegetables.map((item) => ComboboxOption(combobox, { value: item }).children(item))
            )
          )
        )
      ]
    })
})

export const meta = { centered: true, maxWidth: 340 }
