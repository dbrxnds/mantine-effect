import type { Html } from "@effect/ui/html"
import { Badge, OverflowList } from "mantine-effect"

const data = [
  "Apple",
  "Banana",
  "Cherry",
  "Date",
  "Elderberry",
  "Fig",
  "Grape",
  "Honeydew",
  "Indian Fig",
  "Jackfruit",
  "Kiwi",
  "Lemon",
  "Mango",
  "Nectarine",
  "Orange",
  "Papaya"
]

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.style({ resize: "horizontal", overflow: "auto", maxWidth: "100%" }).children(
    OverflowList(h, {
      data,
      gap: 4,
      collapseFrom: "start",
      renderOverflow: (items) => Badge(h).children(`+${items.length} more`),
      renderItem: (item) => Badge(h).children(item)
    })
  )
