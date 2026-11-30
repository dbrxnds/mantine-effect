import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, rem, Spoiler, Text } from "mantine-effect"

// The spoiler's content
const content = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    h.img
      .attr("src", "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-1.png")
      .attr("alt", "Desert dunes at sunset")
      .style({ float: "right", height: rem(150), marginLeft: rem(20), marginBottom: "0", marginTop: rem(5), maxWidth: "100%" }),
    Text(h).children(
      "Deserts cover about one third of the land surface of the Earth. They are defined by low rainfall rather than by heat: some of the largest deserts, such as Antarctica and the Gobi, are cold for most of the year. Sand dunes are the most familiar desert landscape, yet they cover only a small part of desert areas. Most deserts are rocky plains, gravel fields and dry mountain ranges. Plants and animals that live there have adapted to save water: cacti store it in their thick stems, and many animals are active only at night when the air is cooler."
    )
  )

const Msg = UiSchema.TaggedEnum({ ToggledSpoiler: { expanded: Schema.Boolean } })

export const Demo = Html.component({
  name: "SpoilerTransitionsDemo",
  model: Schema.Struct({ expanded: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ expanded: false }),
  update: { ToggledSpoiler: ($, { expanded }) => $.evolve({ expanded }) },
  view: (h, model) =>
    Box(h, { maw: 520, mx: "auto" }).children(
      Spoiler(h, {
        maxHeight: 120,
        showLabel: "Show more",
        hideLabel: "Hide",
        transitionDuration: 0,
        expanded: model.expanded,
        onExpandedChange: (expanded) => Msg.ToggledSpoiler({ expanded }),
        children: content(h)
      })
    )
})
