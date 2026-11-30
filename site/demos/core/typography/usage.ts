import type { Html } from "@effect/ui/html"
import { Box, Typography } from "mantine-effect"

// The article is plain elements: Typography styles whatever is inside it.
const article = <Msg>(h: Html.H<Msg>) => [
  h.h1.children("Example article"),
  h.p.children(
    "This is example article from ",
    h.a.attr("href", "https://css-tricks.com/your-team-is-not-them/").children("CSS-Tricks website"),
    " written by ",
    h.a.attr("href", "https://css-tricks.com/author/sdrasner/").children("Sarah Drasner"),
    ". It is used as an example to showcase real world styles of Typography component, please read full article on ",
    h.a.attr("href", "https://css-tricks.com/your-team-is-not-them/").children("CSS-Tricks website"),
    "."
  ),
  h.h2.children("Article itself"),
  h.p.children(
    "Let’s talk for a moment about how we talk about our teams. This might not seem like something that needs a whole article dedicated to it, but it’s actually quite crucial. The way that we refer to our teams sends signals: to stakeholders, to your peers, to the team itself, and even to ourselves. In addressing how we speak about our teams, we’ll also talk about accountability."
  ),
  h.p.children(
    "I have noticed shared similarities in those folks I consider good managers whose teams deliver well, and those who don’t. It starts with how they communicate about their teams."
  ),
  h.h3.children("Your team is “we”"),
  h.p.children(
    "There can be a perception that as a manager of an organization you are in control at all times. Part of that control can invariably be perceived as how you appear to be in charge, are competent, or how you personally perform. Due to that, some bad behaviors can arise- not due to malice, but due to fear. For this reason, it can be tempting to take credit for success and avoid credit when there is failure."
  ),
  h.p.children(
    "The irony is that the more that you try to hold on to these external perceptions, the more it will slip away. Why? ",
    h.strong.children("Because the problems you are solving as a manager really aren’t about ", h.em.children("you"), ".")
  ),
  h.p.children(
    h.strong.children("Your team is “we”."),
    " You are a driving force of that team, no matter how high up the hierarchy chain. What happens on that team is your responsibility. When you speak about your org, you should include yourself in the statement."
  ),
  h.p.children(
    "When your team succeeds in something though, then you can praise them and leave yourself out of it. Here’s an example:"
  ),
  h.p.children(
    h.em.children(
      "They really pulled this project over the line, despite the incredibly tight project timeline. Everyone showed up and was driven throughout the engagement. They did a fantastic job."
    )
  ),
  h.p.children("However, if the team failed at something, the pronoun is then ", h.strong.children("I"), ":"),
  h.p.children(
    h.em.children(
      "I didn’t recognize how tight this turnaround was and failed to prioritize the team’s time well. I need to reconvene with everyone so we can come up with a better plan."
    )
  ),
  h.p.children("And never, ever ", h.strong.children("them"), ":"),
  h.p.children(
    h.em.children("They didn’t adhere to this tight timeline. They just weren’t able to get this project over the line.")
  ),
  h.p.children(
    "Do you see how the last example shirks responsibility for what occurred? Too often I will hear managers relieve themselves of their duties when shit hits the fan, and that is exactly when a manager needs to step up, and dive in to the problems that ",
    h.strong.children("are their responsibility"),
    "."
  ),
  h.h3.children("The wider organization"),
  h.p.children(
    "There is another piece of this too, and it impacts how your team operates. It’s that your job is not to be the ambassador of who you manage and think of every other group as separate. You're part of a larger system. A company is composed of groups, but those groups can only be successful if they’re working together, not if they are protecting their own org at all costs."
  ),
  h.p.children(
    "I admit I didn’t fully understand the depth of this until I read Patrick Lencioni’s ",
    h.a
      .attr("href", "https://www.amazon.com/Advantage-Organizational-Health-Everything-Business/dp/0470941529/")
      .children(h.em.children("The Advantage")),
    " thanks to Dalia Havens, a peer at Netlify. In the book, Lencioni talks about how organizational health, not “being smart”, as the biggest key to success. Plenty of smart people with good ideas build companies and see them fail. ",
    h.strong.children("Success lies in being able to work together.")
  ),
  h.p.children(
    "Fundamentally, other groups at the company are not separate from your group, rather that you’re all part of one whole. ",
    h.strong.children(
      "The Leadership Team is also a team, and should be treated as ",
      h.em.children("your team"),
      ". How you speak about this team is equally important."
    )
  ),
  h.p.children(
    "As such, when we talk about successes and failures of any groups, these should also be shared. There should be a sense that you’re all working towards a common goal together, and every group contributes to it. Within a leadership team there should be trust and vulnerability to own their part so that the whole organization can operate at its best."
  )
]

export const view = <Msg>(h: Html.H<Msg>) =>
  Box(h, { maw: 560, mx: "auto" }).children(Typography(h).children(...article(h)))
