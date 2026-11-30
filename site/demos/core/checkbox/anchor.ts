import type { Html } from "@effect/ui/html"
import { Anchor, Checkbox } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Checkbox(h, {
    label: [
      "I accept ",
      Anchor(h, { href: "https://mantine.dev", target: "_blank", inherit: true }).children("terms and conditions")
    ]
  })
