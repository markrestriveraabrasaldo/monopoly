## MODIFIED Requirements

### Requirement: Simple and off modes
The board SHALL offer three motion levels, and the settings SHALL say what each does. Full SHALL play every effect. Off SHALL show changes at once or with a plain fade. A device set to reduce motion SHALL show Simple with plain fades only. Results SHALL always be stated in words. A board that stays slow even with its extras trimmed SHALL switch to Simple and say so. Nothing SHALL flash over 3 times a second.

#### Scenario: Animations off
- **WHEN** motion is Off and a player rolls
- **THEN** the dice values and the token's new square appear at once with no movement

#### Scenario: Winner with motion off
- **WHEN** motion is Off and the game ends
- **THEN** the plate, reason and results appear at once with no parade, confetti or fireworks

#### Scenario: Simple bankruptcy
- **WHEN** motion is Simple and a player goes bankrupt
- **THEN** the strip, badge changes and grey placard show, and no tow truck or smoke plays

#### Scenario: Reduce-motion device
- **WHEN** the board runs on a device set to reduce motion
- **THEN** tokens do not travel, no coins or confetti move, and nothing shakes, bounces or idles, also after someone picks Simple

#### Scenario: Slow screen
- **WHEN** the board is still slow for three checks in a row after its extras were trimmed
- **THEN** the board switches to Simple, says this screen was struggling and that Full can be chosen again in Settings, and the game remains playable

#### Scenario: Full chosen by hand
- **WHEN** the host or the board chooses Full after the board reduced its motion
- **THEN** Full plays with every extra and the board does not reduce it again until it is reloaded

#### Scenario: Paused game
- **WHEN** the host pauses the game
- **THEN** no animation keeps repeating while it is paused

## ADDED Requirements

### Requirement: Simple motion
Simple SHALL play short motion that ends by itself: dice roll, the vehicle drives along the squares in one go within 1.2 seconds, signs, cards and badges pop up, five coins fly for a public payment, and the winner's sign and final places move in with one fall of confetti. It SHALL keep strips, plates, badge flips, placard changes and the nudge. It SHALL NOT play the parade, fireworks, tow truck, smoke, flying trade cards or flags.

#### Scenario: A turn at Simple
- **WHEN** motion is Simple and a player rolls 7 and lands on another player's place
- **THEN** the dice roll, the vehicle drives past each of the squares in between and round the corner in one go, five coins fly from the payer to the owner, and the whole turn has finished within 4 seconds

#### Scenario: Sent to Presinto at Simple
- **WHEN** motion is Simple and a player is sent to Presinto
- **THEN** the vehicle goes straight there and passes no squares

#### Scenario: Phone at Simple
- **WHEN** motion is Simple and a vehicle is still driving
- **THEN** the player's phone does not yet show where it lands

#### Scenario: Winner at Simple
- **WHEN** motion is Simple and the game ends
- **THEN** the plate, reason and results move in and confetti falls, with no parade and no fireworks, and it is over within 7 seconds
