import type { Html } from "@effect/ui/html"
import { InlineStyles } from "mantine-effect"

const css = `
.container-root {
  min-width: 200px;
  max-width: 100%;
  min-height: 120px;
  container-type: inline-size;
  overflow: auto;
  resize: horizontal;
}
.container-child {
  background-color: var(--mantine-color-dimmed);
  color: var(--mantine-color-white);
  padding: var(--mantine-spacing-md);
}
@container (max-width: 500px) {
  .container-child { background-color: var(--mantine-color-blue-filled); }
}
@container (max-width: 300px) {
  .container-child { background-color: var(--mantine-color-red-filled); }
}
`

export const view = <Msg>(h: Html.H<Msg>) => [
  InlineStyles(h, css),
  h.div.class("container-root").children(
    h.div.class("container-child").children("Resize parent element to see container query in action")
  )
]
