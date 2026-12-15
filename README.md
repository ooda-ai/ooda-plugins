# OODA AI plugins for Claude and Codex

Deploy projects to OODA AI Apps with domains, make images, video and audio, ask company knowledge and connected sources, and use other AI models, Experts and agents through OODA AI, with your data kept in OODA AI.

Generated from `integrations/` in the OODA AI platform repository by
`node integrations/build.mjs`. Don't edit this copy.

## Claude Code

```
/plugin marketplace add ooda-ai/ooda-plugins
/plugin install ooda-ai@ooda-ai
```

Then run `/mcp`, choose `plugin:ooda-ai:ooda` and sign in with your
OODA AI account, or create one in the same step. Skills: `/ooda-ai:deploy`, `/ooda-ai:domain`, `/ooda-ai:media`, `/ooda-ai:knowledge`, `/ooda-ai:models`, `/ooda-ai:agent`; commands `/ooda-ai:image` and `/ooda-ai:video`.

## Codex

```
codex plugin marketplace add ooda-ai/ooda-plugins
codex plugin add ooda-ai@ooda-ai
codex mcp login ooda
```

## Without a plugin

Any MCP client can connect to `https://platform.ooda.ai/mcp`. It signs in with OAuth.
