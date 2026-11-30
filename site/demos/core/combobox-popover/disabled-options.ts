import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, ComboboxPopover, ComboboxPopoverTarget } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  RequestedOpenFramework: {},
  RequestedCloseFramework: {},
  PickedFramework: { value: Schema.NullOr(Schema.String) }
})

export const Demo = Html.component({
  name: "ComboboxPopoverDisabledOptionsDemo",
  model: Schema.Struct({ opened: Schema.Boolean, value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ opened: false, value: null }),
  update: {
    RequestedOpenFramework: ($) => $.evolve({ opened: true }),
    RequestedCloseFramework: ($) => $.evolve({ opened: false }),
    PickedFramework: ($, { value }) => $.evolve({ value })
  },
  view: (h, model) =>
    ComboboxPopover(h, {
      data: [
        { value: "react", label: "React" },
        { value: "ng", label: "Angular" },
        { value: "vue", label: "Vue", disabled: true },
        { value: "svelte", label: "Svelte", disabled: true }
      ],
      value: model.value,
      onChange: (value) => Msg.PickedFramework({ value: typeof value === "string" ? value : null }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenFramework(),
      onDropdownClose: Msg.RequestedCloseFramework(),
      children: (combobox) =>
        Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
          .children("Select framework")
    })
})

export const meta = { centered: true }
