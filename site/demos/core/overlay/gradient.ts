import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AspectRatio, Button, Overlay } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggleOverlay: {} })

export const Demo = Html.component({
  name: "OverlayGradientDemo",
  model: Schema.Struct({ visible: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ visible: true }),
  update: ($) => $.evolve({ visible: (visible) => !visible }),
  view: (h, model) =>
    h.div.children(
      AspectRatio(h, { ratio: 16 / 9, maw: 400, mx: "auto", pos: "relative" }).children(
        h.img
          .attr("src", "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-7.png")
          .attr("alt", "Demo"),
        model.visible && Overlay(h, {
            gradient: "linear-gradient(145deg, rgba(0, 0, 0, 0.95) 0%, rgba(0, 0, 0, 0) 100%)",
            opacity: 0.85
          })
      ),
      Button(h, { onPress: Msg.ClickedToggleOverlay(), fullWidth: true, maw: 200, mx: "auto", mt: "xl" }).children(
        "Toggle overlay"
      )
    )
})
