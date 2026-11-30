import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Accordion, Avatar, Flex, Text } from "mantine-effect"

const charactersList = [
  {
    id: "bender",
    image: "https://img.icons8.com/clouds/256/000000/futurama-bender.png",
    label: "Bender Bending Rodríguez",
    description: "Fascinated with cooking, though has no sense of taste",
    content:
      "Bender Bending Rodríguez, (born September 4, 2996), designated Bending Unit 22, and commonly known as Bender, is a bending unit created by a division of MomCorp in Tijuana, Mexico, and his serial number is 2716057. His mugshot id number is 01473. He is Fry's best friend."
  },

  {
    id: "carol",
    image: "https://img.icons8.com/clouds/256/000000/futurama-mom.png",
    label: "Carol Miller",
    description: "One of the richest people on Earth",
    content:
      "Carol Miller (born January 30, 2880), better known as Mom, is the evil chief executive officer and shareholder of 99.7% of Momcorp, one of the largest industrial conglomerates in the universe and the source of most of Earth's robots. She is also one of the main antagonists of the Futurama series."
  },

  {
    id: "homer",
    image: "https://img.icons8.com/clouds/256/000000/homer-simpson.png",
    label: "Homer Simpson",
    description: "Overweight, lazy, and often ignorant",
    content:
      "Homer Jay Simpson (born May 12) is the main protagonist and one of the five main characters of The Simpsons series(or show). He is the spouse of Marge Simpson and father of Bart, Lisa and Maggie Simpson."
  }
]

const AccordionLabel = <M>(h: Html.H<M>, { label, image, description }: {
  readonly label: string
  readonly image: string
  readonly description: string
}) =>
  Flex(h, { component: "span", gap: "md", align: "center", wrap: "nowrap" }).children(
    Avatar(h, { src: image, radius: "xl", size: "lg", alt: label }),
    h.div.children(
      Text(h, { span: true }).children(label),
      Text(h, { span: true, display: "block", size: "sm", c: "dimmed", fw: 400 }).children(description)
    )
  )

const Msg = UiSchema.TaggedEnum({ ToggledItem: { value: Schema.NullOr(Schema.String) } })

export const Demo = Html.component({
  name: "AccordionLabelDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: null }),
  update: ($, { value }) => $.evolve({ value }),
  view: (h, model) =>
    Accordion(h, {
      chevronPosition: "right",
      variant: "contained",
      order: 3,
      value: model.value,
      onChange: (value) => Msg.ToggledItem({ value }),
      view: (accordion) =>
        charactersList.map((item) =>
          accordion.item({ value: item.id }, (accordionItem) => [
            accordionItem.control().children(AccordionLabel(h, item)),
            accordionItem.panel().children(Text(h, { size: "sm" }).children(item.content))
          ])
        )
    })
})

export const meta = { maxWidth: 540, centered: true, defaultExpanded: false }
