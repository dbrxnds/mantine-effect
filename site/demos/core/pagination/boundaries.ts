import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Pagination, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedPage: { index: Schema.Number, page: Schema.Number } })

export const Demo = Html.component({
  name: "PaginationBoundariesDemo",
  model: Schema.Struct({ pages: Schema.Array(Schema.Number) }),
  message: Msg
}).make({
  init: () => ({ pages: [10, 10, 10] }),
  update: ($, { index, page }) => $.evolve({ pages: (pages) => pages.map((p, i) => (i === index ? page : p)) }),
  view: (h, model) => {
    const pagination = (index: number) =>
      Pagination(h, {
        key: String(index),
        total: 20,
        boundaries: index + 1,
        value: model.pages[index],
        onChange: (page) => Msg.ChangedPage({ index, page })
      })
    return h.div.children(
      Text(h, { mb: "xs" }).children("1 boundary (default)"),
      pagination(0),
      Text(h, { mb: "xs", mt: "xl" }).children("2 boundaries"),
      pagination(1),
      Text(h, { mb: "xs", mt: "xl" }).children("3 boundaries"),
      pagination(2)
    )
  }
})
