import type { Html } from "@effect/ui/html"
import { createMantine, InlineStyles } from "mantine-effect"
import { HeartIcon } from "#icons"

// Demo.module.css
const css = `
.demo-custom-variant-action-icon {
  &[data-variant="danger"] {
    background-color: var(--mantine-color-red-9);
    color: var(--mantine-color-red-0);
  }

  &[data-variant="primary"] {
    background: linear-gradient(45deg, #4b6cb7 10%, #253b67 90%);
    color: var(--mantine-color-white);
  }
}
`

const { ActionIcon, Group } = createMantine({
  components: { ActionIcon: { classNames: { root: "demo-custom-variant-action-icon" } } }
})

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    InlineStyles(h, css),
    Group(h, { justify: "center" }).children(
      ActionIcon(h, { size: "xl", variant: "danger", "aria-label": "Danger variant" }).children(HeartIcon(h)),
      ActionIcon(h, { size: "xl", variant: "primary", "aria-label": "Primary variant" }).children(HeartIcon(h))
    )
  )

export const meta = { centered: true }
