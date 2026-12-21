#pragma once
#include "mooncake_ui/render/display_list.h"

void presentFrame(const mcui::render::DisplayList& list, mcui::render::VectorScratch scratch = {});
