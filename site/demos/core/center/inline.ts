import type { Html } from "@effect/ui/html"
import { Anchor, Box, Center } from "mantine-effect"
import { ArrowLeftIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Anchor(h, { href: "https://mantine.dev", target: "_blank" }).children(
    Center(h, { inline: true }).children(
      ArrowLeftIcon(h, { size: 12, className: "mantine-rotate-rtl" }),
      Box(h, { ml: 5 }).children("Back to Mantine website")
    )
  )
