import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Drawer, DrawerStack, Group } from "mantine-effect"

// `useDrawersStack(["delete-page", "confirm-action", "really-confirm-action"])`:
// the Model holds whether each drawer of the stack is open.
const DrawerId = Schema.Literals(["delete-page", "confirm-action", "really-confirm-action"])
type DrawerId = typeof DrawerId.Type

const Msg = UiSchema.TaggedEnum({
  ClickedOpen: { id: DrawerId },
  RequestedClose: { id: DrawerId },
  ClickedCloseAll: {}
})

const closed = { "delete-page": false, "confirm-action": false, "really-confirm-action": false }

export const Demo = Html.component({
  name: "DrawerStackDemo",
  model: Schema.Struct({ state: Schema.Record(DrawerId, Schema.Boolean) }),
  message: Msg
}).make({
  init: () => ({ state: closed }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedOpen: ({ id }) => $.evolve({ state: (state) => ({ ...state, [id]: true }) }),
      RequestedClose: ({ id }) => $.evolve({ state: (state) => ({ ...state, [id]: false }) }),
      ClickedCloseAll: () => $.evolve({ state: closed })
    }),
  view: (h, model) => {
    // `stack.register(id)`
    const register = (id: DrawerId) => ({
      key: id,
      stackId: id,
      opened: model.state[id],
      onClose: Msg.RequestedClose({ id })
    })
    return h.div.children(
      DrawerStack(h, {
        children: [
          Drawer(h, {
            ...register("delete-page"),
            title: "Delete this page?",
            children: [
              "Are you sure you want to delete this page? This action cannot be undone.",
              Group(h, { mt: "lg", justify: "flex-end" }).children(
                Button(h, { variant: "default", onPress: Msg.ClickedCloseAll() }).children("Cancel"),
                Button(h, { color: "red", onPress: Msg.ClickedOpen({ id: "confirm-action" }) }).children("Delete")
              )
            ]
          }),
          Drawer(h, {
            ...register("confirm-action"),
            title: "Confirm action",
            children: [
              "Are you sure you want to perform this action? This action cannot be undone. If you are sure, press confirm button below.",
              Group(h, { mt: "lg", justify: "flex-end" }).children(
                Button(h, { variant: "default", onPress: Msg.ClickedCloseAll() }).children("Cancel"),
                Button(h, { color: "red", onPress: Msg.ClickedOpen({ id: "really-confirm-action" }) }).children(
                  "Confirm"
                )
              )
            ]
          }),
          Drawer(h, {
            ...register("really-confirm-action"),
            title: "Really confirm action",
            children: [
              "Jokes aside. You have confirmed this action. This is your last chance to cancel it. After you press confirm button below, action will be performed and cannot be undone. For real this time. Are you sure you want to proceed?",
              Group(h, { mt: "lg", justify: "flex-end" }).children(
                Button(h, { variant: "default", onPress: Msg.ClickedCloseAll() }).children("Cancel"),
                Button(h, { color: "red", onPress: Msg.ClickedCloseAll() }).children("Confirm")
              )
            ]
          })
        ]
      }),
      Button(h, { variant: "default", onPress: Msg.ClickedOpen({ id: "delete-page" }) }).children("Open drawer")
    )
  }
})

export const meta = { centered: true }
