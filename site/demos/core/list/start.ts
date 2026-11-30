import type { Html } from "@effect/ui/html"
import { List, ListItem } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  List(h, { type: "ordered", attributes: { root: { start: "5" } } }).children(
    ListItem(h).children("This is item #5"),
    ListItem(h).children("This is item #6"),
    ListItem(h).children("This is item #7"),
    ListItem(h).children("This is item #8")
  )
