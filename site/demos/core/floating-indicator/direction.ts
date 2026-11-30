import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FloatingIndicator, InlineStyles, UnstyledButton } from "mantine-effect"
import {
  ArrowDownIcon,
  ArrowDownLeftIcon,
  ArrowDownRightIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ArrowUpLeftIcon,
  ArrowUpRightIcon,
  CircleIcon
} from "#icons"

// Demo.module.css
const css = `
.direction-root {
  position: relative;
  background-color: light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-8));
  width: fit-content;
  padding: var(--mantine-spacing-sm);
  border-radius: var(--mantine-radius-md);
}

.direction-indicator {
  background-color: light-dark(var(--mantine-color-white), var(--mantine-color-dark-6));
  border-radius: var(--mantine-radius-md);
  box-shadow: var(--mantine-shadow-md);
  border: 1px solid light-dark(var(--mantine-color-gray-2), var(--mantine-color-dark-4));
}

.direction-controls-group {
  display: flex;
}

.direction-control {
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: light-dark(var(--mantine-color-gray-6), var(--mantine-color-dark-2));
  border-radius: var(--mantine-radius-md);
}

.direction-control[data-active] {
  color: light-dark(var(--mantine-color-black), var(--mantine-color-white));
}

@media (hover: hover) {
  .direction-control:hover {
    color: light-dark(var(--mantine-color-black), var(--mantine-color-white));
    background-color: light-dark(var(--mantine-color-gray-1), var(--mantine-color-dark-7));
  }
}

@media (hover: none) {
  .direction-control:active {
    color: light-dark(var(--mantine-color-black), var(--mantine-color-white));
    background-color: light-dark(var(--mantine-color-gray-1), var(--mantine-color-dark-7));
  }
}

.direction-control svg {
  display: block;
  position: relative;
  z-index: 1;
}
`

const Msg = UiSchema.TaggedEnum({ SelectedDirection: { name: Schema.String } })

export const Demo = Html.component({
  name: "FloatingIndicatorDirectionDemo",
  model: Schema.Struct({ active: Schema.String }),
  message: Msg
}).make({
  init: () => ({ active: "center" }),
  update: ($, message) => Msg.match(message, { SelectedDirection: ({ name }) => $.evolve({ active: name }) }),
  view: (h, model) => {
    const control = (name: string, Icon: typeof CircleIcon) =>
      UnstyledButton(h, {
        className: "direction-control",
        onPress: Msg.SelectedDirection({ name }),
        mod: { name, active: model.active === name }
      }).children(Icon(h, { size: 26 }))

    return h.div.children(
      InlineStyles(h, css),
      FloatingIndicator(h, {
        target: `[data-name="${model.active}"]`,
        className: "direction-indicator",
        view: (indicator) =>
          indicator.parent(h.div.class("direction-root").attr("dir", "ltr")).children(
            indicator.indicator,
            h.div.class("direction-controls-group").children(
              control("up-left", ArrowUpLeftIcon),
              control("up", ArrowUpIcon),
              control("up-right", ArrowUpRightIcon)
            ),
            h.div.class("direction-controls-group").children(
              control("left", ArrowLeftIcon),
              control("center", CircleIcon),
              control("right", ArrowRightIcon)
            ),
            h.div.class("direction-controls-group").children(
              control("down-left", ArrowDownLeftIcon),
              control("down", ArrowDownIcon),
              control("down-right", ArrowDownRightIcon)
            )
          )
      })
    )
  }
})

export const meta = { centered: true, defaultExpanded: false }
