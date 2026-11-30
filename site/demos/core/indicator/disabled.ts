import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Avatar, Button, Indicator, Stack } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {} })

export const Demo = Html.component({
  name: "IndicatorDisabledDemo",
  model: Schema.Struct({ visible: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ visible: false }),
  update: ($, message) => Msg.match(message, { ClickedToggle: () => $.evolve({ visible: (visible) => !visible }) }),
  view: (h, model) =>
    Stack(h, { align: "center" }).children(
      Indicator(h, { inline: true, disabled: !model.visible, color: "red", size: 12 }).children(
        Avatar(h, {
          size: "lg",
          radius: "sm",
          src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-5.png"
        })
      ),
      Button(h, { onPress: Msg.ClickedToggle() }).children("Toggle indicator")
    )
})

export const meta = { centered: true }
