import type { Html } from "@effect/ui/html"
import { createMantine, Group, InlineStyles } from "mantine-effect"
import { HeartIcon } from "#icons"

const css = `
.custom-size-root {
  --ai-size-xxs: 16px;
  --ai-size-xxl: 50px;
}
`

const { ActionIcon } = createMantine({
  components: {
    ActionIcon: { classNames: { root: "custom-size-root" } }
  }
})

export const view = <Msg>(h: Html.H<Msg>) => [
  InlineStyles(h, css),
  Group(h, { justify: "center" }).children(
    ActionIcon(h, { size: "xxs", attributes: { root: { "aria-label": "Custom xxs size" } } }).children(
      HeartIcon(h, { size: 10 })
    ),
    ActionIcon(h, { size: "xxl", attributes: { root: { "aria-label": "Custom xxl size" } } }).children(
      HeartIcon(h, { size: 32 })
    )
  )
]
