@ECHO OFF
SETLOCAL
SET ROOT=%~dp0..
IF "%~1"=="" (
  SET INPUT=%ROOT%\shared\sample-damaged-npcs.json
) ELSE (
  SET INPUT=%~1
)
node "%ROOT%\javascript\npc-ai-repair.js" "%INPUT%"
