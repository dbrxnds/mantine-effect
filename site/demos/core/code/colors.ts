import type { Html } from "@effect/ui/html"
import { Code, Group } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    Code(h, { color: "blue.9", c: "white" }).children("React.createElement()"),
    Code(h, { color: "var(--mantine-color-blue-light)" }).children("React.createElement()")
  )
