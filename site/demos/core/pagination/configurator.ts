import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Pagination } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ ChangedPage: { page: Schema.Number } })

const PaginationConfiguratorDemo = Html.component({
  name: "PaginationConfiguratorDemo",
  props: Schema.Struct({
    color: Schema.String,
    size: Schema.String,
    radius: Schema.String,
    withControls: Schema.Boolean,
    withEdges: Schema.Boolean,
    disabled: Schema.Boolean
  }),
  model: Schema.Struct({ page: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ page: 1 }),
  update: ($, { page }) => $.evolve({ page }),
  view: (h, model) =>
    h.div.children(
      Pagination(h, { total: 10, ...h.props, value: model.page, onChange: (page) => Msg.ChangedPage({ page }) })
    )
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    PaginationConfiguratorDemo(h, {
      props: {
        color: props.color,
        size: props.size,
        radius: props.radius,
        withControls: props.withControls,
        withEdges: props.withEdges,
        disabled: props.disabled
      }
    }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Pagination } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedPage: { page: Schema.Number } })

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ page: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ page: 1 }),
  update: ($, { page }) => $.evolve({ page }),
  view: (h, model) =>
    h.div.children(
      Pagination(h, { total: 10, value: model.page, onChange: (page) => Msg.ChangedPage({ page }){{, props}} })
    )
})
`,
  controls: [
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" },
    { prop: "size", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "radius", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "withControls", type: "boolean", initialValue: true, libraryValue: true },
    { prop: "withEdges", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "disabled", type: "boolean", initialValue: false, libraryValue: false }
  ]
}

export const meta = { centered: true }
