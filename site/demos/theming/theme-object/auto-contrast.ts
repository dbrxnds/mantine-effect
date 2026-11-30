import type { Html } from "@effect/ui/html"
import { Button, Code, Group } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => [
  Code(h).children("autoContrast: true"),
  Group(h, { mt: "xs", mb: "lg" }).children(
    Button(h, { color: "lime.4", autoContrast: true }).children("Lime.4 button"),
    Button(h, { color: "blue.2", autoContrast: true }).children("Blue.2 button"),
    Button(h, { color: "orange.3", autoContrast: true }).children("Orange.3 button")
  ),
  Code(h).children("autoContrast: false"),
  Group(h, { mt: "xs" }).children(
    Button(h, { color: "lime.4" }).children("Lime.4 button"),
    Button(h, { color: "blue.2" }).children("Blue.2 button"),
    Button(h, { color: "orange.3" }).children("Orange.3 button")
  )
]
