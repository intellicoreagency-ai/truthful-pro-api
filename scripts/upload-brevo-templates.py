#!/usr/bin/env python3
"""Uploads emails/app/templates.json to Brevo: updates the templates listed in emails/brevo-app-journey-ids.json, creates the rest and records their ids.
Dry run by default; pass --apply to write. Key: BREVO_API_KEY (omit it when a proxy adds the key)."""
import json, os, sys, urllib.request
ROOT = os.path.join(os.path.dirname(__file__), '..', 'emails')
IDS = os.path.join(ROOT, 'brevo-app-journey-ids.json')
API, KEY, APPLY = 'https://api.brevo.com/v3/smtp/templates', os.environ.get('BREVO_API_KEY'), '--apply' in sys.argv
SENDER = {'name': 'Truthful Clearance Services', 'email': 'support@truthfulclearance.com'}

def call(method, url, body=None):
    h = {'accept': 'application/json', 'content-type': 'application/json'}
    if KEY: h['api-key'] = KEY
    r = urllib.request.Request(url, json.dumps(body).encode() if body is not None else None, h, method=method)
    with urllib.request.urlopen(r, timeout=60) as x:
        raw = x.read(); return json.loads(raw) if raw else {}

tpl = json.load(open(os.path.join(ROOT, 'app', 'templates.json')))
ids = json.load(open(IDS))
for t in tpl:
    tid = ids.get(t['kind'], {}).get(t['lang'])
    if tid:
        print('update', tid, t['name'])
        if APPLY: call('PUT', f'{API}/{tid}', {'templateName': t['name'], 'subject': t['subject'], 'htmlContent': t['html'], 'isActive': True})
    else:
        print('create', t['name'])
        if APPLY:
            new = call('POST', API, {'templateName': t['name'], 'subject': t['subject'], 'htmlContent': t['html'], 'sender': SENDER, 'isActive': True})
            ids.setdefault(t['kind'], {})[t['lang']] = new['id']
if APPLY:
    json.dump(ids, open(IDS, 'w'), indent=1, ensure_ascii=False)
    print('EMAIL_TEMPLATES =', json.dumps(ids, separators=(',', ':')))
