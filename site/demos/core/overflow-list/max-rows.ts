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
  h.div.style({ resize: "horizontal", overflow: "auto", maxWidth: "500px" }).children(
    OverflowList(h, {
      data,
      gap: 4,
      maxRows: 2,
      renderOverflow: (items) => Badge(h).children(`+${items.length} more`),
      renderItem: (item) => Badge(h).children(item)
    })
  )
