import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, ComboboxPopover, ComboboxPopoverTarget, Stack } from "mantine-effect"

const Picker = Schema.Literals(["first", "second"])

const Msg = UiSchema.TaggedEnum({
  RequestedOpenFramework: { picker: Picker },
  RequestedCloseFramework: { picker: Picker },
  PickedFramework: { picker: Picker, value: Schema.NullOr(Schema.String) }
})

export const Demo = Html.component({
  name: "ComboboxPopoverAllowDeselectDemo",
  model: Schema.Struct({
    opened: Schema.NullOr(Picker),
    value1: Schema.NullOr(Schema.String),
    value2: Schema.NullOr(Schema.String)
  }),
  message: Msg
}).make({
  init: () => ({ opened: null, value1: "React", value2: "React" }),
  update: {
    RequestedOpenFramework: ($, { picker }) => $.evolve({ opened: picker }),
    RequestedCloseFramework: ($, { picker }) => $.evolve({ opened: (opened) => (opened === picker ? null : opened) }),
    PickedFramework: ($, { picker, value }) => (picker === "first" ? $.evolve({ value1: value }) : $.evolve({ value2: value }))
  },
  view: (h, model) =>
    Stack(h).children(
      ComboboxPopover(h, {
        key: "first",
        data: ["React", "Angular", "Vue", "Svelte"],
        value: model.value1,
        onChange: (value) => Msg.PickedFramework({ picker: "first", value: typeof value === "string" ? value : null }),
        allowDeselect: false,
        dropdownOpened: model.opened === "first",
        onDropdownOpen: Msg.RequestedOpenFramework({ picker: "first" }),
        onDropdownClose: Msg.RequestedCloseFramework({ picker: "first" }),
        children: (combobox) =>
          Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
            .children(model.value1 || "Cannot deselect")
      }),
      ComboboxPopover(h, {
        key: "second",
        data: ["React", "Angular", "Vue", "Svelte"],
        value: model.value2,
        onChange: (value) => Msg.PickedFramework({ picker: "second", value: typeof value === "string" ? value : null }),
        allowDeselect: true,
        dropdownOpened: model.opened === "second",
        onDropdownOpen: Msg.RequestedOpenFramework({ picker: "second" }),
        onDropdownClose: Msg.RequestedCloseFramework({ picker: "second" }),
        children: (combobox) =>
          Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
            .children(model.value2 || "Can deselect (default)")
      })
    )
})

export const meta = { centered: true }
