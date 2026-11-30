import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, MultiSelect } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedToggle: {},
  PickedValues: { value: Schema.Array(Schema.String) }
})

export const Demo = Html.component({
  name: "MultiSelectDropdownOpenedDemo",
  model: Schema.Struct({
    dropdownOpened: Schema.Boolean,
    value: Schema.Array(Schema.String)
  }),
  message: Msg
}).make({
  init: () => ({ dropdownOpened: false, value: [] }),
  update: {
    ClickedToggle: ($) => $.evolve({ dropdownOpened: !$.model.dropdownOpened }),
    PickedValues: ($, { value }) => $.evolve({ value })
  },
  view: (h, model) =>
    h.div.children(
      Button(h, { onPress: Msg.ClickedToggle(), mb: "md" }).children("Toggle dropdown"),
      MultiSelect(h, {
        label: "Your favorite library",
        placeholder: "Pick values",
        data: ["React", "Angular", "Vue", "Svelte"],
        value: model.value,
        onChange: (value) => Msg.PickedValues({ value }),
        // Only the button opens and closes the dropdown: no onDropdownOpen/onDropdownClose.
        dropdownOpened: model.dropdownOpened
      })
    )
})

export const meta = { maxWidth: 340, centered: true }
