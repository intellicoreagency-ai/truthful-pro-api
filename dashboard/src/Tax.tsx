import { useEffect, useState } from 'react'
import { ApiError, api } from './api'
import { useI18n } from './i18n'
import { Card, Field, useAsync } from './ui'

/** VAT setting: the owner edits it; finance staff can read it. */
export function Tax({ canEdit }: { canEdit: boolean }) {
  const { t } = useI18n()
  const { data, reload } = useAsync(() => api.taxSetting(), [])
  const [trn, setTrn] = useState(''), [rate, setRate] = useState('5'), [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null), [busy, setBusy] = useState(false)
  useEffect(() => { if (data) { setTrn(data.trn ?? ''); setRate(String(data.rateBp / 100)) } }, [data])
  const save = async () => {
    setBusy(true); setMsg(null)
    try { await api.setTax(trn.trim() || null, Number(rate)); setMsg({ ok: true, text: t('saved') }); reload() }
    catch (e) { setMsg({ ok: false, text: e instanceof ApiError && e.code === 'invalid_trn' ? t('e_trn') : e instanceof ApiError && e.code === 'invalid_rate' ? t('e_rate') : t('failed') }) }
    finally { setBusy(false) }
  }
  if (!data) return <p className="muted">{t('loading')}</p>
  return (
    <>
      <h1>{t('taxTitle')}</h1>
      <Card>
        <p><b>{data.trn ? `${t('taxReg')} · TRN ${data.trn} · ${data.rateBp / 100}%` : t('taxNotReg')}</b></p>
        <p className="muted small">{t('taxOwnerOnly')} {t('taxApplies')}</p>
        {msg && <div className={`msg ${msg.ok ? 'ok' : ''}`} role="status">{msg.text}</div>}
        {canEdit && (
          <div className="grid" style={{ maxWidth: 420, gap: 12 }}>
            <Field label={t('trnLbl')}><input dir="ltr" inputMode="numeric" maxLength={15} placeholder="100XXXXXXXXXXXX" value={trn} onChange={(e) => setTrn(e.target.value.replace(/\D/g, ''))} /></Field>
            <p className="muted small" style={{ margin: 0 }}>{t('trnHint')}</p>
            <Field label={t('vatRate')}><input dir="ltr" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} /></Field>
            <button className="btn primary" disabled={busy} onClick={() => void save()}>{t('save')}</button>
          </div>
        )}
      </Card>
    </>
  )
}
