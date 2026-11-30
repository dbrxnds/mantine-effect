import type { Html } from "@effect/ui/html"
import { List, ListItem } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => {
  const list = { listStyleType: "disc" }
  const nested = { withPadding: true, listStyleType: "disc" }
  return List(h, list).children(
    ListItem(h, { list }).children(
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation"
    ),
    ListItem(h, { list }).children("First order item"),
    ListItem(h, { list }).children(
      "First order item with list",
      List(h, nested).children(
        ListItem(h, { list: nested }).children("Nested item"),
        ListItem(h, { list: nested }).children("Nested item"),
        ListItem(h, { list: nested }).children(
          "Nested item with list",
          List(h, nested).children(
            ListItem(h, { list: nested }).children("Even more nested"),
            ListItem(h, { list: nested }).children("Even more nested")
          )
        ),
        ListItem(h, { list: nested }).children("Nested item")
      )
    ),
    ListItem(h, { list }).children("First order item")
  )
}
