#!/bin/sh
set -eu
project=$(cd "$(dirname "$0")/.." && pwd)
src=${1:-}
: "${ZIG:=zig}"
build="$project/Assets/Plugins"
mkdir -p "$project/BuildCache" "$build/macOS" "$build/Windows/x86_64"
set -- -O2 -fwrapv -DNDEBUG -D_GNU_SOURCE '-DCONFIG_VERSION="2025-09-13"' -I. "$project/Tools/RulesHost.c" quickjs.c libregexp.c libunicode.c cutils.c dtoa.c
python3 "$project/Tools/ApplePayload.py" "$project/BuildCache/ApplePayload.h"
mock=""
if [ "${CAMPUS_TESTS:-}" = "1" ]; then mock=-DCAMPUS_TESTS; fi
clang $mock -O2 -fobjc-arc -fvisibility=hidden -arch arm64 -arch x86_64 -mmacosx-version-min=11 -I"$project/BuildCache" -c "$project/Tools/AppleTransport.m" -o "$project/BuildCache/transport.o"
clang -O2 -fobjc-arc -fvisibility=hidden -arch arm64 -arch x86_64 -mmacosx-version-min=11 -c "$project/Tools/LocalLibrary.m" -o "$project/BuildCache/library.o"
clang -O2 "$project/Tools/MacRules.c" -framework JavaScriptCore "$project/BuildCache/library.o" "$project/BuildCache/transport.o" -framework WebKit -framework AVFoundation -framework AppKit -fvisibility=hidden -arch arm64 -arch x86_64 -mmacosx-version-min=11 -dynamiclib -install_name @rpath/libCampusRules.dylib -o "$build/macOS/libCampusRules.dylib"
codesign -f -s - "$build/macOS/libCampusRules.dylib"
if [ -z "$src" ]; then file "$build/macOS/libCampusRules.dylib"; exit 0; fi
cd "$src"
"$ZIG" cc -target x86_64-windows-gnu -D__USE_MINGW_ANSI_STDIO=1 "$@" -shared -s -o "$build/Windows/x86_64/CampusRules.dll"
file "$build/macOS/libCampusRules.dylib" "$build/Windows/x86_64/CampusRules.dll"
