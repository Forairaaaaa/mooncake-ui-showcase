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
set(MCUI_ENABLE_KIT OFF CACHE BOOL "" FORCE)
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

add_executable(stopwatch stopwatch.cc "${ports}/view.cpp" "${watch}/apps/app_stopwatch/model/stopwatch.cpp")
target_include_directories(stopwatch PRIVATE "${ports}"
  "${watch}/assets/fonts" "${watch}/apps/common/arc_top_clock" "${watch}/apps/app_stopwatch/view")

foreach(app mcui_example stopwatch)
  target_sources(${app} PRIVATE display.cc)
  target_include_directories(${app} PRIVATE .)
  target_compile_features(${app} PRIVATE cxx_std_20)
  target_compile_options(${app} PRIVATE -fno-exceptions -fno-rtti)
  target_link_libraries(${app} PRIVATE mcui_gles mcui::core)
  target_link_options(${app} PRIVATE --no-entry -sMODULARIZE -sEXPORT_ES6 -sALLOW_MEMORY_GROWTH
    -sMIN_WEBGL_VERSION=2 -sMAX_WEBGL_VERSION=2 -sGL_ENABLE_GET_PROC_ADDRESS=1
    "-sEXPORTED_RUNTIME_METHODS=HEAPU8")
endforeach()
