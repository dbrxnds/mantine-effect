import type { Html } from "@effect/ui/html"
import { InlineStyles } from "mantine-effect"

const css = `
.rtl-demo {
  text-align: center;
  color: var(--mantine-color-white);
  padding: var(--mantine-spacing-md);

  /* LTR styles */
  background-color: var(--mantine-color-blue-filled);

  /* Mantine's rtl mixin: RTL styles override LTR styles */
  [dir="rtl"] & {
    background-color: var(--mantine-color-red-filled);
  }
}
`

export const view = <Msg>(h: Html.H<Msg>) => [InlineStyles(h, css), h.div.class("rtl-demo").children("Demo")]
