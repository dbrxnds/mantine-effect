import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Combobox,
  ComboboxDropdown,
  ComboboxEmpty,
  ComboboxOption,
  ComboboxOptions,
  ComboboxTarget,
  renderInputBase
} from "mantine-effect"

const groceries = ["🍎 Apples", "🍌 Bananas", "🥦 Broccoli", "🥕 Carrots", "🍫 Chocolate"]

const Msg = UiSchema.TaggedEnum({
  RequestedOpenCombobox: {},
  RequestedCloseCombobox: {},
  PickedComboboxOption: { value: Schema.String },
  UpdatedValue: { value: Schema.String }
})

export const Demo = Html.component({
  name: "ComboboxSelectFirstOptionDemo",
  model: Schema.Struct({ opened: Schema.Boolean, value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ opened: false, value: "" }),
  update: {
    RequestedOpenCombobox: ($) => $.evolve({ opened: true }),
    RequestedCloseCombobox: ($) => $.evolve({ opened: false }),
    PickedComboboxOption: ($, { value }) => $.evolve({ value, opened: false }),
    UpdatedValue: ($, { value }) => $.evolve({ value, opened: true })
  },
  view: (h, model) => {
    const shouldFilterOptions = !groceries.some((item) => item === model.value)
    const filteredOptions = shouldFilterOptions
      ? groceries.filter((item) => item.toLowerCase().includes(model.value.toLowerCase().trim()))
      : groceries

    return Combobox(h, {
      opened: model.opened,
      onDropdownOpen: Msg.RequestedOpenCombobox(),
      onDropdownClose: Msg.RequestedCloseCombobox(),
      onOptionSubmit: (value) => Msg.PickedComboboxOption({ value }),
      items: filteredOptions.map((item) => ({ value: item, label: item })),
      search: model.value,
      onSearchChange: (value) => Msg.UpdatedValue({ value }),
      // Each change of the text selects the first option
      selectFirstOptionOnChange: true,
      openOnInputClick: true,
      view: (combobox) => {
        const options = filteredOptions.map((item) => ComboboxOption(combobox, { value: item }).children(item))

        return [
          renderInputBase(h, ComboboxTarget(combobox, h.input).on("focus", Msg.RequestedOpenCombobox()), {
            theme: combobox.theme,
            label: "Pick value or type anything"
          }, { staticSelector: "TextInput", fieldAttrs: { placeholder: "Pick value or type anything" } }).root,
          ComboboxDropdown(combobox).children(
            ComboboxOptions(combobox).children(
              options.length === 0 ? ComboboxEmpty(combobox).children("Nothing found") : options
            )
          )
        ]
      }
    })
  }
})

export const meta = { centered: true, maxWidth: 340 }
