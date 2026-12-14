#!/bin/bash
# michael-skills session start hook
# Injects the engineering-skill-discovery meta-skill into a new session.
#
# Not wired by default: Claude Code, Antigravity, and Codex already route skills
# from their descriptions, so always-on injection would run a second router on
# top of the native one — see docs/getting-started.md. Wire this script into a
# Claude Code SessionStart hook only when you explicitly opt in.
#
# Every output path must emit the standard SessionStart envelope
#   {"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": "..."}}
# Claude Code rejects other shapes.

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SKILLS_DIR="$(dirname "$SCRIPT_DIR")/skills"
META_SKILL="$SKILLS_DIR/engineering-skill-discovery/SKILL.md"

if ! command -v jq >/dev/null 2>&1; then
  echo '{"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": "michael-skills: jq is required for the session-start hook but was not found on PATH. Install jq (e.g. `brew install jq` or `apt-get install jq`) to enable meta-skill injection. Skills remain available individually."}}'
  exit 0
fi

if [ -f "$META_SKILL" ]; then
  CONTENT=$(cat "$META_SKILL")
  # Use jq to properly escape and construct valid JSON
  jq -cn \
    --arg context "michael-skills loaded. Use the skill discovery flowchart to find the right skill for your task.

$CONTENT" \
    '{hookSpecificOutput: {hookEventName: "SessionStart", additionalContext: $context}}'
else
  echo '{"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": "michael-skills: engineering-skill-discovery meta-skill not found. Skills may still be available individually."}}'
fi
