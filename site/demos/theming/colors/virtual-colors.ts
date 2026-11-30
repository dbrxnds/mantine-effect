import type { Html } from "@effect/ui/html"
import { createMantine, MantineStyles, virtualColor } from "mantine-effect"

const mantine = createMantine({
  colors: {
    primary: virtualColor({ name: "primary", dark: "pink", light: "cyan" })
  }
})
const { Box } = mantine

export const view = <Msg>(h: Html.H<Msg>) => [
  // Once, near the root of your app
  MantineStyles(h, mantine.css),
  Box(h, { bg: "primary", c: "white", p: "md", fw: 700 }).children(
    "This box has virtual background color, it is pink in dark mode and cyan in light mode"
  )
]
