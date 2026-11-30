import type { Html } from "@effect/ui/html"
import { Divider, Text } from "mantine-effect"

const lorem =
  "Lorem ipsum dolor sit amet, consectetur adipisicing elit. Aperiam, officiis! Fugit minus ea, perferendis eum consectetur quae vitae. Aliquid, quam reprehenderit? Maiores sed pariatur aliquid commodi atque sunt officiis natus?"

export const view = <Msg>(h: Html.H<Msg>) => [
  Text(h).children(lorem),
  Divider(h, { my: "md" }),
  Text(h).children(lorem),
  Divider(h, { my: "md" }),
  Text(h).children(lorem)
]

export const meta = { centered: true, maxWidth: 500 }
