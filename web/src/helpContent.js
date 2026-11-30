// What the Help dialog says. Plain, and as hedged as the rest of the lab (rule 2): what was measured, what is simulated, what is UNVERIFIED.
export const HELP_SECTIONS = [
  {
    heading: "What this lab is",
    body: "An agent needs fast, typed judgments — block this text, route this request, score this risk — and a generative LLM is seconds and prose for what should be milliseconds and a number. This lab puts two deciders side by side on the same inputs: a brittle keyword filter and a decision model that reads meaning, then lets you drag the threshold policy and watch the same score flip between Allow, Step-up and Deny."
  },
  {
    heading: "Measured vs UNVERIFIED",
    body: [
      "SIMULATED (everything): the 'decision model' is a deterministic feature scorer running in the server process — it is NOT Jev, NOT an LLM, and NOT connected to any product or API. Every score is labelled SIMULATED on the page.",
      "The corpora are eight hand-labelled rows each, small on purpose; the app reports accuracy on those rows only and is not a benchmark of anything. Mock mode is the whole lab: no tenant, no credentials, no outbound network, no paid API. Live is refused.",
      "UNVERIFIED: any claim about a real decision-model product's accuracy, latency or behaviour. Nothing here was measured on a tenant or against a real model."
    ]
  },
  {
    heading: "How to use the page",
    body: [
      "Two tabs: Judge and Bake-off.",
      "Judge: pick a question from the scenario chips, type or edit the 'Text to judge', drag the 'Step-up at' and 'Deny at' threshold sliders, and press 'Judge with both deciders'. You get both verdicts — keyword filter and decision model — with the score, the policy outcome and the model's features.",
      "Bake-off: press 'Run the guardrail bake-off (8 rows)' or 'Run the intent bake-off (8 rows)' to score both deciders over the whole corpus and compare accuracy. The bake-off always runs the simulated model — it is the baseline.",
      "On other tabs a scenario chip row is the shortcut back into Judge. The header menu has mode, theme, font size, Present (P), Talk track, Help, version and Reset."
    ]
  },
  {
    heading: "Mock vs Real honesty",
    body: "The header shows a Mock / Real badge. In this lab Real means the model decider calls a configured decision-model API (an OpenRouter key or JEV_ENDPOINT + JEV_MODEL in the owner's shared .env) — question definitions stay server-side so the Real path is never an open proxy to the key. A failing API surfaces its error honestly (HTTP 502); nothing falls back to Mock silently. The lab's own network guard blocks every call except to this machine, so only a local model (a loopback JEV_ENDPOINT) can answer, and Judge sends your text to it; any other endpoint shows an error and nothing is sent. If Real is not configured the button is disabled with a how-to tooltip. Everything on the page is still labelled SIMULATED in Mock mode."
  }
];
