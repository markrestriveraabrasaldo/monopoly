## MODIFIED Requirements

### Requirement: Turn signal
When a player's turn starts, their phone SHALL show a large "It's your turn!" sign with their vehicle for about 2.5 seconds on any tab, SHALL light the screen edge, and SHALL vibrate briefly where the device allows it. The sign SHALL NOT block taps. Phones SHALL be silent.

#### Scenario: Turn starts
- **WHEN** it becomes a player's turn
- **THEN** their phone shows the sign and the lit edge, and vibrates once with two short buzzes

#### Scenario: Device cannot vibrate
- **WHEN** the phone does not support vibration or has it turned off
- **THEN** the visual signal still shows and no error appears

#### Scenario: Not a new turn
- **WHEN** the player rolls again after doubles, or their phone reconnects during their turn
- **THEN** the sign does not show again and the phone does not vibrate

## ADDED Requirements

### Requirement: Offer notice
While a player has trade offers to answer, their phone SHALL show a notice at the top of every tab except Trade, with the number of offers, who they are from, and a button that opens Trade. A new offer or counter-offer SHALL make the notice drop in and shake once, and SHALL vibrate the phone three short times where the device allows it. The notice SHALL NOT show what is in an offer.

#### Scenario: Offer arrives
- **WHEN** Bob sends Ana an offer while Ana is on Properties
- **THEN** the notice drops in saying Bob wants to trade with Ana, and Ana's phone vibrates

#### Scenario: Second offer arrives
- **WHEN** Carla sends another while Bob's is open
- **THEN** the number becomes 2, both are named, and the notice shakes and the phone vibrates again

#### Scenario: All answered or closed
- **WHEN** the last offer to Ana is answered, withdrawn or closed
- **THEN** the notice goes away

#### Scenario: Reconnecting with an old offer
- **WHEN** Ana's phone reloads while an offer is waiting
- **THEN** the notice shows without shaking or vibrating

#### Scenario: Tap while it drops in
- **WHEN** Ana taps within half a second of the notice arriving
- **THEN** no button that moved is pressed

#### Scenario: Reduce motion or no vibration
- **WHEN** the phone is set to reduce motion, or cannot vibrate
- **THEN** the notice appears without moving, and no error appears
