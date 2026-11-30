import type { Html } from "@effect/ui/html"
import { Avatar, Text, ThemeIcon, Timeline } from "mantine-effect"
import { SunIcon, VideoCameraIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Timeline(h, {
    bulletSize: 24,
    items: [
      {
        title: "Default bullet",
        children: Text(h, { c: "dimmed", size: "sm" }).children("Default bullet without anything")
      },
      {
        title: "Avatar",
        bullet: Avatar(h, {
          size: 22,
          radius: "xl",
          src: "https://avatars0.githubusercontent.com/u/10353856?s=460&u=88394dfd67727327c1f7670a1764dc38a8a24831&v=4"
        }),
        children: Text(h, { c: "dimmed", size: "sm" }).children("Timeline bullet as avatar image")
      },
      {
        title: "Icon",
        bullet: SunIcon(h, { size: 13 }),
        children: Text(h, { c: "dimmed", size: "sm" }).children("Timeline bullet as icon")
      },
      {
        title: "ThemeIcon",
        bullet: ThemeIcon(h, { size: 22, variant: "gradient", gradient: { from: "lime", to: "cyan" }, radius: "xl" })
          .children(VideoCameraIcon(h, { size: 13 })),
        children: Text(h, { c: "dimmed", size: "sm" }).children("Timeline bullet as ThemeIcon component")
      }
    ]
  })

export const meta = { centered: true, maxWidth: 320 }
