import type { Html } from "@effect/ui/html"
import { Badge, Group } from "mantine-effect"
import { AtIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) => {
  const icon = AtIcon(h, { size: 12 })
  return Group(h).children(
    Badge(h, { leftSection: icon }).children("With left section"),
    Badge(h, { rightSection: icon }).children("With right section")
  )
}

export const meta = { centered: true }
