# Proposal

## Why

Players look at Hand most of the time, yet most of it is greyed buttons. Dice are small numbers, a drawn card is a black bar of text, and Presinto looks like any turn. Phones are silent, and iPhones can't vibrate from a web page, so players miss their turn.

## What Changes

**Who it is for.** Every player. No role gains or loses a permission.

- **Only the buttons that matter now.** Roll when you can roll, Buy or Don't buy when you land, End turn when you can end it. While waiting, the page says who is playing and what they are doing.
- **Real dice** on the phone, the same as in the opening roll.
- **A card you can read.** A drawn Tsismis or Suerte card appears as a card on the phone of the player who drew it.
- **Presinto looks like Presinto,** with the tries left and the ways out.
- **Money received** shows who paid you and for what.
- **Short sounds on phones** for your turn, an offer, and rent received, with a switch in each phone's Options. They are on at first (owner's choice, 2026-12-17).
- **The phone stays awake** during a game where the browser allows it.

**This changes an earlier decision.** Phones were silent on purpose, so the TV was the only sound in the room. These three sounds are short, and each player hears only their own.

**Samples first.** The owner approves pictures before building, and hears the three sounds before they go in.

**Out of scope:** music or voice on phones, notifications while the browser is closed, and any rule.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `phone-presentation`: Hand, dice, drawn card, Presinto, money received, turn signal, staying awake.
- `game-sound`: phones may play three sounds.

## Impact

`apps/web` only (phone Hand and moments, sound). Sounds are generated in the browser like the board's, so there are no files to license and no voice credits are used.

## What can go wrong

- **Failures:** the browser blocks sound until the first tap. Joining is a tap, and after a reload the next tap turns sound on. A phone on silent may stay silent. The sign, the lit edge and the notices always carry the whole message.
- **Keeping the screen awake** needs a secure address, so it works on the live game and not on the laptop's Wi-Fi address. Where it isn't possible, nothing is shown and nothing breaks.
- **Battery:** the phone is kept awake only while a game is running and the page is open.
- **Too much noise:** a turn sounds on one phone only. Each sound is under one second, and each phone has its own switch.
- **Bad input and misuse:** nothing new is sent to the server.
- **Permissions:** each player controls only their own phone's sound.
- **Privacy:** a sound tells the room only that it is someone's turn, or that an offer or rent arrived, which the TV shows anyway. Amounts received are shown only as public rent or on the player's own phone.
- **Edge cases:** reconnecting or reloading plays no sound for old events. Several events at once play one sound.
