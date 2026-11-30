import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Mention, Mentions } from "mantine-effect"

const users = [
  { id: "walter", display: "Walter White" },
  { id: "jesse", display: "Jesse Pinkman" },
  { id: "saul", display: "Saul Goodman" }
]

const tags = [
  { id: "1", display: "announcement" },
  { id: "2", display: "question" },
  { id: "3", display: "bug" }
]

const Msg = UiSchema.TaggedEnum({ UpdatedComment: { value: Schema.String } })

export const Demo = Html.component({
  name: "MentionsMultipleTriggersDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: { UpdatedComment: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Mentions(h, {
      label: "Mention people with @ and tag topics with #",
      minRows: 3,
      value: model.value,
      onChange: (payload) => Msg.UpdatedComment({ value: payload.value }),
      sources: [
        Mention({ trigger: "@", data: users }),
        Mention({ trigger: "#", data: tags, appendSpaceOnAdd: true })
      ]
    })
})

export const meta = { centered: true, maxWidth: 400 }
