import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Tour, TourStep } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedStartTour: {},
  RequestedStep: { step: Schema.Number },
  RequestedCloseTour: {}
})

export const Demo = Html.component({
  name: "TourCenteredDemo",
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
      Button(h, { onPress: Msg.ClickedStartTour(), attributes: { root: { id: "centered-target" } } }).children(
        "Start tour"
      ),
      Tour(h, {
        active: model.active,
        step: model.step,
        onStepChange: (step) => Msg.RequestedStep({ step }),
        onClose: Msg.RequestedCloseTour(),
        steps: [
          TourStep({
            title: "Welcome",
            children: "This step has no target and is displayed in the center of the screen."
          }),
          TourStep({ target: "#centered-target", title: "Target step", children: "This step highlights the button." }),
          TourStep({ title: "All done", children: "This final step is also centered with no target." })
        ]
      })
    )
})
