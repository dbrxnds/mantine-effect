import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, CloseButton, FloatingWindow, Group, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {}, ClickedClose: {} })

export const Demo = Html.component({
  name: "FloatingWindowDragHandleSelectorDemo",
  model: Schema.Struct({ visible: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ visible: false }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedToggle: () => $.evolve({ visible: (visible) => !visible }),
      ClickedClose: () => $.evolve({ visible: false })
    }),
  view: (h, model) =>
    h.div.children(
      Button(h, { variant: "default", onPress: Msg.ClickedToggle() }).children(
        `${model.visible ? "Hide" : "Show"} floating window`
      ),
      model.visible
        ? FloatingWindow(h, {
          w: 280,
          withBorder: true,
          dragHandleSelector: ".drag-handle",
          excludeDragHandleSelector: "button",
          initialPosition: { top: 300, left: 20 },
          children: [
            Group(h, {
              justify: "space-between",
              px: "md",
              py: "sm",
              className: "drag-handle",
              style: { cursor: "move" }
            }).children(
              Text(h).children("Drag handle demo"),
              CloseButton(h, { onPress: Msg.ClickedClose() })
            ),
            Text(h, { fz: "sm", px: "md", pb: "sm" }).children(
              "Drag floating window around with drag handle element."
            )
          ]
        })
        : undefined
    )
})

export const meta = { centered: true }
