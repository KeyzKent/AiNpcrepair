; Linux x86_64 NASM demonstration.
; Build:
;   nasm -felf64 npc_ai_repair_linux_x64.asm -o npc_ai_repair_linux_x64.o
;   ld npc_ai_repair_linux_x64.o -o npc_ai_repair_asm
; Run:
;   ./npc_ai_repair_asm
;
; This low-level demo prints a static repair packet shell. Use the JavaScript
; reference implementation for full JSON repair.

global _start

section .data
packet db '{',10
       db '  "meta": {"name": "NPC/AI Repair Scanner", "language": "x86_64 assembly"},',10
       db '  "report": {"issues": 0, "riskScore": 0},',10
       db '  "repairAdvice": "Assembly demo shell. Pipe data into the JavaScript reference for full repair."',10
       db '}',10
packet_len equ $ - packet

section .text
_start:
  mov rax, 1
  mov rdi, 1
  mov rsi, packet
  mov rdx, packet_len
  syscall

  mov rax, 60
  xor rdi, rdi
  syscall
