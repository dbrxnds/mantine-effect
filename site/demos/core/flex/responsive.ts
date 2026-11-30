import type { Html } from "@effect/ui/html"
import { Button, Flex } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Flex(h, {
    direction: { base: "column", sm: "row" },
    gap: { base: "sm", sm: "lg" },
    justify: { sm: "center" }
  }).children(
    Button(h).children("Button 1"),
    Button(h).children("Button 2"),
    Button(h).children("Button 3")
  )
