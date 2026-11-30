/**
 * A highlighted code block with a copy button. Prism tokenizes the source,
 * and each token becomes a `<span class="token …">` built with `h`: there is
 * no `innerHTML`, so the source is never parsed as markup.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ActionIcon, CopyButton, Tooltip } from "mantine-effect"
import Prism from "prismjs"
import "prismjs/components/prism-typescript"
import "prismjs/components/prism-bash"
import "prismjs/components/prism-json"
import "prismjs/components/prism-css"
import "prismjs/components/prism-markup"
import "prismjs/components/prism-diff"
import { CheckIcon, CopyIcon } from "#icons"

const aliases: Record<string, string> = {
  ts: "typescript",
  tsx: "typescript",
  js: "typescript",
  javascript: "typescript",
  sh: "bash",
  shell: "bash",
  html: "markup",
  scss: "css"
}

const grammarFor = (language: string): { grammar: Prism.Grammar | undefined } => ({
  grammar: Prism.languages[aliases[language] ?? language]
})

const tokens = <Msg>(h: Html.H<Msg>, stream: Prism.TokenStream): Array<View.Content<Msg> | string> =>
  (typeof stream === "string" ? [stream] : Array.isArray(stream) ? stream : [stream]).map((token) =>
    typeof token === "string"
      ? token
      : h.span
        .class("token", token.type, ...(token.alias === undefined ? [] : Array.isArray(token.alias) ? token.alias : [token.alias]))
        .children(...tokens(h, token.content))
  )

export const highlight = <Msg>(h: Html.H<Msg>, code: string, language: string) => {
  const { grammar } = grammarFor(language)
  return grammar === undefined ? [code] : tokens(h, Prism.tokenize(code, grammar))
}

/** A short hash of the code: the copy button's default key, so blocks under one parent differ. */
const hash = (text: string) => {
  let value = 5381
  for (let index = 0; index < text.length; index++) value = ((value << 5) + value + text.charCodeAt(index)) | 0
  return (value >>> 0).toString(36)
}

export interface CodeHighlightOptions {
  readonly code: string
  readonly language?: string | undefined
  /** Copy button in the corner. On by default. */
  readonly withCopy?: boolean | undefined
  /** Keys the copy button's state apart from other blocks under the same parent. */
  readonly key?: string | undefined
}

export const CodeHighlight = <Msg>(h: Html.H<Msg>, options: CodeHighlightOptions) => {
  const code = options.code.replace(/^\n+|\s+$/g, "")
  const language = options.language ?? "ts"
  return h.div.class("docs-code").children(
    h.pre.class(`language-${language}`).children(h.code.class(`language-${language}`).children(...highlight(h, code, language))),
    options.withCopy === false
      ? null
      : h.div.class("docs-code-copy").children(
        CopyButton(h, {
          key: `copy-${options.key ?? hash(code)}`,
          props: { value: code },
          view: (copyButton) =>
            Tooltip(h, {
              label: copyButton.copied ? "Copied" : "Copy code",
              position: "left",
              withArrow: true,
              children: ActionIcon(h, {
                variant: "subtle",
                color: copyButton.copied ? "teal" : "gray",
                component: copyButton.copy(h.button.attr("aria-label", "Copy code"))
              }).children(copyButton.copied ? CheckIcon(h, { size: 16 }) : CopyIcon(h, { size: 16 }))
            })
        })
      )
  )
}
