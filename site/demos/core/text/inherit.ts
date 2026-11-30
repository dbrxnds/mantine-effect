import type { Html } from "@effect/ui/html"
import { Text, Title } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Title(h, { order: 3 }).children(
    "Title in which you want to ",
    Text(h, { span: true, c: "blue", inherit: true }).children("highlight"),
    " something"
  )
