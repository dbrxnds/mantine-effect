import type { Html } from "@effect/ui/html"
import { Divider, Group, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    Text(h).children("Label"),
    Divider(h, { orientation: "vertical" }),
    Text(h).children("Label"),
    Divider(h, { size: "sm", orientation: "vertical" }),
    Text(h).children("Label"),
    Divider(h, { size: "md", orientation: "vertical" }),
    Text(h).children("Label"),
    Divider(h, { size: "lg", orientation: "vertical" }),
    Text(h).children("Label"),
    Divider(h, { size: "xl", orientation: "vertical" }),
    Text(h).children("Label")
  )
