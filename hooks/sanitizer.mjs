#!/usr/bin/env node
// PreToolUse hook entry point. Reads the hook event JSON from stdin and, when a rule
// matches, prints a "deny" decision so Claude Code refuses the tool call and shows
// Claude the reason. Prints nothing otherwise, leaving the normal permission flow intact.
//
// Fails closed: Claude Code lets a tool call proceed when a hook crashes or prints
// invalid JSON, so any internal error here is turned into an explicit deny.
import { evaluate } from './rules.mjs';

const respond = (reason) => {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: `[job-hunt sanitizer] ${reason}`,
    },
  }));
};

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  try {
    const event = JSON.parse(raw || '{}');
    const res = evaluate(event.tool_name ?? '', event.tool_input ?? {}, { cwd: event.cwd });
    if (res) respond(`Blocked (${res.rule}): ${res.reason}`);
  } catch (err) {
    respond(`Internal error, blocking to be safe: ${err?.message ?? err}. Report it at https://github.com/CodeNerd-Utkarsh/claude-job-hunt-skills/issues`);
  }
  process.exit(0);
});
