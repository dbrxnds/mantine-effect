import type { Html } from "@effect/ui/html"
import { Highlight, Stack, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Stack(h, { gap: "md" }).children(
    h.div.children(
      Text(h, { size: "sm", fw: 500, mb: 5 }).children("With case-insensitive matching (default)"),
      Highlight(h, { highlight: "this", children: "Highlight This, definitely THIS and also this!" })
    ),
    h.div.children(
      Text(h, { size: "sm", fw: 500, mb: 5 }).children("With case-sensitive matching (caseInsensitive: false)"),
      Highlight(h, {
        highlight: "this",
        caseInsensitive: false,
        children: "Highlight This, definitely THIS and also this!"
      })
    )
  )
