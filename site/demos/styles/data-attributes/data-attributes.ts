import type { Html } from "@effect/ui/html"
import { Button, type ButtonOptions, Group, InlineStyles } from "mantine-effect"
import { ArrowRightIcon } from "#icons"

const css = `
.send-files-root {
  border-top-left-radius: var(--mantine-radius-xl);
  border-bottom-left-radius: var(--mantine-radius-xl);
  padding-left: 4px;

  /* Applied only when the button is disabled */
  &[data-disabled] {
    border: 1px solid var(--mantine-color-gray-2);

    [data-mantine-color-scheme="dark"] & {
      border: 1px solid var(--mantine-color-dark-4);
    }

    /* Child elements inside .send-files-root[data-disabled] */
    & .send-files-section[data-position="left"] {
      opacity: 0.6;
    }
  }
}

.send-files-section {
  /* Only the left section */
  &[data-position="left"] {
    --section-size: calc(var(--button-height) - 8px);

    background-color: var(--mantine-color-body);
    color: var(--mantine-color-text);
    height: var(--section-size);
    width: var(--section-size);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--mantine-radius-xl);
  }
}
`

const SendFilesButton = <Msg>(h: Html.H<Msg>, options: ButtonOptions<Msg>) =>
  Button(h, { ...options, classNames: { root: "send-files-root", section: "send-files-section" } })

export const view = <Msg>(h: Html.H<Msg>) => [
  InlineStyles(h, css),
  Group(h).children(
    SendFilesButton(h, { leftSection: "12", rightSection: ArrowRightIcon(h, { size: 18 }) }).children("Send files"),
    SendFilesButton(h, { leftSection: "3", rightSection: ArrowRightIcon(h, { size: 18 }), disabled: true }).children(
      "Send files"
    )
  )
]

export const meta = { centered: true }
