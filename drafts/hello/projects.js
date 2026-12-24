const projects = [
  {
    "name": "Monica",
    "view": "Axonometric",
    "size": "35.96 × 43.56 × 10.20 mm",
    "copy": "Monica is an ESP32-S3 watch with a 1.8-inch, 368 × 448 AMOLED display and a 400 mAh battery. The BMI270 motion sensor counts steps and wakes the display when you raise your wrist. A BMM150 magnetometer supplies the compass heading. Holding Power and Down at startup lets you copy watch faces to the microSD card over USB.",
    "detail": "Spring Wreath watch face. The dimensions exclude the side buttons and strap.",
    "url": "https://github.com/Forairaaaaa/Monica",
    "sources": [
      [
        "Case",
        "https://github.com/Forairaaaaa/Monica/blob/c4821e68b4b6c4ee79e1f4263bf0791ee2b9b50a/Model/Case.stl"
      ],
      [
        "Buttons",
        "https://github.com/Forairaaaaa/Monica/blob/c4821e68b4b6c4ee79e1f4263bf0791ee2b9b50a/Model/kays.stl"
      ],
      [
        "Watch face",
        "https://github.com/Forairaaaaa/Monica/blob/c4821e68b4b6c4ee79e1f4263bf0791ee2b9b50a/Firmware/SourceCode/components/mooncake/src/builtin_apps/wf_spring_wreath/wf_spring_wreath.cpp"
      ],
      [
        "Wreath by Nastya Mitko",
        "https://lottiefiles.com/free-animation/a-botanical-wreath-loading-CJUS86nLib"
      ],
      [
        "Hardware",
        "https://github.com/Forairaaaaa/Monica/blob/c4821e68b4b6c4ee79e1f4263bf0791ee2b9b50a/README.md"
      ],
      [
        "Motion sensors",
        "https://github.com/Forairaaaaa/Monica/blob/c4821e68b4b6c4ee79e1f4263bf0791ee2b9b50a/Firmware/SourceCode/components/BMI270_BMM150/src/BMI270.cpp"
      ]
    ],
    "video": "https://www.bilibili.com/video/BV1AP411Q7dk",
    "views": {
      "Front": {
        "svg": "panels/Monica-front.svg",
        "drawingWidth": 38.19221,
        "ratio": 0.8414268
      },
      "Axonometric": {
        "svg": "panels/Monica-axonometric.svg",
        "drawingWidth": 51.22028,
        "ratio": 1.2130456
      }
    },
    "hasScreen": true
  },
  {
    "name": "Rachel",
    "view": "Front",
    "size": "59.635 × 37.387 × 17.7 mm",
    "copy": "Rachel is an ESP32-S3 game console with a 1.3-inch, 240 × 240 TFT display. The five-way joystick moves in four directions and clicks when pressed. Start and Select sit below it, opposite the four face buttons. The NES emulator loads games from a microSD card. A separate app turns Rachel into a Bluetooth gamepad.",
    "detail": "Settings menu. Both views use the Rachel v201 case and controls.",
    "url": "https://github.com/Forairaaaaa/Rachel",
    "sources": [
      [
        "Front panel",
        "https://github.com/Forairaaaaa/mooncake-ui-showcase/blob/main/src/components/Rachel.tsx"
      ],
      [
        "Settings",
        "https://github.com/Forairaaaaa/Rachel/blob/f895044f28c5b1e8e7699e844adc97d41aaa04cf/src/rachel/apps/app_settings/pages/page_index.cpp"
      ],
      [
        "Menu renderer",
        "https://github.com/Forairaaaaa/mooncake-ui-showcase/blob/main/devices/rachel.cc"
      ],
      [
        "Hardware and STEP",
        "https://github.com/Forairaaaaa/Rachel/releases/tag/v2023.11.1"
      ],
      [
        "Controls",
        "https://github.com/Forairaaaaa/Rachel/blob/f895044f28c5b1e8e7699e844adc97d41aaa04cf/src/rachel/hal/hal_rachel/hal_config.h"
      ],
      [
        "Button mapping",
        "https://github.com/Forairaaaaa/Rachel/blob/f895044f28c5b1e8e7699e844adc97d41aaa04cf/src/rachel/hal/hal_rachel/components/hal_gamepad.cpp"
      ],
      [
        "Emulator",
        "https://github.com/Forairaaaaa/Rachel/blob/f895044f28c5b1e8e7699e844adc97d41aaa04cf/README.md"
      ]
    ],
    "video": "https://www.bilibili.com/video/BV1Ga4y1f7d3",
    "views": {
      "Front": {
        "svg": "panels/Rachel-front.svg",
        "drawingWidth": 62.13963,
        "ratio": 1.5577149
      },
      "Axonometric": {
        "svg": "panels/Rachel-axonometric.svg",
        "drawingWidth": 59.81837,
        "ratio": 1.2996032
      }
    },
    "hasScreen": true
  },
  {
    "name": "Phoebe",
    "view": "Front",
    "size": "35.76 × 48.36 × 14.25 mm",
    "copy": "Phoebe is an ESP32-C6 watch with a 1.26-inch, 144 × 168 Sharp Memory LCD. The watch faces are written in JavaScript. A DRV2605L drives a linear vibration motor, and a separate buzzer handles sound. The case has four side buttons and a magnetic USB connector. A MAX17048 monitors the 120 mAh battery.",
    "detail": "Default watch face. The dimensions include the lugs and exclude the strap.",
    "url": "https://github.com/Forairaaaaa/Phoebe",
    "sources": [
      [
        "Front panel",
        "https://github.com/Forairaaaaa/mooncake-ui-showcase/blob/main/src/components/Phoebe.svg"
      ],
      [
        "Watch face",
        "https://github.com/Forairaaaaa/Phoebe/blob/f7c46690434e7fd8e30f1bb83ca34b4eee59df9b/app/apps/utils/watch_face_ability/default.js"
      ],
      [
        "Display driver",
        "https://github.com/Forairaaaaa/Phoebe/blob/f7c46690434e7fd8e30f1bb83ca34b4eee59df9b/platforms/esp32_idf/main/hal/components/display/display.cpp"
      ],
      [
        "Hardware and STEP",
        "https://oshwhub.com/eda_rgprdhwej/phoebe-4-real"
      ],
      [
        "Haptics",
        "https://github.com/Forairaaaaa/Phoebe/blob/f7c46690434e7fd8e30f1bb83ca34b4eee59df9b/platforms/esp32_idf/main/hal/components/haptic_engine/haptic_engine.cpp"
      ],
      [
        "Battery gauge",
        "https://github.com/Forairaaaaa/Phoebe/blob/f7c46690434e7fd8e30f1bb83ca34b4eee59df9b/platforms/esp32_idf/main/hal/components/battery_monitor/battery_monitor.cpp"
      ],
      [
        "Watch apps",
        "https://github.com/Forairaaaaa/Phoebe/blob/f7c46690434e7fd8e30f1bb83ca34b4eee59df9b/README.md"
      ]
    ],
    "video": "https://www.bilibili.com/video/BV1qCBBYkEXS",
    "views": {
      "Front": {
        "svg": "panels/Phoebe-front.svg",
        "drawingWidth": 37.79145,
        "ratio": 0.7499159
      },
      "Axonometric": {
        "svg": "panels/Phoebe-axonometric.svg",
        "drawingWidth": 34.58615,
        "ratio": 0.643487
      }
    },
    "hasScreen": true
  },
  {
    "name": "Rebecca",
    "view": "Axonometric",
    "size": "74.3 × 92.622 × 71.51 mm",
    "copy": "Rebecca is a Raspberry Pi 5 computer with a 3.92-inch AMOLED screen on the front and a 1.69-inch LCD on each side. The front display board carries an MPU6500 accelerometer and gyroscope. The Godot demo uses those readings to rotate a cube as you tilt the case. A second board handles the side displays, microphone and speaker.",
    "detail": "The front shows the Godot pose demo with simulated motion data. The angled view also shows the web clock on the left LCD.",
    "url": "https://github.com/Forairaaaaa/Rebecca",
    "sources": [
      [
        "Assembly",
        "https://github.com/Forairaaaaa/Rebecca/releases/tag/V1.0"
      ],
      [
        "Pose demo",
        "https://github.com/Forairaaaaa/Rebecca/blob/6102737d61aa5b35b7364f4b301988997cc9cdf2/imu/pose-tracking/main.tscn"
      ],
      [
        "IMU data",
        "https://github.com/Forairaaaaa/Rebecca/blob/6102737d61aa5b35b7364f4b301988997cc9cdf2/hal/service/src/devices/imu/mock.rs"
      ],
      [
        "Side clock",
        "https://github.com/Forairaaaaa/Rebecca/blob/6102737d61aa5b35b7364f4b301988997cc9cdf2/screen/cover/web/page/app/components/template-clock.tsx"
      ],
      [
        "Hardware",
        "https://github.com/Forairaaaaa/Rebecca/blob/6102737d61aa5b35b7364f4b301988997cc9cdf2/README.md"
      ],
      [
        "IMU driver",
        "https://github.com/Forairaaaaa/Rebecca/blob/6102737d61aa5b35b7364f4b301988997cc9cdf2/hal/service/src/devices/imu/iio.rs"
      ]
    ],
    "video": "https://www.bilibili.com/video/BV1dNp4zVE2r",
    "views": {
      "Front": {
        "svg": "panels/Rebecca-front.svg",
        "drawingWidth": 78.19013,
        "ratio": 0.8101586
      },
      "Axonometric": {
        "svg": "panels/Rebecca-axonometric.svg",
        "drawingWidth": 107.15681,
        "ratio": 0.8567278
      }
    },
    "hasScreen": true
  },
  {
    "name": "Chappie-Core",
    "view": "Front",
    "size": "46.775 × 42.775 × 20.12 mm",
    "copy": "Chappie-Core is an ESP32-S3 development board with a 1.69-inch capacitive touchscreen. A microSD slot, a 4 kHz buzzer and an AXP173 power module sit behind the display. Two 20-pin headers connect the board to interchangeable bases. The two-wheeled base adds an MPU6050 motion sensor and two 3.7 g servos.",
    "detail": "Analytics tab in the LVGL widgets demo, with the display set to 280 × 240 in landscape.",
    "url": "https://github.com/Forairaaaaa/Chappie-Core",
    "sources": [
      [
        "Assembly",
        "https://github.com/Forairaaaaa/Chappie-Core/blob/855fbe2f6f61ba9f10b424a32ace73086422ea6c/3.Model/Models.7z"
      ],
      [
        "Firmware",
        "https://github.com/Forairaaaaa/Chappie-Core/blob/855fbe2f6f61ba9f10b424a32ace73086422ea6c/5.Firmware/SourceCode/ChappieCore/src/ChappieCore/ChappieCore.cpp"
      ],
      [
        "Widgets",
        "https://github.com/Forairaaaaa/Chappie-Core/blob/855fbe2f6f61ba9f10b424a32ace73086422ea6c/5.Firmware/SourceCode/ChappieCore/src/ChappieCore/lv_demos/widgets/lv_demo_widgets.c"
      ],
      [
        "Display settings",
        "https://github.com/Forairaaaaa/Chappie-Core/blob/855fbe2f6f61ba9f10b424a32ace73086422ea6c/5.Firmware/SourceCode/ChappieCore/src/ChappieCore/lv_porting/lv_port_disp.h"
      ],
      [
        "Bill of materials",
        "https://github.com/Forairaaaaa/Chappie-Core/blob/855fbe2f6f61ba9f10b424a32ace73086422ea6c/1.PCB/BOM_Chappie_2022-08-22.xlsx"
      ],
      [
        "Touch panel",
        "https://github.com/Forairaaaaa/Chappie-Core/blob/855fbe2f6f61ba9f10b424a32ace73086422ea6c/1.PCB/README.md"
      ],
      [
        "Two-wheel base",
        "https://github.com/Forairaaaaa/Chappie-Core/blob/855fbe2f6f61ba9f10b424a32ace73086422ea6c/6.Extend/1.TwoWheeled/3.Firmware/PlatFormIO/1.BasicTest/main.cpp"
      ],
      [
        "Servos",
        "https://github.com/Forairaaaaa/Chappie-Core/blob/855fbe2f6f61ba9f10b424a32ace73086422ea6c/6.Extend/1.TwoWheeled/README.md"
      ]
    ],
    "video": "https://www.bilibili.com/video/BV1dS4y1p7am",
    "views": {
      "Front": {
        "svg": "panels/Chappie-Core-front.svg",
        "drawingWidth": 48.73923,
        "ratio": 1.0894072
      },
      "Axonometric": {
        "svg": "panels/Chappie-Core-axonometric.svg",
        "drawingWidth": 50.1846,
        "ratio": 0.9487903
      }
    },
    "hasScreen": true
  },
  {
    "name": "Regina",
    "view": "Front",
    "size": "67.975 × 33.975 × 18 mm",
    "copy": "Regina is an ESP32-C6 Bluetooth controller with a 1.3-inch OLED and a 400 mAh battery. Each thumbwheel has 16 detents. The controller reports which of the four buttons are down, the position of each wheel and how many steps it has turned since the last reading. An optional BMI270 adds accelerometer and gyroscope readings.",
    "detail": "The 128 × 64 OLED shows the console after pressing A, B, C and D.",
    "url": "https://github.com/Forairaaaaa/Regina",
    "sources": [
      [
        "Case and controls",
        "https://github.com/Forairaaaaa/Regina/releases/tag/1.0.0"
      ],
      [
        "Console",
        "https://github.com/Forairaaaaa/Regina/blob/23111372bf851ed99effd3b9e9fab14a5c0f462f/app/apps/app_desktop/view/widgets/console.cpp"
      ],
      [
        "Key events",
        "https://github.com/Forairaaaaa/Regina/blob/23111372bf851ed99effd3b9e9fab14a5c0f462f/app/apps/app_input_daemon/app_input_daemon.cpp"
      ],
      [
        "Hardware and BLE",
        "https://github.com/Forairaaaaa/Regina/blob/23111372bf851ed99effd3b9e9fab14a5c0f462f/README.md"
      ],
      [
        "Motion sensor",
        "https://github.com/Forairaaaaa/Regina/blob/23111372bf851ed99effd3b9e9fab14a5c0f462f/platforms/regina/main/hal_regina/components/hal_imu.cpp"
      ]
    ],
    "video": "https://www.bilibili.com/video/BV1tx4y1b7KE",
    "views": {
      "Front": {
        "svg": "panels/Regina-front.svg",
        "drawingWidth": 70.82954,
        "ratio": 1.9231725
      },
      "Axonometric": {
        "svg": "panels/Regina-axonometric.svg",
        "drawingWidth": 68.45297,
        "ratio": 1.3914337
      }
    },
    "hasScreen": true
  },
  {
    "name": "Chappie-II",
    "view": "Front",
    "size": "46.699 × 53.066 × 17.47 mm",
    "copy": "Chappie-II is an ESP32-S3 handheld with a 1.69-inch touchscreen and a 350 mAh battery. Swapping the back shell adds lugs for a watch strap. Inside are a vibration motor, a 16 × 9 mm speaker, an MPU6050 motion sensor and a BMM150 magnetometer. In Snake, a tilt of more than 20 degrees steers the snake.",
    "detail": "Launcher clock, 280 × 240. Both views show the watch back.",
    "url": "https://github.com/Forairaaaaa/Chappie-II",
    "sources": [
      [
        "Assembly",
        "https://github.com/Forairaaaaa/Chappie-II/blob/96430f7ab2b97fe959d1d6bb5af0e68aefec1f96/Modles/Chappie-II-step.7z"
      ],
      [
        "Watch back",
        "https://github.com/Forairaaaaa/Chappie-II/blob/96430f7ab2b97fe959d1d6bb5af0e68aefec1f96/Modles/Chappie-II-bottom-watch.stl"
      ],
      [
        "Launcher",
        "https://github.com/Forairaaaaa/Chappie-II/blob/96430f7ab2b97fe959d1d6bb5af0e68aefec1f96/Firmware/src/ChappieUI/Launcher/UI/ui.c"
      ],
      [
        "Bill of materials",
        "https://github.com/Forairaaaaa/Chappie-II/blob/96430f7ab2b97fe959d1d6bb5af0e68aefec1f96/Hardware/Gerber/BOM_ChappieII.xlsx"
      ],
      [
        "Audio and vibration",
        "https://github.com/Forairaaaaa/Chappie-II/blob/96430f7ab2b97fe959d1d6bb5af0e68aefec1f96/Firmware/src/ChappieBsp/EmmaConfig.h"
      ],
      [
        "Snake",
        "https://github.com/Forairaaaaa/Chappie-II/blob/96430f7ab2b97fe959d1d6bb5af0e68aefec1f96/Firmware/src/ChappieUI/Apps/App_StupidSnake/StupidSnake.cpp"
      ]
    ],
    "video": "https://www.bilibili.com/video/BV1QL411S7jo",
    "views": {
      "Front": {
        "svg": "panels/Chappie-II-front.svg",
        "drawingWidth": 48.92742,
        "ratio": 0.8848516
      },
      "Axonometric": {
        "svg": "panels/Chappie-II-axonometric.svg",
        "drawingWidth": 45.63421,
        "ratio": 0.7979133
      }
    },
    "hasScreen": true
  },
  {
    "name": "Lucy",
    "view": "Window",
    "size": "700 × 550 px",
    "copy": "Lucy is a serial monitor for Windows built with WinUI 3. The default settings are COM1 and 115200 baud. You can choose from 19 rates between 300 and 1,500,000 baud. The terminal checks for incoming text every 10 milliseconds. Separate counters keep track of the characters sent and received.",
    "detail": "Sample window showing the Chappie-Core startup message at 115200 baud.",
    "url": "https://github.com/Forairaaaaa/Lucy",
    "sources": [
      [
        "Layout",
        "https://github.com/Forairaaaaa/Lucy/blob/0b90cb0ac77eb887758d959f3b1b6b7a8d6d53aa/Lucy/Views/MainPage.xaml"
      ],
      [
        "Controls",
        "https://github.com/Forairaaaaa/Lucy/blob/0b90cb0ac77eb887758d959f3b1b6b7a8d6d53aa/Lucy/Views/MainPageControlPanel.xaml"
      ],
      [
        "Terminal",
        "https://github.com/Forairaaaaa/Lucy/blob/0b90cb0ac77eb887758d959f3b1b6b7a8d6d53aa/Lucy/Views/MainPageReceivePanel.xaml"
      ],
      [
        "Serial output",
        "https://github.com/Forairaaaaa/Chappie-Core/blob/855fbe2f6f61ba9f10b424a32ace73086422ea6c/5.Firmware/SourceCode/ChappieCore/src/ChappieCore/ChappieCore.cpp"
      ],
      [
        "Serial port",
        "https://github.com/Forairaaaaa/Lucy/blob/0b90cb0ac77eb887758d959f3b1b6b7a8d6d53aa/Lucy/Services/SerialPortService.cs"
      ],
      [
        "Refresh loop",
        "https://github.com/Forairaaaaa/Lucy/blob/0b90cb0ac77eb887758d959f3b1b6b7a8d6d53aa/Lucy/Views/MainPageReceivePanel.xaml.cs"
      ]
    ],
    "views": {
      "Window": {
        "svg": "panels/Lucy.svg",
        "drawingWidth": 729.4,
        "ratio": 1.2588885
      }
    },
    "hasScreen": true
  },
  {
    "name": "Ruby-Robot-Dog",
    "view": "Axonometric",
    "size": "216.5 × 163.96 mm",
    "copy": "Ruby is a quadruped built from flat plates and twelve SCS009 bus servos. Each leg has three degrees of freedom. Two servos drive a parallel linkage that positions the foot in a vertical plane. The third swings the leg sideways at the hip. The trot uses eight degrees of freedom, keeping the hips centered as diagonally opposite legs move together.",
    "detail": "The measurements give the projected width and height of the STEP assembly in this pose.",
    "url": "https://github.com/Forairaaaaa/Ruby-Robot-Dog",
    "sources": [
      [
        "Assembly",
        "https://github.com/Forairaaaaa/Ruby-Robot-Dog/blob/09647afe9cb745bb354e19b7ba81cce0fa08ec6f/%E6%9C%BA%E6%A2%B0/%E6%80%BB%E4%BD%93%E7%BB%84%E8%A3%85.stp"
      ],
      [
        "Build notes",
        "https://github.com/Forairaaaaa/Ruby-Robot-Dog/blob/09647afe9cb745bb354e19b7ba81cce0fa08ec6f/%E5%AE%8F%E7%94%B5%E5%AD%90%E7%9A%84%E6%BF%80%E5%8F%91%E4%B8%8E%E6%8E%A7%E5%88%B6.pdf"
      ],
      [
        "Leg kinematics",
        "https://github.com/Forairaaaaa/Ruby-Robot-Dog/blob/09647afe9cb745bb354e19b7ba81cce0fa08ec6f/%E7%A8%8B%E5%BA%8F/ESP32s/Ruby/lib/Ruby/Legs.cpp"
      ],
      [
        "Trot",
        "https://github.com/Forairaaaaa/Ruby-Robot-Dog/blob/09647afe9cb745bb354e19b7ba81cce0fa08ec6f/%E7%A8%8B%E5%BA%8F/ESP32s/Ruby/lib/Ruby/Body.cpp"
      ]
    ],
    "views": {
      "Axonometric": {
        "svg": "panels/Ruby-Robot-Dog.svg",
        "drawingWidth": 225.59568,
        "ratio": 1.3036562
      }
    },
    "hasScreen": false
  },
  {
    "name": "Peak-T2",
    "view": "Axonometric",
    "size": "42 × 61.4 × 21 mm",
    "copy": "Peak-T2 is a GPS bike computer with a 2-inch, 240 × 320 IPS touchscreen and a rotary encoder. The ESP32-PICO-D4 reads position data from an ATGM336H receiver over UART and motion data from an MPU6050 over I²C. The case holds a 1,200 mAh battery, a buzzer and a microSD slot.",
    "detail": "PeakTrack main screen, 240 × 320. The two shell models show the opening for the encoder. The wheel itself is omitted.",
    "url": "https://github.com/Forairaaaaa/Peak-T2",
    "sources": [
      [
        "Front case",
        "https://github.com/Forairaaaaa/Peak-T2/blob/98dac554cd4c0c7e37c6e2ff67fc030688eb3561/4.Model/STL/%E9%A1%B6%E5%B1%82.stl"
      ],
      [
        "Back case",
        "https://github.com/Forairaaaaa/Peak-T2/blob/98dac554cd4c0c7e37c6e2ff67fc030688eb3561/4.Model/STL/%E5%BA%95%E5%B1%82.stl"
      ],
      [
        "PeakTrack",
        "https://github.com/Forairaaaaa/Peak-T2/blob/98dac554cd4c0c7e37c6e2ff67fc030688eb3561/2.Firmware/PlatformIO/Peak-T2.0_Arduino-fw/src/PeakTrack/Pages/Main/MainView.cpp"
      ],
      [
        "Hardware",
        "https://github.com/Forairaaaaa/Peak-T2/blob/98dac554cd4c0c7e37c6e2ff67fc030688eb3561/README.md"
      ]
    ],
    "video": "https://www.bilibili.com/video/BV1934y1e74z",
    "views": {
      "Front": {
        "svg": "panels/Peak-T2-front.svg",
        "drawingWidth": 44.5788,
        "ratio": 0.6967746
      },
      "Axonometric": {
        "svg": "panels/Peak-T2-axonometric.svg",
        "drawingWidth": 44.83895,
        "ratio": 0.6254022
      }
    },
    "hasScreen": true
  },
  {
    "name": "A-Pocket",
    "view": "Axonometric",
    "size": "125.555 × 75.2 × 19 mm",
    "copy": "A-Pocket is a handheld computer built around an Allwinner A133 and a 3.8-inch, 1024 × 600 IPS touchscreen. The main board carries an MPU6050 motion sensor, a real-time clock and a 3.5 mm headset jack. A second board houses the backlight driver and USB hub. A thermal pad carries heat to a graphene sheet on the back cover.",
    "detail": "The display is blank. The repository includes the boards and enclosure but no interface code.",
    "url": "https://github.com/Forairaaaaa/A-Pocket",
    "sources": [
      [
        "Case",
        "https://github.com/Forairaaaaa/A-Pocket/blob/c5c79cc013042e3b5050c287adfeac184bc23ea0/Models/%E6%89%93%E5%8D%B0/%E5%A4%96%E5%A3%B3.stl"
      ],
      [
        "Back",
        "https://github.com/Forairaaaaa/A-Pocket/blob/c5c79cc013042e3b5050c287adfeac184bc23ea0/Models/%E6%89%93%E5%8D%B0/%E5%90%8E%E7%9B%96.stl"
      ],
      [
        "Display board",
        "https://github.com/Forairaaaaa/A-Pocket/blob/c5c79cc013042e3b5050c287adfeac184bc23ea0/Hardware/Kicad/A133CoreDK-LCDdeck/A133CoreDK-LCDdeck.kicad_pcb"
      ],
      [
        "Hardware",
        "https://github.com/Forairaaaaa/A-Pocket/blob/c5c79cc013042e3b5050c287adfeac184bc23ea0/README.md"
      ]
    ],
    "video": "https://www.bilibili.com/video/BV11t4y1W7DJ",
    "views": {
      "Front": {
        "svg": "panels/A-Pocket-front.svg",
        "drawingWidth": 130.82819,
        "ratio": 1.6257339
      },
      "Axonometric": {
        "svg": "panels/A-Pocket-axonometric.svg",
        "drawingWidth": 144.80078,
        "ratio": 1.7136388
      }
    },
    "hasScreen": false
  },
  {
    "name": "E-LCD2",
    "view": "Front",
    "size": "58.344 × 36.322 mm",
    "copy": "E-LCD2 is an ESP32 development board with a 2-inch, 320 × 240 SPI display. Two rows of 14 pins flank the screen. The three user buttons and the reset switch are on the back. GPIO4 controls the backlight by default. Bridging the pads marked R5 keeps it on whenever the board has power.",
    "detail": "LVGL button demo. The front shows the drill pattern. The angled view uses the LCD footprint and simplified pin headers and USB-C connector.",
    "url": "https://github.com/Forairaaaaa/E-LCD2",
    "sources": [
      [
        "Board",
        "https://github.com/Forairaaaaa/E-LCD2/blob/11fe27214c586bbd152c75ec74f9ebbd14183d8a/1.Hardware/Kicad/E-LCD2/E-LCD2.kicad_pcb"
      ],
      [
        "LVGL example",
        "https://github.com/Forairaaaaa/E-LCD2/blob/11fe27214c586bbd152c75ec74f9ebbd14183d8a/3.Software/PlatformIO/E-LCD2/src/main.cpp"
      ],
      [
        "Pin assignments",
        "https://github.com/Forairaaaaa/E-LCD2/blob/11fe27214c586bbd152c75ec74f9ebbd14183d8a/README.md"
      ]
    ],
    "video": "https://www.bilibili.com/video/BV13i4y197NZ",
    "views": {
      "Front": {
        "svg": "panels/E-LCD2-front.svg",
        "drawingWidth": 60.79424,
        "ratio": 1.5679756
      },
      "Axonometric": {
        "svg": "panels/E-LCD2-axonometric.svg",
        "drawingWidth": 70.62568,
        "ratio": 1.3150911
      }
    },
    "hasScreen": true
  },
  {
    "name": "E-pico",
    "view": "Front",
    "size": "52.451 × 20.828 mm",
    "copy": "E-pico is an ESP32-PICO-D4 board with a 0.78-inch, 128 × 80 OLED. All the components sit on one side so the board can be soldered on a hot plate. A CH340N connects the serial port to USB-C. In the example firmware, one task updates the display counter while another fades the LED on GPIO2.",
    "detail": "The U8g2 startup screen sits within the OLED footprint. The front shows the Gerber layout. The angled view uses the Altium component models and shows the OLED as a flat panel.",
    "url": "https://github.com/Forairaaaaa/E-pico",
    "sources": [
      [
        "Gerber files",
        "https://github.com/Forairaaaaa/E-pico/blob/b71628c6196b73da7ff6b4616dd3828a1b6a4397/Hardware/E-pico_v1_Gerber.zip"
      ],
      [
        "OLED example",
        "https://github.com/Forairaaaaa/E-pico/blob/b71628c6196b73da7ff6b4616dd3828a1b6a4397/Sample/PlatformIO/E-pico/src/main.cpp"
      ],
      [
        "Altium project",
        "https://github.com/Forairaaaaa/E-pico/blob/b71628c6196b73da7ff6b4616dd3828a1b6a4397/Hardware/E-pico_v1_AD-Project.zip"
      ],
      [
        "Hardware",
        "https://github.com/Forairaaaaa/E-pico/blob/b71628c6196b73da7ff6b4616dd3828a1b6a4397/README.md"
      ]
    ],
    "views": {
      "Front": {
        "svg": "panels/E-pico-front.svg",
        "drawingWidth": 54.65394,
        "ratio": 2.373066
      },
      "Axonometric": {
        "svg": "panels/E-pico-axonometric.svg",
        "drawingWidth": 58.24732,
        "ratio": 1.6714988
      }
    },
    "hasScreen": true
  },
  {
    "name": "RidgeDash",
    "view": "Window",
    "size": "1280 × 680 px",
    "copy": "RidgeDash is a pixel-art driving game inspired by Hill Climb Racing. In midair, the gas and brake buttons let you flip the car for extra points.",
    "detail": "Desktop window at 4× scale, showing the 320 × 170 night scene at 742 m.",
    "url": "https://github.com/Forairaaaaa/RidgeDash",
    "video": "https://www.bilibili.com/video/BV1tcNZ6xEhe",
    "sources": [
      ["Game", "https://github.com/Forairaaaaa/RidgeDash/blob/b5388c442023f452b233b1032ffe31978fd6e0b2/README.md"],
      ["Night scene", "https://github.com/user-attachments/assets/82233c8c-beb1-4a2f-99f6-7b32d80fa9e2"],
      ["Window", "https://github.com/Forairaaaaa/RidgeDash/blob/b5388c442023f452b233b1032ffe31978fd6e0b2/src/main.cpp"],
      ["HUD", "https://github.com/Forairaaaaa/RidgeDash/blob/b5388c442023f452b233b1032ffe31978fd6e0b2/src/game/ui/game_ui.cpp"],
      ["Sprites", "https://github.com/Forairaaaaa/RidgeDash/tree/b5388c442023f452b233b1032ffe31978fd6e0b2/assets/sprites"],
      ["Vehicle physics", "https://github.com/Forairaaaaa/RidgeDash/blob/b5388c442023f452b233b1032ffe31978fd6e0b2/src/game/vehicle/vehicle.cpp"],
      ["Flips", "https://github.com/Forairaaaaa/RidgeDash/blob/b5388c442023f452b233b1032ffe31978fd6e0b2/src/game/run/trick_tracker.cpp"]
    ],
    "views": {
      "Window": {
        "svg": "panels/RidgeDash.svg",
        "drawingWidth": 1333.76,
        "ratio": 1.7417468
      }
    },
    "hasScreen": true
  }
]
