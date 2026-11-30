import { DataList, DataListItem, DataListItemLabel, DataListItemValue } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const data = [
  { label: "Name", value: "John Doe" },
  { label: "Email", value: "john@example.com" },
  { label: "Role", value: "Software Engineer" },
  { label: "Location", value: "San Francisco, CA" }
]

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    DataList(h, props).children(
      data.map((item) =>
        DataListItem(h).children(
          DataListItemLabel(h).children(item.label),
          DataListItemValue(h).children(item.value)
        )
      )
    ),
  code: `
import { DataList, DataListItem, DataListItemLabel, DataListItemValue } from "mantine-effect"

const data = [
  { label: "Name", value: "John Doe" },
  { label: "Email", value: "john@example.com" },
  { label: "Role", value: "Software Engineer" },
  { label: "Location", value: "San Francisco, CA" }
]

const view = (h) =>
  DataList(h, {{props}}).children(
    data.map((item) =>
      DataListItem(h).children(
        DataListItemLabel(h).children(item.label),
        DataListItemValue(h).children(item.value)
      )
    )
  )
`,
  controls: [
    { prop: "size", type: "size", libraryValue: "md", initialValue: "md" },
    {
      prop: "orientation",
      type: "segmented",
      data: [{ value: "vertical", label: "Vertical" }, { value: "horizontal", label: "Horizontal" }],
      initialValue: "vertical",
      libraryValue: "vertical"
    },
    { prop: "withDivider", type: "boolean", libraryValue: false, initialValue: false }
  ]
}
