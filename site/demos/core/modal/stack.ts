import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Modal, ModalStack } from "mantine-effect"

// Mantine's `useModalsStack`: the Model holds each modal's opened state.
const ModalId = Schema.Literals(["delete-page", "confirm-action", "really-confirm-action"])
type ModalId = typeof ModalId.Type

const Msg = UiSchema.TaggedEnum({
  ClickedOpen: { id: ModalId },
  RequestedClose: { id: ModalId },
  ClickedCloseAll: {}
})

const closed = { "delete-page": false, "confirm-action": false, "really-confirm-action": false }

export const Demo = Html.component({
  name: "ModalStackDemo",
  model: Schema.Struct({ state: Schema.Record(ModalId, Schema.Boolean) }),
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
    // Mantine's `stack.register(id)`.
    const register = (id: ModalId) => ({
      key: id,
      stackId: id,
      opened: model.state[id],
      onClose: Msg.RequestedClose({ id })
    })
    return h.div.children(
      ModalStack(h, {
        children: [
          Modal(h, {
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
          Modal(h, {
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
          Modal(h, {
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
      Button(h, { variant: "default", onPress: Msg.ClickedOpen({ id: "delete-page" }) }).children("Open modal")
    )
  }
})

export const meta = { centered: true }
