# Design

- **Box.** `TutorialBox` holds the offer, the language question and the remote. The lobby and the rematch lobby place it right before Start game. `TutorialCard` keeps the settings for the host and the status for everyone else.
- **Question.** `Lobby` uses the shared confirm dialog when the tutorial is on, then sends the same start action as before. The server still ends the tutorial when the game starts, so no message changes.
- **Failures and permissions.** Nothing new is sent, so the server's checks for the host stay the only gate.
