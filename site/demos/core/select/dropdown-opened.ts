import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Select } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedToggle: {},
  PickedValue: { value: Schema.NullOr(Schema.String) }
})

export const Demo = Html.component({
  name: "SelectDropdownOpenedDemo",
  model: Schema.Struct({
    dropdownOpened: Schema.Boolean,
    value: Schema.NullOr(Schema.String)
  }),
  message: Msg
}).make({
  init: () => ({ dropdownOpened: false, value: null }),
  update: {
    ClickedToggle: ($) => $.evolve({ dropdownOpened: !$.model.dropdownOpened }),
    PickedValue: ($, { value }) => $.evolve({ value })
  },
  view: (h, model) =>
    h.div.children(
      Button(h, { onPress: Msg.ClickedToggle(), mb: "md" }).children("Toggle dropdown"),
      Select(h, {
        label: "Your favorite library",
        placeholder: "Pick value",
        data: ["React", "Angular", "Vue", "Svelte"],
        value: model.value,
        onChange: (value) => Msg.PickedValue({ value }),
        // Only the button opens and closes the dropdown: no onDropdownOpen/onDropdownClose.
        dropdownOpened: model.dropdownOpened
      })
    )
})

export const meta = { maxWidth: 340, centered: true }
