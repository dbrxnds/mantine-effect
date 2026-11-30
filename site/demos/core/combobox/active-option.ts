import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  CheckIcon,
  Combobox,
  ComboboxChevron,
  ComboboxDropdown,
  ComboboxOption,
  ComboboxOptions,
  ComboboxTarget,
  Group,
  InputBase,
  InputPlaceholder
} from "mantine-effect"

const groceries = ["🍎 Apples", "🍌 Bananas", "🥦 Broccoli", "🥕 Carrots", "🍫 Chocolate"]

const Msg = UiSchema.TaggedEnum({
  RequestedOpenCombobox: {},
  RequestedCloseCombobox: {},
  PickedComboboxOption: { value: Schema.String }
})

export const Demo = Html.component({
  name: "ComboboxActiveOptionDemo",
  model: Schema.Struct({ opened: Schema.Boolean, value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ opened: false, value: "🥦 Broccoli" }),
  update: {
    RequestedOpenCombobox: ($) => $.evolve({ opened: true }),
    RequestedCloseCombobox: ($) => $.evolve({ opened: false }),
    // The dropdown stays open, highlighting the new active option
    PickedComboboxOption: ($, { value }) => $.evolve({ value })
  },
  view: (h, model) =>
    Combobox(h, {
      opened: model.opened,
      onDropdownOpen: Msg.RequestedOpenCombobox(),
      onDropdownClose: Msg.RequestedCloseCombobox(),
      onOptionSubmit: (value) => Msg.PickedComboboxOption({ value }),
      items: groceries.map((item) => ({ value: item, label: item })),
      // The dropdown opens on the active option
      value: model.value,
      resetSelectionOnOptionHover: true,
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
            groceries.map((item) =>
              ComboboxOption(combobox, { value: item, active: item === model.value }).children(
                Group(h, { gap: "xs" }).children(
                  item === model.value && CheckIcon(h, { size: 12 }),
                  h.span.children(item)
                )
              )
            )
          )
        )
      ]
    })
})

export const meta = { centered: true, maxWidth: 340 }
