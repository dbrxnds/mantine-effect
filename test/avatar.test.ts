import { Avatar as MAvatar, AvatarGroup as MAvatarGroup } from "@mantine/core"
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { assert, describe, it } from "@effect/vitest"
import { Effect } from "effect"
import type { ReactElement } from "react"
import { Avatar, AvatarGroup, getInitials, getInitialsColor } from "../src/components/Avatar.ts"
import { expectParity, m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

// React 19 hoists a `<link rel="preload">` for every `<img>` it renders; it isn't Mantine's markup.
const expectParityWithoutPreload = (
  port: (h: Html.H<never>) => View.Input<never, never>,
  mantine: ReactElement
) =>
  Effect.map(renderEffect(port), (portHtml) => {
    const strip = (nodes: ReadonlyArray<NormalNode | string>): ReadonlyArray<NormalNode | string> =>
      nodes.filter((node) => typeof node === "string" || node.tag !== "link")
    assert.deepStrictEqual(normalizeEffect(portHtml), strip(normalizeMantine(renderMantine(mantine))))
  })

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
    ["style props", { mt: "md", className: "extra", style: { opacity: 0.5 } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Avatar(h, props as any), m(MAvatar, props)))
  }
  it.effect("children replace initials", () =>
    expectParity((h) => Avatar(h, { name: "Jane Doe" }).children("JD!"), m(MAvatar, { name: "Jane Doe" }, "JD!")))
  it.effect("image", () =>
    expectParityWithoutPreload(
      (h) => Avatar(h, { src: "a.png", alt: "Ann", imageProps: { loading: "lazy" } }),
      m(MAvatar, { src: "a.png", alt: "Ann", imageProps: { loading: "lazy" } })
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
