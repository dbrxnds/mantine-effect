/**
 * Rating — Mantine `Rating` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Rating` (with `RatingItem`,
 * `StarSymbol`, `StarIcon`). Same DOM (`root > symbolGroup > (input[type=radio]
 * + label > symbolBody > symbol)*`), classes, data attributes, ids and CSS
 * variables, fractions included, so Mantine's CSS styles it unchanged.
 *
 * The value is controlled: `value` comes in as an option, and a click on a
 * symbol (its label checks its radio), Space on a radio, or a keyboard move
 * between the radios sends `onChange(value)`. Clicking the symbol that is
 * already the value sends nothing (Mantine calls `onChange` with the same
 * value).
 *
 *   Rating(h, { value: model.stars, onChange: (stars) => Msg.RatedRecipe({ stars }), fractions: 2 })
 *
 * Ids: the root takes `id`, else `h.id("mantine-Rating", name)`; the radios
 * are `<id>-<group>-<fraction>` and share `name`, else `<id>-name`.
 *
 * Declared divergences: no hover preview (Mantine measures the pointer
 * against the root's bounding box and keeps the hovered value in state; the
 * symbols show the value only, `onHover` doesn't exist, and `symbolGroup`
 * never gets `data-active`); no touch-to-rate on `touchstart`; arrow keys
 * between the radios commit the value (Mantine only previews it until
 * Space or a click); left-to-right only (no `rtl` clip paths).
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { RatingClasses } from "../core/classes.ts"
import { getThemeColor } from "../core/color.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getSize, type MantineSize } from "../core/units.ts"

export type RatingSelector = "root" | "starSymbol" | "symbolGroup" | "symbolBody" | "input" | "label"

export interface RatingOptions<Msg> extends BoxProps, StylesApiProps<RatingSelector>, ThemeProps {
  readonly value?: number | undefined
  /** Maps the picked value to the caller's message. */
  readonly onChange?: ((value: number) => Msg | undefined) | undefined
  readonly id?: string | undefined
  /** The radios' `name`. */
  readonly name?: string | undefined
  /** Symbols. Default `5`. */
  readonly count?: number | undefined
  /** Parts each symbol splits into. Default `1`. */
  readonly fractions?: number | undefined
  readonly readOnly?: boolean | undefined
  readonly size?: MantineSize | (string & {}) | number | undefined
  /** Theme color key or any CSS color. Default `yellow`. */
  readonly color?: string | undefined
  /** Each radio's `aria-label`. Default the value. */
  readonly getSymbolLabel?: ((value: number) => string) | undefined
  readonly emptySymbol?: View.Input<Msg> | ((value: number) => View.Input<Msg>) | undefined
  readonly fullSymbol?: View.Input<Msg> | ((value: number) => View.Input<Msg>) | undefined
  /** Fills only the selected symbol. */
  readonly highlightSelectedOnly?: boolean | undefined
  readonly variant?: string | undefined
}

const defaultProps = {
  size: "sm",
  count: 5,
  fractions: 1,
  color: "yellow"
} as const

export const ratingVars = (theme: MantineTheme, { size, color }: RatingOptions<unknown>) => ({
  root: {
    "--rating-size": getSize(size, "rating-size"),
    "--rating-color": getThemeColor(color, theme)
  }
})

const roundValueTo = (value: number, to: number): number => {
  const rounded = Math.round(value / to) * to
  const precision = `${to}`.split(".")[1]?.length || 0
  return Number(rounded.toFixed(precision))
}

const STAR_PATH =
  "M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z"

export const Rating = <Msg>(h: Html.H<Msg>, options: RatingOptions<Msg> = {}) => {
  const props = useProps("Rating", defaultProps as Partial<RatingOptions<Msg>>, options)
  const getStyles = createStyles<RatingSelector, typeof props>({
    name: "Rating",
    classes: RatingClasses,
    props,
    varsResolver: ratingVars
  })
  const id = props.id ?? h.id("mantine-Rating", props.name)
  const name = props.name ?? `${id}-name`
  const fractions = Math.floor(props.fractions ?? 1)
  const count = Math.floor(props.count ?? 5)
  const decimalUnit = 1 / fractions
  const value = roundValueTo(props.value ?? 0, decimalUnit)
  const readOnly = props.readOnly === true
  const getSymbolLabel = props.getSymbolLabel ?? ((v: number) => `${v}`)
  const onChange = props.onChange

  const symbol = (symbolValue: number, full: boolean): View.Input<Msg> => {
    const custom = full ? props.fullSymbol : props.emptySymbol
    const resolved = typeof custom === "function" ? custom(symbolValue) : custom
    if (resolved !== undefined && resolved !== null && resolved !== false && resolved !== "") return resolved
    return applyBox(h.svg, getStyles("starSymbol"), {
      attrs: {
        viewBox: "0 0 24 24",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        fill: "none",
        xmlns: "http://www.w3.org/2000/svg",
        "data-filled": full ? "true" : undefined
      }
    }).children(h.path.attr("d", STAR_PATH))
  }

  const item = (symbolValue: number, fractionValue: number, itemId: string) => {
    const full = props.highlightSelectedOnly ? symbolValue === value : symbolValue <= value
    const active = symbolValue === value
    const zIndex = fractionValue === 1 ? undefined : active ? "2" : "0"
    const clipPath = fractionValue === 1 ? undefined : `inset(0 ${active ? 100 - fractionValue * 100 : 100}% 0 0)`
    const body = applyBox(h.div, getStyles("symbolBody", { style: { "--rating-symbol-clip-path": clipPath } }))
      .children(symbol(symbolValue, full))
    const labelStyles = getStyles("label", { style: { "--rating-item-z-index": zIndex } })
    if (readOnly) {
      // Mantine renders `htmlFor` on the read-only `div` too.
      return [applyBox(h.div, labelStyles, { attrs: { "data-read-only": "true", for: itemId } }).children(body)]
    }
    let input = applyBox(h.input, getStyles("input"), {
      attrs: {
        id: itemId,
        type: "radio",
        "data-active": active ? "true" : undefined,
        "aria-label": getSymbolLabel(symbolValue),
        name,
        value: String(symbolValue)
      }
    }).checked(active)
    // A click on the label checks its radio, whose `change` sends the value.
    const label = applyBox(h.label, labelStyles, { attrs: { for: itemId } }).children(body)
    if (onChange !== undefined) {
      input = input
        .on("change", () => onChange(symbolValue))
        .on("keydown", ({ key }) => key === " " ? onChange(symbolValue) : undefined)
    }
    return [input, label]
  }

  const groups = Array.from({ length: count }, (_, index) => {
    const integerValue = index + 1
    const items = Array.from({ length: index === 0 ? fractions + 1 : fractions }, (__, fractionIndex) => {
      const fractionValue = decimalUnit * (index === 0 ? fractionIndex : fractionIndex + 1)
      const symbolValue = roundValueTo(integerValue - 1 + fractionValue, decimalUnit)
      return item(symbolValue, fractionValue, `${id}-${index}-${fractionIndex}`)
    })
    return applyBox(h.div, getStyles("symbolGroup")).children(...items.flat())
  })

  return applyBox(h.div, getStyles("root"), {
    variant: props.variant,
    size: props.size as string | number | undefined,
    theme: props.theme,
    box: props,
    mod: props.mod,
    attrs: { id }
  }).children(...groups)
}
