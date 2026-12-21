---
slug: phoebe
order: 4
draft: false
title: Phoebe
heading: A drop of ink
author: Forairaaaaa
authorUrl: https://github.com/Forairaaaaa
description: A cursor inspired by Splatoon 3 and two pixels that don’t quite fit on Phoebe’s screen.
lang: en
theme: leaf
side: right
demo: phoebe
---

A year after Monica, I built another watch. Phoebe’s monochrome Sharp Memory LCD is [144 pixels across and 168 down](https://github.com/Forairaaaaa/Phoebe/blob/f7c46690434e7fd8e30f1bb83ca34b4eee59df9b/platforms/esp32_idf/main/hal/hal_config.h#L14-L15).

I got the idea for the cursor from the menus in [Splatoon 3](https://www.nintendo.com/jp/switch/av5ja/). The ink colour more or less picked itself.

![A yellow squid beside The Shoal, selected between Alterna and Grizzco.](./splatoon-3-cursor.png#thumbnail "The squid hangs off the lower left corner of The Shoal. Splatoon 3, Nintendo.")

Tap the watch face, then **TIME**. A black dot settles on the lower right corner. Now tap the date and follow the dot down. Did you see the bottom of it go flat?

The two corners are [80 pixels apart](https://github.com/Forairaaaaa/Phoebe/blob/f7c46690434e7fd8e30f1bb83ca34b4eee59df9b/app/apps/app_launcher/view/page_widgets.cpp#L133-L138). The dot drops 87 before it springs back. There’s only room for 85.

![The grey N-ZAP ’85 on a Splatoon 3 weapon card.](./n-zap-85.png#thumbnail "N-ZAP ’85. Splatoon 3, Nintendo.")
