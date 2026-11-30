import type { Html } from "@effect/ui/html"
import { createMantine, MantineStyles } from "mantine-effect"

const brightPink = ["#F0BBDD", "#ED9BCF", "#EC7CC3", "#ED5DB8", "#F13EAF", "#F71FA7", "#FF00A1", "#E00890", "#C50E82", "#AD1374"] as const

const { Button, Group } = createMantine({
  primaryColor: "bright-pink",
  colors: { "bright-pink": brightPink }
})

// In an app, render the CSS of that same theme once, near the root. Here the
// docs keep their own primary color, so the demo adds only the new color's variables.
const colorsCss = createMantine({ colors: { "bright-pink": brightPink } }).css

export const view = <Msg>(h: Html.H<Msg>) => [
  MantineStyles(h, colorsCss),
  Group(h).children(
    Button(h).children("Primary button"),
    Button(h, { color: "blue" }).children("Blue button")
  )
]

export const meta = { centered: true }
