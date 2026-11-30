import type { Html } from "@effect/ui/html"
import { Badge, Group, transitions, Tooltip } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center", style: { cursor: "default" } }).children(
    ...Object.keys(transitions).map((transition) =>
      Tooltip(h, {
        key: transition,
        label: transition,
        transitionProps: { transition, duration: 300 },
        children: Badge(h, { variant: "light" }).children(transition)
      })
    )
  )
