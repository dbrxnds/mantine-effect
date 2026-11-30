import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, ComboboxPopover, ComboboxPopoverTarget } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  RequestedOpenTechnology: {},
  RequestedCloseTechnology: {},
  PickedTechnology: { value: Schema.NullOr(Schema.String) }
})

export const Demo = Html.component({
  name: "ComboboxPopoverGroupsDemo",
  model: Schema.Struct({ opened: Schema.Boolean, value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ opened: false, value: null }),
  update: {
    RequestedOpenTechnology: ($) => $.evolve({ opened: true }),
    RequestedCloseTechnology: ($) => $.evolve({ opened: false }),
    PickedTechnology: ($, { value }) => $.evolve({ value })
  },
  view: (h, model) =>
    ComboboxPopover(h, {
      data: [
        { group: "Frontend", items: ["React", "Angular", "Vue"] },
        { group: "Backend", items: ["Node.js", "Django", "Rails"] }
      ],
      value: model.value,
      onChange: (value) => Msg.PickedTechnology({ value: typeof value === "string" ? value : null }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenTechnology(),
      onDropdownClose: Msg.RequestedCloseTechnology(),
      children: (combobox) =>
        Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
          .children(model.value || "Select technology")
    })
})

export const meta = { centered: true }
