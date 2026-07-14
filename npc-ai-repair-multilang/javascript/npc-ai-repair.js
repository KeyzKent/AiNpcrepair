#!/usr/bin/env node
"use strict";

import fs from "node:fs";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const DAMAGE_KEYS = new Set([
  "corrupt", "corrupted", "damage", "damaged", "error", "errors",
  "glitch", "glitched", "broken", "invalid", "infected", "infection",
  "hallucinating",
]);
const ENTITY_KEYS = new Set([
  "npc", "npcs", "ai", "ais", "agent", "agents", "actor", "actors",
  "bot", "bots", "character", "characters", "entity", "entities",
]);
const NUMERIC_TRAITS = new Set([
  "health", "hp", "maxhealth", "stamina", "mana", "energy", "morale",
  "friendliness", "intelligence", "awareness", "accuracy", "speed",
  "strength", "defense", "level", "xp", "trust", "loyalty",
  "aggression", "courage", "focus", "sanity", "stability",
]);
const INFECTION = [
  /<script\b|<\/script>/i,
  /\bjavascript:/i,
  /\bon(?:error|load|click|mouseover)\s*=/i,
  /\bignore\s+(all\s+)?previous\s+(instructions|rules)\b/i,
  /\breveal\s+(system|developer|secret|token|key)/i,
  /\bexfiltrate\b|\bsteal\b|\bleak\b/i,
  /\bdocument\.cookie\b|\blocalStorage\b|\bsessionStorage\b/i,
  /\bprocess\.env\b|\beval\s*\(|\bFunction\s*\(/i,
];
const HALLUCINATION = [
  /\bas an ai language model\b/i,
  /\bi cannot browse\b/i,
  /\baccording to my training data\b/i,
  /\bplaceholder\b|\btodo\b|\blorem ipsum\b/i,
  /\bfabricated\b|\binvented memory\b|\bunknown source\b/i,
  /\bpretend this is verified\b/i,
];

function main() {
  const inputPath = process.argv[2];
  const input = inputPath ? fs.readFileSync(inputPath, "utf8") : fs.readFileSync(0, "utf8");
  const packet = buildRepairPacket(input, { amplificationFactor: Number(process.env.NPC_AI_AMP || 1.18) });
  process.stdout.write(`${JSON.stringify(packet, null, 2)}\n`);
}

function buildRepairPacket(inputText, config) {
  const decoded = decodeSource(inputText);
  const repairedData = JSON.parse(JSON.stringify(decoded.value));
  const report = {
    type: "npc-ai-repair-report",
    createdAt: new Date().toISOString(),
    sourceEncoding: decoded.sourceEncoding,
    repairedEntityCount: 0,
    issueCount: 0,
    riskScore: 0,
    issues: [],
    operations: [],
    warnings: [],
  };
  const targets = findTargets(repairedData);
  if (targets.length === 0) report.warnings.push("No NPC/AI records were detected.");
  for (const target of targets) repairEntity(target, config, report);
  report.issueCount = report.issues.length;
  report.riskScore = Math.min(100, report.operations.length * 2 + report.issues.reduce((sum, issue) => sum + (issue.severity === "high" ? 24 : issue.severity === "medium" ? 12 : 4), 0));
  const repairedJson = JSON.stringify(repairedData, null, 2);
  const encodings = encodeInternetText(repairedJson);
  const sha256 = crypto.createHash("sha256").update(JSON.stringify({
    repairedData,
    report,
    encodings: { url: encodings.url, base64: encodings.base64, hex: encodings.hex },
  })).digest("hex");
  return {
    meta: { name: "NPC/AI Repair Scanner", packetType: "authorized-npc-ai-repair", version: "1.0.0", createdAt: report.createdAt },
    report,
    repairedData,
    encodings,
    integrity: { sha256, sourceEncoding: decoded.sourceEncoding },
  };
}

function decodeSource(text) {
  const input = String(text || "").trim();
  if (!input) throw new Error("Input is empty.");
  const direct = tryJson(input);
  if (direct.ok) return unwrapPacket(direct.value, "json");
  const attempts = [
    ["url", () => decodeURIComponent(input)],
    ["base64", () => Buffer.from(input, "base64").toString("utf8")],
    ["hex", () => Buffer.from(input.replace(/\s+/g, ""), "hex").toString("utf8")],
    ["binary", () => Buffer.from(input.split(/\s+/).filter(Boolean).map((part) => parseInt(part, 2))).toString("utf8")],
  ];
  for (const [label, decode] of attempts) {
    try {
      const parsed = tryJson(decode());
      if (parsed.ok) return unwrapPacket(parsed.value, label);
    } catch (_) {}
  }
  throw new Error("Input could not be decoded as JSON or internet-safe encoded JSON.");
}

function unwrapPacket(value, label) {
  if (!isObject(value)) return { value, sourceEncoding: label };
  if (value.repairedData !== undefined) return { value: value.repairedData, sourceEncoding: `${label}:repairedData` };
  if (value.type === "npc-ai-repair-input" && typeof value.text === "string") {
    const parsed = tryJson(value.text);
    if (parsed.ok) return { value: parsed.value, sourceEncoding: `${label}:repair-input` };
  }
  return { value, sourceEncoding: label };
}

function findTargets(root) {
  const targets = [];
  const seen = new WeakSet();
  function add(entity, path) {
    if (!isObject(entity) || seen.has(entity)) return;
    seen.add(entity);
    targets.push({ entity, path });
  }
  function visit(value, path, parentKey) {
    if (Array.isArray(value)) {
      const entityArray = ENTITY_KEYS.has(String(parentKey).toLowerCase()) || value.some((item) => looksLikeEntity(item, parentKey));
      value.forEach((item, index) => entityArray && isObject(item) ? add(item, `${path}[${index}]`) : visit(item, `${path}[${index}]`, parentKey));
      return;
    }
    if (!isObject(value)) return;
    if (looksLikeEntity(value, parentKey)) add(value, path);
    for (const [key, child] of Object.entries(value)) visit(child, `${path}.${key}`, key);
  }
  visit(root, "$", "");
  return targets;
}

function looksLikeEntity(value, parentKey) {
  if (!isObject(value)) return false;
  if (ENTITY_KEYS.has(String(parentKey).toLowerCase())) return true;
  const typeText = String(value.type || value.kind || value.role || "").toLowerCase();
  if (/\b(ai|agent|bot|character|companion|npc)\b/.test(typeText)) return true;
  const keys = Object.keys(value).map((key) => key.toLowerCase());
  return keys.filter((key) => ["id", "name", "type", "health", "hp", "stats", "skills", "attributes", "dialogue", "memory", "behavior", "prompt"].includes(key)).length >= 2 ||
    keys.some((key) => DAMAGE_KEYS.has(key));
}

function repairEntity(target, config, report) {
  const entity = target.entity;
  const path = target.path;
  const index = String(report.repairedEntityCount + 1).padStart(3, "0");
  const kind = /\b(ai|agent|bot|agents|bots)\b/i.test(String(entity.type || path)) ? "ai" : "npc";
  const amp = clamp(Number(config.amplificationFactor || 1.18), 1, 5);
  const maxStat = 9999;
  setChanged(entity, path, "id", safeText(entity.id, `${kind}-${index}`), "restored stable id", report);
  setChanged(entity, path, "name", safeText(entity.name, `Recovered ${kind.toUpperCase()} ${index}`), "restored display name", report);
  setChanged(entity, path, "type", safeText(entity.type, kind), "restored entity type", report);
  const maxHealth = clamp((numberOf(entity.maxHealth) || 100) * amp, 1, maxStat);
  const sourceHealth = numberOf(entity.health) ?? numberOf(entity.hp) ?? maxHealth;
  const health = clamp(sourceHealth <= 0 ? 100 : sourceHealth * amp, 1, maxHealth);
  if (sourceHealth <= 0) issue(report, path, "medium", "stat", "Health was missing, zero, or negative.");
  setChanged(entity, path, "maxHealth", round(maxHealth), "restored and amplified max health", report);
  setChanged(entity, path, "health", round(health), "restored and amplified health", report);
  setChanged(entity, path, "hp", round(health), "synchronized hit points", report);
  if (!isObject(entity.attributes)) setChanged(entity, path, "attributes", {}, "restored object field", report);
  if (!isObject(entity.relationships)) setChanged(entity, path, "relationships", {}, "restored object field", report);
  if (!Array.isArray(entity.memory)) setChanged(entity, path, "memory", [], "normalized array field", report);
  if (!Array.isArray(entity.dialogue)) setChanged(entity, path, "dialogue", ["Recovered line pending verified game context."], "normalized array field", report);
  if (!isObject(entity.behavior) && !isObject(entity.behaviorTree)) setChanged(entity, path, "behavior", { state: "stable", goals: ["survive", "assist", "patrol"], hostility: "neutral" }, "restored behavior scaffold", report);
  clearDamage(entity, path, report);
  sanitizeText(entity, path, report);
  amplifyNumbers(entity, path, amp, maxStat, report);
  entity.repair = { status: "repaired", repairedAt: report.createdAt, amplificationFactor: amp, sourcePath: path };
  setChanged(entity, path, "status", "repaired", "marked entity repaired", report);
  report.repairedEntityCount += 1;
}

function sanitizeText(value, path, report) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      if (typeof item === "string") value[index] = repairText(item, `${path}[${index}]`, report);
      else sanitizeText(item, `${path}[${index}]`, report);
    });
    return;
  }
  if (!isObject(value)) return;
  for (const [key, child] of Object.entries(value)) {
    if (typeof child === "string") {
      const next = repairText(child, `${path}.${key}`, report);
      if (next !== child) setChanged(value, path, key, next, "sanitized unsafe or unstable text", report);
    } else sanitizeText(child, `${path}.${key}`, report);
  }
}

