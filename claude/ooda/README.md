# OODA

Deploy projects to OODA Apps with domains, make images, video and audio, ask company knowledge and connected sources, and use other AI models, Experts and agents through OODA, with your data kept in OODA.

## Sign in

Run `/mcp`, choose `plugin:ooda:ooda` and sign in with your OODA account. You can create an OODA account in the same step. Free accounts can connect
and use their starting credit. The connection only reaches the OODA project
you choose when signing in, and you can disconnect it in OODA under
Settings › Connected apps.

## What it does

- `/ooda:deploy`: upload the project in this folder to OODA Apps, publish it on
  a web address and put out new versions.
- `/ooda:domain`: put an OODA app on your own domain and show the DNS records.
- `/ooda:media`: make images, video, speech, music and avatar videos and save
  them into the project. Shortcuts: `/ooda:image` and `/ooda:video`.
- `/ooda:knowledge`: answer from your OODA knowledge base and connected sources,
  with citations. The sources stay connected to OODA, not to this tool.
- `/ooda:models`: a second opinion from other models, EU-hosted and private ones
  included, and from your organization's Experts.
- `/ooda:agent`: ask your OODA agents or hand them a task.

## What leaves your computer

Only what a task needs. To deploy, the plugin's packer lists the files
first, then sends the project once to a one-time OODA upload address. It
always leaves out `.env` files, keys, credentials, `.git`,
dependencies and build output, and honours `.gitignore`.

Website: https://ooda.ai · Privacy: https://ooda.ai/privacy ·
Terms: https://ooda.ai/terms · Support: https://ooda.ai/contact
