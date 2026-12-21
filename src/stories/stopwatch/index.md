---
slug: stopwatch
order: 6
draft: false
title: Stopwatch
heading: M5Stack StopWatch UserDemo
author: Forairaaaaa
authorUrl: https://github.com/Forairaaaaa
description: How the launcher icons glow and the clock and scrollbar follow the edge of a round AMOLED display.
lang: en
theme: butter
side: right
demo: stopwatch
---

Press blue to start and yellow to mark a lap. Hold both buttons to go home on the watch, or click **Home** here.

From there, press yellow once. The green glow of **Stopwatch** gives way to the warm yellow of **WatchFace**. Both fade to black. On the AMOLED screen it’s hard to tell where the display ends and the rim begins.

![The eight launcher icons together on black, with a different pool of light around each shape](./icons.webp#thumbnail "On the alarm clock, the light from the two bells spills through the frosted face.")

Some icons are redraws of designs from the [Glassmorphism Icon Set](https://www.figma.com/community/file/1200425056026362058/glassmorphism-icon-set) on Figma. The others were drawn from scratch in the same style.

### Around the rim

There’s a little crescent of space above the two buttons. The clock takes its cue from [Time Text in Wear OS](https://developer.android.com/design/ui/wear/guides/m2-5/components/time-text).

![The Wear OS clock showing 09:30 along the top of a round screen](./wear-time.png#thumbnail "Look at the two zeros in 09:30. They tilt in opposite directions.")

On the stopwatch, the clock measures the whole string, centres it at twelve o’clock and [rotates each character](https://github.com/m5stack/M5StopWatch-UserDemo/blob/1eac41431de49ca72fc288d16c4fdd44adf67339/main/apps/common/arc_top_clock/draw_arc_clock.h#L56-L93) along the rim. The line bends and the digits keep their shape.

The [scrollbar](https://developer.android.com/design/ui/wear/guides/m2-5/components/position-indicator) borrows another idea from Wear OS. Open **Settings** and give the list a flick. A short arc appears on the right and lingers just long enough to see where you landed.

![A pale arc along the right edge of the Wear OS Settings list](./wear-scroll.png#thumbnail "The scrollbar sits in the gap between the list and the bezel in Wear OS Settings.")

There’s a small circle at each end of the arc to round it off. Fade the circles and the arc separately and you get two bright dots where they overlap. On a black background, [darkening all three shapes together](https://github.com/m5stack/M5StopWatch-UserDemo/blob/1eac41431de49ca72fc288d16c4fdd44adf67339/main/apps/common/round_scroll_indicator.h#L52-L75) keeps the joins invisible throughout the fade.

*Wear OS details cropped from illustrations by the [Android Open Source Project](https://source.android.com/), licensed under [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/).*
