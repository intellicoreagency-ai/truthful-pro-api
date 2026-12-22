// Writes emails/app/templates.json (8 kinds x 6 languages) from the built-in email layout. Run: npx tsx scripts/export-brevo-templates.ts
import { writeFileSync, mkdirSync } from 'node:fs'
import { brevoTemplates } from '../src/mail'
mkdirSync('../emails/app', { recursive: true })
const t = brevoTemplates()
writeFileSync('../emails/app/templates.json', JSON.stringify(t, null, 1))
console.log(`${t.length} templates`)
