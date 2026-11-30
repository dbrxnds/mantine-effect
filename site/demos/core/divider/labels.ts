import type { Html } from "@effect/ui/html"
import { Anchor, Box, Divider } from "mantine-effect"
import { MagnifyingGlassIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) => [
  Divider(h, { my: "xs", label: "Label on the left", labelPosition: "left" }),
  Divider(h, { my: "xs", label: "Label in the center", labelPosition: "center" }),
  Divider(h, { my: "xs", label: "Label on the right", labelPosition: "right" }),
  Divider(h, {
    my: "xs",
    variant: "dashed",
    labelPosition: "center",
    label: [MagnifyingGlassIcon(h, { size: 12 }), Box(h, { ml: 5 }).children("Search results")]
  }),
  Divider(h, {
    my: "xs",
    label: Anchor(h, { href: "https://mantine.dev", target: "_blank", inherit: true }).children("Link label")
  })
]
