import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Pagination, TextInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ChangedSmPage: { page: Schema.Number },
  ChangedInputSmPage: { page: Schema.Number }
})

export const Demo = Html.component({
  name: "PaginationSizeDemo",
  model: Schema.Struct({ smPage: Schema.Number, inputSmPage: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ smPage: 1, inputSmPage: 1 }),
  update: {
    ChangedSmPage: ($, { page }) => $.evolve({ smPage: page }),
    ChangedInputSmPage: ($, { page }) => $.evolve({ inputSmPage: page })
  },
  view: (h, model) =>
    h.div.children(
      Group(h).children(
        Pagination(h, {
          key: "sm",
          total: 45,
          size: "sm",
          value: model.smPage,
          onChange: (page) => Msg.ChangedSmPage({ page })
        }),
        Button(h, { size: "sm" }).children("sm button"),
        TextInput(h, { size: "sm", placeholder: "sm input" })
      ),
      Group(h, { mt: "md" }).children(
        Pagination(h, {
          key: "input-sm",
          total: 45,
          size: "input-sm",
          value: model.inputSmPage,
          onChange: (page) => Msg.ChangedInputSmPage({ page })
        }),
        Button(h, { size: "sm" }).children("sm button"),
        TextInput(h, { size: "sm", placeholder: "sm input" })
      )
    )
})
