import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Popover, PopoverDropdown, PopoverTarget, Select } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  RequestedOpenPopover: {},
  RequestedClosePopover: {},
  PickedFramework: { value: Schema.NullOr(Schema.String) },
  RequestedOpenSelect: {},
  RequestedCloseSelect: {}
})

export const Demo = Html.component({
  name: "PopoverPortalChildrenDemo",
  model: Schema.Struct({
    opened: Schema.Boolean,
    framework: Schema.NullOr(Schema.String),
    selectOpened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ opened: false, framework: null, selectOpened: false }),
  update: ($, message) =>
    Msg.match(message, {
      RequestedOpenPopover: () => $.evolve({ opened: true }),
      RequestedClosePopover: () => $.evolve({ opened: false, selectOpened: false }),
      PickedFramework: ({ value }) => $.evolve({ framework: value, selectOpened: false }),
      RequestedOpenSelect: () => $.evolve({ selectOpened: true }),
      RequestedCloseSelect: () => $.evolve({ selectOpened: false })
    }),
  view: (h, model) =>
    Popover(h, {
      opened: model.opened,
      onChange: (opened) => opened ? Msg.RequestedOpenPopover() : Msg.RequestedClosePopover(),
      width: 300,
      position: "bottom",
      withArrow: true,
      shadow: "md",
      children: (popover) => [
        Button(h, { renderRoot: (root) => PopoverTarget(popover, root) }).children("Toggle popover"),
        PopoverDropdown(popover, { bg: "var(--mantine-color-body)" }).children(
          Select(h, {
            label: "Select within Popover",
            placeholder: "Select within Popover",
            data: ["React", "Angular", "Svelte", "Vue"],
            value: model.framework,
            onChange: (value) => Msg.PickedFramework({ value }),
            dropdownOpened: model.selectOpened,
            onDropdownOpen: Msg.RequestedOpenSelect(),
            onDropdownClose: Msg.RequestedCloseSelect()
          })
        )
      ]
    })
})

export const meta = { centered: true }
