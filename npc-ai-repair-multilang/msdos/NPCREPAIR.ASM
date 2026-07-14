; 16-bit MS-DOS/TASM-style demonstration.
; Build in a DOS toolchain:
;   tasm NPCREPAIR.ASM
;   tlink /t NPCREPAIR.OBJ
;
; This prints a static repair-packet shell. Full JSON repair is provided by
; the JavaScript reference implementation.

.model tiny
.code
org 100h

start:
  mov ah, 09h
  mov dx, offset message
  int 21h
  mov ax, 4C00h
  int 21h

message db '{',13,10
        db '  "meta": {"name": "NPC/AI Repair Scanner", "language": "MS-DOS ASM"},',13,10
        db '  "report": {"issues": 0, "riskScore": 0},',13,10
        db '  "repairAdvice": "MS-DOS assembly demo shell. Use JavaScript for full JSON repair."',13,10
        db '}',13,10,'$'

end start
