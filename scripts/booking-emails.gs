/** Google Apps Script (owner's Gmail): relays confirmed Brevo bookings to the API so emails 24/25/29/28
 *  send themselves. Setup once from a computer: script.google.com > paste > Project Settings >
 *  Script Properties: BOOKING_HOOK_SECRET = same value as the Worker secret > run install(). */
const API = 'https://truthful-pro-api-v2.mrkmallah.workers.dev/webhooks/booking'
const DONE = 'tp-booking-sent'

function install() {
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t))
  ScriptApp.newTrigger('relay').timeBased().everyMinutes(10).create()
}

function parseBooking(body) {
  const d = /^Date: (\w+) (\d{1,2}), (\d{4}) (\d{1,2}):(\d\d) (AM|PM) \[Asia\/Dubai time\]/m.exec(body)
  // First address after "Participant(s):" (the free-text comment comes later in the email).
  const p = /Participant\(s\):\s*\n[^\n]*? - ([^\s<>]+@[^\s<>]+)/.exec(body)
  const month = d && ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].indexOf(d[1]) + 1
  if (!d || !p || !month) return null
  const two = (n) => String(n).padStart(2, '0')
  const hour = (Number(d[4]) % 12) + (d[6] === 'PM' ? 12 : 0)
  return {
    type: /^Appointment type: In-person/m.test(body) ? 'office' : 'video',
    email: p[1],
    startsAt: `${d[3]}-${two(month)}-${two(d[2])}T${two(hour)}:${d[5]}`,
  }
}

function relay() {
  const secret = PropertiesService.getScriptProperties().getProperty('BOOKING_HOOK_SECRET')
  const label = GmailApp.getUserLabelByName(DONE) || GmailApp.createLabel(DONE)
  GmailApp.search(`from:noreply@t.brevo.com subject:"is confirmed" newer_than:7d -label:${DONE}`, 0, 50).forEach((thread) => {
    let ok = true
    thread.getMessages().forEach((m) => {
      const booking = parseBooking(m.getPlainBody().replace(/\r/g, ''))
      if (!booking || new Date(`${booking.startsAt}:00+04:00`) <= new Date()) return
      const res = UrlFetchApp.fetch(API, {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { authorization: `Bearer ${secret}` }, payload: JSON.stringify({ ...booking, id: m.getId() }),
      })
      if (res.getResponseCode() !== 200) ok = false // retried on the next run
    })
    if (ok) thread.addLabel(label)
  })
}
