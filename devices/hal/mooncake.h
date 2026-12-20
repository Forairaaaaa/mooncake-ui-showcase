#pragma once
#include <string>

// Only the launcher needs Mooncake's app metadata. The browser host owns
// the foreground view and does not start the RTOS app manager.
namespace mooncake {
struct AppProps_t {
  int appID;
  struct { std::string name; const void* icon; } info;
};
}
