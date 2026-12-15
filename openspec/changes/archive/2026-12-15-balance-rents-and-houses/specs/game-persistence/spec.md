## ADDED Requirements

### Requirement: Saved games use the new amounts
A game saved before the rents and house costs changed SHALL carry on with its cash, places, houses and mortgages unchanged, and SHALL use the new rents and house costs from then on. A page opened before the change SHALL be told to refresh before it can act.

#### Scenario: Houses built before the change
- **WHEN** a saved game with 2 houses on Forbes Park is reopened after the change
- **THEN** the 2 houses are still there, and selling one gives ₱500

#### Scenario: An old phone page
- **WHEN** a phone page from before the change connects
- **THEN** it is asked to refresh, and it cannot build at an old price
