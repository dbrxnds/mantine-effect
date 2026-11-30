import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Combobox, ComboboxEventsTarget, ComboboxOption, ComboboxOptions, renderInputBase } from "mantine-effect"

const items = ["First", "Second", "Third"]

const Msg = UiSchema.TaggedEnum({
  PickedComboboxOption: { value: Schema.String },
  UpdatedValue: { value: Schema.String }
})

export const Demo = Html.component({
  name: "ComboboxNoDropdownDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: {
    PickedComboboxOption: ($, { value }) => $.evolve({ value }),
    UpdatedValue: ($, { value }) => $.evolve({ value })
  },
  view: (h, model) =>
    h.div.children(Combobox(h, {
      // The options are always shown, so the list is always open
      opened: true,
      onOptionSubmit: (value) => Msg.PickedComboboxOption({ value }),
      items: items.map((item) => ({ value: item, label: item })),
      search: model.value,
      onSearchChange: (value) => Msg.UpdatedValue({ value }),
      view: (combobox) => [
        renderInputBase(h, ComboboxEventsTarget(combobox, h.input), { theme: combobox.theme }, {
          staticSelector: "TextInput",
          fieldAttrs: { placeholder: "Pick value" }
        }).root,
        ComboboxOptions(combobox, { mt: "sm" }).children(
          items.map((item) => ComboboxOption(combobox, { value: item }).children(item))
        )
      ]
    }))
})

export const meta = { centered: true, maxWidth: 340 }
