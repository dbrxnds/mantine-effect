import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Center, Tour, TourStep } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedStartTour: {},
  RequestedStep: { step: Schema.Number },
  RequestedCloseTour: {}
})

export const Demo = Html.component({
  name: "TourPositionDemo",
  model: Schema.Struct({ active: Schema.Boolean, step: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ active: false, step: 0 }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedStartTour: () => $.evolve({ step: 0, active: true }),
      RequestedStep: ({ step }) => $.evolve({ step }),
      RequestedCloseTour: () => $.evolve({ active: false })
    }),
  view: (h, model) =>
    h.div.children(
      Center(h, { mih: 360 }).children(
        Button(h, { onPress: Msg.ClickedStartTour(), attributes: { root: { id: "position-target" } } }).children(
          "Start tour"
        )
      ),
      Tour(h, {
        active: model.active,
        step: model.step,
        onStepChange: (step) => Msg.RequestedStep({ step }),
        onClose: Msg.RequestedCloseTour(),
        steps: [
          TourStep({
            target: "#position-target",
            title: "Bottom",
            position: "bottom",
            children: "Tooltip positioned at the bottom."
          }),
          TourStep({ target: "#position-target", title: "Top", position: "top", children: "Tooltip positioned at the top." }),
          TourStep({
            target: "#position-target",
            title: "Left",
            position: "left",
            children: "Tooltip positioned at the left."
          }),
          TourStep({
            target: "#position-target",
            title: "Right",
            position: "right",
            children: "Tooltip positioned at the right."
          }),
          TourStep({
            target: "#position-target",
            title: "Center",
            position: "center",
            children: "Tooltip positioned over the center of the target."
          })
        ]
      })
    )
})
