import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, CollapseTransition, Typography } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {} })

export const Demo = Html.component({
  name: "UseCollapseUsageDemo",
  model: Schema.Struct({ expanded: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ expanded: false }),
  update: ($) => $.evolve({ expanded: (expanded) => !expanded }),
  view: (h, model) =>
    h.div.children(
      Button(h, { onPress: Msg.ClickedToggle(), mb: "md" }).children(model.expanded ? "Collapse" : "Expand"),
      // `CollapseTransition` is `useCollapse`: it owns the transition and hands
      // out the styles and the `element` part, as `getCollapseProps()`.
      CollapseTransition(h, {
        props: {
          expanded: model.expanded,
          transitionDuration: 200,
          transitionTimingFunction: "ease",
          orientation: "vertical",
          respectReducedMotion: false
        },
        view: (collapse) =>
          collapse.element(
            h.div
              .style({ boxSizing: "border-box", ...collapse.styles() })
              .attr("aria-hidden", model.expanded ? "false" : "true")
          ).children(
            Typography(h, { bg: "var(--mantine-color-blue-light)", p: "xs", bdrs: "md" }).children(
              "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat."
            )
          )
      })
    )
})
