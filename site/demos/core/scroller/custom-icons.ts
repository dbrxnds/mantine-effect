import type { Html } from "@effect/ui/html"
import { Badge, Group, Scroller } from "mantine-effect"
import { ArrowLeftIcon, ArrowRightIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Scroller(h, {
    startControlIcon: ArrowLeftIcon(h, { size: 16 }),
    endControlIcon: ArrowRightIcon(h, { size: 16 }),
    children: Group(h, { gap: "xs", wrap: "nowrap" }).children(
      Array.from({ length: 20 }, (_, index) =>
        Badge(h, { variant: "light", size: "lg", miw: "fit-content" }).children(`Badge ${index + 1}`))
    )
  })

export const meta = { centered: true, maxWidth: 500 }
