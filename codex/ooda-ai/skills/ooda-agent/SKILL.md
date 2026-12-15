---
name: ooda-agent
description: Ask the person's OODA AI agents a question or hand one a task. OODA AI agents are AI assistants that run in OODA AI with the organization's tools, knowledge and channels. Use when the person mentions an OODA AI agent by name, asks to delegate to one, or asks what their agents can do.
---

# OODA AI agents

Agents run in OODA AI with the tools, knowledge and channels the organization
gave them. From here you send one a question or task and get its answer
back. The agent does the work in OODA AI.

These steps use the tools of the OODA AI server this plugin adds. If they are missing or say sign-in is needed, ask the person to sign in with their OODA AI account: Authenticate on the OODA AI plugin, or `codex mcp login ooda` in a terminal. They can create an account in the same step.

## Ask or delegate

1. Call `call_platform_operation` with operation `agents_get` to list the
   agents and find the one the person means. Ask if more than one fits.
2. Call `ask_agent` with that agent and a self-contained message. The agent
   sees only what you send, so include what it needs and nothing the person
   didn't mean to share.
3. Give the person the agent's answer as the agent's.

## Setting up or changing an agent

Agents are created, changed, started and stopped in OODA AI's Agent editor,
not from here, because an agent can act on its own and some are billed
while they run. Help the person decide what the agent should do and draft
its instructions, then give them the link to their OODA AI project from
`get_account` to set it up there.

Workflows the agents use are listed by `list_platform_operations` under
"workflows".

If OODA AI answers `upgrade_required`, tell the person what it says and give
them its link.
