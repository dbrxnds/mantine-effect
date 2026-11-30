import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Group, Pagination } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedPage: { page: Schema.Number } })

// The port has no compound parts (Pagination.Root, Pagination.Items…): the
// closest layout is `Pagination` with its edges, in a centered group.
export const Demo = Html.component({
  name: "PaginationCompositionDemo",
  model: Schema.Struct({ page: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ page: 1 }),
  update: ($, { page }) => $.evolve({ page }),
  view: (h, model) =>
    Group(h, { justify: "center" }).children(
      Pagination(h, {
        total: 10,
        withEdges: true,
        gap: 5,
        value: model.page,
        onChange: (page) => Msg.ChangedPage({ page })
      })
    )
})
