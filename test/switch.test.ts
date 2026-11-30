import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { Switch as MSwitch } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Switch, SwitchGroup } from "../src/components/Switch.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

describe("Switch parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["checked label", { checked: true, label: "Dark", onChange: noop }],
    ["unchecked controlled", { checked: false, label: "Dark", onChange: noop }],
    ["description error", { label: "Dark", description: "Theme", error: "Nope" }],
    ["boolean error", { label: "Dark", error: true }],
    ["disabled", { label: "Dark", disabled: true }],
    ["size radius color", { label: "Dark", size: "xl", radius: "xs", color: "grape" }],
    ["track labels off", { onLabel: "ON", offLabel: "OFF" }],
    ["track labels on", { onLabel: "ON", offLabel: "OFF", checked: true, onChange: noop }],
    ["thumb icon", { thumbIcon: "*" }],
    ["no thumb indicator", { withThumbIndicator: false }],
    ["label left", { label: "Dark", labelPosition: "left" }],
    ["name value", { name: "dark", value: "on" }],
    ["style props", { mx: "lg", className: "x", label: "Dark" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Switch(h, { id: "s", ...props } as any), m(MSwitch, { id: "s", ...props })))
  }
})

describe("SwitchGroup parity", () => {
  it.effect("group", () =>
    expectParity(
      (h) =>
        SwitchGroup(h, {
          id: "g",
          label: "Notify",
          description: "Channels",
          error: "Pick",
          size: "md",
          value: ["email"],
          children: (group) => [
            Switch(h, { id: "a", label: "Email", ...group.item("email") }),
            Switch(h, { id: "b", label: "SMS", ...group.item("sms") })
          ]
        }),
      m(
        MSwitch.Group,
        { id: "g", label: "Notify", description: "Channels", error: "Pick", size: "md", value: ["email"], onChange: noop },
        m(MSwitch, { id: "a", label: "Email", value: "email" }),
        m(MSwitch, { id: "b", label: "SMS", value: "sms" })
      )
    ))
})

describe("Switch behaviour", () => {
  const SwitchMessage = UiSchema.TaggedEnum({
    ToggledDarkMode: { dark: Schema.Boolean },
    PickedChannels: { channels: Schema.Array(Schema.String) }
  })
  const Prefs = Html.component({
    name: "Prefs",
    model: Schema.Struct({ dark: Schema.Boolean, channels: Schema.Array(Schema.String) }),
    message: SwitchMessage
  }).make({
    init: () => ({ dark: false, channels: [] }),
    update: ($, message) =>
      message._tag === "ToggledDarkMode"
        ? { ...$.model, dark: message.dark }
        : { ...$.model, channels: message.channels },
    view: (h, model) =>
      h.div.children(
        Switch(h, {
          label: "Dark mode",
          checked: model.dark,
          onChange: (dark) => SwitchMessage.ToggledDarkMode({ dark })
        }),
        SwitchGroup(h, {
          label: "Channels",
          value: model.channels,
          onChange: (channels) => SwitchMessage.PickedChannels({ channels }),
          children: (group) => Switch(h, { label: "SMS", ...group.item("sms") })
        }),
        h.output.children(`${model.dark}|${model.channels.join(",")}`)
      )
  })
  const dark = HtmlLocator.role("switch", { name: "Dark mode" })

  it.effect("toggling sends the new checked state", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Prefs, {})
      s.click(dark)
        .expect(dark).toBeChecked()
        .expect(Locator.tag("output")).toHaveText("true|")
        .click(HtmlLocator.role("switch", { name: "SMS" }))
        .expect(Locator.tag("output")).toHaveText("true|sms")
        .click(dark)
        .expect(Locator.tag("output")).toHaveText("false|sms")
    }))
})
