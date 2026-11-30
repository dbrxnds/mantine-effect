import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Popover, PopoverDropdown, PopoverTarget, TextInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  RequestedOpenPopover: {},
  RequestedClosePopover: {},
  UpdatedName: { value: Schema.String },
  UpdatedEmail: { value: Schema.String }
})

export const Demo = Html.component({
  name: "PopoverFormDemo",
  model: Schema.Struct({ opened: Schema.Boolean, name: Schema.String, email: Schema.String }),
  message: Msg
}).make({
  init: () => ({ opened: false, name: "", email: "" }),
  update: ($, message) =>
    Msg.match(message, {
      RequestedOpenPopover: () => $.evolve({ opened: true }),
      RequestedClosePopover: () => $.evolve({ opened: false }),
      UpdatedName: ({ value }) => $.evolve({ name: value }),
      UpdatedEmail: ({ value }) => $.evolve({ email: value })
    }),
  view: (h, model) =>
    Popover(h, {
      opened: model.opened,
      onChange: (opened) => opened ? Msg.RequestedOpenPopover() : Msg.RequestedClosePopover(),
      width: 300,
      trapFocus: true,
      position: "bottom",
      withArrow: true,
      shadow: "md",
      children: (popover) => [
        Button(h, { renderRoot: (root) => PopoverTarget(popover, root) }).children("Toggle popover"),
        PopoverDropdown(popover).children(
          TextInput(h, {
            label: "Name",
            placeholder: "Name",
            size: "xs",
            value: model.name,
            onChange: (value) => Msg.UpdatedName({ value })
          }),
          TextInput(h, {
            label: "Email",
            placeholder: "john@doe.com",
            size: "xs",
            mt: "xs",
            value: model.email,
            onChange: (value) => Msg.UpdatedEmail({ value })
          })
        )
      ]
    })
})

export const meta = { centered: true }
