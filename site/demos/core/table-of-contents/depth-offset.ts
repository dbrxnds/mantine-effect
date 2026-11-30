import type { Html } from "@effect/ui/html"
import { TableOfContents } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  TableOfContents(h, {
    minDepthToOffset: 0,
    depthOffset: 40,
    size: "sm",
    scrollSpyOptions: {
      selector: "h1, h2, h3, h4, h5, h6"
    },
    getControlProps: ({ data }) => ({
      scrollIntoView: true,
      children: data.value
    })
  })

export const meta = { maxWidth: 340, centered: true }
