## ADDED Requirements

### Requirement: Leaving a room that is gone
When the board screen cannot open its room, it SHALL say why and SHALL offer a button to the start page.

#### Scenario: The room was deleted
- **WHEN** the board opens a room that no longer exists
- **THEN** it says the room does not exist any more, offers "Go to the start page", and that game is no longer offered there
