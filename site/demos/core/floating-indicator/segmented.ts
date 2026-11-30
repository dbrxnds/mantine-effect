import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FloatingIndicator, InlineStyles, UnstyledButton } from "mantine-effect"

// Demo.module.css
const css = `
.segmented-root {
  position: relative;
  background-color: light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-8));
  width: fit-content;
  border-radius: var(--mantine-radius-md);
  padding: 5px;
  border: 1px solid light-dark(var(--mantine-color-gray-2), var(--mantine-color-dark-4));
}

.segmented-control {
  padding: 7px 12px;
  line-height: 1;
  color: light-dark(var(--mantine-color-gray-7), var(--mantine-color-dark-2));
  border-radius: var(--mantine-radius-md);
  font-size: var(--mantine-font-size-sm);
  transition: color 100ms ease;
  font-weight: 600;
}

@media (hover: hover) {
  .segmented-control:hover {
    color: light-dark(var(--mantine-color-black), var(--mantine-color-white));
    background-color: light-dark(var(--mantine-color-gray-1), var(--mantine-color-dark-7));
  }
}

@media (hover: none) {
  .segmented-control:active {
    color: light-dark(var(--mantine-color-black), var(--mantine-color-white));
    background-color: light-dark(var(--mantine-color-gray-1), var(--mantine-color-dark-7));
  }
}

.segmented-control[data-active] {
  color: var(--mantine-color-white);
}

.segmented-control-label {
  position: relative;
  z-index: 1;
}

.segmented-indicator {
  background-color: var(--mantine-primary-color-filled);
  border-radius: var(--mantine-radius-md);
}
`

const data = ["React", "Vue", "Angular", "Svelte"]

const Msg = UiSchema.TaggedEnum({ SelectedControl: { index: Schema.Number } })

export const Demo = Html.component({
  name: "FloatingIndicatorSegmentedDemo",
  model: Schema.Struct({ active: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ active: 0 }),
  update: ($, message) => Msg.match(message, { SelectedControl: ({ index }) => $.evolve({ active: index }) }),
  view: (h, model) =>
    h.div.children(
      InlineStyles(h, css),
      // `target` is a selector, matched inside the parent: no refs to keep.
      FloatingIndicator(h, {
        target: `[data-item="${data[model.active]}"]`,
        className: "segmented-indicator",
        view: (indicator) =>
          indicator.parent(h.div.class("segmented-root")).children(
            data.map((item, index) =>
              UnstyledButton(h, {
                className: "segmented-control",
                onPress: Msg.SelectedControl({ index }),
                mod: { item, active: model.active === index }
              }).children(h.span.class("segmented-control-label").children(item))
            ),
            indicator.indicator
          )
      })
    )
})

export const meta = { centered: true, defaultExpanded: false }
