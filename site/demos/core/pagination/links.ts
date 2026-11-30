import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Pagination } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedPage: { page: Schema.Number } })

export const Demo = Html.component({
  name: "PaginationLinksDemo",
  model: Schema.Struct({ page: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ page: 1 }),
  update: ($, { page }) => $.evolve({ page }),
  view: (h, model) =>
    h.div.children(
      Pagination(h, {
        total: 10,
        withEdges: true,
        value: model.page,
        onChange: (page) => Msg.ChangedPage({ page }),
        getItemProps: (page) => ({ component: "a", attrs: { href: `#page-${page}` } }),
        getControlProps: (control) => {
          if (control === "first") {
            return { component: "a", attrs: { href: "#page-0" } }
          }

          if (control === "last") {
            return { component: "a", attrs: { href: "#page-10" } }
          }

          if (control === "next") {
            return { component: "a", attrs: { href: "#page-2" } }
          }

          if (control === "previous") {
            return { component: "a", attrs: { href: "#page-1" } }
          }

          return {}
        }
      })
    )
})
