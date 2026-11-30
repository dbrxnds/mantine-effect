import type { Html } from "@effect/ui/html"
import { Badge, Group, Scroller } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Scroller(h, {
    scrollAmount: 300,
    children: Group(h, { gap: "xs", wrap: "nowrap" }).children(
      Array.from({ length: 30 }, (_, index) =>
        Badge(h, { variant: "light", size: "lg", miw: "fit-content" }).children(`Badge ${index + 1}`))
    )
  })

export const meta = { centered: true, maxWidth: 500 }