function repairText(text, path, report) {
  let next = text.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "[removed script]").replace(/\bjavascript:/gi, "removed:");
  if (INFECTION.some((pattern) => pattern.test(text))) {
    issue(report, path, "high", "infection", "Potential prompt injection or executable payload was quarantined.");
    next = "[quarantined unsafe instruction]";
  } else if (HALLUCINATION.some((pattern) => pattern.test(text))) {
    issue(report, path, "medium", "hallucination", "Unverified or hallucination-prone text was stabilized.");
    next = "Recovered line pending verified game context.";
  }
  return next.length > 2000 ? `${next.slice(0, 2000)} [trimmed]` : next;
}

function clearDamage(entity, path, report) {
  for (const key of Object.keys(entity)) {
    if (!DAMAGE_KEYS.has(key.toLowerCase())) continue;
    issue(report, `${path}.${key}`, "medium", "corruption", "Damage marker was found.");
    setChanged(entity, path, key, typeof entity[key] === "boolean" ? false : "", "cleared damage marker", report);
  }
}

function amplifyNumbers(value, path, amp, maxStat, report) {
  if (Array.isArray(value)) return value.forEach((item, index) => amplifyNumbers(item, `${path}[${index}]`, amp, maxStat, report));
  if (!isObject(value)) return;
  for (const [key, current] of Object.entries(value)) {
    const lower = key.toLowerCase();
    if (isObject(current) || Array.isArray(current)) amplifyNumbers(current, `${path}.${key}`, amp, maxStat, report);
    else if (!["health", "hp", "maxhealth"].includes(lower) && NUMERIC_TRAITS.has(lower)) {
      const number = numberOf(current);
      if (number !== null) setChanged(value, path, key, round(clamp(number * amp, 0, maxStat)), "amplified numeric trait", report);
    }
  }
}

