import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Drawer, PasswordInput, Stack, TextInput } from "mantine-effect"
import { XCircleIcon } from "#icons"
const Msg = UiSchema.TaggedEnum({ ClickedOpenDrawer: {}, RequestedCloseDrawer: {} })

export const Demo = Html.component({
  name: "DrawerCloseIconDemo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedOpenDrawer: () => $.evolve({ opened: true }),
      RequestedCloseDrawer: () => $.evolve({ opened: false })
    }),
  view: (h, model) =>
    h.div.children(
      Drawer(h, {
        opened: model.opened,
        onClose: Msg.RequestedCloseDrawer(),
        title: "Authentication",
        closeButtonProps: { icon: XCircleIcon(h, { size: 20 }) },
        children: Stack(h).children(
          TextInput(h, { label: "Email", placeholder: "you@mantine.dev" }),
          PasswordInput(h, { label: "Password", placeholder: "Your password" }),
          Button(h, { fullWidth: true, mt: "md" }).children("Sign in")
        )
      }),
      Button(h, { variant: "default", onPress: Msg.ClickedOpenDrawer() }).children("Open Drawer")
    )
})

export const meta = { centered: true }
