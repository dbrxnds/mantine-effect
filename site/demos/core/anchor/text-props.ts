import type { Html } from "@effect/ui/html"
import { Anchor } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Anchor(h, {
    variant: "gradient",
    gradient: { from: "pink", to: "yellow" },
    fw: 500,
    fz: "lg",
    href: "#text-props"
  }).children("A link with pink to yellow gradient")

export const meta = { centered: true }
