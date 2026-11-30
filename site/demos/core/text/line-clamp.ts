import type { Html } from "@effect/ui/html"
import { Text, Typography } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Text(h, { lineClamp: 3, component: "div" }).children(
    Typography(h).children(
      h.h3.children("Line clamp with Typography"),
      h.p.children(
        "Lorem ipsum dolor sit amet consectetur adipisicing elit. Nesciunt nulla quam aut sed corporis voluptates praesentium inventore, sapiente ex tempore sit consequatur debitis non! Illo cum ipsa reiciendis quidem facere, deserunt eos totam impedit. Vel ab, ipsum veniam aperiam odit molestiae incidunt minus, sint eos iusto earum quaerat vitae perspiciatis."
      )
    )
  )
