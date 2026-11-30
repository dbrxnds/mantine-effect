import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Burger } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ ClickedBurger: {} })

const BurgerLineWidthDemo = Html.component({
  name: "BurgerLineWidthDemo",
  props: Schema.Struct({ lineSize: Schema.Number }),
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: ($) => $.evolve({ opened: (opened) => !opened }),
  view: (h, model) =>
    Burger(h, {
      lineSize: h.props.lineSize,
      size: "xl",
      opened: model.opened,
      onPress: Msg.ClickedBurger(),
      "aria-label": "Toggle navigation"
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => BurgerLineWidthDemo(h, { props: { lineSize: props.lineSize } }),
  code: (props) => `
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
    Burger(h, {
      lineSize: ${props.lineSize},
      size: "xl",
      opened: model.opened,
      onPress: Msg.ClickedBurger(),
      "aria-label": "Toggle navigation"
    })
})
`,
  controls: [{ type: "number", prop: "lineSize", initialValue: 2, libraryValue: null, min: 1, max: 10, step: 1 }]
}

export const meta = { centered: true }
