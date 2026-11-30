import type { Html } from "@effect/ui/html"
import { createMantine, MantineStyles } from "mantine-effect"

const mantine = createMantine({
  colors: {
    "ocean-blue": ["#7AD1DD", "#5FCCDB", "#44CADC", "#2AC9DE", "#1AC2D9", "#11B7CD", "#09ADC3", "#0E99AC", "#128797", "#147885"],
    "bright-pink": ["#F0BBDD", "#ED9BCF", "#EC7CC3", "#ED5DB8", "#F13EAF", "#F71FA7", "#FF00A1", "#E00890", "#C50E82", "#AD1374"]
  }
})
const { Button, Group } = mantine

export const view = <Msg>(h: Html.H<Msg>) => [
  // Once, near the root of your app: the new colors' CSS variables
  MantineStyles(h, mantine.css),
  Group(h).children(
    Button(h, { color: "ocean-blue" }).children("Ocean blue button"),
    Button(h, { color: "bright-pink", variant: "filled" }).children("Bright pink button")
  )
]

export const meta = { centered: true }
