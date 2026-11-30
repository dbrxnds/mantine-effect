import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Dialog, Group, Text, TextInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggleDialog: {}, RequestedCloseDialog: {} })

export const Demo = Html.component({
  name: "DialogUsageDemo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedToggleDialog: () => $.evolve({ opened: (opened) => !opened }),
      RequestedCloseDialog: () => $.evolve({ opened: false })
    }),
  view: (h, model) =>
    h.div.children(
      Group(h, { justify: "center" }).children(
        Button(h, { onPress: Msg.ClickedToggleDialog() }).children("Toggle dialog")
      ),
      Dialog(h, {
        opened: model.opened,
        withCloseButton: true,
        onClose: Msg.RequestedCloseDialog(),
        size: "lg",
        position: { bottom: 20, left: 20 },
        children: [
          Text(h, { size: "sm", mb: "xs", fw: 500 }).children("Subscribe to email newsletter"),
          Group(h, { align: "flex-end" }).children(
            TextInput(h, { placeholder: "hello@gluesticker.com", style: { flex: "1" } }),
            Button(h, { onPress: Msg.RequestedCloseDialog() }).children("Subscribe")
          )
        ]
      })
    )
})
