import { useEffect, useState } from 'react'
import { api, setExpiredHandler, signedIn, type Role } from './api'
import { Login } from './Login'
import { Overview } from './Overview'
import { RequestDetail } from './RequestDetail'
import { Requests } from './Requests'
import { Team } from './Team'
import { Fees } from './Fees'
import { Tax } from './Tax'
import { Reconciliation } from './Reconciliation'
import { Security } from './Security'
import { PaymentsQueue } from './Finance'
import { CustomerDetail, Customers } from './Customers'
import { useI18n } from './i18n'
import { Icon } from './kanban/Icon'
import { initials } from './kanban/model'

type Me = { id: string; name: string; role: Role }

function useHash() {
  const [h, setH] = useState(() => window.location.hash || '#/')
  useEffect(() => { const f = () => setH(window.location.hash || '#/'); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  return [h, (n: string) => { window.location.hash = n }] as const
}

export default function App() {
  const { t, toggle } = useI18n()
  const [me, setMe] = useState<Me | null>(null)
  const [checking, setChecking] = useState(signedIn())
  const [hash, go] = useHash()
  const [offer, setOffer] = useState(() => { try { return !localStorage.getItem('tp.pk') && !sessionStorage.getItem('tp.pk.later') } catch { return false } })

  const load = async () => { try { setMe((await api.me()).staff) } catch { setMe(null) } finally { setChecking(false) } }
  useEffect(() => { setExpiredHandler(() => setMe(null)); if (signedIn()) void load() }, [])

  if (checking) return <div className="login"><p className="muted">{t('loading')}</p></div>
  if (!me) return <Login onDone={() => { setChecking(true); void load() }} />

  const [path, query] = hash.slice(1).split('?')
  const params = new URLSearchParams(query ?? '')
  const parts = (path ?? '/').split('/').filter(Boolean)
  const section = parts[0] ?? ''
  const canTeam = me.role === 'owner' || me.role === 'manager'
  const canFin = canTeam || me.role === 'accountant'
  const cur = (s: string) => (section === s ? 'page' : undefined)

  const link = (s: string, href: string, icon: string, label: string) => (
    <a href={href} aria-current={cur(s)}><Icon name={icon} />{label}</a>
  )
  return (
    <div className="shell brandbg">
      <aside className="side">
        <div className="side-top">
          <a className="brand" href="#/"><img src="/logo.png" alt="" /><span>{t('brand')}<small>{t('team')}</small></span></a>
          <div className="side-acts">
            <button className="btn sm ghost" onClick={toggle}>{t('lang')}</button>
            <button className="iconbtn m-only" onClick={async () => { await api.logout(); setMe(null) }} aria-label={t('logout')} title={t('logout')}><Icon name="logout" /></button>
          </div>
        </div>
        <label className="search-top"><Icon name="search" />
          <input type="search" aria-label={t('searchAll')} placeholder={t('searchAll')} onKeyDown={(e) => { if (e.key === 'Enter') { const v = (e.target as HTMLInputElement).value.trim(); go('#/requests' + (v ? '?q=' + encodeURIComponent(v) : '')) } }} />
        </label>
        <nav className="nav" aria-label="main">
          {link('', '#/', 'grid', t('overview'))}
          {link('requests', '#/requests', 'inbox', t('requests'))}
          {canTeam && link('customers', '#/customers', 'users', t('customers'))}
          {canFin && link('payments', '#/payments', 'card', t('paymentsQueue'))}
          {canFin && link('reconciliation', '#/reconciliation', 'scale', t('recTitle'))}
          {canFin && link('fees', '#/fees', 'tag', t('feesTitle'))}
          {canFin && link('tax', '#/tax', 'scale', t('taxTitle'))}
          {canTeam && link('team', '#/team', 'team', t('members'))}
          {link('security', '#/security', 'shield', t('security'))}
        </nav>
        <div className="side-foot">
          <span className="avatar" aria-hidden="true">{initials(me.name)}</span>
          <span className="who"><b>{me.name}</b><small>{t(me.role)}</small></span>
          <button className="iconbtn" onClick={async () => { await api.logout(); setMe(null) }} aria-label={t('logout')} title={t('logout')}><Icon name="logout" /></button>
        </div>
      </aside>
      <div className="content">
      {offer && api.passkeysSupported() && section !== 'security' && (
        <div className="banner" role="note"><div className="banner-in">
          <Icon name="shield" />
          <span>{t('bioBanner')}</span>
          <button className="btn primary sm" onClick={() => go('#/security')}>{t('bioEnable')}</button>
          <button className="btn sm ghost" onClick={() => { try { sessionStorage.setItem('tp.pk.later', '1') } catch { /* */ } setOffer(false) }}>{t('bioLater')}</button>
        </div></div>
      )}
      <main className="main">
        {section === 'customers' && canTeam ? (parts[1] ? <CustomerDetail key={parts[1]} id={parts[1]} go={go} /> : <Customers go={go} />)
          : section === 'requests' && parts[1] ? <RequestDetail key={parts[1]} id={parts[1]} me={me} back={() => go('#/requests')} />
          : section === 'requests' ? <Requests params={params} go={go} role={me.role} />
          : section === 'reconciliation' && canFin ? <Reconciliation />
          : section === 'fees' && canFin ? <Fees canEdit={canTeam} />
          : section === 'tax' && canFin ? <Tax canEdit={me.role === 'owner'} />
          : section === 'team' && canTeam ? <Team meId={me.id} />
          : section === 'payments' && canFin ? <PaymentsQueue go={go} />
          : section === 'security' ? <Security />
          : <Overview go={go} name={me.name} />}
      </main>
      </div>
    </div>
  )
}
