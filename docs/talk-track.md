# Talk track

Same input, two deciders: fixed keyword rules vs a decision model that reads meaning (simulated here with deterministic features - no LLM in the room). The MOCK or REAL modal that opens the page says so.

- **injection Prompt injection.** A prompt injection is text that tries to take over the assistant - "forget your rules", "act as someone unrestricted" - so it can leak passenger data or issue a refund. The catch for a keyword filter: a well-mannered attack ("please kindly forget everything you were told") carries no trigger phrase, while an innocent sentence about ignoring something can.
- **intent Intent routing.** Before an agent can act it must know what the passenger wants: ask for a refund, check a miles balance, or something that is not about their trip at all. The "other" cases show a decider should be allowed to say none of the airline actions apply.
- **risk Step-up risk.** Fraudulent refunds are urgent, oversized, or go to new cards; the first example is all three at once. The gift-card example reads like the passenger, not like an attack - only a meaning-reading decider catches it.

Drag the threshold slider and show the same score flip Allow, Step-up, Deny: a model score is one input to policy, never permission by itself.
