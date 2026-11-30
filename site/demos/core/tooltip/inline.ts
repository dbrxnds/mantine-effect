import type { Html } from "@effect/ui/html"
import { Mark, Text, Tooltip } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Text(h).children(
    "Stantler’s magnificent antlers were traded at high prices as works of art. As a result, this Pokémon was hunted close to extinction by those who were after the priceless antlers. ",
    Tooltip(h, { inline: true, label: "Inline tooltip", children: Mark(h).children("When visiting a junkyard") }),
    ", you may catch sight of it having an intense fight with Murkrow over shiny objects.Ho-Oh’s feathers glow in seven colors depending on the angle at which they are struck by light. These feathers are said to bring happiness to the bearers. This Pokémon is said to live at the foot of a rainbow."
  )
