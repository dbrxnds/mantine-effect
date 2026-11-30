import { Avatar as MAvatar, AvatarGroup as MAvatarGroup } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, Story, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { createElement } from "react"
import {
  Avatar,
  AvatarGroup,
  AvatarImage,
  AvatarImageEvents,
  AvatarImageMessage,
  getInitials,
  getInitialsColor
} from "../src/components/Avatar.ts"
import { expectParity, m } from "./parity.ts"

describe("Avatar parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default (placeholder icon)", {}],
    ["light red lg radius", { color: "red", size: "lg", radius: "sm" }],
    ["filled", { variant: "filled", color: "cyan" }],
    ["variant only", { variant: "outline" }],
    ["numeric size", { size: 64 }],
    ["gradient", { variant: "gradient", gradient: { from: "blue", to: "red" } }],
    ["initials", { name: "Jane Doe" }],
    ["initials color", { name: "Jane Doe", color: "initials" }],
    ["initials color restricted", { name: "John Smith", color: "initials", allowedInitialsColors: ["red", "green"] }],
    ["single word name", { name: "madonna", alt: "Madonna" }],
    ["autoContrast", { color: "yellow.2", variant: "filled", autoContrast: true }],
    ["style props", { mt: "md", className: "extra", style: { opacity: 0.5 } }],
    ["outline, white, transparent, default", { variant: "white", color: "orange" }],
    ["transparent", { variant: "transparent", color: "dark" }],
    ["default", { variant: "default", size: "xl" }],
    ["css size, numeric radius", { size: "5rem", radius: 0 }],
    ["alt titles the placeholder", { alt: "Unknown user" }],
    ["responsive style props", { m: { base: 2, sm: 6 }, display: { base: "none", md: "flex" } }],
    [
      "Styles API",
      {
        classNames: { root: "r", placeholder: "p" },
        styles: { placeholder: { color: "red" } },
        attributes: { root: { "data-x": "1" }, placeholder: { "data-p": "2" } },
        unstyled: true
      }
    ],
    ["null src", { src: null, name: "No Image" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Avatar(h, props as any), m(MAvatar, props)))
  }
  it.effect("children replace initials", () =>
    expectParity((h) => Avatar(h, { name: "Jane Doe" }).children("JD!"), m(MAvatar, { name: "Jane Doe" }, "JD!")))
  it.effect("image", () =>
    expectParity(
      (h) => Avatar(h, { src: "a.png", alt: "Ann", imageProps: { loading: "lazy" } }),
      m(MAvatar, { src: "a.png", alt: "Ann", imageProps: { loading: "lazy" } })
    ))
  it.effect("image with Styles API", () =>
    expectParity(
      (h) => Avatar(h, { src: "b.png", classNames: { image: "img" }, styles: { image: { opacity: "0.5" } }, attributes: { image: { "data-i": "1" } } }),
      m(MAvatar, { src: "b.png", classNames: { image: "img" }, styles: { image: { opacity: 0.5 } }, attributes: { image: { "data-i": "1" } } })
    ))
  it.effect("component builder", () =>
    expectParity(
      (h) => Avatar(h, { component: h.a.attr("href", "/u/1"), name: "Ann Lee" }),
      m(MAvatar, { component: "a", href: "/u/1", name: "Ann Lee" })
    ))
  it.effect("keyed image: the AvatarImage child's server render", () =>
    expectParity((h) => Avatar(h, { key: "k", src: "k.png", alt: "K" }), m(MAvatar, { src: "k.png", alt: "K" })))
  it.effect("renderRoot with an image", () =>
    expectParity(
      (h) => Avatar(h, { src: "c.png", renderRoot: (root) => root.attr("data-wrapped", "true") }),
      m(MAvatar, { src: "c.png", renderRoot: (props: object) => createElement("div", { ...props, "data-wrapped": "true" }) })
    ))
  it("initials helpers", () => {
    assert.strictEqual(getInitials("Jane Mary Doe"), "JM")
    assert.strictEqual(getInitials("x"), "X")
    assert.include(["blue", "cyan", "grape", "green", "indigo", "lime", "orange", "pink", "red", "teal", "violet"], getInitialsColor("abc"))
  })
})

