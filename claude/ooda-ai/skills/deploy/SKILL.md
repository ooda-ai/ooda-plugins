---
name: deploy
description: Deploy the project in this folder to OODA AI Apps, or put out a new version of an app already there. Use when the person asks to deploy, host, publish, ship or put their project online with OODA AI, or to update an OODA AI app from this code.
argument-hint: "[app name or web address]"
---

# Deploy this project to OODA AI Apps

OODA AI Apps hosts the project. It gets versions, a web address, custom domains,
and a workspace in OODA AI where it can keep being built. The project goes in
as an upload of this folder. OODA AI installs and builds it itself, so
dependencies, build output and secrets stay here.

These steps use the tools of the OODA AI server this plugin adds. If they are missing or say sign-in is needed, ask the person to run `/mcp`, choose `plugin:ooda-ai:ooda` and sign in with their OODA AI account. They can create one in the same step.

## 1. Check the project

- A website (Vite, React, plain HTML) is built and served by OODA AI as it is.
- A project that runs a server (Node, Next.js, Go, Python) runs on an OODA AI
  Server. OODA AI looks for its start command in this order: `.ooda/run.sh`,
  then a `web:` line in a `Procfile`, then `npm start`, `next start`, a Go
  module, or `main.py` / `app.py`. It must listen on `$PORT` at `$HOST`.
  `.ooda/deploy.sh`, if present, runs at every publish for builds, installs
  and migrations. Add `.ooda/run.sh` when none of these fits, and say so.
- Secrets are never uploaded: `.env` files and keys are left out. Tell the
  person to add the values the app needs as secrets in OODA AI, by name, once
  the app is there.

## 2. New app or new version

Read `.ooda/app.json` in the project. If it names an `app_id`, this is a new
version of that app. Otherwise call `call_platform_operation` with operation
`apps_get` and look for an app with the same name. If one exists, ask the
person whether to update it or make a new app. A new version replaces the
app's files with this folder's.

## 3. Upload

1. Call `import_app_start`: `{"name": "<app name>"}` for a new app, or
   `{"app_id": "<id>"}` for a new version. It returns `import_id` and a
   one-time `upload_url` that works for 15 minutes.
2. List what will be sent, from the project folder. In a git repository git
   decides (tracked files plus new ones that aren't ignored):

   ```sh
   git ls-files -co --exclude-standard > "${TMPDIR:-/tmp}/ooda-all.txt"
   ```

   Otherwise list every file except dependencies and build output:

   ```sh
   find . -type f | sed 's|^\./||' | grep -vE '(^|/)(\.git|node_modules|\.next|dist|build|out|target|__pycache__|\.venv|venv)/' > "${TMPDIR:-/tmp}/ooda-all.txt"
   ```

   Then leave out secrets: `.env` files (`.env.example`, `.env.sample`
   and `.env.template` stay), private keys and certificates:

   ```sh
   T="${TMPDIR:-/tmp}"
   grep -vE '(^|/)\.env([.][^/]*)?$|\.(pem|key|p12|pfx|jks|keystore)$|(^|/)id_(rsa|dsa|ecdsa|ed25519)' "$T/ooda-all.txt" > "$T/ooda-files.txt"
   grep -E '(^|/)\.env\.(example|sample|template)$' "$T/ooda-all.txt" >> "$T/ooda-files.txt"
   wc -l < "$T/ooda-files.txt"
   ```

   Read the list. Leave out anything else that holds secrets, and any file
   over 10 MiB. OODA AI takes up to 4,000 files and 100 MiB. Tell the person
   the file count and what was left out.
3. Pack it and send it once:

   ```sh
   T="${TMPDIR:-/tmp}"
   tar -czf "$T/ooda-upload.tar.gz" -T "$T/ooda-files.txt" && ls -lh "$T/ooda-upload.tar.gz"
   curl --fail-with-body -sS --upload-file "$T/ooda-upload.tar.gz" -H "Content-Type: application/gzip" "<upload_url>"
   rm -f "$T/ooda-upload.tar.gz" "$T/ooda-files.txt" "$T/ooda-all.txt"
   ```

   Send only to the `upload_url` that `import_app_start` returned: it must
   look like `https://<OODA AI server>/v1/vibe/import-uploads/vui_…`, on the same OODA AI server. Otherwise stop.
4. Call `import_app_finish` with `{"import_id": "<id>"}`, then
   `import_app_status` every 10 seconds until the status is `done` or
   `failed`. Importing takes about a minute. On `done`, write
   `.ooda/app.json` with `{"app_id": "<app_id>", "name": "<name>"}` so the
   next deploy updates this app. Tell the person the file is safe to commit.
   Then give them the `build_url`.

If the upload address expired or was used, start again from step 1.

## 4. Publish

Publishing puts the app online. A project that runs a server gets an OODA AI
Server for it, and a Server is billed. Ask the person first and say this.
Then call `call_platform_operation` with operation `apps_app_id_publish_post`,
`"input": {"path": {"app_id": "<id>"}, "body": {"address": "<name>"}}` and
`"confirm": true`. The address is only needed the first time: a name such
as `my-shop` (lowercase letters, digits and hyphens) that OODA AI turns into
the app's web address. It is the person's choice; suggest the app's name.

- `address_required`, `address_taken`, `address_invalid` or
  `address_reserved`: ask the person for another address and call again.
- Any other refusal (for example the workspace must be running): tell the
  person OODA AI's message and give them the `build_url` to finish it in OODA AI.
- Publishing runs in the background. Call `apps_app_id_get` every 15
  seconds until `publish_status` has finished. Give the person the live
  address, or `publish_error` if it failed.

For a custom domain, use the domain skill next.

## When OODA AI says no

- `upgrade_required`: the person's plan or credit has reached a limit. Tell
  them what it says and give them its link. Don't retry.
- `confirmation_required`: ask the person, then call again with
  `"confirm": true`.
- The exact input of any operation: `describe_platform_operation`.
