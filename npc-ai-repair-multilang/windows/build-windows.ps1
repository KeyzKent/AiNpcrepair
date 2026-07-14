$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Write-Host "NPC/AI Repair Scanner Windows build helper"

if (Get-Command cl.exe -ErrorAction SilentlyContinue) {
  cl.exe /EHsc "$Root\cpp\npc_ai_repair.cpp" /Fe:"$Root\windows\npc-ai-repair-cpp.exe"
} else {
  Write-Host "cl.exe not found. Open a Developer Command Prompt for Visual Studio to build C++."
}

if (Get-Command csc.exe -ErrorAction SilentlyContinue) {
  csc.exe /out:"$Root\windows\npc-ai-repair-csharp.exe" "$Root\csharp\NpcAiRepair.cs"
} else {
  Write-Host "csc.exe not found. Install .NET SDK or use Visual Studio to build C#."
}

if (Get-Command javac.exe -ErrorAction SilentlyContinue) {
  javac.exe "$Root\java\NpcAiRepair.java"
} else {
  Write-Host "javac.exe not found. Install a JDK to build Java."
}

Write-Host "JavaScript runner works with: windows\npc-ai-repair.bat shared\sample-damaged-npcs.json"
