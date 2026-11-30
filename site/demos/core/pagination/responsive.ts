import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Pagination } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedPage: { page: Schema.Number } })

export const Demo = Html.component({
  name: "PaginationResponsiveDemo",
  model: Schema.Struct({ page: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ page: 1 }),
  update: ($, { page }) => $.evolve({ page }),
  view: (h, model) =>
    Box(h, { style: { resize: "horizontal", overflow: "auto", minWidth: "200px", maxWidth: "100%" } }).children(
      Pagination(h, {
        total: 20,
        layout: "responsive",
        value: model.page,
        onChange: (page) => Msg.ChangedPage({ page })
      })
    )
})
