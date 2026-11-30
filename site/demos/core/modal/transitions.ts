import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Modal } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedOpenSlow: {},
  RequestedCloseSlow: {},
  ClickedOpenNoTransition: {},
  RequestedCloseNoTransition: {}
})

export const Demo = Html.component({
  name: "ModalTransitionsDemo",
  model: Schema.Struct({ slowTransitionOpened: Schema.Boolean, noTransitionOpened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ slowTransitionOpened: false, noTransitionOpened: false }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedOpenSlow: () => $.evolve({ slowTransitionOpened: true }),
      RequestedCloseSlow: () => $.evolve({ slowTransitionOpened: false }),
      ClickedOpenNoTransition: () => $.evolve({ noTransitionOpened: true }),
      RequestedCloseNoTransition: () => $.evolve({ noTransitionOpened: false })
    }),
  view: (h, model) =>
    h.div.children(
      Modal(h, {
        key: "slow",
        opened: model.slowTransitionOpened,
        onClose: Msg.RequestedCloseSlow(),
        title: "Please consider this",
        transitionProps: { transition: "rotate-left" },
        children: "rotate-left transition"
      }),
      Modal(h, {
        key: "no-transition",
        opened: model.noTransitionOpened,
        onClose: Msg.RequestedCloseNoTransition(),
        title: "Please consider this",
        transitionProps: { transition: "fade", duration: 600, timingFunction: "linear" },
        children: "fade transition 600ms linear transition"
      }),
      Group(h, { justify: "center" }).children(
        Button(h, { variant: "default", onPress: Msg.ClickedOpenSlow() }).children("Rotate left transition"),
        Button(h, { variant: "default", onPress: Msg.ClickedOpenNoTransition() }).children("Fade transition")
      )
    )
})
