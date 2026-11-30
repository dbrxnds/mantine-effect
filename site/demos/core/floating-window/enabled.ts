import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Chip, CloseButton, FloatingWindow, Group, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {}, ClickedClose: {}, ToggledEnabled: {} })

export const Demo = Html.component({
  name: "FloatingWindowEnabledDemo",
  model: Schema.Struct({ visible: Schema.Boolean, enabled: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ visible: false, enabled: true }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedToggle: () => $.evolve({ visible: (visible) => !visible }),
      ClickedClose: () => $.evolve({ visible: false }),
      ToggledEnabled: () => $.evolve({ enabled: (enabled) => !enabled })
    }),
  view: (h, model) =>
    h.div.children(
      Group(h).children(
        Button(h, { variant: "default", onPress: Msg.ClickedToggle() }).children(
          `${model.visible ? "Hide" : "Show"} floating window`
        ),
        Chip(h, { checked: model.enabled, onChange: () => Msg.ToggledEnabled() }).children(
          `Drag ${model.enabled ? "enabled" : "disabled"}`
        )
      ),
      model.visible
        ? FloatingWindow(h, {
          w: 280,
          p: "md",
          withBorder: true,
          excludeDragHandleSelector: "button",
          initialPosition: { top: 300, left: 20 },
          style: { cursor: "move" },
          enabled: model.enabled,
          children: [
            Group(h, { justify: "space-between", mb: "md" }).children(
              Text(h).children("Enabled demo"),
              CloseButton(h, { onPress: Msg.ClickedClose() })
            ),
            Text(h, { fz: "sm" }).children("This is a floating window. You can drag it around.")
          ]
        })
        : undefined
    )
})

export const meta = { centered: true }
