import type { Html } from "@effect/ui/html"
import { Badge, Center, HoverCard, HoverCardDropdown, HoverCardTarget, OverflowList } from "mantine-effect"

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
      renderItem: (item) => Badge(h).children(item),
      renderOverflow: (items) =>
        Center(h).children(
          HoverCard(h, {
            children: (hoverCard) => [
              Badge(h, { renderRoot: (root) => HoverCardTarget(hoverCard, root) }).children(`+${items.length} more`),
              HoverCardDropdown(hoverCard).children(items.map((item) => h.div.children(item)))
            ]
          })
        )
    })
  )
