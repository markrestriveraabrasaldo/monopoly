# Design

- **One plan for board and phones.** At Simple, `planTimeline` gives a walk as one `jump` that also carries its number of squares, lasting 350 ms plus 80 ms a square, at most 1200 ms. The phone's wait is worked out from the same plan. A `jump` without that number (to Presinto) goes straight, as before.
- **The drive** is one animation with a point at each square it passes, so it follows the corners. The turn ring drives along.
- **Calm.** The stage gets a second question, `calm`: true at Off, and at Simple on a device set to reduce motion. Calm means the plain fade that Simple had until now. `simple` still decides between the big scenes and the light ones.
- **Coins** at Simple: five, without sparks and without the cards shaking.
- **Winner** at Simple: 12 bunches of confetti, no fireworks and no parade. The sign and the final places move with CSS, which the existing reduce-motion rule already cuts to an instant.
- **Catching up** shortens a drive to an ordinary jump.

## Rejected

Walking square by square at Simple: up to twelve animations one after the other, each with a redraw, which is the part a slow TV is worst at. One animation needs one redraw.
