import type { Html } from "@effect/ui/html"
import { Box, Text, Timeline } from "mantine-effect"
import { ChatCircleDotsIcon, GitBranchIcon, GitCommitIcon, GitPullRequestIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Box(h, { maw: 320, mx: "auto" }).children(
    Timeline(h, {
      active: 1,
      bulletSize: 24,
      lineWidth: 2,
      items: [
        {
          bullet: GitBranchIcon(h, { size: 13 }),
          title: "New branch",
          children: [
            Text(h, { c: "dimmed", size: "sm" }).children(
              "You've created new branch ",
              Text(h, { variant: "link", component: "span", inherit: true }).children("fix-notifications"),
              " from master"
            ),
            Text(h, { size: "xs", mt: 4 }).children("2 hours ago")
          ]
        },
        {
          bullet: GitCommitIcon(h, { size: 13 }),
          title: "Commits",
          children: [
            Text(h, { c: "dimmed", size: "sm" }).children(
              "You've pushed 23 commits to ",
              Text(h, { variant: "link", component: "span", inherit: true }).children("fix-notifications"),
              " branch"
            ),
            Text(h, { size: "xs", mt: 4 }).children("52 minutes ago")
          ]
        },
        {
          title: "Pull request",
          bullet: GitPullRequestIcon(h, { size: 13 }),
          lineVariant: "dashed",
          children: [
            Text(h, { c: "dimmed", size: "sm" }).children(
              "You've submitted a pull request ",
              Text(h, { variant: "link", component: "span", inherit: true }).children(
                "Fix incorrect notification message (#187)"
              )
            ),
            Text(h, { size: "xs", mt: 4 }).children("34 minutes ago")
          ]
        },
        {
          title: "Code review",
          bullet: ChatCircleDotsIcon(h, { size: 13 }),
          children: [
            Text(h, { c: "dimmed", size: "sm" }).children(
              Text(h, { variant: "link", component: "span", inherit: true }).children("Robert Gluesticker"),
              " left a code review on your pull request"
            ),
            Text(h, { size: "xs", mt: 4 }).children("12 minutes ago")
          ]
        }
      ]
    })
  )
