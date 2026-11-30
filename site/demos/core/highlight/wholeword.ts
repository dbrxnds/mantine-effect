import type { Html } from "@effect/ui/html"
import { Highlight, Stack, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Stack(h, { gap: "md" }).children(
    h.div.children(
      Text(h, { size: "sm", fw: 500, mb: 5 }).children("With whole word matching (wholeWord: true)"),
      Highlight(h, { highlight: "the", wholeWord: true, children: "The theme is there" })
    ),
    h.div.children(
      Text(h, { size: "sm", fw: 500, mb: 5 }).children("Without whole word matching (default)"),
      Highlight(h, { highlight: "the", children: "The theme is there" })
    )
  )
