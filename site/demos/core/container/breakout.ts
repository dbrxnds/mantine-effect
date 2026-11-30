import type { Html } from "@effect/ui/html"
import { Box, Container } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Container(h, { strategy: "grid", size: 500 }).children(
    Box(h, { bg: "var(--mantine-color-indigo-light)", h: 50 }).children("Main content"),
    Box(h, { mod: { breakout: true }, bg: "var(--mantine-color-indigo-light)", mt: "xs" }).children(
      h.div.children("Breakout"),
      Box(h, { mod: { container: true }, bg: "indigo", c: "white", h: 50 }).children(
        h.div.children("Container inside breakout")
      )
    )
  )
