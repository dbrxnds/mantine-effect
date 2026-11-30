import type { Html } from "@effect/ui/html"
import { Box, Button, Group, Popover, PopoverDropdown, PopoverTarget } from "mantine-effect"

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
        Popover(h, {
          key: "hidden",
          width: "target",
          position: "bottom",
          opened: true,
          children: (popover) => [
            Button(h, { renderRoot: (root) => PopoverTarget(popover, root) }).children("Toggle popover"),
            PopoverDropdown(popover).children("This popover dropdown is hidden when detached")
          ]
        }),
        Popover(h, {
          key: "visible",
          width: "target",
          position: "bottom",
          opened: true,
          hideDetached: false,
          children: (popover) => [
            Button(h, { renderRoot: (root) => PopoverTarget(popover, root) }).children("Toggle popover"),
            PopoverDropdown(popover).children("This popover dropdown is visible when detached")
          ]
        })
      )
    )
  )

export const meta = { centered: true }
