import type { Html } from "@effect/ui/html"
import { createMantine, InlineStyles } from "mantine-effect"
import { HeartIcon } from "#icons"

// Demo.module.css
const css = `
.demo-custom-size-action-icon {
  --ai-size-xxs: 16px;
  --ai-size-xxl: 50px;
}
`

const { ActionIcon, Group } = createMantine({
  components: { ActionIcon: { classNames: { root: "demo-custom-size-action-icon" } } }
})

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    InlineStyles(h, css),
    Group(h, { justify: "center" }).children(
      ActionIcon(h, { size: "xxs", "aria-label": "Custom xxs size" }).children(HeartIcon(h, { size: 10 })),
      ActionIcon(h, { size: "xxl", "aria-label": "Custom xxl size" }).children(HeartIcon(h, { size: 32 }))
    )
  )
