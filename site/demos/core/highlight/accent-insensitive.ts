import type { Html } from "@effect/ui/html"
import { Highlight, Stack, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Stack(h, { gap: "md" }).children(
    h.div.children(
      Text(h, { size: "sm", fw: 500, mb: 5 }).children("With accent-insensitive matching (default)"),
      Highlight(h, { highlight: "cafe", children: "We visited café and cafe." })
    ),
    h.div.children(
      Text(h, { size: "sm", fw: 500, mb: 5 }).children("With accent-sensitive matching (accentInsensitive: false)"),
      Highlight(h, { highlight: "cafe", accentInsensitive: false, children: "We visited café and cafe." })
    )
  )
