# Nibo onboarding: how it works today

![Steps 1 to 5, then the welcome](reports/screenshots/onboarding-current.png)

It is one card at the bottom of the live room. It shows on first launch, and again after Settings > About > "Meet Nibo again". While it is up, Nibo says "Hey! I’m Nibo. It’s lovely to meet you. Let’s set up our little room."
Code: `frontend/src/modules/companion/components/Onboarding.tsx`.

| # | Screen | The person can | Saved | Where |
| - | ------ | -------------- | ----- | ----- |
| 1 | Sign in to keep your memories | Continue with Google, or Skip | account link and email | server |
| 2 | What should Nibo call you? | type up to 24 letters, Continue or Skip | name (filled from Google if signed in) | phone |
| 3 | How old are you? | type 1 to 120, Continue or Skip | age | phone |
| 4 | Which languages do you like? | pick any of English, Telugu, Hindi, Tamil, Kannada, Malayalam | languages | phone |
| 5 | What Nibo may ask for | read the list, "Meet Nibo" | nothing | |

Then Nibo says "Lovely to meet you, {name}!" and offers three things to try.

## Not working yet
- Google: the button is hidden until the server has a **Web application** client and the database change is applied. Until then step 1 only has Skip.
- Languages: saved, but Nibo speaks only English.
- Permissions: a list only. The phone is not asked for anything.

## What is weak (my view)
1. It looks like a form pasted over the room.
2. Nibo's speech bubble and the card stack up and say two different things.
3. No way back to an earlier step.
4. "Step 1 of 5" for a sign-in that often cannot be used is a poor first impression.

## Proposed redesign (not built)
- Nibo asks each question in its own speech bubble; there is no card title.
- Only the answer sits at the bottom: one large field or a few chips, and one button.
- Five small dots for progress, and a back arrow.
- Nibo reacts to each answer (a hop for your name).
- Sign-in becomes a welcome screen: "Continue with Google" and "Look around first".
