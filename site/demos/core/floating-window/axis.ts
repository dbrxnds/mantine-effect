import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, CloseButton, FloatingWindow, Group, SegmentedControl, Text } from "mantine-effect"

const Axis = Schema.Literals(["x", "y"])

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {}, ClickedClose: {}, PickedAxis: { axis: Axis } })

export const Demo = Html.component({
  name: "FloatingWindowAxisDemo",
  model: Schema.Struct({ visible: Schema.Boolean, axis: Axis }),
  message: Msg
}).make({
  init: () => ({ visible: false, axis: "y" as const }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedToggle: () => $.evolve({ visible: (visible) => !visible }),
      ClickedClose: () => $.evolve({ visible: false }),
      PickedAxis: ({ axis }) => $.evolve({ axis })
    }),
  view: (h, model) =>
    h.div.children(
      Group(h).children(
        Button(h, { variant: "default", onPress: Msg.ClickedToggle() }).children(
          `${model.visible ? "Hide" : "Show"} floating window`
        ),
        SegmentedControl(h, {
          data: ["x", "y"],
          value: model.axis,
          onChange: (value) => Msg.PickedAxis({ axis: value as "x" })
        })
      ),
      model.visible
        ? FloatingWindow(h, {
          w: 280,
          p: "md",
          withBorder: true,
          excludeDragHandleSelector: "button",
          initialPosition: { top: 200, left: 40 },
          style: { cursor: "move" },
          axis: model.axis,
          children: [
            Group(h, { justify: "space-between", mb: "md" }).children(
              Text(h).children("Axis demo"),
              CloseButton(h, { onPress: Msg.ClickedClose() })
            ),
            Text(h, { fz: "sm" }).children(
              "When you set axis prop, the floating window can be dragged only horizontally or vertically."
            )
          ]
        })
        : undefined
    )
})

export const meta = { centered: true }
