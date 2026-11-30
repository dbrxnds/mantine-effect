import type { Html } from "@effect/ui/html"
import { createMantine, InlineStyles } from "mantine-effect"

// Demo.module.css
const css = `
.demo-custom-variant-root {
  &[data-variant="danger"] {
    background-color: var(--mantine-color-red-9);
    color: var(--mantine-color-red-0);
  }

  &[data-variant="primary"] {
    background: linear-gradient(45deg, #4b6cb7 10%, #253b67 90%);
    color: var(--mantine-color-white);
    border-width: 0;
  }
}
`

const { Button, Group } = createMantine({
  components: { Button: { classNames: { root: "demo-custom-variant-root" } } }
})

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    InlineStyles(h, css),
    Group(h).children(
      Button(h, { variant: "danger" }).children("Danger variant"),
      Button(h, { variant: "primary" }).children("Primary variant")
    )
  )

export const meta = { centered: true }
