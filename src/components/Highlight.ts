/**
 * Highlight — Mantine `Highlight` on Effect UI: `Text` with the matches of
 * one or more substrings wrapped in `Mark`.
 *
 * Upstream: `@mantine/core/components/Highlight` (and its `highlighter`).
 * Same DOM (`Text` root with `mantine-Highlight-root`, then a `<span>` per
 * plain chunk and a `<mark data-highlight>` per match), classes and CSS
 * variables. Matching is Mantine's: terms are regex-escaped, blank terms are
 * ignored, longer terms win, and it's case- and accent-insensitive by default,
 * with `wholeWord` word boundaries.
 *
 * The text is the `children` option, since the chunks are computed from it.
 * The returned builder is the Text root, already holding the chunks.
 *
 *   Highlight(h, { highlight: ["this", { text: "that", color: "blue" }], children: "Highlight this and that" })
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import type { MantineTheme } from "../core/theme.ts"
import { useProps } from "../core/styles.ts"
import type { BoxElement } from "./Box.ts"
import { Mark } from "./Mark.ts"
import { renderText, type TextOptions } from "./Text.ts"

export interface HighlightTerm {
  /** The text to highlight. */
  readonly text: string
  /** Its background: a theme color key or any CSS color, over `color`. */
  readonly color?: string | undefined
}

export interface HighlightOptions<T extends Html.ContainerTag = "p"> extends Omit<TextOptions<T>, "color"> {
  /** Substring(s) to highlight in `children`. */
  readonly highlight: string | ReadonlyArray<string> | ReadonlyArray<HighlightTerm>
  /** The string to highlight in. */
  readonly children: string
  /** Default background of the matches. Defaults to `yellow`. */
  readonly color?: string | undefined
  /** Inline style of every `<mark>`, or a function of the theme. */
  readonly highlightStyles?: Html.Style | ((theme: MantineTheme) => Html.Style) | undefined
  /** Matches whole words only. Defaults to `false`. */
  readonly wholeWord?: boolean | undefined
  /** Defaults to `true`. */
  readonly caseInsensitive?: boolean | undefined
  /** Defaults to `true`: `cafe` matches `café`. */
  readonly accentInsensitive?: boolean | undefined
}

export interface HighlightChunk {
  readonly chunk: string
  readonly highlighted: boolean
}

const escapeRegex = (value: string) => value.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")

/** Mantine's `foldAccents`: drops combining marks. */
export const foldAccents = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "")

const foldAccentsWithMap = (text: string) => {
  let folded = ""
  const map: Array<number> = []
  let i = 0
  while (i < text.length) {
    const cp = text.codePointAt(i)!
    const cpStr = String.fromCodePoint(cp)
    const foldedCp = foldAccents(cpStr)
    for (let j = 0; j < foldedCp.length; j += 1) map.push(i)
    folded += foldedCp
    i += cpStr.length
  }
  map.push(text.length)
  return { folded, map }
}

const getAccentInsensitiveChunks = (value: string, re: RegExp): Array<HighlightChunk> => {
  const { folded, map } = foldAccentsWithMap(value)
  const chunks: Array<HighlightChunk> = []
  let lastOrigEnd = 0
  let match: RegExpExecArray | null
  while ((match = re.exec(folded)) !== null) {
    const foldedStart = match.index
    const foldedEnd = foldedStart + match[0].length
    const origStart = map[foldedStart]!
    const origEnd = map[foldedEnd]!
    if (origStart > lastOrigEnd) chunks.push({ chunk: value.slice(lastOrigEnd, origStart), highlighted: false })
    chunks.push({ chunk: value.slice(origStart, origEnd), highlighted: true })
    lastOrigEnd = origEnd
    if (match[0].length === 0) re.lastIndex += 1
  }
  if (lastOrigEnd < value.length) chunks.push({ chunk: value.slice(lastOrigEnd), highlighted: false })
  return chunks.filter(({ chunk }) => chunk)
}

/** Mantine's `highlighter`: splits `value` into plain and highlighted chunks. */
export const highlighter = (
  value: string,
  highlight: string | ReadonlyArray<string> | null | undefined,
  options: {
    readonly wholeWord?: boolean | undefined
    readonly caseInsensitive?: boolean | undefined
    readonly accentInsensitive?: boolean | undefined
  } = {}
): Array<HighlightChunk> => {
  if (highlight == null) return [{ chunk: value, highlighted: false }]
  const { wholeWord = false, caseInsensitive = true, accentInsensitive = true } = options
  const prepareTerm = (term: string) => accentInsensitive ? foldAccents(escapeRegex(term)) : escapeRegex(term)
  const prepared = typeof highlight === "string" ? prepareTerm(highlight) : highlight.map(prepareTerm)
  const hasTerms = typeof prepared === "string"
    ? prepared.trim() !== ""
    : prepared.filter((part) => part.trim().length > 0).length > 0
  if (!hasTerms) return [{ chunk: value, highlighted: false }]
  const matcher = typeof prepared === "string"
    ? prepared.trim()
    : prepared.filter((part) => part.trim().length !== 0).map((part) => part.trim())
      .sort((a, b) => b.length - a.length).join("|")
  const pattern = wholeWord ? `(?<![\\p{L}\\p{N}_])(${matcher})(?![\\p{L}\\p{N}_])` : `(${matcher})`
  const flags = ["g", caseInsensitive ? "i" : "", wholeWord ? "u" : ""].join("")
  const re = new RegExp(pattern, flags)
  if (accentInsensitive) return getAccentInsensitiveChunks(value, re)
  return value.split(re).map((part, index) => ({ chunk: part, highlighted: index % 2 === 1 }))
    .filter(({ chunk }) => chunk)
}

const defaultProps = { color: "yellow", wholeWord: false, caseInsensitive: true, accentInsensitive: true }

export const Highlight = <Msg, T extends Html.ContainerTag = "p">(
  h: Html.H<Msg>,
  options: HighlightOptions<T>
): BoxElement<Msg, T> => {
  const {
    unstyled,
    children,
    highlight,
    highlightStyles,
    color,
    wholeWord,
    caseInsensitive,
    accentInsensitive,
    ...others
  } = useProps<HighlightOptions<T>>("Highlight", defaultProps, options)
  const theme = others.theme
  const colorMap = new Map<string, string>()
  const normalizeKey = (s: string) => {
    let key = s
    if (caseInsensitive) key = key.toLowerCase()
    if (accentInsensitive) key = foldAccents(key)
    return key
  }
  const isTermArray = Array.isArray(highlight) && typeof highlight[0] === "object"
  const strings: ReadonlyArray<string> = isTermArray
    ? (highlight as ReadonlyArray<HighlightTerm>).map((term) => {
      if (term.color) colorMap.set(normalizeKey(term.text), term.color)
      return term.text
    })
    : Array.isArray(highlight)
    ? highlight as ReadonlyArray<string>
    : [highlight as string]
  const chunks = highlighter(children, strings, { wholeWord, caseInsensitive, accentInsensitive })
  const markStyle = typeof highlightStyles === "function" ? highlightStyles(theme) : highlightStyles
  return renderText<Msg, T>(h, { unstyled, ...others } as TextOptions<T>, "Highlight").children(
    chunks.map(({ chunk, highlighted }) =>
      highlighted
        ? Mark(h, { unstyled, color: colorMap.get(normalizeKey(chunk)) || color, style: markStyle, theme })
          .attr("data-highlight", chunk)
          .children(chunk)
        : h.span.children(chunk)
    )
  )
}