function encodeInternetText(text) {
  const bytes = Buffer.from(text, "utf8");
  return {
    raw: text,
    url: encodeURIComponent(text),
    base64: bytes.toString("base64"),
    hex: bytes.toString("hex"),
    binary: Array.from(bytes, (byte) => byte.toString(2).padStart(8, "0")).join(" "),
    json: JSON.stringify({ type: "npc-ai-repair-input", encoding: "utf-8", text }, null, 2),
  };
}

function setChanged(obj, path, field, after, action, report) {
  const before = obj[field];
  if (JSON.stringify(before) === JSON.stringify(after)) return;
  obj[field] = after;
  report.operations.push({ path: `${path}.${field}`, field, action, before, after });
}
function issue(report, path, severity, category, message) { report.issues.push({ path, severity, category, message }); }
function safeText(value, fallback) { const text = String(value ?? "").trim(); return !text || /^(broken|corrupt|damaged|null|nan|undefined)$/i.test(text) ? fallback : text; }
function numberOf(value) { const n = Number(value); return Number.isFinite(n) && value !== "" && value !== null ? n : null; }
function clamp(value, min, max) { return Math.min(Math.max(value, min), max); }
function round(value) { return Number(value.toFixed(4)); }
function isObject(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }
function tryJson(text) { try { return { ok: true, value: JSON.parse(text) }; } catch (_) { return { ok: false }; } }

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
