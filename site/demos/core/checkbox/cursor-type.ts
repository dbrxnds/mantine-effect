import type { Html } from "@effect/ui/html"
import { Box, Checkbox, createMantine } from "mantine-effect"

// `createMantine` binds a theme, as `MantineThemeProvider` does.
const pointer = createMantine({ cursorType: "pointer" })

export const view = <Msg>(h: Html.H<Msg>) =>
  Box(h).children(
    Checkbox(h, { label: "Default cursor" }),
    pointer.Checkbox(h, {
      label: "Pointer cursor",
      mt: "md",
      styles: { input: { cursor: "pointer" }, label: { cursor: "pointer" } }
    })
  )

export const meta = { centered: true }
