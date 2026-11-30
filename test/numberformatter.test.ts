import { NumberFormatter as MNumberFormatter } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { NumberFormatter, type NumberFormatterOptions } from "../src/components/NumberFormatter.ts"
import { expectParity, m } from "./parity.ts"

describe("NumberFormatter parity", () => {
  const cases: ReadonlyArray<readonly [string, NumberFormatterOptions]> = [
    ["no value", {}],
    ["integer", { value: 1234567 }],
    ["float", { value: 1234.5678 }],
    ["thousandSeparator true", { value: 1234567.891, thousandSeparator: true }],
    ["custom separators", { value: 1234567.891, thousandSeparator: ".", decimalSeparator: "," }],
    ["apostrophe separator", { value: 9876543, thousandSeparator: "'" }],
    ["space separator, wan", { value: 123456789, thousandSeparator: " ", thousandsGroupStyle: "wan" }],
    ["lakh", { value: 12345678.9, thousandSeparator: true, thousandsGroupStyle: "lakh" }],
    ["none style", { value: 12345678, thousandSeparator: true, thousandsGroupStyle: "none" }],
    ["prefix suffix", { value: 99, prefix: "$ ", suffix: " USD" }],
    ["decimalScale rounds", { value: 1.005, decimalScale: 2 }],
    ["decimalScale carries", { value: 9.999, decimalScale: 2 }],
    ["decimalScale 0", { value: 12.7, decimalScale: 0 }],
    ["fixedDecimalScale", { value: 5, decimalScale: 3, fixedDecimalScale: true }],
    ["fixedDecimalScale from string", { value: "5.1", decimalScale: 3, fixedDecimalScale: true }],
    ["negative", { value: -1234.5, thousandSeparator: true, prefix: "€" }],
    ["negative not allowed", { value: -42, allowNegative: false }],
    ["prefix starting with -", { value: 5, prefix: "-" }],
    ["exponent large", { value: 1.5e21, thousandSeparator: true }],
    ["exponent small", { value: 1.5e-7 }],
    ["numeric string", { value: "1234567.5", thousandSeparator: true }],
    ["formatted string", { value: "$1,234.5", prefix: "$", thousandSeparator: true }],
    ["digit prefix makes strings non-numeric", { value: "12", prefix: "1" }],
    ["empty string", { value: "" }],
    ["NaN", { value: Number.NaN }],
    ["span attributes", { value: 3, className: "c", style: { color: "red" }, id: "n" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => NumberFormatter(h, props), m(MNumberFormatter, props)))
  }
})
