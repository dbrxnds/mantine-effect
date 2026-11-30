import type { Html } from "@effect/ui/html"
import { List, ListItem, ThemeIcon } from "mantine-effect"
import { CheckCircleIcon, CircleDashedIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) => {
  // Items take the list's options as `list`, as Mantine's read them from context.
  const list = {
    spacing: "xs",
    size: "sm",
    center: true,
    icon: ThemeIcon(h, { color: "teal", size: 24, radius: "xl" }).children(CheckCircleIcon(h, { size: 16 }))
  } as const
  return List(h, list).children(
    ListItem(h, { list }).children("Clone or download repository from GitHub"),
    ListItem(h, { list }).children("Install dependencies with yarn"),
    ListItem(h, { list }).children("To start development server run npm start command"),
    ListItem(h, { list }).children("Run tests to make sure your changes do not break the build"),
    ListItem(h, {
      list,
      icon: ThemeIcon(h, { color: "blue", size: 24, radius: "xl" }).children(CircleDashedIcon(h, { size: 16 }))
    }).children("Submit a pull request once you are done")
  )
}

export const meta = { centered: true, maxWidth: 500 }
