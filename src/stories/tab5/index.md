---
slug: tab5
order: 2
draft: false
title: Tab5
heading: M5Stack Tab5 UserDemo
author: Forairaaaaa
authorUrl: https://github.com/Forairaaaaa
description: A bend in the calendar, a soft shadow and a few ways to save work on the Tab5.
lang: en
theme: ice
side: left
demo: tab5
---

Tap **RTC Setting** next to the clock. The bottom of the calendar runs ahead for a moment. The top stays close to the button, then catches up.

![Four stages of an app opening from the Dock, with the top edge widening before the bottom](./launch.png#thumbnail "Opening from the Dock, the top edge leads. From Raphael Salaja’s study of app launches in iOS 27.")

[Raphael’s example](https://www.raphaelsalaja.com/work/apple) was a reference for the card animations when the [Tab5 demo moved from LVGL to MooncakeUI](https://github.com/m5stack/M5Tab5-UserDemo/releases/tag/V1.0).

### Changing your mind

Try tapping outside the calendar while it’s still opening. It carries on for a moment, slows down and turns back. Play the same frames in reverse and you’d feel a little jolt where the card changed direction.

[One spring drives both edges](https://github.com/m5stack/M5Tab5-UserDemo/blob/5bff566f0166032a9c1c5a23644a7ae075028091/app/graphics/card_warp.cpp#L31-L58), with a small head start for the edge farther from your finger. Dismissing the calendar changes the spring’s destination. It keeps the speed and direction it had at the instant you tapped.

### Just under the shadow

[Sebastiaan de With spotted a detail](https://twitter.com/sdw/status/1568054960449007616) under the Dynamic Island. Look at the weather widget behind the incoming call.

![An incoming call above the weather widget and a close-up of the blurred word Oakland](./dynamic-island.png#thumbnail "Oakland is a little fuzzy. The temperature just below it is much sharper. Images by Sebastiaan de With.")

Open **GPIO TEST** and follow the blue lines into the shadow of either card. They soften as they get darker. How much of that blur do you see while the cards are flying across the screen?

On the board, the busiest part of the animation gets just the shadow. The blur [eases back in](https://github.com/m5stack/M5Tab5-UserDemo/blob/5bff566f0166032a9c1c5a23644a7ae075028091/platforms/tab5/main/display/backdrop.cpp#L250-L269) as the card slows down. There’s even time to [prepare the blurred backgrounds](https://github.com/m5stack/M5Tab5-UserDemo/blob/5bff566f0166032a9c1c5a23644a7ae075028091/platforms/tab5/main/display/backdrop.cpp#L184-L194) while the **5** slides into place at startup.

### The gap between the cards

The two cards and their shadows used to cover just enough of the screen to trigger a full redraw. That included the perfectly still strip down the middle. [Raising the cutoff](https://github.com/m5stack/M5Tab5-UserDemo/blob/5bff566f0166032a9c1c5a23644a7ae075028091/app/graphics/renderer.h#L57-L68) lets the renderer update the two sides separately and leave that strip alone.

The Tab5 has one more wrinkle. The panel scans in portrait, so the picture has to turn sideways. When there’s room in the ESP32-P4’s internal memory, [two small buffers](https://github.com/m5stack/M5Tab5-UserDemo/blob/5bff566f0166032a9c1c5a23644a7ae075028091/platforms/tab5/main/display/dsi_display.cpp#L95-L117) let the CPU draw the next tile while the pixel accelerator rotates the last one.
