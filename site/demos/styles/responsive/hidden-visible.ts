import type { Html } from "@effect/ui/html"
import { Button, Group } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    Button(h, { hiddenFrom: "sm", color: "orange" }).children("Hidden from sm"),
    Button(h, { visibleFrom: "sm", color: "cyan" }).children("Visible from sm"),
    Button(h, { visibleFrom: "md", color: "pink" }).children("Visible from md")
  )
