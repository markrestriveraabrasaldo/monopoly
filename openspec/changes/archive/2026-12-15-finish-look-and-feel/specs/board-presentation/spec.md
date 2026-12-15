## MODIFIED Requirements

### Requirement: Art is the game's own
All drawings, lettering styles and pictures shown SHALL be made for this game. The board SHALL NOT reuse the name, layout, artwork, tokens or card look of any existing board game. The board and the phones SHALL NOT show emoji or stock icon fonts as pictures: every icon, crown, medal, coin, banknote and vehicle SHALL be a drawing made for this game in its own style (ink outline and the signboard colours).

#### Scenario: Originality check
- **WHEN** the art is reviewed against the originality checklist
- **THEN** every drawing is recorded as made for this game

#### Scenario: Borrowed artwork found
- **WHEN** a drawing or sound is found to come from another game or an unlicensed source
- **THEN** the change is not accepted until it is replaced

#### Scenario: No emoji in the app
- **WHEN** the web app's source contains an emoji or a pictograph symbol character
- **THEN** the automated check fails and names the file and line

#### Scenario: Winner's crown and medals
- **WHEN** the results are shown on the board or a phone
- **THEN** the crown and the 1st, 2nd and 3rd medals are the game's own drawings, not emoji
