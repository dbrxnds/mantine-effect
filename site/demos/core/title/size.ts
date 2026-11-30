import type { Html } from "@effect/ui/html"
import { Title } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    Title(h, { order: 3, size: "h1" }).children("H3 heading with h1 font-size"),
    Title(h, { size: "h4" }).children("H1 heading with h4 font-size"),
    Title(h, { size: 16 }).children("H1 heading with 16px size"),
    Title(h, { size: "xs" }).children("H1 heading with xs size")
  )
