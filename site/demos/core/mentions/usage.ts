import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Mention, Mentions } from "mantine-effect"

const users = [
  { id: "walter", display: "Walter White" },
  { id: "jesse", display: "Jesse Pinkman" },
  { id: "saul", display: "Saul Goodman" },
  { id: "gus", display: "Gustavo Fring" }
]

const Msg = UiSchema.TaggedEnum({ UpdatedComment: { value: Schema.String } })

export const Demo = Html.component({
  name: "MentionsUsageDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "Hey @[Walter White](walter), are you ready?" }),
  update: { UpdatedComment: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Mentions(h, {
      label: "Comment",
      placeholder: "Type @ to mention someone",
      minRows: 3,
      value: model.value,
      onChange: (payload) => Msg.UpdatedComment({ value: payload.value }),
      sources: [Mention({ trigger: "@", data: users })]
    })
})

export const meta = { centered: true, maxWidth: 400 }
