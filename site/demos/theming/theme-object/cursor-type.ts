import type { Html } from "@effect/ui/html"
import { Checkbox, createMantine, MantineStyles, themeCss } from "mantine-effect"

const pointer = createMantine({ cursorType: "pointer" })

// A theme's CSS variables usually go on :root (MantineStyles(h, pointer.css)).
// Here they apply to one part of the page only.
export const view = <Msg>(h: Html.H<Msg>) => [
  Checkbox(h, { label: "Default cursor" }),
  h.div.class("pointer-cursor").children(
    MantineStyles(h, themeCss(pointer.theme, { cssVariablesSelector: ".pointer-cursor" })),
    pointer.Checkbox(h, { label: "Pointer cursor", mt: "md" })
  )
]
