import type { Html } from "@effect/ui/html"
import { Button, Group, Tooltip, TooltipGroup } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  TooltipGroup(h, {
    openDelay: 500,
    closeDelay: 100,
    children: Group(h, { justify: "center" }).children(
      Tooltip(h, { key: "1", label: "Tooltip 1", children: Button(h).children("Button 1") }),
      Tooltip(h, { key: "2", label: "Tooltip 2", children: Button(h).children("Button 2") }),
      Tooltip(h, { key: "3", label: "Tooltip 3", children: Button(h).children("Button 3") })
    )
  })
