#pragma once

// Keep the firmware's formatting but leave out its serial log.
#include <format>
namespace fmt = std;
namespace mclog {
template <class... Args> void tagInfo(Args&&...) {}
template <class... Args> void tagWarn(Args&&...) {}
template <class... Args> void tagError(Args&&...) {}
}
