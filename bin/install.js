#!/usr/bin/env node
import { mkdirSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const src = join(__dirname, "..", "SKILL.md");
const dest = join(homedir(), ".claude", "skills", "compliance-audit");

mkdirSync(dest, { recursive: true });
copyFileSync(src, join(dest, "SKILL.md"));

console.log(`compliance-audit skill installed → ${dest}/SKILL.md`);
console.log("Open Claude Code in your project and run: /compliance-audit");
