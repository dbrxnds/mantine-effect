import type { Html } from "@effect/ui/html"
import { InlineStyles } from "mantine-effect"

// em(750px) is 46.875em
const css = `
.responsive-demo {
  background-color: var(--mantine-color-blue-filled);
  color: var(--mantine-color-white);
  padding: var(--mantine-spacing-md);
  text-align: center;
}
@media (min-width: 46.875em) {
  .responsive-demo {
    background-color: var(--mantine-color-red-filled);
  }
}
`

export const view = <Msg>(h: Html.H<Msg>) => [InlineStyles(h, css), h.div.class("responsive-demo").children("Demo")]
