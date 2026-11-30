import type { Html } from "@effect/ui/html"
import { Anchor, Group } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    Anchor(h, { href: "https://mantine.dev/", target: "_blank", underline: "always" }).children("Underline always"),
    Anchor(h, { href: "https://mantine.dev/", target: "_blank", underline: "hover" }).children("Underline hover"),
    Anchor(h, { href: "https://mantine.dev/", target: "_blank", underline: "never" }).children("Underline never"),
    Anchor(h, { href: "https://mantine.dev/", target: "_blank", underline: "not-hover" }).children(
      "Underline not-hover"
    )
  )
