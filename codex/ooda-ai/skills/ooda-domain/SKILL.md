---
name: ooda-domain
description: Put an OODA AI app on the person's own domain (www.example.com or a subdomain) and tell them the DNS records to add. Use when the person asks to connect, add or check a custom domain for an app hosted on OODA AI.
---

# Custom domain for an OODA AI app

These steps use the tools of the OODA AI server this plugin adds. If they are missing or say sign-in is needed, ask the person to sign in with their OODA AI account: Authenticate on the OODA AI plugin, or `codex mcp login ooda` in a terminal. They can create an account in the same step.

1. Find the app. Use `app_id` from `.ooda/app.json` in the project, or call
   `call_platform_operation` with operation `apps_get` and ask the person
   which app. The app must be published first: use the deploy skill if it
   isn't.
2. Call `call_platform_operation` with operation
   `apps_app_id_custom_domain_put`,
   `"input": {"path": {"app_id": "<id>"}, "body": {"domain": "<domain>"}}`.
3. The result says what DNS records to add at the person's domain provider:
   - `cname_target`: a `CNAME` record for the domain pointing at it.
   - `dns_type` `A` with `a_record_ip` (apps that run on a Server): an `A`
     record for the domain pointing at that address.
   - `ownership_txt_name` and `ownership_txt_value`: a `TXT` record that
     proves the domain is theirs, when the result includes one.
   Show them as a short table (type, name, value). Explain that a root
   domain (example.com) can't always have a CNAME: suggest `www.` or their
   provider's CNAME flattening / ALIAS record.
4. To check progress, call `apps_app_id_custom_domain_get` with the same
   `app_id`. `status` and `ssl_status` say whether DNS was found and the
   certificate is ready. DNS can take from minutes to a few hours. Don't
   loop on it. Tell the person to ask you to check again later.

Removing a domain (`apps_app_id_custom_domain_delete`) takes the site off
that domain. Ask the person first, then call with `"confirm": true`.

If OODA AI answers `upgrade_required`, tell the person what it says and give
them its link.
