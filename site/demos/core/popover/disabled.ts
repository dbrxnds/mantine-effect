import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Popover, PopoverDropdown, PopoverTarget, Stack, Switch, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  RequestedOpenPopover: {},
  RequestedClosePopover: {},
  ToggledDisabled: { checked: Schema.Boolean }
})

export const Demo = Html.component({
  name: "PopoverDisabledDemo",
  model: Schema.Struct({ opened: Schema.Boolean, disabled: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false, disabled: false }),
  update: ($, message) =>
    Msg.match(message, {
      RequestedOpenPopover: () => $.evolve({ opened: true }),
      RequestedClosePopover: () => $.evolve({ opened: false }),
      ToggledDisabled: ({ checked }) => $.evolve({ disabled: checked })
    }),
  view: (h, model) =>
    Stack(h, { align: "center" }).children(
      Switch(h, {
        label: "Disabled",
        checked: model.disabled,
        onChange: (checked) => Msg.ToggledDisabled({ checked })
      }),
      Popover(h, {
        opened: model.opened,
        onChange: (opened) => opened ? Msg.RequestedOpenPopover() : Msg.RequestedClosePopover(),
        width: 200,
        disabled: model.disabled,
        children: (popover) => [
          Button(h, { renderRoot: (root) => PopoverTarget(popover, root) }).children("Toggle popover"),
          PopoverDropdown(popover).children(
            Text(h, { size: "xs" }).children("Disabled popover dropdown is always hidden")
          )
        ]
      })
    )
})

export const meta = { centered: true }
