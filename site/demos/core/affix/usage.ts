import { Command, Component, Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import { Affix, Button, Text, Transition } from "mantine-effect"
import { ArrowUpIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ScrolledWindow: { y: Schema.Number }, ClickedScrollToTop: {} })

// Mantine's `useWindowScroll`: the window's scroll position, now and on each scroll.
const windowScroll = Subscription.make(
  "windowScroll",
  Stream.callback<typeof Msg.Type>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const report = () => Queue.offerUnsafe(queue, Msg.ScrolledWindow({ y: window.scrollY }))
        report()
        window.addEventListener("scroll", report, { passive: true })
        return report
      }),
      (report) => Effect.sync(() => window.removeEventListener("scroll", report))
    )
  )
)

// …and its `scrollTo`.
const ScrollWindowToTop = Command.make("ScrollWindowToTop", {}, () =>
  Effect.sync(() => {
    window.scrollTo({ top: 0, behavior: "smooth" })
    return Component.noop
  }))

export const Demo = Html.component({
  name: "AffixUsageDemo",
  model: Schema.Struct({ scrollY: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ scrollY: 0 }),
  update: ($, message) =>
    Msg.match(message, {
      ScrolledWindow: ({ y }) => $.evolve({ scrollY: y }),
      ClickedScrollToTop: () => $.run(ScrollWindowToTop.make({}))
    }),
  subscriptions: () => [windowScroll],
  view: (h, model) =>
    h.div.children(
      Text(h, { ta: "center" }).children("Affix is located at the bottom of the screen, scroll to see it"),
      Affix(h, { position: { bottom: 20, left: 20 } }).children(
        Transition(h, {
          props: { transition: "slide-up", mounted: model.scrollY > 0 },
          view: (transition) =>
            transition.shouldRender
              ? Button(h, {
                leftSection: ArrowUpIcon(h, { size: 16 }),
                style: transition.styles,
                onPress: Msg.ClickedScrollToTop()
              }).children("Scroll to top")
              : h.text("")
        })
      )
    )
})