describe("AvatarGroup parity", () => {
  it.effect("default", () =>
    expectParity(
      (h) => AvatarGroup(h).children(Avatar(h, { withinGroup: true }), Avatar(h, { withinGroup: true, name: "A B" })),
      m(MAvatarGroup, null, m(MAvatar), m(MAvatar, { name: "A B" }))
    ))
  it.effect("spacing and style props", () =>
    expectParity(
      (h) => AvatarGroup(h, { spacing: "xl", mt: 4, className: "g" }).children(Avatar(h, { withinGroup: true })),
      m(MAvatarGroup, { spacing: "xl", mt: 4, className: "g" }, m(MAvatar))
    ))
})

describe("AvatarImage", () => {
  const AI = AvatarImage as unknown as Parameters<typeof Story.make>[0]
  it.effect("a failed image is the current src's; a new src gets a fresh try", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(AI, { src: "a.png" })
      s.send(AvatarImageMessage.FailedImage({ src: "a.png" })).emitted(AvatarImageEvents.Failed({ src: "a.png" }))
      assert.strictEqual((s.model as any).failed, "a.png")
      // A late error from an older src changes nothing.
      s.send(AvatarImageMessage.FailedImage({ src: "old.png" }))
      assert.strictEqual((s.model as any).failed, "a.png")
      s.send(AvatarImageMessage.ChangedSource({ src: "b.png" }))
      assert.strictEqual((s.model as any).failed, null)
    }))
})

const Message = UiSchema.TaggedEnum({ FailedAvatarImage: {}, ClickedNext: {} })

const Profile = Html.component({
  name: "Profile",
  model: Schema.Struct({ src: Schema.String, failures: Schema.Number }),
  message: Message
}).make({
  init: () => ({ src: "broken.png", failures: 0 }),
  update: ($, message) =>
    Message.match(message, {
      FailedAvatarImage: () => $.evolve({ failures: (n) => n + 1 }),
      ClickedNext: () => $.evolve({ src: "next.png" })
    }),
  view: (h, model) =>
    h.div(
      Avatar(h, { key: "ann", src: model.src, alt: "Ann", name: "Ann Lee", onImageError: Message.FailedAvatarImage() }),
      // Keyless: the image stays; the caller hears the error.
      Avatar(h, { src: "plain.png", alt: "Plain", onImageError: Message.FailedAvatarImage() }),
      Avatar(h, { src: "plain.png", alt: "Plain twin" }),
      h.button.attr("type", "button").on("click", Message.ClickedNext()).children("Next"),
      h.output.attr("aria-label", "failures").children(String(model.failures))
    )
})

it.layer(TestHost.layer(), { buildPerTest: true })("Avatar behaviour", (it) => {
  it.effect("a failed image falls back to the placeholder until the src changes", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Profile, {})
      const img = HtmlLocator.role("img", { name: "Ann" })
      yield* play.expect(img).toHaveAttribute("src", "broken.png")
      yield* play.fire(img, "error")
      yield* play.expect(img).toHaveCount(0)
      yield* play.expect(Locator.className("mantine-Avatar-placeholder")).toHaveText("AL")
      yield* play.expect(Locator.className("mantine-Avatar-placeholder")).toHaveAttribute("title", "Ann")
      yield* play.expect(HtmlLocator.label("failures")).toHaveText("1")
      yield* play.click(HtmlLocator.role("button", { name: "Next" }))
      yield* play.expect(img).toHaveAttribute("src", "next.png")
    }))
  it.effect("without a key the image stays and onImageError reports the failure", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Profile, {})
      const plain = HtmlLocator.role("img", { name: "Plain" })
      yield* play.fire(plain, "error")
      yield* play.expect(plain).toHaveCount(1)
      yield* play.expect(HtmlLocator.label("failures")).toHaveText("1")
    }))
})
