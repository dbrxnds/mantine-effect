import type { Html } from "@effect/ui/html"
import { Anchor, Breadcrumbs } from "mantine-effect"

const links = [
  { title: "Mantine", href: "https://mantine.dev" },
  { title: "Mantine hooks", href: "#" },
  { title: "use-id", href: "#" }
]

export const view = <Msg>(h: Html.H<Msg>) => {
  const items = links.map((item) => Anchor(h, { href: item.href }).children(item.title))
  return [
    Breadcrumbs(h, { items }),
    Breadcrumbs(h, {
      items,
      separator: "→",
      mt: "xs",
      separatorMargin: "md",
      classNames: { separator: "mantine-rotate-rtl" }
    })
  ]
}
