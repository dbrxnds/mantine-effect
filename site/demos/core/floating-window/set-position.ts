import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, CloseButton, FloatingWindow, Group, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedToggle: {},
  ClickedClose: {},
  ClickedSetPosition: {},
  StartedDrag: {}
})

const Target = Schema.Struct({ bottom: Schema.Number, right: Schema.Number })

export const Demo = Html.component({
  name: "FloatingWindowSetPositionDemo",
  model: Schema.Struct({ visible: Schema.Boolean, moveTo: Schema.NullOr(Target) }),
  message: Msg
}).make({
  init: () => ({ visible: false, moveTo: null }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedToggle: () => $.evolve({ visible: (visible) => !visible, moveTo: null }),
      ClickedClose: () => $.evolve({ visible: false, moveTo: null }),
      ClickedSetPosition: () => $.evolve({ moveTo: { bottom: 40, right: 40 } }),
      // Clear the target once the user moves the window, so the button moves it there again
      StartedDrag: () => $.evolve({ moveTo: null })
    }),
  view: (h, model) =>
    h.div.children(
      Group(h).children(
        Button(h, { variant: "default", onPress: Msg.ClickedToggle() }).children(
          `${model.visible ? "Hide" : "Show"} floating window`
        ),
        Button(h, { variant: "default", onPress: Msg.ClickedSetPosition() }).children(
          "Set position to bottom right corner"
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
          moveTo: model.moveTo ?? undefined,
          onDragStart: Msg.StartedDrag(),
          children: [
            Group(h, { justify: "space-between", mb: "md" }).children(
              Text(h).children("Set position demo"),
              CloseButton(h, { onPress: Msg.ClickedClose() })
            ),
            Text(h, { fz: "sm" }).children(
              "You can control floating window position programmatically with the moveTo option."
            )
          ]
        })
        : undefined
    )
})

export const meta = { centered: true }
