import type { Html } from "@effect/ui/html"
import { List, ListItem } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  List(h, { type: "ordered" }).children(
    ListItem(h).children("First item"),
    ListItem(h, { attributes: { item: { value: "5" } } }).children("This item is #5"),
    ListItem(h).children("This item is #6 (continues from previous)"),
    ListItem(h, { attributes: { item: { value: "10" } } }).children("This item is #10"),
    ListItem(h).children("This item is #11")
  )
