# Design

## Context

`Hand.tsx` lists every action and greys what can't be used. The opening roll already has drawn dice. `sound/` makes the board's effects with Web Audio.

## Decisions

- **Hide instead of grey on Hand.** Reasons belong on Properties and Trade, where a player is looking for something to do. On Hand one clear next step matters more. The main button keeps its place, so a thumb never lands on a different action after an update: a button that changes ignores taps for half a second.
- **The private card comes from the public event** that a card was drawn, so nothing new is sent.
- **The sound switch is saved on the phone,** like the help language. The host's board sound setting does not change it.
- **Screen Wake Lock** is asked for when a game starts and again when the page returns to view. Refusal is ignored.

## What can go wrong, handled

Sound starts from a tap, errors are caught, and the visual signals are unchanged. Only events that arrive live make a sound.

## Risks

Players may like a silent phone. The switch is one tap in Options, and the default can be changed in one place.
