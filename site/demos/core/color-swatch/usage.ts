import type { Html } from "@effect/ui/html"
import { ColorSwatch, Group } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    ColorSwatch(h, { color: "#009790" }),
    ColorSwatch(h, { color: "rgba(234, 22, 174, 0.5)" }),
    ColorSwatch(h, { color: "var(--mantine-color-orange-5)" })
  )

export const meta = { centered: true }
