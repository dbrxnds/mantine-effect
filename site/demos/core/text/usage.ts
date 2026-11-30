import type { Html } from "@effect/ui/html"
import { Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    Text(h, { size: "xs" }).children("Extra small text"),
    Text(h, { size: "sm" }).children("Small text"),
    Text(h, { size: "md" }).children("Default text"),
    Text(h, { size: "lg" }).children("Large text"),
    Text(h, { size: "xl" }).children("Extra large text"),
    Text(h, { fw: 500 }).children("Semibold"),
    Text(h, { fw: 700 }).children("Bold"),
    Text(h, { fs: "italic" }).children("Italic"),
    Text(h, { td: "underline" }).children("Underlined"),
    Text(h, { td: "line-through" }).children("Strikethrough"),
    Text(h, { c: "dimmed" }).children("Dimmed text"),
    Text(h, { c: "blue" }).children("Blue text"),
    Text(h, { c: "teal.4" }).children("Teal 4 text"),
    Text(h, { tt: "uppercase" }).children("Uppercase"),
    Text(h, { tt: "capitalize" }).children("capitalized text"),
    Text(h, { ta: "center" }).children("Aligned to center"),
    Text(h, { ta: "right" }).children("Aligned to right")
  )
