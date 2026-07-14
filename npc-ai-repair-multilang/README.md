# NPC/AI Repair Multi-Language Bundle

This bundle contains portable source files for repairing authorized NPC/AI JSON-like exports. The JavaScript implementation is the complete reference version. The C, C++, C#, Java, Swift, and assembly versions are standalone scanner/packet generators that demonstrate the same safety boundary and repair signals in each language.

## Boundary

Use these files only on data you own or have permission to repair. They do not crawl the public internet or patch third-party systems. They cannot reconstruct deleted proprietary model weights, lost source logic, or game-specific behavior without a backup or known-good source.

## Quick Run

```bash
node javascript/npc-ai-repair.js shared/sample-damaged-npcs.json
```

## Build Examples

Unix/Linux/macOS:

```bash
sh unix/run-js.sh shared/sample-damaged-npcs.json
sh linux/build-linux.sh
sh macos/build-macos.sh
```

Windows PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File windows\build-windows.ps1
windows\npc-ai-repair.bat shared\sample-damaged-npcs.json
```

Manual compilers:

```bash
gcc c/npc_ai_repair.c -o npc-ai-repair-c
g++ -std=c++17 cpp/npc_ai_repair.cpp -o npc-ai-repair-cpp
javac java/NpcAiRepair.java
dotnet new console -n NpcAiRepairCs
```

Assembly examples are intentionally tiny platform demos:

- `assembly/npc_ai_repair_linux_x64.asm`: Linux x86_64 NASM demo.
- `msdos/NPCREPAIR.ASM`: 16-bit MS-DOS/TASM-style demo.

## Files

- `javascript/npc-ai-repair.js`: complete Node.js reference repair packet builder.
- `java/NpcAiRepair.java`: Java scanner/packet generator.
- `csharp/NpcAiRepair.cs`: C# scanner/packet generator.
- `cpp/npc_ai_repair.cpp`: C++ scanner/packet generator.
- `c/npc_ai_repair.c`: C scanner/packet generator.
- `ios/NpcAIRepair.swift`: Swift/iOS-safe core scanner.
- `unix`, `linux`, `macos`, `windows`, `msdos`: platform launchers/build examples.
