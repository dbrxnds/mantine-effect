import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, CloseButton, FloatingWindow, Group, Text } from "mantine-effect"
import { NotchesIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {}, ClickedClose: {} })

export const Demo = Html.component({
  name: "FloatingWindowResizeHandleDemo",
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
          withBorder: true,
          constrainOffset: 40,
          dimensions: {
            initialWidth: 260,
            maxWidth: 500,
            minWidth: 180,
            initialHeight: 260,
            maxHeight: 400,
            minHeight: 220
          },
          dragHandleSelector: ".drag-handle",
          excludeDragHandleSelector: "button",
          initialPosition: { top: 300, left: 60 },
          style: { overflow: "hidden" },
          view: (floatingWindow) => [
            Group(h, {
              justify: "space-between",
              px: "md",
              py: "sm",
              className: "drag-handle",
              style: { cursor: "move" }
            }).children(
              Text(h, { fw: 500, fz: "sm" }).children("Resize demo"),
              CloseButton(h, { onPress: Msg.ClickedClose() })
            ),
            Text(h, { fz: "sm", px: "md", pb: "sm" }).children(
              "Drag the grip icon in the bottom-right corner to resize. Use Arrow keys when the handle is focused: Left/Right for width, Up/Down for height."
            ),
            floatingWindow.resizeHandle({
              "aria-label": "Resize floating window",
              style: {
                position: "absolute",
                right: "0",
                bottom: "0",
                width: "20px",
                height: "20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "nwse-resize"
              }
            }).children(NotchesIcon(h, { size: 14, style: "opacity: 0.5" }))
          ]
        })
        : undefined
    )
})

export const meta = { centered: true }
