import { BackgroundImage, Box, Center, Text } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Box(h, { maw: 300, mx: "auto" }).children(
      BackgroundImage(h, {
        ...props,
        src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-6.png"
      }).children(
        Center(h, { p: "md" }).children(
          Text(h, { c: "white" }).children(
            "BackgroundImage component can be used to add any content on image. It is useful for hero headers and other similar sections"
          )
        )
      )
    ),
  code: `
import { BackgroundImage, Box, Center, Text } from "mantine-effect"

const view = (h) =>
  Box(h, { maw: 300, mx: "auto" }).children(
    BackgroundImage(h, {
      src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-6.png"{{, props}}
    }).children(
      Center(h, { p: "md" }).children(
        Text(h, { c: "white" }).children(
          "BackgroundImage component can be used to add any content on image. It is useful for hero headers and other similar sections"
        )
      )
    )
  )
`,
  controls: [{ prop: "radius", type: "size", initialValue: "md", libraryValue: null }]
}
