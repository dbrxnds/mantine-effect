import type { View } from "@effect/ui"
import { Button, EmptyState, EmptyStateActions, type EmptyStateOptions } from "mantine-effect"
import { MagnifyingGlassIcon } from "#icons"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => {
    const emptyState: EmptyStateOptions<never> = {
      icon: MagnifyingGlassIcon(h),
      title: "No results found",
      description:
        "We couldn't find anything matching your search. Try adjusting your filters or searching with different keywords to see more results.",
      ...props
    }
    // EmptyState's return type carries `any` requirements (a port typing gap).
    return EmptyState(h, emptyState).children(
      EmptyStateActions(h, { emptyState }).children(Button(h, { variant: "default" }).children("Reset filters"))
    ) as unknown as View.Input<never>
  },
  code: `
import { Button, EmptyState, EmptyStateActions } from "mantine-effect"
import { MagnifyingGlassIcon } from "#icons"

const view = (h) => {
  const emptyState = {
    icon: MagnifyingGlassIcon(h),
    title: "No results found",
    description:
      "We couldn't find anything matching your search. Try adjusting your filters or searching with different keywords to see more results."{{, props}}
  }
  return EmptyState(h, emptyState).children(
    EmptyStateActions(h, { emptyState }).children(Button(h, { variant: "default" }).children("Reset filters"))
  )
}
`,
  controls: [
    { prop: "size", type: "size", libraryValue: "md", initialValue: "md" },
    {
      prop: "align",
      type: "segmented",
      data: [
        { value: "center", label: "Center" },
        { value: "left", label: "Left" },
        { value: "right", label: "Right" }
      ],
      initialValue: "center",
      libraryValue: "center"
    },
    { prop: "withIndicatorBackground", type: "boolean", libraryValue: false, initialValue: false }
  ]
}

export const meta = { centered: true, maxWidth: 420 }
