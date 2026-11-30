import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, TextInput, Tour, TourStep } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggleTour: {} })

export const Demo = Html.component({
  name: "TourBeaconDemo",
  model: Schema.Struct({ active: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ active: false }),
  update: ($) => $.evolve({ active: (active) => !active }),
  view: (h, model) =>
    h.div.children(
      Group(h).children(
        Button(h, { attributes: { root: { id: "beacon-target-1" } } }).children("First target"),
        TextInput(h, { id: "beacon-target-2", placeholder: "Second target" }),
        Button(h, { variant: "outline", attributes: { root: { id: "beacon-target-3" } } }).children("Third target")
      ),
      Button(h, { mt: "md", onPress: Msg.ClickedToggleTour() }).children(
        model.active ? "End beacon tour" : "Start beacon tour"
      ),
      Tour(h, {
        active: model.active,
        mode: "beacon",
        color: "teal",
        steps: [
          TourStep({ target: "#beacon-target-1", title: "Beacon 1", children: "Click the beacon to see this tooltip." }),
          TourStep({ target: "#beacon-target-2", title: "Beacon 2", children: "This is the second beacon tooltip." }),
          TourStep({ target: "#beacon-target-3", title: "Beacon 3", children: "This is the third beacon tooltip." })
        ]
      })
    )
})
