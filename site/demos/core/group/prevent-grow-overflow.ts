import type { Html } from "@effect/ui/html"
import { Box, Button, Group, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Box(h, { style: { overflow: "hidden" } }).children(
    Box(h, { maw: 500, p: "md", mx: "auto", bg: "var(--mantine-color-blue-light)" }).children(
      Text(h, { size: "sm", mb: 5 }).children(
        "preventGrowOverflow: true – each child width is always limited to 33% of parent width (since there are 3 children)"
      ),
      Group(h, { grow: true, wrap: "nowrap" }).children(
        Button(h, { variant: "default" }).children("First button"),
        Button(h, { variant: "default" }).children("Second button with large content"),
        Button(h, { variant: "default" }).children("Third button")
      ),
      Text(h, { size: "sm", mb: 5, mt: "md" }).children(
        "preventGrowOverflow: false – children will grow based on their content, they can take more than 33% of parent width"
      ),
      Group(h, { grow: true, preventGrowOverflow: false, wrap: "nowrap" }).children(
        Button(h, { variant: "default" }).children("First button"),
        Button(h, { variant: "default" }).children("Second button with large content"),
        Button(h, { variant: "default" }).children("Third button")
      )
    )
  )
