import type { Html } from "@effect/ui/html"
import { Button, Group } from "mantine-effect"
import { ArrowRightIcon, DownloadSimpleIcon, ImageIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    Button(h, { leftSection: ImageIcon(h, { size: 14 }), variant: "default" }).children("Gallery"),
    Button(h, { rightSection: DownloadSimpleIcon(h, { size: 14 }) }).children("Download"),
    Button(h, {
      variant: "light",
      leftSection: ImageIcon(h, { size: 14 }),
      rightSection: ArrowRightIcon(h, { size: 14, className: "mantine-rotate-rtl" })
    }).children("Visit gallery")
  )
