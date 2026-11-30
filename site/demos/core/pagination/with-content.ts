import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Pagination, Text } from "mantine-effect"

const chunk = <T>(array: ReadonlyArray<T>, size: number): Array<Array<T>> =>
  array.length === 0 ? [] : [array.slice(0, size), ...chunk(array.slice(size), size)]

// Mantine's demo names the rows with `randomId()`; a view must render the
// same on the server and the client, so the names here are fixed.
const data = chunk(
  Array.from({ length: 30 }, (_, index) => ({ id: index, name: `mantine-${(index * 7919).toString(36)}` })),
  5
)

const Msg = UiSchema.TaggedEnum({ ChangedPage: { page: Schema.Number } })

export const Demo = Html.component({
  name: "PaginationWithContentDemo",
  model: Schema.Struct({ activePage: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ activePage: 1 }),
  update: ($, { page }) => $.evolve({ activePage: page }),
  view: (h, model) =>
    h.div.children(
      ...data[model.activePage - 1]!.map((item) =>
        Text(h).key(String(item.id)).children(`id: ${item.id}, name: ${item.name}`)
      ),
      Pagination(h, {
        total: data.length,
        value: model.activePage,
        onChange: (page) => Msg.ChangedPage({ page }),
        mt: "sm"
      })
    )
})

export const meta = { centered: true }
