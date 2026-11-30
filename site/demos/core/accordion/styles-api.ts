import { Accordion } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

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

export const stylesApi: StylesApiDemo = {
  component: "Accordion",
  render: (h, props) =>
    Accordion(h, {
      value: "Apples",
      order: 3,
      ...props,
      view: (accordion) =>
        data.map((item) =>
          accordion.item({ value: item.value }, (accordionItem) => [
            accordionItem.control({ icon: item.emoji }).children(item.value),
            accordionItem.panel().children(item.description)
          ])
        )
    }),
  code: `
import { Accordion } from "mantine-effect"
import { data } from "./data"

const view = (h) =>
  Accordion(h, {
    value: "Apples",
    order: 3{{, props}},
    view: (accordion) =>
      data.map((item) =>
        accordion.item({ value: item.value }, (accordionItem) => [
          accordionItem.control({ icon: item.emoji }).children(item.value),
          accordionItem.panel().children(item.description)
        ])
      )
  })
`
}

export const meta = { centered: true, maxWidth: "100%" }
