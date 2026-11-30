import { Highlight as MHighlight } from "@mantine/core"
import { assert, describe, it } from "@effect/vitest"
import { Highlight, highlighter } from "../src/components/Highlight.ts"
import { expectParity, m } from "./parity.ts"

describe("Highlight parity", () => {
  const text = "Highlight this, definitely THIS and also that! Café cafe"
  const cases: ReadonlyArray<readonly [string, Record<string, unknown>]> = [
    ["single term", { highlight: "this" }],
    ["several terms, longest first", { highlight: ["this", "th", "definitely"] }],
    ["per-term colors", { highlight: [{ text: "this", color: "blue" }, { text: "that" }], color: "lime.3" }],
    ["case sensitive", { highlight: "this", caseInsensitive: false }],
    ["accent insensitive (default)", { highlight: "cafe" }],
    ["accent sensitive", { highlight: "cafe", accentInsensitive: false }],
    ["whole word", { highlight: "th", wholeWord: true }],
    ["whole word match", { highlight: "that", wholeWord: true }],
    ["regex characters are escaped", { highlight: "that!" }],
    ["blank terms are ignored", { highlight: ["", "  "] }],
    ["no match", { highlight: "zzz" }],
    ["css color, highlightStyles", { highlight: "also", color: "#abcdef", highlightStyles: { fontWeight: 700 } }],
    ["highlightStyles function", { highlight: "also", highlightStyles: () => ({ padding: "2px" }) }],
    ["text props", { highlight: "this", size: "lg", c: "dimmed", component: "span", mt: "xs", ta: "center" }],
    ["unstyled", { highlight: "this", unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => Highlight(h, { ...props, children: text } as any), m(MHighlight, props, text)))
  }
})

describe("highlighter", () => {
  it("splits like Mantine", () => {
    assert.deepStrictEqual(highlighter("abc", null), [{ chunk: "abc", highlighted: false }])
    assert.deepStrictEqual(highlighter("aXbx", "x"), [
      { chunk: "a", highlighted: false },
      { chunk: "X", highlighted: true },
      { chunk: "b", highlighted: false },
      { chunk: "x", highlighted: true }
    ])
    assert.deepStrictEqual(highlighter("crème", "creme"), [{ chunk: "crème", highlighted: true }])
  })
})
