import { List, ListItem } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, list) =>
    List(h, list).children(
      ListItem(h, { list }).children("Clone or download repository from GitHub"),
      ListItem(h, { list }).children("Install dependencies with yarn"),
      ListItem(h, { list }).children("To start development server run npm start command"),
      ListItem(h, { list }).children("Run tests to make sure your changes do not break the build"),
      ListItem(h, { list }).children("Submit a pull request once you are done")
    ),
  code: `
import { List, ListItem } from "mantine-effect"

const view = (h) => {
  const list = {{props}}
  return List(h, list).children(
    ListItem(h, { list }).children("Clone or download repository from GitHub"),
    ListItem(h, { list }).children("Install dependencies with yarn"),
    ListItem(h, { list }).children("To start development server run npm start command"),
    ListItem(h, { list }).children("Run tests to make sure your changes do not break the build"),
    ListItem(h, { list }).children("Submit a pull request once you are done")
  )
}
`,
  controls: [
    {
      prop: "type",
      type: "segmented",
      data: [
        { value: "unordered", label: "Unordered" },
        { value: "ordered", label: "Ordered" }
      ],
      initialValue: "unordered",
      libraryValue: "unordered"
    },
    { prop: "size", type: "size", libraryValue: "md", initialValue: "md" },
    { prop: "withPadding", type: "boolean", libraryValue: false, initialValue: false }
  ]
}
