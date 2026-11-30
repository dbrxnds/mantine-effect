import type { Html } from "@effect/ui/html"
import { ColorSwatch, DEFAULT_THEME, Group, Stack, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Stack(h, { gap: "xs" }).children(
    ...Object.keys(DEFAULT_THEME.colors).map((name) =>
      Group(h, { gap: 4, wrap: "nowrap" }).children(
        Text(h, { size: "sm", fw: 500, w: 70 }).children(name),
        ...Array.from({ length: 10 }, (_, index) =>
          ColorSwatch(h, { color: `var(--mantine-color-${name}-${index})`, radius: "sm", size: 32 }).children(
            Text(h, { size: "xs", c: index < 5 ? "black" : "white" }).children(String(index))
          ))
      )
    )
  )
