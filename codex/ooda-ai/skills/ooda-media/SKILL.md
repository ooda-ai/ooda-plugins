---
name: ooda-media
description: Make images, videos, speech, music or talking-avatar videos with OODA AI and save them into the project (hero images, icons, illustrations, product shots, voice-overs, explainer clips). Use when the person asks to generate, create or design a picture, image, logo, illustration, video, voice, narration, music or avatar.
---

# Images, video and audio with OODA AI

OODA AI makes the media and keeps every file in the
person's OODA AI media library. You save a copy into the project where it is
needed.

These steps use the tools of the OODA AI server this plugin adds. If they are missing or say sign-in is needed, ask the person to sign in with their OODA AI account: Authenticate on the OODA AI plugin, or `codex mcp login ooda` in a terminal. They can create an account in the same step.

## Make it

| Ask for | Tool |
| --- | --- |
| An image (picture, illustration, icon, banner, product shot) | `generate_image` |
| A video clip | `generate_video` |
| Speech or narration from text | `generate_speech` |
| Music | `generate_music` |
| A talking-avatar video | `generate_avatar` |

1. Write a precise prompt from what the person asked and what the project
   needs: subject, style, colours, mood, and the size or aspect ratio the
   page uses (for example a 16:9 hero, a square icon). Look at the project
   (its colours, existing images) when the person leaves style open.
2. The tool starts a job and answers straight away. Call
   `get_capability_job` with its job id until it has finished. Images take
   seconds; videos and avatars take minutes, so check every 15 to 30 seconds
   and tell the person it is under way.
3. Call `get_media_asset` for each finished asset. It gives a short-lived
   download address.

## Save it into the project

Download the file to where the project keeps assets (`public/`,
`src/assets/`, `static/`, or what the project already uses), with a short
descriptive file name:

```bash
curl -fsSL -o public/images/hero.png "<download address>"
```

Then use it where the person asked (for example the hero section), with
alt text that describes the image. Tell the person where you saved it and
that the original stays in their OODA AI media library.

## When OODA AI says no

- `upgrade_required`: the person's plan or credit has reached a limit. Tell
  them what it says and give them its link. Don't retry.
- A refusal of the prompt's content: tell the person and offer a changed
  prompt. Don't retry with the same prompt.
