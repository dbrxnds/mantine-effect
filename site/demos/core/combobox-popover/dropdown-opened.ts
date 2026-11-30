import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, ComboboxPopover, ComboboxPopoverTarget, Group } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedToggle: {},
  PickedFramework: { value: Schema.NullOr(Schema.String) }
})

export const Demo = Html.component({
  name: "ComboboxPopoverDropdownOpenedDemo",
  model: Schema.Struct({ dropdownOpened: Schema.Boolean, value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ dropdownOpened: false, value: null }),
  update: {
    ClickedToggle: ($) => $.evolve({ dropdownOpened: (opened) => !opened }),
    PickedFramework: ($, { value }) => $.evolve({ value })
  },
  // Only the button opens and closes the dropdown: there is no
  // `onDropdownOpen` or `onDropdownClose`, so the dropdown's own requests are ignored.
  view: (h, model) =>
    Group(h).children(
      Button(h, { onPress: Msg.ClickedToggle() }).children("Toggle dropdown"),
      ComboboxPopover(h, {
        data: ["React", "Angular", "Vue", "Svelte"],
        value: model.value,
        onChange: (value) => Msg.PickedFramework({ value: typeof value === "string" ? value : null }),
        dropdownOpened: model.dropdownOpened,
        children: (combobox) =>
          Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
            .children("Select framework")
      })
    )
})

export const meta = { centered: true }
