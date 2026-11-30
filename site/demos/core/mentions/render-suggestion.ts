import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Avatar, Group, Mention, Mentions, Text } from "mantine-effect"

const users = [
  { id: "walter", display: "Walter White", email: "walter@example.com" },
  { id: "jesse", display: "Jesse Pinkman", email: "jesse@example.com" },
  { id: "saul", display: "Saul Goodman", email: "saul@example.com" },
  { id: "gus", display: "Gustavo Fring", email: "gus@example.com" }
]

const Msg = UiSchema.TaggedEnum({ UpdatedComment: { value: Schema.String } })

export const Demo = Html.component({
  name: "MentionsRenderSuggestionDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: { UpdatedComment: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Mentions(h, {
      label: "Custom suggestions",
      placeholder: "Type @ to mention someone",
      minRows: 3,
      value: model.value,
      onChange: (payload) => Msg.UpdatedComment({ value: payload.value }),
      sources: [
        Mention({
          trigger: "@",
          data: users,
          renderSuggestion: ({ item }) =>
            Group(h, { gap: "sm", wrap: "nowrap" }).children(
              Avatar(h, { size: "sm", radius: "xl", name: item.display, color: "initials" }),
              h.div.children(
                Text(h, { size: "sm" }).children(item.display ?? item.id),
                Text(h, { size: "xs", c: "dimmed" }).children(String(item.email))
              )
            )
        })
      ]
    })
})

export const meta = { centered: true, maxWidth: 400 }
