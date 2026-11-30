import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Button, Group, LoadingOverlay, PasswordInput, Stack, TextInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggleOverlay: {} })

export const Demo = Html.component({
  name: "LoadingOverlayLoaderPropsDemo",
  model: Schema.Struct({ visible: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ visible: true }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedToggleOverlay: () => $.evolve({ visible: (visible) => !visible })
    }),
  // Note that position: relative is required
  view: (h, model) =>
    h.div.children(
      Box(h, { pos: "relative" }).children(
        LoadingOverlay(h, {
          visible: model.visible,
          zIndex: 1000,
          overlayProps: { radius: "sm", blur: 2 },
          loaderProps: { color: "pink", type: "bars" }
        }),
        Stack(h).children(
          TextInput(h, { label: "Email", placeholder: "you@mantine.dev" }),
          PasswordInput(h, { label: "Password", placeholder: "Your password" })
        )
      ),
      Group(h, { justify: "center", mt: "xl" }).children(
        Button(h, { onPress: Msg.ClickedToggleOverlay() }).children("Toggle overlay")
      )
    )
})

export const meta = { centered: true, maxWidth: 400, dimmed: true }
