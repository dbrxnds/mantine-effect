import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Pagination, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedPage: { page: Schema.Number } })

export const Demo = Html.component({
  name: "PaginationStartValueDemo",
  model: Schema.Struct({ page: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ page: 5 }),
  update: ($, { page }) => $.evolve({ page }),
  view: (h, model) =>
    h.div.children(
      Text(h, { mb: "xs" }).children("Pages 5–15 (startValue=5, total=15)"),
      Pagination(h, { total: 15, startValue: 5, value: model.page, onChange: (page) => Msg.ChangedPage({ page }) })
    )
})
