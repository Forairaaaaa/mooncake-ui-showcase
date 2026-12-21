cmake_minimum_required(VERSION 3.21)
project(showcase_devices LANGUAGES CXX)

set(upstreams "${CMAKE_CURRENT_SOURCE_DIR}/../.cache")
set(moon "${upstreams}/moon")
set(watch "${upstreams}/stopwatch/main")
set(ports "${CMAKE_CURRENT_BINARY_DIR}/ports")
set(MCUI_RENDER_EFFECTS ON)
set(MCUI_RENDER_VECTOR ON)
set(MCUI_BUILD_GLES ON CACHE BOOL "" FORCE)
set(MCUI_BUILD_HEADLESS OFF CACHE BOOL "" FORCE)
set(MCUI_BUILD_WASM OFF CACHE BOOL "" FORCE)
set(MCUI_ENABLE_KIT ON CACHE BOOL "" FORCE)
add_subdirectory("${moon}" moon EXCLUDE_FROM_ALL)

set(assets "${CMAKE_CURRENT_BINARY_DIR}/cover/example_app")
set(bakers "${moon}/tools/asset_baker")
set(header "${assets}/generated/l1_cover_flow_assets.h")
add_custom_command(OUTPUT "${header}"
  COMMAND "${MCUI_COVER_FLOW_PYTHON}" "${ports}/prepare_assets.py"
    --downloads "${assets}/downloads" --output "${assets}/generated" --bakers "${bakers}"
  DEPENDS "${ports}/prepare_assets.py" "${bakers}/bake_font.py" "${bakers}/bake_image.py"
  VERBATIM)

add_executable(mcui_example player.cc "${ports}/app.cc" "${header}"
  "${ports}/click_wheel.cc")
target_include_directories(mcui_example PRIVATE
  "${moon}/examples" "${moon}/examples/apps/l1_cover_flow" "${assets}/generated")
# The firmware's optional preprojected shelf cache stores RGB565.
target_compile_definitions(mcui_example PRIVATE MCUI_COVER_FLOW_SHELF_CACHE=0 MCUI_COVER_FLOW_SHELL_CHROME=0)
set_target_properties(mcui_example PROPERTIES RUNTIME_OUTPUT_DIRECTORY "${CMAKE_CURRENT_BINARY_DIR}/cover")

set(apps "${ports}/apps")
add_executable(stopwatch stopwatch.cc hal/hal.cc "${ports}/view.cpp" "${ports}/hal_audio.cpp"
  "${apps}/app_stopwatch/model/stopwatch.cpp"
  "${apps}/common/key_manager/key_manager.cpp"
  "${apps}/app_launcher/view/view.cpp"
  "${apps}/app_alarm_clock/model/alarm_clock.cpp"
  "${apps}/app_alarm_clock/view/alarm_list.cpp"
  "${apps}/app_alarm_clock/view/add_alarm.cpp"
  "${apps}/app_alarm_clock/view/trigger_alarm.cpp"
  "${apps}/app_watch_face/view/watch_face_manager.cpp"
  "${apps}/app_watch_face/view/classic.cpp"
  "${apps}/app_watch_face/view/big_number.cpp"
  "${apps}/app_watch_face/view/meridian.cpp"
  "${apps}/app_watch_face/view/number_flow.cpp"
  "${apps}/app_watch_face/view/simple.cpp"
  "${apps}/app_badge/view/badge.cpp"
  "${apps}/app_imu/view/view.cpp"
  "${apps}/app_fft/view/view.cpp"
  "${apps}/app_lucky_wheel/view/selection.cpp"
  "${apps}/app_lucky_wheel/view/wheel.cpp"
  "${apps}/app_setup/view/view.cpp"
  "${apps}/app_setup/view/datetime.cpp"
  "${apps}/app_setup/view/touch_grid.cpp"
  "${apps}/app_setup/view/about.cpp")
target_include_directories(stopwatch PRIVATE . hal "${ports}" "${watch}"
  "${apps}/common/arc_top_clock" "${apps}/common/status_bar" "${apps}/app_stopwatch/view")
