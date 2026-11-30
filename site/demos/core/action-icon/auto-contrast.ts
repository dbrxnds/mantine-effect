import type { Html } from "@effect/ui/html"
import { ActionIcon, Group } from "mantine-effect"
import { FingerprintIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    ActionIcon(h, { "aria-label": "default action icon", size: "lg", color: "lime.4" }).children(
      FingerprintIcon(h, { size: 20 })
    ),
    ActionIcon(h, { autoContrast: true, "aria-label": "autoContrast action icon", size: "lg", color: "lime.4" })
      .children(FingerprintIcon(h, { size: 20 }))
  )

export const meta = { centered: true }
