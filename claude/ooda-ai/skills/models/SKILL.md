---
name: models
description: Get a second opinion or a hand from another AI model through OODA AI, including EU-hosted and private models and the organization's own Experts, or compare models on a task. Use when the person asks what another model thinks, asks to compare models, wants a model that keeps data in the EU or private, or names an OODA AI Expert.
argument-hint: "<model or expert> <question>"
---

# Other models and Experts through OODA AI

OODA AI runs many AI models and the organization's own Experts (models set up
with the organization's instructions and knowledge). Each is billed to the
person's OODA AI project.

These steps use the tools of the OODA AI server this plugin adds. If they are missing or say sign-in is needed, ask the person to run `/mcp`, choose `plugin:ooda-ai:ooda` and sign in with their OODA AI account. They can create one in the same step.

1. Call `list_models` to find the model. Filter with `search` (a name, or a
   word such as "invoice") and `kind` (`text`, `image`, `video`, `audio`,
   `expert`, `agent`, `workflow`). Each entry says what the model is good
   at, whether it is EU-hosted or private, and what it costs.
2. When the person asked for privacy or the EU, pick a model marked
   EU-hosted or private and say which you picked.
3. Call `ask_model` with the model's ID and a self-contained prompt. The
   other model sees only what you send, so include the code, text or
   question it needs, and nothing the person didn't mean to share. Attach
   files in `files` when the task is about a document or image.
4. Give the answer as the other model's, with its name, and say where you
   agree or disagree. When comparing, ask each model the same prompt and
   show the differences briefly.

`get_account` shows the credit left. If OODA AI answers `upgrade_required`,
tell the person what it says and give them its link.
