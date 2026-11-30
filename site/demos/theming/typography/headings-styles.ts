import type { Html } from "@effect/ui/html"
import { createMantine, InlineStyles } from "mantine-effect"

const css = `
.heading:is(h1) {
  font-weight: 900;
}
.heading:is(h5, h6) {
  color: var(--mantine-color-dimmed);
}
`

const { Title } = createMantine({
  components: {
    Title: { classNames: { root: "heading" } }
  }
})

export const view = <Msg>(h: Html.H<Msg>) => [
  InlineStyles(h, css),
  Title(h, { order: 1 }).children("Heading 1"),
  Title(h, { order: 2 }).children("Heading 2"),
  Title(h, { order: 3 }).children("Heading 3"),
  Title(h, { order: 4 }).children("Heading 4"),
  Title(h, { order: 5 }).children("Heading 5"),
  Title(h, { order: 6 }).children("Heading 6")
]
