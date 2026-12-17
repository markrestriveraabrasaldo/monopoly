# Design

## Recent events in the room

The snapshot row gets a `recent` column: the number of the last batch of events, and the batches of the last 90 seconds (at most 60) with their time. It is written in the same statement as the state, so it survives the room going to sleep (a room sleeps between messages, so memory is not enough) and costs no extra written row. Older rooms get the column when they open.

Every `state` message carries `seq`. A `hello` may carry `since`, the last `seq` the page got. When the batches after `since` are all still kept, the first state after the welcome holds their events and `missed: true`. Otherwise it is the plain state, as before. Both fields are optional, so the protocol number stays and open pages are not reloaded.

A state with `missed` is treated like any other state by the page (not "fresh"), so the board's motion, sounds and history, and the phone's pop-ups, all work without special cases. Phones do not hold it back to wait for the token, because the board has already shown it.

## Catching up

Up to 4 seconds of waiting motion plays at normal speed; more plays 2 to 6 times as fast. Over 12 seconds, each walk still waiting becomes a single move. Big moments keep their pace. The queue is dropped only when an event does not match the board.

## Hidden board

A hidden page still follows the game without motion, and keeps the steps it did not show for 90 seconds. Shown again, it goes back to where it was and plays them.

## No answer

After 3 seconds without an answer to an action:

- Nothing at all heard since: the connection is dead. Drop it and connect again; waiting actions are sent again with the same id.
- Something heard: the connection works. Send the same action again.

A ping after 1.5 seconds makes sure a living connection has something to answer. The wait doubles each time, up to 24 seconds.

## Layout

CSS only. Sizes are chosen by the page's width, height and shape, because TVs of one size give pages of different sizes.

## What can go wrong

Each point in the proposal is handled as written there. Accepted: after a gap of more than 90 seconds, missed moves are not shown.
