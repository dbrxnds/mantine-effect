import { TableOfContents } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    TableOfContents(h, {
      ...props,
      scrollSpyOptions: {
        selector: "#docs-content :is(h1, h2, h3, h4, h5, h6)"
      },
      getControlProps: ({ data }) => ({
        scrollIntoView: true,
        children: data.value
      })
    }),
  code: `
import { TableOfContents } from "mantine-effect"

const view = (h) =>
  TableOfContents(h, {
    scrollSpyOptions: {
      selector: "#docs-content :is(h1, h2, h3, h4, h5, h6)"
    },
    getControlProps: ({ data }) => ({
      scrollIntoView: true,
      children: data.value
    }){{, props}}
  })
`,
  controls: [
    { type: "segmented", prop: "variant", initialValue: "filled", data: ["filled", "light", "none"], libraryValue: null },
    { type: "color", prop: "color", initialValue: "blue", libraryValue: null },
    { type: "size", prop: "size", initialValue: "md", libraryValue: null },
    { type: "size", prop: "radius", initialValue: "md", libraryValue: null }
  ]
}

export const meta = { centered: true, maxWidth: 340 }
