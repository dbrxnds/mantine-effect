import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Drawer, FocusTrapInitialFocus, TextInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedOpenDrawer: {}, RequestedCloseDrawer: {} })

export const Demo = Html.component({
  name: "DrawerInitialFocusTrapDemo",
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
        title: "Focus demo",
        children: [
          // The kit's dialog gives the initial focus to the first `autofocus` element.
        FocusTrapInitialFocus(h).attr("autofocus", ""),
          TextInput(h, { label: "First input", placeholder: "First input" }),
          TextInput(h, {
            autoFocus: true,
            label: "Input with initial focus",
            placeholder: "It has autofocus attribute",
            mt: "md"
          })
        ]
      }),
      Button(h, { variant: "default", onPress: Msg.ClickedOpenDrawer() }).children("Open Drawer")
    )
})

export const meta = { centered: true }
