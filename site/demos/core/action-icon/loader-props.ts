import type { Html } from "@effect/ui/html"
import { ActionIcon } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  ActionIcon(h, { size: "xl", loading: true, "aria-label": "Loading...", loaderProps: { type: "dots" } })

export const meta = { centered: true }
