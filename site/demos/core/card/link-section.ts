import type { Html } from "@effect/ui/html"
import { Badge, Button, Card, CardSection, Group, Image, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Card(h, { shadow: "sm", padding: "lg", withBorder: true }).children(
    CardSection(h, { component: "a" }).attr("href", "https://mantine.dev/").children(
      Image(h, {
        src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-8.png",
        h: 160,
        alt: "Norway"
      })
    ),
    Group(h, { justify: "space-between", mt: "md", mb: "xs" }).children(
      Text(h, { fw: 500 }).children("Norway Fjord Adventures"),
      Badge(h, { color: "pink" }).children("On Sale")
    ),
    Text(h, { size: "sm", c: "dimmed" }).children(
      "With Fjord Tours you can explore more of the magical fjord landscapes with tours and activities on and around the fjords of Norway"
    ),
    Button(h, { color: "blue", fullWidth: true, mt: "md" }).children("Book classic tour now")
  )

export const meta = { centered: true, maxWidth: 340, dimmed: true }
