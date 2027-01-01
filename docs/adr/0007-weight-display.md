# 0007. Show weights as entered, and use the user's unit in the AI summary

- **Status**: Accepted
- **Date**: 2027-01-01
- **Amends**: [0005](0005-store-weight-in-kg.md)

## Context

ADR 0005 stores all weights in kilograms and converts them for display. While
designing the screens and the "Ask AI" text, two of its rules turned out to be
a problem:

- **Rounding.** "Display rounds to the active unit's increment (e.g. 0.5 kg)"
  would show a set entered as 61.25 kg as 61.5 kg. Such weights occur, for
  example on a 60 kg machine stack with a 1.25 kg add-on. A log that shows
  something else than what was entered loses the user's trust.
- **Unit of exports.** "Exports always use kilograms" was written for files. The
  "Ask AI" text is read by the user and answered by an AI. Someone who trains in
  lb would get suggestions in kg and have to convert them in the gym.

## Decision

The storage rule of ADR 0005 stays: every weight is stored in kilograms,
unrounded. Two rules are replaced:

1. **Entered weights are shown without rounding to an increment**, with up to 2
   decimals and without trailing zeros, in the unit chosen in the settings.
   **Calculated** weights, such as the estimated 1RM, are still rounded to
   0.5 kg or 1 lb.
2. **The "Ask AI" summary uses the user's unit** and names it in the text.
   **Files** (JSON, CSV) and every other machine interface keep using
   kilograms, with the unit in the field name.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Show as entered, up to 2 decimals** | The log is always right; no setting needed | Odd numbers after changing the unit |
| Round to 0.5 kg or 1 lb | Always tidy numbers | Shows wrong weights for small plates |
| Increment as a setting | Everyone can choose | One more setting, and a wrong choice still shows wrong weights |
| AI summary always in kg | One rule for everything that leaves the app | Answers in the wrong unit for lb users |
| AI summary in both units | Works for everyone | Longer, and two numbers for everything invite mistakes |

## Consequences

- **Positive**: what the user typed is what the user sees, and AI suggestions
  can be used directly.
- **Negative**: after switching the unit, old entries look uneven: 60 kg becomes
  132.28 lb. This is correct and rare, because few people switch.
- **Negative**: code that writes the AI summary must convert, so the unit is an
  argument of that function. Calculations still see kilograms only.
- **Follow-ups**: unit tests for the round trip 225 lb → 102.05828325 kg →
  225 lb, and for 61.25 kg.
