import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Autocomplete } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedToggle: {},
  UpdatedValue: { value: Schema.String }
})

export const Demo = Html.component({
  name: "AutocompleteDropdownOpenedDemo",
  model: Schema.Struct({
    dropdownOpened: Schema.Boolean,
    value: Schema.String
  }),
  message: Msg
}).make({
  init: () => ({ dropdownOpened: false, value: "" }),
  update: {
    ClickedToggle: ($) => $.evolve({ dropdownOpened: !$.model.dropdownOpened }),
    UpdatedValue: ($, { value }) => $.evolve({ value })
  },
  view: (h, model) =>
    h.div.children(
      Button(h, { onPress: Msg.ClickedToggle(), mb: "md" }).children("Toggle dropdown"),
      Autocomplete(h, {
        label: "Your favorite library",
        placeholder: "Pick value or enter anything",
        data: ["React", "Angular", "Vue", "Svelte"],
        value: model.value,
        onChange: (value) => Msg.UpdatedValue({ value }),
        // Only the button opens and closes the dropdown: no onDropdownOpen/onDropdownClose.
        dropdownOpened: model.dropdownOpened
      })
    )
})

export const meta = { maxWidth: 340, centered: true }
