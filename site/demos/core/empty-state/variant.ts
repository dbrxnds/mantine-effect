import type { View } from "@effect/ui"
import { EmptyState, type EmptyStateOptions } from "mantine-effect"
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
    return EmptyState(h, emptyState) as unknown as View.Input<never>
  },
  code: `
import { EmptyState } from "mantine-effect"
import { MagnifyingGlassIcon } from "#icons"

const view = (h) =>
  EmptyState(h, {
    icon: MagnifyingGlassIcon(h),
    title: "No results found",
    description:
      "We couldn't find anything matching your search. Try adjusting your filters or searching with different keywords to see more results."{{, props}}
  })
`,
  controls: [
    {
      prop: "variant",
      type: "segmented",
      data: [
        { value: "filled", label: "Filled" },
        { value: "light", label: "Light" }
      ],
      initialValue: "light",
      libraryValue: "light"
    },
    { prop: "color", type: "color", initialValue: "blue", libraryValue: null }
  ]
}

export const meta = { centered: true, maxWidth: 420 }
