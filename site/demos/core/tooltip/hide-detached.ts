import type { Html } from "@effect/ui/html"
import { Box, Button, Group, Tooltip } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Box(h, {
    bd: "1px solid var(--mantine-color-dimmed)",
    p: "xl",
    w: { base: 340, sm: 400 },
    h: 200,
    style: { overflow: "auto" }
  }).children(
    Box(h, { w: 1000, h: 400 }).children(
      Group(h).children(
        Tooltip(h, {
          key: "hides",
          label: "Hidden when detached",
          position: "bottom",
          opened: true,
          children: Button(h).children("Hides when detached")
        }),
        Tooltip(h, {
          key: "stays",
          label: "Visible when detached",
          position: "bottom",
          opened: true,
          hideDetached: false,
          children: Button(h).children("Stays visible")
        })
      )
    )
  )

export const meta = { centered: true, defaultExpanded: false }
