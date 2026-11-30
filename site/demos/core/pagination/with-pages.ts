import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Group, Pagination, Text } from "mantine-effect"

const limit = 10
const total = 145
const totalPages = Math.ceil(total / limit)

const Msg = UiSchema.TaggedEnum({ ChangedPage: { page: Schema.Number } })

export const Demo = Html.component({
  name: "PaginationWithPagesDemo",
  model: Schema.Struct({ page: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ page: 1 }),
  update: ($, { page }) => $.evolve({ page }),
  view: (h, model) => {
    const message = `Showing ${limit * (model.page - 1) + 1} – ${Math.min(total, limit * model.page)} of ${total}`
    return Group(h, { justify: "flex-end" }).children(
      Text(h, { size: "sm" }).children(message),
      Pagination(h, {
        total: totalPages,
        value: model.page,
        onChange: (page) => Msg.ChangedPage({ page }),
        withPages: false
      })
    )
  }
})
