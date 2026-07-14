#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cc "$ROOT/c/npc_ai_repair.c" -o "$ROOT/linux/npc-ai-repair-c"
c++ -std=c++17 "$ROOT/cpp/npc_ai_repair.cpp" -o "$ROOT/linux/npc-ai-repair-cpp"
if command -v javac >/dev/null 2>&1 && javac -version >/dev/null 2>&1; then
  javac "$ROOT/java/NpcAiRepair.java"
  printf 'Built Linux/Unix C, C++, and Java outputs.\n'
else
  printf 'Built Linux/Unix C and C++ outputs. Install a JDK to build Java.\n'
fi
printf 'Run: %s/linux/npc-ai-repair-c %s/shared/sample-damaged-npcs.json\n' "$ROOT" "$ROOT"
