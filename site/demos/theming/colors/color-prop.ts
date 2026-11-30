import type { Html } from "@effect/ui/html"
import { Button, Group, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => [
  Text(h, { size: "sm", mb: 5, fw: 500 }).children("Filled variant"),
  Group(h).children(
    Button(h, { color: "cyan" }).children("Theme color"),
    Button(h, { color: "#1D72FE" }).children("Hex color")
  ),

  Text(h, { size: "sm", mb: 5, mt: "md", fw: 500 }).children("Light variant"),
  Group(h).children(
    Button(h, { variant: "light", color: "cyan" }).children("Theme color"),
    Button(h, { variant: "light", color: "#1D72FE" }).children("Hex color")
  ),

  Text(h, { size: "sm", mb: 5, mt: "md", fw: 500 }).children("Outline variant"),
  Group(h).children(
    Button(h, { variant: "outline", color: "cyan" }).children("Theme color"),
    Button(h, { variant: "outline", color: "#1D72FE" }).children("Hex color")
  )
]
