import type { Html } from "@effect/ui/html"
import { Box, Card, CardSection, Group, RingProgress, Text } from "mantine-effect"

const completed = 1887
const total = 2334
const stats = [
  { value: 447, label: "Remaining" },
  { value: 76, label: "In progress" }
]

export const view = <Msg>(h: Html.H<Msg>) => {
  const items = stats.map((stat) =>
    h.div.children(
      Text(h).children(String(stat.value)),
      Text(h, { size: "xs", c: "dimmed" }).children(stat.label)
    )
  )

  return Card(h, { padding: "sm", withBorder: true, orientation: "horizontal" }).children(
    CardSection(h, { inheritPadding: true, px: "xs", withBorder: true }).children(
      RingProgress(h, {
        roundCaps: true,
        thickness: 6,
        size: 150,
        sections: [{ value: (completed / total) * 100, color: "blue" }],
        label: h.div.children(
          Text(h, { ta: "center", fz: "lg" }).children(`${((completed / total) * 100).toFixed(0)}%`),
          Text(h, { ta: "center", fz: "xs", c: "dimmed" }).children("Completed")
        )
      })
    ),
    CardSection(h, { inheritPadding: true, px: "md" }).children(
      Text(h, { fz: "xl" }).children("Project tasks"),
      Box(h, { mt: "xs" }).children(
        Text(h).children("1887"),
        Text(h, { fz: "xs", c: "dimmed" }).children("Completed")
      ),
      Group(h, { mt: "sm" }).children(items)
    )
  )
}

export const meta = { maxWidth: 400, centered: true, dimmed: true, defaultExpanded: false }
