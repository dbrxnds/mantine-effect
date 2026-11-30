import type { Html } from "@effect/ui/html"
import { colorsTuple, createMantine, MantineStyles, virtualColor } from "mantine-effect"

const mantine = createMantine({
  colors: {
    white: colorsTuple("#FFFFFF"),
    black: colorsTuple("#000000"),
    adaptive: virtualColor({ name: "adaptive", dark: "white", light: "black" })
  }
})
const { Button } = mantine

export const view = <Msg>(h: Html.H<Msg>) => [
  // Once, near the root of your app
  MantineStyles(h, mantine.css),
  Button(h, { color: "adaptive", autoContrast: true }).children("Button")
]

export const meta = { centered: true }
