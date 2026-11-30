import type { Html } from "@effect/ui/html"
import { ActionIcon } from "mantine-effect"
import { HeartIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  ActionIcon(h, { size: 42, variant: "default", "aria-label": "ActionIcon with size as a number" }).children(
    HeartIcon(h, { size: 24 })
  )

export const meta = { centered: true }
