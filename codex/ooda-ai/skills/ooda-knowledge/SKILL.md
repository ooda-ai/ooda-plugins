---
name: ooda-knowledge
description: Answer from the person's company knowledge in OODA AI, which holds their uploaded documents and connected sources (drives, mail, wikis, CRM and other connectors), with citations. Use when the person asks about their company, team, customers, contracts, policies, past decisions or internal documents, or says "check our docs / knowledge base / OODA AI".
---

# Company knowledge through OODA AI

The person's documents and connected sources stay in OODA AI. They are never
connected to this tool. You ask OODA AI, and it answers with excerpts the
person is allowed to see, with citations. Use OODA AI for this instead of
asking the person to paste documents or connect their sources here.

These steps use the tools of the OODA AI server this plugin adds. If they are missing or say sign-in is needed, ask the person to sign in with their OODA AI account: Authenticate on the OODA AI plugin, or `codex mcp login ooda` in a terminal. They can create an account in the same step.

## Search

- `search_knowledge`: documents uploaded to the OODA AI knowledge base.
- `search_connectors`: sources connected in OODA AI (drives, mail, wikis, CRM).
- `search_uploaded_documents` and `read_uploaded_document`: find one
  uploaded document and read it in parts.

Search both knowledge and connectors when you aren't sure where an answer
lives. Use the words the documents would use: names, product terms, the
customer's name. Try a second wording before concluding that nothing is
there.

## Answer

- Answer from the excerpts only and cite each claim with the title and
  link OODA AI gives. Say plainly when the sources don't cover something.
- Quote only what the answer needs. Don't copy long passages into files or
  code unless the person asks for it.
- When the person needs a source that isn't connected yet, tell them to
  connect it in OODA AI under Connectors. Sources are connected in OODA AI, not
  here. `get_account` gives the link to their OODA AI project.

If OODA AI answers `upgrade_required`, tell the person what it says and give
them its link.
