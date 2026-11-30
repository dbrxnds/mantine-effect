import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Pagination } from "mantine-effect"
import { ArrowLeftIcon, ArrowLineLeftIcon, ArrowLineRightIcon, ArrowRightIcon, DotsSixIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ChangedPage: { page: Schema.Number } })

// Pagination passes an icon its class; the size is the control's icon size.
const size = "calc(var(--pagination-control-size) / 1.8)"

export const Demo = Html.component({
  name: "PaginationIconsDemo",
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
        nextIcon: ({ className }) => ArrowRightIcon(h, { className, size }),
        previousIcon: ({ className }) => ArrowLeftIcon(h, { className, size }),
        firstIcon: ({ className }) => ArrowLineLeftIcon(h, { className, size }),
        lastIcon: ({ className }) => ArrowLineRightIcon(h, { className, size }),
        dotsIcon: ({ className }) => DotsSixIcon(h, { className, size })
      })
    )
})
