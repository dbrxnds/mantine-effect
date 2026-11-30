import type { Html } from "@effect/ui/html"
import { InlineStyles, TableOfContents } from "mantine-effect"

// Demo.module.css
const css = `
.demo-toc-control {
  transition: transform 100ms ease;

  &[data-active] {
    background-color: var(--mantine-color-lime-4);
    color: var(--mantine-color-black);
    transform: scale(1.1);
  }
}
`

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    InlineStyles(h, css),
    TableOfContents(h, {
      size: "sm",
      variant: "none",
      classNames: { control: "demo-toc-control" },
      minDepthToOffset: 0,
      depthOffset: 40,
      scrollSpyOptions: {
        selector: "h1, h2, h3, h4, h5, h6"
      },
      getControlProps: ({ data }) => ({
        scrollIntoView: true,
        children: data.value
      })
    })
  )

export const meta = { maxWidth: 340, centered: true }
