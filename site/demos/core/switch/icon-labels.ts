import type { Html } from "@effect/ui/html"
import { Switch } from "mantine-effect"
import { MoonStarsIcon, SunIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Switch(h, {
    size: "md",
    color: "dark.4",
    onLabel: SunIcon(h, { size: 16, color: "var(--mantine-color-yellow-4)" }),
    offLabel: MoonStarsIcon(h, { size: 16, color: "var(--mantine-color-blue-6)" })
  })

export const meta = { centered: true }
