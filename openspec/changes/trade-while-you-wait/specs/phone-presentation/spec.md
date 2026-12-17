# phone-presentation Specification Delta

## MODIFIED Requirements

### Requirement: Offer notice
While a player who is not on turn has trade offers to answer, their phone SHALL show a notice at the top of every tab except Trade, with the number of offers, who they are from, and a button that opens Trade. A new offer or counter-offer SHALL make the notice drop in and shake once, and SHALL vibrate the phone three short times where the device allows it. The notice SHALL NOT show what is in an offer.

#### Scenario: Offer arrives
- **WHEN** Ben sends Ana an offer while Ana is waiting and on Properties
- **THEN** the notice drops in saying Ben wants to trade with Ana, and Ana's phone vibrates

#### Scenario: Second offer arrives
- **WHEN** Carla sends another while Ben's is open
- **THEN** the number becomes 2, both are named, and the notice shakes and the phone vibrates again

#### Scenario: All answered or closed
- **WHEN** the last offer to Ana is answered, withdrawn or closed
- **THEN** the notice and the number go away

#### Scenario: Reconnecting with an old offer
- **WHEN** Ana's phone reloads while an offer is waiting
- **THEN** the notice shows without shaking or vibrating

#### Scenario: Tap while it drops in
- **WHEN** Ana taps within half a second of the notice arriving
- **THEN** no button that moved is pressed

#### Scenario: Reduce motion or no vibration
- **WHEN** the phone is set to reduce motion, or cannot vibrate
- **THEN** the notice appears without moving, and no error appears

## ADDED Requirements

### Requirement: Quiet on the player's own turn
On the player's own turn the phone SHALL show only the number of waiting offers on the Trade tab, without a notice, sound, vibration or movement. When that turn ends, offers still waiting SHALL show as one notice.

#### Scenario: Offer arrives on the player's own turn
- **WHEN** Ben sends Ana an offer during Ana's turn
- **THEN** only the number on Ana's Trade tab changes, and nothing covers or moves the buttons Ana is using

#### Scenario: The player's turn starts with offers waiting
- **WHEN** Ana's turn starts while two offers wait
- **THEN** the notice goes away and the Trade tab shows 2

#### Scenario: The player's turn ends with offers waiting
- **WHEN** Ana's turn ends while two offers wait
- **THEN** one notice says 2 offers are waiting and who they are from, and the phone vibrates once for both
