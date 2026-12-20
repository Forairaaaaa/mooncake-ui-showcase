---
slug: ipod
order: 1
draft: false
title: iPod
heading: iPod classic Cover Flow
author: Forairaaaaa
authorUrl: https://github.com/Forairaaaaa
description: How an album slides into place, turns towards you and leans back into the stack.
lang: en
theme: silver
side: left
demo: ipod
---

Tap the right side of the **Click Wheel** once. Watch the bottom edge of the next sleeve. It’s still straightening out when the album looks almost centred.

![Four views of the blue sleeve moving in from the right. The slide leads the turn throughout the move.](./timing.svg "At 200 ms the blue sleeve is just over halfway to the centre and about a third of the way through its turn.")

Each sleeve has [three springs](https://github.com/Forairaaaaa/mooncake-ui/blob/6f4fab742b0ea78ccd1dc6a8967a4f649ecdef2b/examples/apps/l1_cover_flow/app.cc#L45-L52). The quickest one pulls it sideways. The other two take a little longer to bring it forward and turn it to face you.

### Spin the wheel

Try a whole circle. If every album came forward for its moment in the middle, the row would bob in and out. As you speed up, the sleeves hang back and lean into the turn. Let go and just one comes forward.

Watch the albums entering at the edge, too. A new sleeve joining from rest would spend its first few frames trying to catch up. Giving it the [speed of its neighbours](https://github.com/Forairaaaaa/mooncake-ui/blob/6f4fab742b0ea78ccd1dc6a8967a4f649ecdef2b/examples/apps/l1_cover_flow/app.cc#L1142-L1155) makes it look as though it’s been there all along.

### On the back

Press the **centre button**. The best time to [swap the artwork for the track list](https://github.com/Forairaaaaa/mooncake-ui/blob/6f4fab742b0ea78ccd1dc6a8967a4f649ecdef2b/examples/apps/l1_cover_flow/app.cc#L1431-L1450) is when you can barely see either one. As the sleeve turns edge-on, its reflection fades away and the albums on either side make a little room.

Use the wheel to browse the tracks and **MENU** to flip back. The arrow keys, **Enter** and **Escape** work too. There’s no audio in this demo.

The portrait layout and the way the Click Wheel responds draw on Tanner Villarete’s [ipod-classic-js](https://github.com/tvillarete/ipod-classic-js).
