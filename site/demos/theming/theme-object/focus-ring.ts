import type { Html } from "@effect/ui/html"
import { Button, Code, createMantine, Group, Text } from "mantine-effect"

const always = createMantine({ focusRing: "always" })
const never = createMantine({ focusRing: "never" })

export const view = <Msg>(h: Html.H<Msg>) => [
  Text(h).children("Focus ring: ", Code(h).children("auto")),
  Group(h, { mt: "xs" }).children(
    Button(h, { size: "xs" }).children("Button 1"),
    Button(h, { size: "xs" }).children("Button 2")
  ),

  Text(h, { mt: "lg" }).children("Focus ring: ", Code(h).children("always")),
  Group(h, { mt: "xs" }).children(
    always.Button(h, { size: "xs" }).children("Button 1"),
    always.Button(h, { size: "xs" }).children("Button 2")
  ),

  Text(h, { mt: "lg" }).children("Focus ring: ", Code(h).children("never")),
  Group(h, { mt: "xs" }).children(
    never.Button(h, { size: "xs" }).children("Button 1"),
    never.Button(h, { size: "xs" }).children("Button 2")
  )
]
