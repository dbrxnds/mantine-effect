import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Mention, Mentions } from "mantine-effect"

const database = [
  { id: "walter", display: "Walter White" },
  { id: "jesse", display: "Jesse Pinkman" },
  { id: "saul", display: "Saul Goodman" },
  { id: "gus", display: "Gustavo Fring" },
  { id: "mike", display: "Mike Ehrmantraut" }
]

async function searchUsers(query: string, { signal }: { signal: AbortSignal }) {
  await new Promise((resolve) => setTimeout(resolve, 500))
  signal.throwIfAborted()
  return database.filter((user) => user.display.toLowerCase().includes(query.toLowerCase()))
}

const Msg = UiSchema.TaggedEnum({ UpdatedComment: { value: Schema.String } })

export const Demo = Html.component({
  name: "MentionsAsyncDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: { UpdatedComment: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Mentions(h, {
      label: "Async data source",
      placeholder: "Type @ to search users",
      nothingFoundMessage: "No users found",
      minRows: 3,
      value: model.value,
      onChange: (payload) => Msg.UpdatedComment({ value: payload.value }),
      sources: [Mention({ trigger: "@", data: searchUsers, debounceMs: 200 })]
    })
})

export const meta = { centered: true, maxWidth: 400 }
