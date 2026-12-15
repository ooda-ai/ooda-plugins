# OODA AI

Deploy projects to OODA AI Apps with domains, make images, video and audio, ask company knowledge and connected sources, and use other AI models, Experts and agents through OODA AI, with your data kept in OODA AI.

## Sign in

Choose Authenticate on the OODA AI plugin, or run `codex mcp login ooda`. You can create an OODA AI account in the same step. Free accounts can connect
and use their starting credit. The connection only reaches the OODA AI project
you choose when signing in, and you can disconnect it in OODA AI under
Settings › Connected apps.

## What it does

- `$ooda-deploy`: upload the project in this folder to OODA AI Apps, publish it on
  a web address and put out new versions.
- `$ooda-domain`: put an OODA AI app on your own domain and show the DNS records.
- `$ooda-media`: make images, video, speech, music and avatar videos and save
  them into the project.
- `$ooda-knowledge`: answer from your OODA AI knowledge base and connected sources,
  with citations. The sources stay connected to OODA AI, not to this tool.
- `$ooda-models`: a second opinion from other models, EU-hosted and private ones
  included, and from your organization's Experts.
- `$ooda-agent`: ask your OODA AI agents or hand them a task.

## What leaves your computer

Only what a task needs. To deploy, the plugin lists the files
first, then sends the project once to a one-time OODA AI upload address. It
always leaves out `.env` files, keys, credentials, `.git`,
dependencies and build output, and honours `.gitignore`.

Website: https://ooda.ai · Privacy: https://ooda.ai/privacy ·
Terms: https://ooda.ai/terms · Support: https://ooda.ai/contact
