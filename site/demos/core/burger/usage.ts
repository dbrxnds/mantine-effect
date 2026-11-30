import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Burger } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ ClickedBurger: {} })

const BurgerUsageDemo = Html.component({
  name: "BurgerUsageDemo",
  props: Schema.Struct({ size: Schema.String }),
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: ($) => $.evolve({ opened: (opened) => !opened }),
  view: (h, model) =>
    Burger(h, {
      size: h.props.size,
      opened: model.opened,
      onPress: Msg.ClickedBurger(),
      "aria-label": "Toggle navigation"
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => BurgerUsageDemo(h, { props: { size: props.size } }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Burger } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedBurger: {} })

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: ($) => $.evolve({ opened: (opened) => !opened }),
  view: (h, model) =>
    Burger(h, { opened: model.opened, onPress: Msg.ClickedBurger(), "aria-label": "Toggle navigation"{{, props}} })
})
`,
  controls: [{ type: "size", prop: "size", initialValue: "md", libraryValue: "md" }]
}

export const meta = { centered: true }
