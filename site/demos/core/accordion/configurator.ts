import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Accordion } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const data = [
  {
    emoji: "🍎",
    value: "Apples",
    description:
      "Crisp and refreshing fruit. Apples are known for their versatility and nutritional benefits. They come in a variety of flavors and are great for snacking, baking, or adding to salads."
  },
  {
    emoji: "🍌",
    value: "Bananas",
    description:
      "Naturally sweet and potassium-rich fruit. Bananas are a popular choice for their energy-boosting properties and can be enjoyed as a quick snack, added to smoothies, or used in baking."
  },
  {
    emoji: "🥦",
    value: "Broccoli",
    description:
      "Nutrient-packed green vegetable. Broccoli is packed with vitamins, minerals, and fiber. It has a distinct flavor and can be enjoyed steamed, roasted, or added to stir-fries."
  }
]

const Msg = UiSchema.TaggedEnum({ ToggledItem: { value: Schema.NullOr(Schema.String) } })

const AccordionConfiguratorDemo = Html.component({
  name: "AccordionConfiguratorDemo",
  props: Schema.Struct({
    variant: Schema.String,
    radius: Schema.String,
    chevronPosition: Schema.Literals(["left", "right"]),
    chevronIconSize: Schema.Number,
    disableChevronRotation: Schema.Boolean
  }),
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "Apples" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Accordion(h, {
      ...h.props,
      value: model.value,
      onChange: (value) => Msg.ToggledItem({ value }),
      order: 3,
      mih: 320,
      view: (accordion) =>
        data.map((item) =>
          accordion.item({ value: item.value }, (accordionItem) => [
            accordionItem.control({ icon: item.emoji }).children(item.value),
            accordionItem.panel().children(item.description)
          ])
        )
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    AccordionConfiguratorDemo(h, {
      props: {
        variant: props.variant,
        radius: props.radius,
        chevronPosition: props.chevronPosition,
        chevronIconSize: props.chevronIconSize,
        disableChevronRotation: props.disableChevronRotation
      }
    }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Accordion } from "mantine-effect"
import { data } from "./data"

const Msg = UiSchema.TaggedEnum({ ToggledItem: { value: Schema.NullOr(Schema.String) } })

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "Apples" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Accordion(h, {
      value: model.value,
      onChange: (value) => Msg.ToggledItem({ value }),
      order: 3{{, props}},
      view: (accordion) =>
        data.map((item) =>
          accordion.item({ value: item.value }, (accordionItem) => [
            accordionItem.control({ icon: item.emoji }).children(item.value),
            accordionItem.panel().children(item.description)
          ])
        )
    })
})
`,
  controls: [
    {
      prop: "variant",
      type: "select",
      initialValue: "default",
      libraryValue: "default",
      data: [
        { label: "Default", value: "default" },
        { label: "Contained", value: "contained" },
        { label: "Filled", value: "filled" },
        { label: "Separated", value: "separated" },
        { label: "Unstyled", value: "unstyled" }
      ]
    },
    { prop: "radius", type: "size", libraryValue: "md", initialValue: "md" },
    {
      prop: "chevronPosition",
      type: "segmented",
      data: [
        { label: "Left", value: "left" },
        { label: "Right", value: "right" }
      ],
      initialValue: "right",
      libraryValue: "right"
    },
    { prop: "chevronIconSize", type: "number", initialValue: 16, libraryValue: 16, min: 12, max: 25 },
    { prop: "disableChevronRotation", type: "boolean", initialValue: false, libraryValue: false }
  ]
}
