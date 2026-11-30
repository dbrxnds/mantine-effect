import type { Html } from "@effect/ui/html"
import { createMantine, InlineStyles } from "mantine-effect"

// Demo.module.css, as a stylesheet on the page
const css = `
.responsive-container {
  max-width: 300px;
}

@media (min-width: 25em) {
  .responsive-container {
    max-width: 400px;
  }
}

@media (min-width: 37.5em) {
  .responsive-container {
    max-width: 600px;
  }
}
`

const { Container } = createMantine({
  components: {
    Container: {
      classNames: (_, { size }) => ({
        root: size === "responsive" ? "responsive-container" : ""
      })
    }
  }
})

export const view = <Msg>(h: Html.H<Msg>) => [
  InlineStyles(h, css),
  Container(h, { size: "responsive", bg: "var(--mantine-color-blue-light)" }).children(
    "Container with responsive size"
  )
]
