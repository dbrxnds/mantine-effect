import { UiSchema } from "@effect/ui"
import { Html, HtmlSubscription } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, em, Modal } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedOpenModal: {},
  RequestedCloseModal: {},
  ChangedMobileQuery: { matches: Schema.Boolean }
})

export const Demo = Html.component({
  name: "ModalFullScreenMobileDemo",
  model: Schema.Struct({ opened: Schema.Boolean, isMobile: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false, isMobile: false }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedOpenModal: () => $.evolve({ opened: true }),
      RequestedCloseModal: () => $.evolve({ opened: false }),
      ChangedMobileQuery: ({ matches }) => $.evolve({ isMobile: matches })
    }),
  // Mantine's `useMediaQuery`: the query's `matches`, now and on each change.
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(`(max-width: ${em(800)})`, (matches) => Msg.ChangedMobileQuery({ matches }))
  ],
  view: (h, model) =>
    h.div.children(
      Modal(h, {
        opened: model.opened,
        onClose: Msg.RequestedCloseModal(),
        title: "This is a fullscreen modal",
        fullScreen: model.isMobile,
        transitionProps: { transition: "fade", duration: 200 },
        children: "The Modal will be full screen only on mobile"
      }),
      Button(h, { variant: "default", onPress: Msg.ClickedOpenModal() }).children("Open modal")
    )
})

export const meta = { centered: true }
