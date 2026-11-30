import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Button,
  Combobox,
  ComboboxDropdown,
  ComboboxOption,
  ComboboxOptions,
  ComboboxTarget,
  renderInputBase
} from "mantine-effect"

const groceries = ["🍎 Apples", "🍌 Bananas", "🥦 Broccoli", "🥕 Carrots", "🍫 Chocolate"]

const Msg = UiSchema.TaggedEnum({
  ClickedToggle: {},
  UpdatedText: { text: Schema.String }
})

export const Demo = Html.component({
  name: "ComboboxControlledDropdownDemo",
  model: Schema.Struct({ opened: Schema.Boolean, text: Schema.String }),
  message: Msg
}).make({
  init: () => ({ opened: false, text: "" }),
  update: {
    ClickedToggle: ($) => $.evolve({ opened: (opened) => !opened }),
    UpdatedText: ($, { text }) => $.evolve({ text })
  },
  view: (h, model) =>
    h.div.children(
      Button(h, { mb: "md", onPress: Msg.ClickedToggle() }).children("Toggle dropdown"),
      // No onDropdownOpen or onDropdownClose: only the button opens and closes the dropdown
      Combobox(h, {
        opened: model.opened,
        items: groceries.map((item) => ({ value: item, label: item })),
        search: model.text,
        onSearchChange: (text) => Msg.UpdatedText({ text }),
        view: (combobox) => [
          renderInputBase(h, ComboboxTarget(combobox, h.input), {
            theme: combobox.theme,
            label: "Autocomplete",
            description: "Dropdown is opened/closed when button is clicked"
          }, { staticSelector: "TextInput", fieldAttrs: { placeholder: "Click button to toggle dropdown" } }).root,
          ComboboxDropdown(combobox).children(
            ComboboxOptions(combobox).children(
              groceries.map((item) => ComboboxOption(combobox, { value: item }).children(item))
            )
          )
        ]
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
