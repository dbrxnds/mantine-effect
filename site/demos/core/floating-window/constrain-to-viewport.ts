import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, CloseButton, FloatingWindow, Group, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {}, ClickedClose: {} })

export const Demo = Html.component({
  name: "FloatingWindowConstrainToViewportDemo",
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
          p: "md",
          withBorder: true,
          excludeDragHandleSelector: "button",
          initialPosition: { top: 300, left: 20 },
          style: { cursor: "move" },
          constrainToViewport: false,
          children: [
            Group(h, { justify: "space-between", mb: "md" }).children(
              Text(h).children("No constrain demo"),
              CloseButton(h, { onPress: Msg.ClickedClose() })
            ),
            Text(h, { fz: "sm" }).children(
              "The floating window is not constrained by the viewport, it can move out of bounds."
            )
          ]
        })
        : undefined
    )
})

export const meta = { centered: true }
