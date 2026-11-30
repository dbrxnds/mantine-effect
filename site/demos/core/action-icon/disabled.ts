import type { Html } from "@effect/ui/html"
import { ActionIcon, Group } from "mantine-effect"
import { HeartIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    ActionIcon(h, { size: "xl", disabled: true, "aria-label": "Disabled and not interactive" }).children(HeartIcon(h)),
    ActionIcon(h, { size: "xl", "data-disabled": true, "aria-label": "Has disabled styles but still interactive" })
      .children(HeartIcon(h))
  )
