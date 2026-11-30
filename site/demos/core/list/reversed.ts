import type { Html } from "@effect/ui/html"
import { List, ListItem } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  List(h, { type: "ordered", attributes: { root: { reversed: "" } } }).children(
    ListItem(h).children("This is item #3"),
    ListItem(h).children("This is item #2"),
    ListItem(h).children("This is item #1")
  )
