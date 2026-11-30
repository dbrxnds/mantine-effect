import type { Html } from "@effect/ui/html"
import { Box, createMantine, InlineStyles } from "mantine-effect"

// Demo.module.css
const css = `
.custom-size-root {
  --checkbox-size-xxl: 42px;
  --checkbox-size-xxs: 14px;
}
.custom-size-root[data-size="xxl"] .custom-size-label {
  font-size: 22px;
  line-height: 40px;
}
.custom-size-root[data-size="xxs"] .custom-size-label {
  font-size: 10px;
  line-height: 14px;
}
`

const { Checkbox } = createMantine({
  components: { Checkbox: { classNames: { root: "custom-size-root", label: "custom-size-label" } } }
})

export const view = <Msg>(h: Html.H<Msg>) =>
  Box(h).children(
    InlineStyles(h, css),
    Checkbox(h, { size: "xxs", label: "Extra small checkbox" }),
    Checkbox(h, { size: "xxl", label: "Extra large checkbox", mt: "md" })
  )

export const meta = { centered: true }
