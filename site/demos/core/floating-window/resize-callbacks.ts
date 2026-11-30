import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, CloseButton, FloatingWindow, Group, Text } from "mantine-effect"
import { NotchesIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({
  ClickedToggle: {},
  ClickedClose: {},
  ResizedWindow: { width: Schema.Number, height: Schema.Number },
  StartedResize: {},
  EndedResize: {}
})

export const Demo = Html.component({
  name: "FloatingWindowResizeCallbacksDemo",
  model: Schema.Struct({
    visible: Schema.Boolean,
    size: Schema.Struct({ width: Schema.Number, height: Schema.Number }),
    resizing: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ visible: false, size: { width: 260, height: 200 }, resizing: false }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedToggle: () => $.evolve({ visible: (visible) => !visible }),
      ClickedClose: () => $.evolve({ visible: false }),
      ResizedWindow: ({ width, height }) => $.evolve({ size: { width, height } }),
      StartedResize: () => $.evolve({ resizing: true }),
      EndedResize: () => $.evolve({ resizing: false })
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
            initialHeight: 200,
            maxHeight: 400,
            minHeight: 160
          },
          dragHandleSelector: ".drag-handle",
          excludeDragHandleSelector: "button",
          initialPosition: { top: 300, left: 60 },
          onSizeChange: (size) => Msg.ResizedWindow(size),
          onResizeStart: Msg.StartedResize(),
          onResizeEnd: Msg.EndedResize(),
          style: { overflow: "hidden" },
          view: (floatingWindow) => [
            Group(h, {
              justify: "space-between",
              px: "md",
              py: "sm",
              className: "drag-handle",
              style: { cursor: "move" }
            }).children(
              Text(h, { fw: 500, fz: "sm" }).children("Resize callbacks"),
              CloseButton(h, { onPress: Msg.ClickedClose() })
            ),
            Text(h, { fz: "sm", px: "md" }).children(
              `${Math.round(model.size.width)} × ${Math.round(model.size.height)}`
            ),
            Text(h, { fz: "sm", px: "md", c: "dimmed" }).children(
              model.resizing ? "Resizing…" : "Drag the grip icon to resize"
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
