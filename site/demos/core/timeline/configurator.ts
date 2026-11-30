import { Box, Text, Timeline } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Box(h, { maw: 320, mx: "auto" }).children(
      Timeline(h, {
        active: 1,
        bulletSize: 24,
        lineWidth: 2,
        ...props,
        items: [
          {
            title: "New branch",
            children: [
              Text(h, { c: "dimmed", size: "sm" }).children(
                "You've created new branch ",
                Text(h, { variant: "link", component: "span", inherit: true }).children("fix-notifications"),
                " from master"
              ),
              Text(h, { size: "xs", mt: 4 }).children("2 hours ago")
            ]
          },
          {
            title: "Commits",
            children: [
              Text(h, { c: "dimmed", size: "sm" }).children(
                "You've pushed 23 commits to ",
                Text(h, { variant: "link", component: "span", inherit: true }).children("fix-notifications"),
                " branch"
              ),
              Text(h, { size: "xs", mt: 4 }).children("52 minutes ago")
            ]
          },
          {
            title: "Pull request",
            lineVariant: "dashed",
            children: [
              Text(h, { c: "dimmed", size: "sm" }).children(
                "You've submitted a pull request ",
                Text(h, { variant: "link", component: "span", inherit: true }).children(
                  "Fix incorrect notification message (#187)"
                )
              ),
              Text(h, { size: "xs", mt: 4 }).children("34 minutes ago")
            ]
          },
          {
            title: "Code review",
            children: [
              Text(h, { c: "dimmed", size: "sm" }).children(
                Text(h, { variant: "link", component: "span", inherit: true }).children("Robert Gluesticker"),
                " left a code review on your pull request"
              ),
              Text(h, { size: "xs", mt: 4 }).children("12 minutes ago")
            ]
          }
        ]
      })
    ),
  code: `
import { Text, Timeline } from "mantine-effect"

const items = (h) => [
  {
    title: "New branch",
    children: [
      Text(h, { c: "dimmed", size: "sm" }).children(
        "You've created new branch ",
        Text(h, { variant: "link", component: "span", inherit: true }).children("fix-notifications"),
        " from master"
      ),
      Text(h, { size: "xs", mt: 4 }).children("2 hours ago")
    ]
  },
  {
    title: "Commits",
    children: [
      Text(h, { c: "dimmed", size: "sm" }).children(
        "You've pushed 23 commits to ",
        Text(h, { variant: "link", component: "span", inherit: true }).children("fix-notifications"),
        " branch"
      ),
      Text(h, { size: "xs", mt: 4 }).children("52 minutes ago")
    ]
  },
  {
    title: "Pull request",
    lineVariant: "dashed",
    children: [
      Text(h, { c: "dimmed", size: "sm" }).children(
        "You've submitted a pull request ",
        Text(h, { variant: "link", component: "span", inherit: true }).children(
          "Fix incorrect notification message (#187)"
        )
      ),
      Text(h, { size: "xs", mt: 4 }).children("34 minutes ago")
    ]
  },
  {
    title: "Code review",
    children: [
      Text(h, { c: "dimmed", size: "sm" }).children(
        Text(h, { variant: "link", component: "span", inherit: true }).children("Robert Gluesticker"),
        " left a code review on your pull request"
      ),
      Text(h, { size: "xs", mt: 4 }).children("12 minutes ago")
    ]
  }
]

const view = (h) => Timeline(h, { items: items(h){{, props}} })
`,
  controls: [
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "blue" },
    { prop: "radius", type: "size", initialValue: "xl", libraryValue: "xl" },
    { prop: "active", type: "number", initialValue: 1, libraryValue: null, min: -1, max: 3 },
    { prop: "reverseActive", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "lineWidth", type: "number", initialValue: 4, libraryValue: 4, min: 1, max: 6 },
    { prop: "bulletSize", type: "number", initialValue: 25, libraryValue: 20, min: 18, max: 40, step: 1 },
    {
      prop: "align",
      type: "segmented",
      data: [{ label: "Left", value: "left" }, { label: "Right", value: "right" }],
      initialValue: "left",
      libraryValue: "left"
    }
  ]
}
