import type { Html } from "@effect/ui/html"
import { Title } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    Title(h, { order: 1 }).children("This is h1 title"),
    Title(h, { order: 2 }).children("This is h2 title"),
    Title(h, { order: 3 }).children("This is h3 title"),
    Title(h, { order: 4 }).children("This is h4 title"),
    Title(h, { order: 5 }).children("This is h5 title"),
    Title(h, { order: 6 }).children("This is h6 title")
  )