target_link_libraries(stopwatch PRIVATE mcui::kit)
include("${watch}/../tools/asset_baker/assets.cmake")
stopwatch_bake_assets(stopwatch "${MCUI_COVER_FLOW_PYTHON}" "${watch}")
# Skip the unused first-run artwork and the extra app in the upstream asset list.
get_target_property(watch_sources stopwatch SOURCES)
list(FILTER watch_sources EXCLUDE REGEX "/(go_home_guide|icon_fluidbox)[.]h$")
set_property(TARGET stopwatch PROPERTY SOURCES "${watch_sources}")
file(STRINGS "${watch}/../version.txt" firmware_version LIMIT_COUNT 1)
target_compile_definitions(stopwatch PRIVATE STOPWATCH_FIRMWARE_VERSION="${firmware_version}")

set(rachel_apps "${upstreams}/rachel/src/rachel/apps")
set(smooth_menu "${rachel_apps}/utils/smooth_menu")
add_executable(rachel rachel.cc
  "${smooth_menu}/lv_anim/lv_anim.cpp"
  "${smooth_menu}/menu/menu.cpp"
  "${smooth_menu}/selector/selector.cpp"
  "${smooth_menu}/camera/camera.cpp"
  "${smooth_menu}/simple_menu/simple_menu.cpp")
target_include_directories(rachel PRIVATE "${rachel_apps}")

set(smooth "${upstreams}/phoebe-smooth/src/core")
set(dial_fonts "${upstreams}/phoebe/app/assets/lvgl_assets/fonts")
set(dial_packer "${CMAKE_CURRENT_SOURCE_DIR}/../tools/pack-phoebe.mjs")
set(dial_header "${CMAKE_CURRENT_BINARY_DIR}/phoebe_fonts.h")
add_custom_command(OUTPUT "${dial_header}"
  COMMAND node "${dial_packer}" "${dial_fonts}" "${dial_header}"
  DEPENDS "${dial_packer}" "${dial_fonts}/ui_font_RajdhaniBold16.c"
    "${dial_fonts}/ui_font_RajdhaniBold24.c" "${dial_fonts}/ui_font_RajdhaniBold36.c"
    "${dial_fonts}/ui_font_RajdhaniBold48.c"
  VERBATIM)
add_executable(phoebe phoebe.cc "${dial_header}"
  "${smooth}/easing_path/easing_path.cpp"
  "${smooth}/transition/transition.cpp"
  "${smooth}/transition2d/transition2d.cpp")
target_include_directories(phoebe PRIVATE "${smooth}" "${CMAKE_CURRENT_BINARY_DIR}")

set(wreath_header "${CMAKE_CURRENT_BINARY_DIR}/monica_assets.h")
set(wreath_baker "${CMAKE_CURRENT_SOURCE_DIR}/../tools/bake-monica.mjs")
add_custom_command(OUTPUT "${wreath_header}"
  COMMAND node "${wreath_baker}" "${CMAKE_CURRENT_SOURCE_DIR}/monica" "${wreath_header}"
  DEPENDS "${wreath_baker}" monica/fonts.json.gz monica/wreath.json.gz
  VERBATIM)
add_executable(monica monica.cc "${wreath_header}")
target_include_directories(monica PRIVATE "${CMAKE_CURRENT_BINARY_DIR}")

foreach(app mcui_example stopwatch rachel phoebe monica)
  target_sources(${app} PRIVATE display.cc)
  target_include_directories(${app} PRIVATE .)
  target_compile_features(${app} PRIVATE cxx_std_20)
  target_compile_options(${app} PRIVATE -fno-exceptions -fno-rtti)
  target_link_libraries(${app} PRIVATE mcui_gles mcui::core)
  target_link_options(${app} PRIVATE --no-entry -sMODULARIZE -sEXPORT_ES6 -sALLOW_MEMORY_GROWTH
    -sMIN_WEBGL_VERSION=2 -sMAX_WEBGL_VERSION=2 -sGL_ENABLE_GET_PROC_ADDRESS=1
    "-sEXPORTED_RUNTIME_METHODS=HEAPU8")
endforeach()
