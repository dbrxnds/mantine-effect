import { Mount, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { InlineStyles, SliderPointer, TrackSliderPointer } from "mantine-effect"
import { DotsSixVerticalIcon } from "#icons"

// Demo.module.css
const css = `
.custom-root { padding-top: 20px; }
.custom-track {
  --thumb-width: 20px;
  --thumb-offset: 10px;
  position: relative;
  height: 60px;
  display: flex;
}
.custom-filled {
  height: 100%;
  margin-right: calc(var(--thumb-offset) / 2 + var(--thumb-width) / 2);
  border-radius: var(--mantine-radius-md);
  background-color: var(--mantine-color-blue-filled);
  display: flex;
  align-items: center;
  padding-inline: 10px;
}
.custom-empty {
  height: 100%;
  margin-left: calc(var(--thumb-offset) / 2 + var(--thumb-width) / 2);
  border-radius: var(--mantine-radius-md);
  background-color: var(--mantine-color-gray-1);
  display: flex;
  align-items: center;
  padding-inline: 10px;
  justify-content: flex-end;
}
[data-mantine-color-scheme="dark"] .custom-empty { background-color: var(--mantine-color-dark-6); }
.custom-thumb {
  position: absolute;
  background-color: var(--mantine-color-white);
  border: 1px solid var(--mantine-color-gray-2);
  border-radius: var(--mantine-radius-md);
  height: 100%;
  width: var(--thumb-width);
  top: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--mantine-color-gray-5);
}
[data-mantine-color-scheme="dark"] .custom-thumb {
  background-color: var(--mantine-color-dark-6);
  border-color: var(--mantine-color-dark-4);
  color: var(--mantine-color-dark-0);
}
.custom-label {
  font-size: var(--mantine-font-size-xl);
  font-weight: 700;
  transition: transform 100ms ease, color 100ms ease;
}
.custom-label[data-filled] { color: var(--mantine-color-white); }
.custom-label[data-floating] {
  transform: translateY(-44px) translateX(-10px);
  color: var(--mantine-color-black);
}
.custom-label[data-floating]:not([data-filled]) { transform: translateY(-44px) translateX(10px); }
[data-mantine-color-scheme="dark"] .custom-label[data-floating] { color: var(--mantine-color-white); }
`

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

const Msg = UiSchema.TaggedEnum({ MovedPointer: { x: Schema.Number }, ChangedPointer: {} })

// Mantine's `useMove`: the track's pointer, as `x` from 0 to 1.
const useMove = TrackSliderPointer({ vertical: false, rtl: false, hover: false }).pipe(
  Mount.map((pointer) =>
    SliderPointer.match(pointer, {
      PressedTrack: ({ x }) => Msg.MovedPointer({ x }),
      MovedPointer: ({ x }) => Msg.MovedPointer({ x }),
      ReleasedPointer: () => Msg.ChangedPointer(),
      EndedScrub: () => Msg.ChangedPointer(),
      EnteredTrack: () => Msg.ChangedPointer(),
      LeftTrack: () => Msg.ChangedPointer()
    })
  )
)

export const Demo = Html.component({
  name: "SliderCustomSliderDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 0.3 }),
  update: {
    MovedPointer: ($, { x }) => $.evolve({ value: clamp(x, 0.1, 0.9) }),
    ChangedPointer: ($) => $.model
  },
  view: (h, { value }) => {
    const labelFloating = value < 0.2 || value > 0.8 ? "true" : undefined
    return h.div.class("custom-root").children(
      InlineStyles(h, css),
      h.div.class("custom-track").onMount(useMove).children(
        h.div
          .class("custom-filled")
          .style({ width: `calc(${value * 100}% - var(--thumb-width) / 2 - var(--thumb-offset) / 2)` })
          .children(
            h.span
              .class("custom-label")
              .attrs({ "data-floating": labelFloating, "data-filled": "true" })
              .children((value * 100).toFixed(0))
          ),
        h.div
          .class("custom-empty")
          .style({ width: `calc(${(1 - value) * 100}% - var(--thumb-width) / 2 - var(--thumb-offset) / 2)` })
          .children(
            h.span
              .class("custom-label")
              .attrs({ "data-floating": labelFloating })
              .children(((1 - value) * 100).toFixed(0))
          ),
        h.div
          .class("custom-thumb")
          .style({ left: `calc(${value * 100}% - var(--thumb-width) / 2)` })
          .children(DotsSixVerticalIcon(h))
      )
    )
  }
})

export const meta = { maxWidth: 500, centered: true }
