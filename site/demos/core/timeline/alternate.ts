import type { Html } from "@effect/ui/html"
import { Text, Timeline } from "mantine-effect"
import { ChatCircleDotsIcon, GitBranchIcon, GitCommitIcon, GitPullRequestIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Timeline(h, {
    active: 2,
    bulletSize: 24,
    lineWidth: 2,
    items: [
      {
        bullet: GitBranchIcon(h, { size: 12 }),
        title: "New branch",
        opposite: Text(h, { size: "sm", c: "dimmed" }).children("2 hours ago"),
        children: Text(h, { c: "dimmed", size: "sm" }).children(
          "You've created new branch ",
          Text(h, { variant: "link", component: "span", inherit: true }).children("fix-notifications"),
          " from master"
        )
      },
      {
        bullet: GitCommitIcon(h, { size: 12 }),
        title: "Commits",
        opposite: Text(h, { size: "sm", c: "dimmed" }).children("52 minutes ago"),
        alternate: true,
        children: Text(h, { c: "dimmed", size: "sm" }).children(
          "You've pushed 23 commits to ",
          Text(h, { variant: "link", component: "span", inherit: true }).children("fix-notifications branch")
        )
      },
      {
        title: "Pull request",
        bullet: GitPullRequestIcon(h, { size: 12 }),
        lineVariant: "dashed",
        opposite: Text(h, { size: "sm", c: "dimmed" }).children("34 minutes ago"),
        children: Text(h, { c: "dimmed", size: "sm" }).children(
          "You've submitted a pull request ",
          Text(h, { variant: "link", component: "span", inherit: true }).children(
            "Fix incorrect notification message (#187)"
          )
        )
      },
      {
        title: "Code review",
        bullet: ChatCircleDotsIcon(h, { size: 12 }),
        opposite: Text(h, { size: "sm", c: "dimmed" }).children("12 minutes ago"),
        alternate: true,
        children: Text(h, { c: "dimmed", size: "sm" }).children(
          Text(h, { variant: "link", component: "span", inherit: true }).children("Robert Gluesticker"),
          " left a code review on your pull request"
        )
      }
    ]
  })
