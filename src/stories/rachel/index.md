---
slug: rachel
order: 3
draft: false
title: Rachel
titleAlign: right
heading: Mini Game Console
author: Forairaaaaa
authorUrl: https://github.com/Forairaaaaa
description: A tiny ESP32 handheld with a carousel you can draw with a ruler.
lang: en
theme: honey
side: left
demo: rachel
---

I made this little ESP32 handheld in 2023. It’s just under six centimetres wide. According to [my own README](https://github.com/Forairaaaaa/Rachel/blob/f895044f28c5b1e8e7699e844adc97d41aaa04cf/README.md#L9-L15), the whole point was to look cute.

![Rachel with Music selected between two lower icons.](./rachel.jpg#thumbnail "The musical note sits 26 pixels higher than its neighbours. All three icons are the same size.")

Nudge the stick left once. The cog for **Settings** climbs into the middle and the gamepad slides down to the right. See how they seem to follow the white curve underneath?

I had the little carousels on old MP3 and MP4 players in mind. You could draw this one with a ruler. For every [three pixels](https://github.com/Forairaaaaa/Rachel/blob/f895044f28c5b1e8e7699e844adc97d41aaa04cf/src/rachel/apps/launcher/view/menu_render_callback.hpp#L64-L78) an icon moves away from the centre, it drops one.

### Which one’s A?

I borrowed the strip along the bottom from the [Nintendo Switch](https://support.nintendo.com/hk/switch/support/user/index.html).

![The Nintendo Switch button prompts, B Back and A OK, in white on charcoal.](./switch-prompts.png#thumbnail "Nintendo Switch in Basic Black. Screenshot via iMore.")

Rachel’s buttons are blank, so I drew all four beside **Open** and filled one in. You’ll see the same idea in [Kenney’s Input Prompts](https://kenney.nl/assets/input-prompts).

![Four diamonds of dots with the top, bottom, left and right buttons filled in turn.](./kenney-prompts.png#thumbnail "Kenney’s Switch prompts, 2024. The last one matches Open.")
