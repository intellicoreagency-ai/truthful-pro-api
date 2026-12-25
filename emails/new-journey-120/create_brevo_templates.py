#!/usr/bin/env python3
"""Create 120 inactive Brevo transactional templates. No sends.
Usage: BREVO_API_KEY=... python3 create_brevo_templates.py [--apply]
Default is dry-run. Key is read from environment only, never printed."""
import json, os, sys, urllib.request
here=os.path.dirname(os.path.abspath(__file__))
manifest=json.load(open(os.path.join(here,'manifest.json')))
apply='--apply' in sys.argv
key=os.environ.get('BREVO_API_KEY')
if apply and not key: sys.exit('BREVO_API_KEY env var required')
for m in manifest:
    html=open(os.path.join(here,'templates',m['file'])).read()
    payload={'templateName':m['name'],'subject':m['subject'],'htmlContent':html,
             'sender':m['sender'],'replyTo':m['replyTo'],'isActive':False,'tag':m['lang']}
    if not apply:
        print('DRY-RUN',m['name'],'|',m['subject']); continue
    req=urllib.request.Request('https://api.brevo.com/v3/smtp/templates',
        data=json.dumps(payload).encode(), method='POST',
        headers={'api-key':key,'Content-Type':'application/json','Accept':'application/json'})
    with urllib.request.urlopen(req) as r:
        print(m['name'],'->',json.load(r).get('id'))
