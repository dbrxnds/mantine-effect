import type { Html } from "@effect/ui/html"
import { Group, ThemeIcon } from "mantine-effect"
import { FingerprintIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    ThemeIcon(h, { size: "lg", color: "lime.4" }).children(FingerprintIcon(h, { size: 20 })),
    ThemeIcon(h, { size: "lg", color: "lime.4", autoContrast: true }).children(FingerprintIcon(h, { size: 20 }))
  )

export const meta = { centered: true }
