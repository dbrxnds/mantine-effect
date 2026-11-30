import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Accordion, InlineStyles } from "mantine-effect"

// Demo.module.css
const css = `
.demo-accordion-root {
  border-radius: var(--mantine-radius-sm);
  background-color: light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6));
}

.demo-accordion-item {
  background-color: light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6));
  border: 1px solid transparent;
  position: relative;
  z-index: 0;
  transition: transform 150ms ease;

  &[data-active] {
    transform: scale(1.03);
    z-index: 1;
    background-color: var(--mantine-color-body);
    border-color: light-dark(var(--mantine-color-gray-2), var(--mantine-color-dark-4));
    box-shadow: var(--mantine-shadow-md);
    border-radius: var(--mantine-radius-md);
  }
}

.demo-accordion-chevron {
  &[data-rotate] {
    transform: rotate(-90deg);
  }
}
`

const classes = { root: "demo-accordion-root", item: "demo-accordion-item", chevron: "demo-accordion-chevron" }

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

export const Demo = Html.component({
  name: "AccordionCustomizeDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "Apples" }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    h.div.children(
      InlineStyles(h, css),
      Accordion(h, {
        value: model.value,
        onChange: (value) => Msg.ToggledItem({ value }),
        classNames: classes,
        variant: "filled",
        order: 3,
        view: (accordion) =>
          data.map((item) =>
            accordion.item({ value: item.value }, (accordionItem) => [
              accordionItem.control({ icon: item.emoji }).children(item.value),
              accordionItem.panel().children(item.description)
            ])
          )
      })
    )
})

export const meta = { centered: true, maxWidth: 500 }
