import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, TextInput, Tour, TourStep } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedStartTour: {},
  RequestedStep: { step: Schema.Number },
  RequestedCloseTour: {}
})

export const Demo = Html.component({
  name: "TourLabelsDemo",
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
      Group(h).children(
        Button(h, { attributes: { root: { id: "labels-target-1" } } }).children("Primer objetivo"),
        TextInput(h, { id: "labels-target-2", placeholder: "Segundo objetivo" })
      ),
      Button(h, { mt: "md", onPress: Msg.ClickedStartTour() }).children("Iniciar recorrido"),
      Tour(h, {
        active: model.active,
        step: model.step,
        onStepChange: (step) => Msg.RequestedStep({ step }),
        onClose: Msg.RequestedCloseTour(),
        labels: {
          next: "Siguiente",
          back: "Anterior",
          skip: "Omitir",
          close: "Cerrar",
          stepCounter: (current, total) => `${current} de ${total}`
        },
        steps: [
          TourStep({ target: "#labels-target-1", title: "Paso 1", children: "Este es el primer paso del recorrido." }),
          TourStep({ target: "#labels-target-2", title: "Paso 2", children: "Este es el segundo paso del recorrido." })
        ]
      })
    )
})
