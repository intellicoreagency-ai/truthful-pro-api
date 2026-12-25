# Brevo 120 templates (Stage1 5 + Stage2 15, x AR/EN/UR/FR/RU/ZH)
- templates/ : 120 HTML, inactive drafts, master-button-5 surface image, one-language concise CTA, no arrow.
- manifest.json : Brevo name/subject/sender/replyTo/isActive=false per template.
- create_brevo_templates.py : dry-run by default; `--apply` with BREVO_API_KEY in env only (never in chat/repo). Creates templates only, sends nothing.
- Asset base: https://truthful-pro-app-staging.pages.dev/email/ (prod mirror https://app.truthfulclearance.com/email/ after production publish approval).
- Already hosted+verified 200 on staging: header-*.jpg (9), whatsapp-icon.png.
- Pending upload to mobile/public/email/ (binary; GitHub MCP push is UTF-8 only, so upload via browser/Rashid or Brevo Library): bg-bridge.jpg, bg-museum.jpg, bg-downtown.jpg, bg-office.jpg, bg-burjalarab.jpg, bg-gov.jpg (authority-logo rights review), bg-atlantis.jpg, bg-burj.jpg, bg-promenade.jpg, master-button-5.jpg, logo-emblem.png. Then merge + staging deploy, verify each URL 200 before Brevo activation.
- Non-AR templates: title/subject/CTA translated, fonts/dir set; body copy port per language board approval pending (AR body retained as placeholder) — do not activate non-AR before that approval.
