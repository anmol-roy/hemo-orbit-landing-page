'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Activity, ArrowRight, Bell, CalendarDays, ChevronRight, ClipboardList, Droplet, HeartHandshake, HeartPulse, MapPin, Search, ShieldCheck, UserRound, UsersRound, X, type LucideIcon } from 'lucide-react'
import { cancelMemberRequest, createBloodRequest, deleteMemberNotification, markAllNotificationsRead, markNotificationRead, searchAvailableDonors, setDonorAvailability, submitSupportTicket, updateMemberProfile } from '@/app/dashboard/actions'

type Section = 'find-blood' | 'request-blood' | 'my-requests' | 'donate' | 'incoming-requests' | 'donation-history' | 'notifications' | 'profile' | 'settings' | 'support'
type RequestRow = { id: string; bloodGroup: string; units: number; urgency: string; hospitalName: string; city: string; state: string; requiredDate: string; status: string; createdAt: Date | string; patientName: string }
type Notice = { id: string; category: string; title: string; message: string; relatedRequestId: string | null; readAt: Date | string | null; createdAt: Date | string }
type Member = { name?: string; email?: string; phoneNumber?: string; dateOfBirth?: string | null; gender?: string | null; country?: string | null; state?: string | null; city?: string | null; locality?: string | null; pincode?: string | null; bloodGroup?: string | null; bloodGroupVerified?: boolean; participationType?: string | null; donorAvailable?: boolean | null; preferredDonationLocation?: string | null; donorPreferredContactMethod?: string | null; lastDonationDate?: string | null; donationRequestsConsent?: boolean }
type Donor = { name: string; bloodGroup: string | null; city: string | null; state: string | null; verified: boolean; lastDonationDate: string | null }

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ')
const readableDate = (value?: Date | string | null) => value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Not provided'

export function DashboardContent({ page, title, member = {}, requests = [], notifications = [], unreadCount = 0, donorCount = 0, totalRequests = 0 }: { page: 'overview' | Section; title?: string; member?: Member; requests?: RequestRow[]; notifications?: Notice[]; unreadCount?: number; donorCount?: number; totalRequests?: number }) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const [donors, setDonors] = useState<Donor[] | null>(null)
  const [donorPage, setDonorPage] = useState(1)
  const [requestFilter, setRequestFilter] = useState('All')
  const [noticeFilter, setNoticeFilter] = useState('All')
  const [selected, setSelected] = useState<RequestRow | null>(null)
  const [requestResult, setRequestResult] = useState<string | null>(null)
  const [searchError, setSearchError] = useState('')
  const name = member.name?.split(' ')[0] || 'Member'
  const dayPart = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'

  const card = 'rounded-2xl border border-border bg-card shadow-[0_2px_12px_rgba(32,28,28,0.035)]'
  const button = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-60'
  const outlineButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-muted'
  const heading = (eyebrow: string, label: string, desc?: string) => <div className="mb-6"><div className="mb-2 text-xs font-bold uppercase tracking-[.12em] text-primary">{eyebrow}</div><h2 className="text-2xl font-bold tracking-tight text-foreground">{label}</h2>{desc && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{desc}</p>}</div>
  const requestList = useMemo(() => requests.filter((item) => requestFilter === 'All' || item.status.toLowerCase() === requestFilter.toLowerCase()), [requests, requestFilter])
  const noticeList = useMemo(() => notifications.filter((item) => noticeFilter === 'All' || item.category.toLowerCase() === noticeFilter.toLowerCase()), [notifications, noticeFilter])

  useEffect(() => {
    if (page !== 'request-blood') return
    const draft = sessionStorage.getItem('hemo-request-draft')
    const form = document.querySelector<HTMLFormElement>('.request-form')
    if (!draft || !form) return
    try {
      const saved = JSON.parse(draft) as Record<string, string>
      for (const [key, value] of Object.entries(saved)) {
        const field = form.elements.namedItem(key)
        if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement) field.value = value
      }
    } catch {
      sessionStorage.removeItem('hemo-request-draft')
    }
  }, [page])

  function toggleAvailability(value: boolean) {
    startTransition(async () => {
      const result = await setDonorAvailability(value)
      if (result.error) toast.error(result.error)
      else { toast.success(value ? 'Donor availability enabled' : 'You are marked unavailable'); router.refresh() }
    })
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearchError('')
    const data = new FormData(event.currentTarget)
    startTransition(async () => {
      const result = await searchAvailableDonors({ bloodGroup: String(data.get('bloodGroup') || ''), city: String(data.get('city') || ''), state: String(data.get('state') || ''), country: String(data.get('country') || ''), pincode: String(data.get('pincode') || '') })
      if (result.error) { setSearchError(result.error); setDonors(null) }
      else { setDonors(result.donors ?? []); setDonorPage(1) }
    })
  }

  function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const input = Object.fromEntries(data.entries())
    input.units = Number(input.units) as unknown as FormDataEntryValue
    startTransition(async () => {
      const result = await createBloodRequest(input)
      if (result.error) toast.error(result.error)
      else { setRequestResult(result.requestId ?? ''); sessionStorage.removeItem('hemo-request-draft'); toast.success('Your request has been submitted.'); window.location.assign('/dashboard/my-requests') }
    })
  }

  function markRead(id: string) {
    startTransition(async () => {
      const result = await markNotificationRead(id)
      if (result.error) toast.error(result.error)
      else { toast.success('Notification marked as read'); router.refresh() }
    })
  }

  if (page === 'overview') return <div className="dashboard-stack">
    <section className="welcome-panel">
      <div><div className="welcome-kicker"><span className="live-dot" /> MEMBER HEALTH CENTER</div><h2>{dayPart}, {name}</h2><p>Your next step could make all the difference. Here&apos;s your member activity at a glance.</p><div className="welcome-meta"><span><MapPin />{[member.city, member.state].filter(Boolean).join(', ') || 'Add your location'}</span><span><CalendarDays />{(() => { const date = new Date(); const weekday = date.toLocaleDateString(undefined, { weekday: 'long' }); const monthDay = date.toLocaleDateString(undefined, { month: 'long', day: 'numeric' }); return `${weekday}, ${monthDay}`; })()}</span></div></div>
      <div className="welcome-blood"><small>Your blood group</small><strong>{member.bloodGroup || '—'}</strong><span>{member.bloodGroupVerified ? 'Verified' : 'Member provided'}</span></div>
    </section>
    <div className="profile-progress"><div className="progress-copy"><div><strong>Complete your profile</strong><span>Help members connect with you safely</span></div><b>{[member.name, member.email, member.phoneNumber, member.city, member.bloodGroup, member.dateOfBirth].filter(Boolean).length}/6</b></div><div className="progress-track"><span style={{ width: `${Math.round([member.name, member.email, member.phoneNumber, member.city, member.bloodGroup, member.dateOfBirth].filter(Boolean).length / 6 * 100)}%` }} /></div><Link href="/dashboard/profile">Finish profile <ArrowRight /></Link></div>
    <div className="dashboard-stat-grid">
      <Stat icon={HeartPulse} label="My blood requests" value={totalRequests} note="All request statuses" />
      <Stat icon={UsersRound} label="Potential donor matches" value={donorCount} note="Donors sharing availability" />
      <Stat icon={Droplet} label="Recorded donations" value="—" note="No donation records yet" />
      <Stat icon={Bell} label="Unread notifications" value={unreadCount} note="Updates for your account" />
    </div>
    <div className="dashboard-section-head"><div><h3>Quick actions</h3><p>Choose what you need today</p></div><span>One member account. Both ways to help.</span></div>
    <div className="quick-actions">
      <ActionCard href="/dashboard/request-blood" icon={HeartPulse} title="Emergency request" desc="Request blood for a patient" important />
      <ActionCard href="/dashboard/find-blood" icon={Search} title="Find blood donors" desc="Explore available community donors" />
      <ActionCard href="/dashboard/donate" icon={Droplet} title={member.donorAvailable ? 'Donor profile' : 'Become a donor'} desc={member.donorAvailable ? 'Manage availability and preferences' : 'Enable donor participation'} />
      <ActionCard href="/dashboard/my-requests" icon={ClipboardList} title="View my requests" desc="Track your open and past requests" />
    </div>
    <div className="dashboard-two-col">
      <section className={`${card} p-5 sm:p-6`}>
        <div className="section-card-title"><div><h3>Donor availability</h3><p>Your participation can change any time</p></div><span className={cx('status-pill', member.donorAvailable ? 'status-green' : 'status-neutral')}>{member.donorAvailable ? 'Available' : 'Not participating'}</span></div>
        {member.donorAvailable ? <div className="donor-overview"><div className="donor-blood-avatar">{member.bloodGroup || '?'}</div><div className="donor-summary"><strong>{member.bloodGroup || 'Blood group not set'} donor</strong><span>{member.city || 'Location not set'}{member.state ? `, ${member.state}` : ''}</span><small>Last donation: {readableDate(member.lastDonationDate)}</small></div><Link href="/dashboard/donate" className={outlineButton}>Manage <ChevronRight /></Link></div> : <div className="donor-invite"><div className="donor-invite-icon"><Droplet /></div><div><strong>Share your willingness to donate</strong><p>You can enable or pause availability whenever you choose.</p></div><Link href="/dashboard/donate" className={button}>Set up profile <ArrowRight /></Link></div>}
        {member.donorAvailable && <div className="availability-row"><span>Accepting requests</span><button type="button" role="switch" aria-checked="true" disabled={isPending} className="availability-switch on" onClick={() => toggleAvailability(false)}><i /></button></div>}
      </section>
      <section className={`${card} p-5 sm:p-6`}>
        <div className="section-card-title"><div><h3>Recent activity</h3><p>Your latest account updates</p></div><Link href="/dashboard/notifications" className="text-sm font-semibold text-primary">See all</Link></div>
        {requests.length ? <div className="activity-list">{requests.slice(0, 3).map((item) => <div className="activity-row" key={item.id}><span className="activity-icon"><HeartPulse /></span><div><strong>Blood request {item.status.toLowerCase()}</strong><small>{item.bloodGroup} · {item.city} · {readableDate(item.createdAt)}</small></div><span className="activity-state">{item.status}</span></div>)}</div> : <EmptyState icon={Activity} title="No recent activity" text="Your requests and updates will appear here." />}
      </section>
    </div>
    <section className={`${card} p-5 sm:p-6`}>
      <div className="section-card-title"><div><h3>Recent blood requests</h3><p>Track the status of your patient requests</p></div><Link href="/dashboard/my-requests" className="text-sm font-semibold text-primary">All requests <ArrowRight /></Link></div>
      <RequestTable rows={requests} onView={setSelected} compact />
    </section>
    {selected && <RequestDialog request={selected} onClose={() => setSelected(null)} />}
  </div>

  if (page === 'find-blood') return <div className="dashboard-stack">{heading('COMMUNITY DIRECTORY', 'Find Blood Donors', 'Search for potential donors based on blood group and location. Search results are community information, not medically confirmed compatibility.')}
    <form onSubmit={submitSearch} className={`${card} donor-filter-grid p-5 sm:p-6`}>
      <label>Blood group<select name="bloodGroup" defaultValue=""><option value="">Any blood group</option>{bloodGroups.map((group) => <option key={group}>{group}</option>)}</select></label>
      <label>Country<input name="country" placeholder="Country" /></label>
      <label>State<input name="state" placeholder="State or region" /></label>
      <label>City<input name="city" placeholder="City" /></label>
      <label>PIN code<input name="pincode" placeholder="Postal code" /></label>
      <label>Availability<select name="availability" defaultValue="available"><option value="available">Available now</option></select></label>
      <div className="filter-actions"><button className={button} disabled={isPending}><Search />{isPending ? 'Searching…' : 'Search donors'}</button><button type="reset" className={outlineButton} onClick={() => { setDonors(null); setSearchError('') }}>Clear filters</button></div>
    </form>
    {searchError && <div role="alert" className="dashboard-alert">{searchError}</div>}
    {isPending && donors === null ? <div className="donor-results" aria-live="polite">{Array.from({ length: 4 }, (_, index) => <div key={index} className={`${card} h-20 animate-pulse`} />)}</div> : donors === null ? <div className={`${card} result-intro`}><UsersRound /><h3>Search the donor community</h3><p>Choose a blood group or location to see members who have opted into discovery and are accepting requests.</p></div> : donors.length ? <div className="donor-results"><div className="results-count">{donors.length} potential {donors.length === 1 ? 'donor' : 'donors'} <span>Results are not a medical compatibility assessment.</span></div>{donors.slice((donorPage - 1) * 8, donorPage * 8).map((donor, index) => <DonorCard key={`${donor.name}-${donor.city}-${donorPage}-${index}`} donor={donor} />)}{donors.length > 8 && <div className="flex items-center justify-between rounded-xl border border-border bg-card p-3"><span className="text-xs text-muted-foreground">Page {donorPage} of {Math.ceil(donors.length / 8)}</span><div className="flex gap-2"><button className="outline-button" disabled={donorPage === 1} onClick={() => setDonorPage((page) => page - 1)}>Previous</button><button className="outline-button" disabled={donorPage >= Math.ceil(donors.length / 8)} onClick={() => setDonorPage((page) => page + 1)}>Next</button></div></div>}</div> : <EmptyState icon={Search} title="No matching donors found" text="Try broadening your search or clearing a location filter." />}
  </div>

  if (page === 'request-blood') return <div className="dashboard-stack">{heading('PATIENT SUPPORT', 'Request Blood', 'Share the essential details so your request can be reviewed and matched with members who have opted into donor discovery.')}
    <form className={`${card} request-form`} onSubmit={submitRequest}>
      <div className="form-section"><h3>Patient details</h3><p>Information is used to coordinate this request.</p><div className="form-grid"><Field label="Patient name" required><input name="patientName" required maxLength={120} placeholder="Full name" /></Field><Field label="Blood group" required><select name="bloodGroup" required defaultValue=""><option value="" disabled>Select blood group</option>{bloodGroups.map((group) => <option key={group}>{group}</option>)}</select></Field><Field label="Units required" required><input name="units" type="number" required min="1" max="20" defaultValue="1" /></Field><Field label="Urgency" required><select name="urgency" defaultValue="NORMAL"><option value="NORMAL">Normal</option><option value="URGENT">Urgent</option><option value="CRITICAL">Critical</option></select></Field></div></div>
      <div className="form-section"><h3>Hospital and location</h3><p>Help donors understand where support is needed.</p><div className="form-grid"><Field label="Hospital name" required><input name="hospitalName" required maxLength={160} placeholder="Hospital or medical center" /></Field><Field label="Required by" required><input name="requiredDate" type="date" required min={new Date().toISOString().slice(0, 10)} /></Field><Field label="Hospital address" required wide><input name="hospitalAddress" required maxLength={240} placeholder="Street address" /></Field><Field label="State" required><input name="state" required maxLength={80} /></Field><Field label="City" required><input name="city" required maxLength={100} /></Field><Field label="PIN code" required><input name="pincode" required pattern="[A-Za-z0-9 -]{4,10}" maxLength={10} /></Field></div></div>
      <div className="form-section"><h3>Contact and additional details</h3><div className="form-grid"><Field label="Contact phone" required><input name="contactPhone" type="tel" required pattern="\+?[0-9 ()-]{7,20}" placeholder="Phone number" /></Field><Field label="Additional message" wide><textarea name="message" maxLength={1000} rows={4} placeholder="Anything donors should know (optional)" /></Field></div></div>
      <div className="form-footnote"><ShieldCheck /> Request details are only used for coordination. A donor response does not guarantee a completed donation.</div>
      <div className="form-actions"><button type="submit" className={button} disabled={isPending}>{isPending ? 'Submitting…' : 'Submit request'}<ArrowRight /></button><button type="button" className={outlineButton} onClick={() => { const form = document.querySelector<HTMLFormElement>('.request-form'); if (form) { sessionStorage.setItem('hemo-request-draft', JSON.stringify(Object.fromEntries(new FormData(form).entries()))); toast.success('Draft saved in this browser session') } }}>Save draft</button><button type="reset" className={outlineButton}>Reset</button><Link href="/dashboard" className="form-cancel">Cancel</Link></div>
      {requestResult && <p role="status">Request created: {requestResult}</p>}
    </form>
  </div>

  if (page === 'my-requests') {
    const tabs = ['All', 'Draft', 'Pending', 'Donors Notified', 'Responses Received', 'Donor Connected', 'Fulfilled', 'Cancelled', 'Expired']
    return <div className="dashboard-stack">{heading('REQUEST TRACKER', 'My Requests', 'Manage your requests and follow their progress. A donor accepting a request does not confirm a completed donation.')}
      <div className="request-toolbar"><div className="filter-tabs" role="tablist" aria-label="Filter requests">{tabs.map((tab) => <button role="tab" aria-selected={requestFilter === tab} className={requestFilter === tab ? 'selected' : ''} key={tab} onClick={() => setRequestFilter(tab)}>{tab}</button>)}</div><Link className={button} href="/dashboard/request-blood"><HeartPulse /> New request</Link></div>
      <section className={`${card} overflow-hidden`}><RequestTable rows={requestList} onView={setSelected} />{requestList.length === 0 && <EmptyState icon={ClipboardList} title="No requests in this view" text="Create a blood request and it will appear here." />}</section>
      {selected && <RequestDialog request={selected} onClose={() => setSelected(null)} />}
    </div>
  }

  if (page === 'donate') return <div className="dashboard-stack">{heading('DONOR PARTICIPATION', 'Donate Blood', 'Manage your donor profile and availability. Enabling availability is not a medical eligibility assessment.')}
    {member.donorAvailable ? <><section className={`${card} donor-profile-card`}><div className="donor-profile-top"><span className="donor-blood-avatar large">{member.bloodGroup || '?'}</span><div><div className="flex flex-wrap items-center gap-2"><h3>{name}&apos;s donor profile</h3><span className="status-pill status-green">Available</span></div><p>{[member.city, member.state, member.country].filter(Boolean).join(', ') || 'Location not provided'}</p></div><span className="verified-chip">{member.bloodGroupVerified ? <><ShieldCheck /> Verified blood group</> : 'Blood group not verified'}</span></div><div className="donor-info-grid"><Info label="Blood group" value={member.bloodGroup || 'Not provided'} /><Info label="Donation location" value={member.preferredDonationLocation || 'Not provided'} /><Info label="Last donation" value={readableDate(member.lastDonationDate)} /><Info label="Contact preference" value={member.donorPreferredContactMethod || 'Not provided'} /></div><div className="availability-row"><div><strong>Donor availability</strong><small>Pause this setting any time</small></div><button type="button" role="switch" aria-checked="true" className="availability-switch on" disabled={isPending} onClick={() => toggleAvailability(false)}><i /></button></div><div className="donor-links"><Link href="/dashboard/incoming-requests" className={outlineButton}>Incoming requests <ArrowRight /></Link><Link href="/dashboard/donation-history" className={outlineButton}>Donation history <ArrowRight /></Link><Link href="/dashboard/profile" className={outlineButton}>Edit profile <UserRound /></Link></div></section></> : <section className={`${card} become-donor`}><div className="become-donor-mark"><Droplet /></div><h3>Become a donor</h3><p>Opt in to donor discovery and let members know you&apos;re open to receiving donation requests. You can pause availability whenever you need.</p><button className={button} disabled={isPending} onClick={() => toggleAvailability(true)}>{isPending ? 'Updating…' : 'Enable donor availability'}<ArrowRight /></button></section>}
  </div>

  if (page === 'incoming-requests') return <div className="dashboard-stack">{heading('DONOR INBOX', 'Incoming Requests', 'Requests sent to you when you have enabled donor availability and consented to be discoverable.')}{member.donorAvailable ? <EmptyState icon={HeartHandshake} title="No incoming requests" text="When a member request matches your shared donor profile, it will appear here. An acceptance is not a guarantee of donation." /> : <div className={`${card} p-6`}><h3 className="text-lg font-bold">Your donor profile is unavailable</h3><p className="mt-2 text-sm text-muted-foreground">Enable donor availability to receive requests from members.</p><Link href="/dashboard/donate" className={`${button} mt-5`}>Manage donor availability</Link></div>}</div>

  if (page === 'donation-history') return <div className="dashboard-stack">{heading('YOUR CONTRIBUTIONS', 'Donation History', 'Completed donations appear here when recorded and confirmed.')}
    <div className={`${card} overflow-hidden`}><div className="table-scroll"><table className="dashboard-table"><thead><tr><th>Donation ID</th><th>Date</th><th>Blood group</th><th>Hospital / center</th><th>Location</th><th>Status</th></tr></thead><tbody /></table></div><EmptyState icon={Droplet} title="No completed donations recorded" text="Only completed and confirmed donation entries are shown here." /><div className="px-5 pb-5"><button className={outlineButton} onClick={() => toast.info('No completed donation records are available to download.')}>Download history</button></div></div>
  </div>

  if (page === 'notifications') return <div className="dashboard-stack">{heading('ACCOUNT UPDATES', 'Notifications', 'Stay up to date with request and account activity.')}
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="filter-tabs notification-tabs" role="tablist" aria-label="Filter notifications">{['All', 'Requests', 'Donations', 'Account', 'Security'].map((tab) => <button role="tab" aria-selected={noticeFilter === tab} className={noticeFilter === tab ? 'selected' : ''} key={tab} onClick={() => setNoticeFilter(tab)}>{tab}</button>)}</div>{unreadCount > 0 && <button className="text-sm font-semibold text-primary" disabled={isPending} onClick={() => startTransition(async () => { const result = await markAllNotificationsRead(); if (result.error) toast.error(result.error); else { toast.success('All notifications marked as read'); router.refresh() } })}>Mark all as read</button>}</div>
    {noticeList.length ? <section className={`${card} divide-y divide-border`}>{noticeList.map((notice) => <article key={notice.id} className={cx('notification-row', !notice.readAt && 'unread')}><span className="notification-symbol"><Bell /></span><div className="notification-copy"><div><strong>{notice.title}</strong>{!notice.readAt && <span className="unread-label">New</span>}</div><p>{notice.message}</p><small>{readableDate(notice.createdAt)} · {notice.category.toLowerCase()}</small></div><div className="notification-actions">{notice.relatedRequestId && <Link href="/dashboard/my-requests">View request</Link>}{!notice.readAt && <button disabled={isPending} onClick={() => markRead(notice.id)}>Mark as read</button>}<button disabled={isPending} onClick={() => startTransition(async () => { const result = await deleteMemberNotification(notice.id); if (result.error) toast.error(result.error); else { toast.success('Notification deleted'); router.refresh() } })}>Delete</button></div></article>)}</section> : <EmptyState icon={Bell} title="You&apos;re all caught up" text="New account updates and request activity will appear here." />}
  </div>

  if (page === 'profile') return <div className="dashboard-stack">{heading('ACCOUNT DETAILS', 'My Profile', 'Keep your member information up to date. Only share details needed to coordinate participation.')}
    <form className={`${card} profile-form`} onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const values = Object.fromEntries(new FormData(form).entries()); startTransition(async () => { const result = await updateMemberProfile(values); if (result.error) toast.error(result.error); else { toast.success('Profile updated'); router.refresh() } }) }}><div className="profile-avatar-row"><span className="member-avatar profile-avatar">{name.slice(0, 1).toUpperCase()}</span><div><strong>{member.name}</strong><span>{member.email}</span></div><button type="button" className={outlineButton} onClick={() => toast.info('Profile photos are not enabled yet.')}>Profile photo</button></div>
      <div className="profile-group"><h3>Personal information</h3><div className="form-grid"><EditField label="Full name" name="name" value={member.name} /><ReadOnlyField label="Email" value={member.email} /><ReadOnlyField label="Phone" value={member.phoneNumber} /><ReadOnlyField label="Date of birth" value={member.dateOfBirth} /><ReadOnlyField label="Gender" value={member.gender} /></div></div>
      <div className="profile-group"><h3>Location</h3><div className="form-grid"><EditField label="Country" name="country" value={member.country} /><EditField label="State" name="state" value={member.state} /><EditField label="City" name="city" value={member.city} /><EditField label="Locality" name="locality" value={member.locality} /><EditField label="PIN code" name="pincode" value={member.pincode} /></div></div>
      <div className="profile-group"><h3>Blood and participation</h3><div className="form-grid"><label className="form-field">Blood group<select name="bloodGroup" defaultValue={member.bloodGroup || ''}><option value="">Not provided</option>{bloodGroups.map((group) => <option key={group}>{group}</option>)}</select></label><ReadOnlyField label="Verification" value={member.bloodGroupVerified ? 'Verified' : 'Not verified'} /><label className="form-field">Participation<select name="participationType" defaultValue={member.participationType || 'REQUEST'}><option value="DONATE">Donate</option><option value="REQUEST">Request</option><option value="BOTH">Both</option></select></label></div></div>
      <div className="profile-actions"><button className={button} disabled={isPending}>{isPending ? 'Saving…' : 'Save changes'}</button><button type="reset" className={outlineButton}>Cancel changes</button><button type="button" className={outlineButton} onClick={() => toast.info('Use the password reset link on the sign-in page to change your password.')}>Change password</button></div>
    </form>
  </div>

  if (page === 'settings') return <div className="dashboard-stack">{heading('PREFERENCES & PRIVACY', 'Settings', 'Manage how Hemo Orbit can contact you and how your member profile is shared.')}
    <section className={`${card} settings-card`}><SettingsSection title="Notifications" description="Choose which updates you want to receive."><PreferenceRow title="In-app notifications" detail="Request and account updates inside your dashboard" checked disabled /><PreferenceRow title="Email notifications" detail="Email preferences are managed with your account" checked disabled /><PreferenceRow title="Emergency alerts" detail="Important updates related to your requests" checked disabled /></SettingsSection><SettingsSection title="Privacy and discovery" description="Your donor profile is only discoverable when you opt in."><PreferenceRow title="Donor discovery" detail="Allow your public donor card to appear in searches" checked={Boolean(member.donorAvailable && member.donationRequestsConsent)} onChange={toggleAvailability} disabled={isPending} /><PreferenceRow title="Contact sharing" detail="Your private phone number is not shown in public search results" checked={false} disabled /></SettingsSection><SettingsSection title="Account management" description="Keep a copy of your information or manage your access."><button className={outlineButton} onClick={() => toast.info('A data export is not available yet.')}>Download personal data</button><button className="settings-danger" onClick={() => { if (window.confirm('Deactivate account access? Contact support to complete account deactivation.')) toast.info('Please contact support to complete account deactivation.') }}>Deactivate account</button><Link className={outlineButton} href="/dashboard/support">Privacy, terms & support <ArrowRight /></Link></SettingsSection></section>
  </div>

  return <div className="dashboard-stack">{heading('WE ARE HERE TO HELP', 'Help & Support', 'Answers and support for your Hemo Orbit member account.')}
    <div className="support-grid"><section className={`${card} support-panel`}><h3>Frequently asked questions</h3><Faq question="Can I request blood and donate from one account?" answer="Yes. Member accounts can request blood and opt into donor availability independently." /><Faq question="Does donor search confirm medical compatibility?" answer="No. Search results reflect member-provided profile details and are not a medical compatibility assessment." /><Faq question="Can I change donor availability?" answer="Yes. Turn availability on or off from the Donate Blood page at any time." /><Faq question="Does accepting a request confirm a donation?" answer="No. A donor response is not confirmation of eligibility or a completed donation." /></section><section className={`${card} support-panel`}><h3>Contact support</h3><p>Tell us what happened and the team can follow up.</p><form onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const values = Object.fromEntries(new FormData(form).entries()); startTransition(async () => { const result = await submitSupportTicket(values); if (result.error) toast.error(result.error); else { toast.success('Your support request has been sent'); form.reset() } }) }}><label>Your email<input name="email" type="email" defaultValue={member.email || ''} required /></label><label>Topic<select name="topic" defaultValue="account"><option value="account">Account help</option><option value="request">Blood request</option><option value="privacy">Privacy concern</option><option value="feedback">Feedback</option></select></label><label>Message<textarea name="message" rows={4} minLength={10} maxLength={2000} required placeholder="How can we help?" /></label><button className={button} disabled={isPending}>{isPending ? 'Sending…' : 'Submit support request'}</button></form><div className="support-legal"><button onClick={() => toast.info('Privacy policy will be available soon.')}>Privacy policy</button><button onClick={() => toast.info('Terms and conditions will be available soon.')}>Terms and conditions</button></div></section></div>
  </div>
}

function Stat({ icon: Icon, label, value, note }: { icon: LucideIcon; label: string; value: string | number; note: string }) { return <div className="dashboard-stat"><span className="stat-icon"><Icon /></span><span className="stat-label">{label}</span><strong>{value}</strong><small>{note}</small></div> }
function ActionCard({ href, icon: Icon, title, desc, important }: { href: string; icon: LucideIcon; title: string; desc: string; important?: boolean }) { return <Link className={cx('quick-action-card', important && 'important')} href={href}><span className="quick-action-icon"><Icon /></span><span><strong>{title}</strong><small>{desc}</small></span><ArrowRight className="quick-action-arrow" /></Link> }
function EmptyState({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) { return <div className="empty-state"><span><Icon /></span><strong>{title}</strong><p>{text}</p></div> }
function Field({ label, required, wide, children }: { label: string; required?: boolean; wide?: boolean; children: React.ReactNode }) { return <label className={cx('form-field', wide && 'wide')}>{label}{required && <span aria-hidden="true"> *</span>}{children}</label> }
function RequestTable({ rows, onView, compact }: { rows: RequestRow[]; onView: (request: RequestRow) => void; compact?: boolean }) { return rows.length ? <div className="table-scroll"><table className="dashboard-table"><thead><tr><th>Request ID</th><th>Blood group</th><th>Location</th><th>Date</th><th>Urgency</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><strong>{row.id}</strong></td><td>{row.bloodGroup}<small>{row.units} units</small></td><td>{row.city}, {row.state}</td><td>{readableDate(row.createdAt)}</td><td><span className={cx('urgency-pill', `urgency-${row.urgency.toLowerCase()}`)}>{row.urgency}</span></td><td><span className="status-pill status-neutral">{row.status}</span></td><td><button className="table-action" onClick={() => onView(row)}>View</button></td></tr>)}</tbody></table></div> : compact ? <EmptyState icon={HeartPulse} title="No blood requests yet" text="Requests you submit will appear here." /> : null }
function RequestDialog({ request, onClose }: { request: RequestRow; onClose: () => void }) { const router = useRouter(); const [pending, start] = useTransition(); return <div className="dialog-backdrop" role="presentation" onClick={onClose}><section className="request-dialog" role="dialog" aria-modal="true" aria-labelledby="request-dialog-title" onClick={(event) => event.stopPropagation()}><button aria-label="Close request details" className="dialog-close" onClick={onClose}><X /></button><span className="eyebrow">REQUEST DETAILS</span><h2 id="request-dialog-title">{request.id}</h2><div className="dialog-grid"><Info label="Patient" value={request.patientName} /><Info label="Blood group" value={request.bloodGroup} /><Info label="Units" value={String(request.units)} /><Info label="Urgency" value={request.urgency} /><Info label="Hospital" value={request.hospitalName} /><Info label="Location" value={`${request.city}, ${request.state}`} /><Info label="Required by" value={readableDate(request.requiredDate)} /><Info label="Status" value={request.status} /></div><div className="timeline"><strong>Request progress</strong><span className="timeline-step current"><i />Request submitted <small>{readableDate(request.createdAt)}</small></span><span className="timeline-step"><i />Donor responses <small>Awaiting updates</small></span><span className="timeline-step"><i />Outcome confirmation <small>Confirmed by recipient</small></span></div>{request.status === 'PENDING' && <div className="mt-5 flex justify-end"><button className="settings-danger" disabled={pending} onClick={() => { if (window.confirm('Cancel this pending blood request?')) start(async () => { const result = await cancelMemberRequest(request.id); if (result.error) toast.error(result.error); else { toast.success('Request cancelled'); onClose(); router.refresh() } }) }}>{pending ? 'Cancelling…' : 'Cancel request'}</button></div>}</section></div> }
function DonorCard({ donor }: { donor: Donor }) { return <article className="donor-result-card"><span className="member-avatar donor-avatar">{donor.name.slice(0, 1).toUpperCase()}</span><div className="donor-result-info"><strong>{donor.name}</strong><span>{[donor.city, donor.state].filter(Boolean).join(', ') || 'Location not shared'}</span><small>Last donation: {readableDate(donor.lastDonationDate)}</small></div><span className="donor-result-blood">{donor.bloodGroup || '—'}</span><span className="donor-availability"><i />Available</span><span className="verified-chip">{donor.verified ? <><ShieldCheck /> Verified</> : 'Not verified'}</span><button className="outline-button-sm" onClick={() => toast.info('Donor profile details are limited to information shared for discovery.')}>View profile</button><button className="primary-button-sm" onClick={() => { window.location.href = '/dashboard/request-blood' }}>Send request</button></article> }
function Info({ label, value }: { label: string; value: string }) { return <div className="info-cell"><small>{label}</small><strong>{value}</strong></div> }
function ReadOnlyField({ label, value }: { label: string; value?: string | null }) { return <label className="form-field">{label}<input value={value || 'Not provided'} readOnly /></label> }
function EditField({ label, name, value }: { label: string; name: string; value?: string | null }) { return <label className="form-field">{label}<input name={name} defaultValue={value || ''} required maxLength={name === 'pincode' ? 10 : 120} /></label> }
function PreferenceRow({ title, detail, checked, onChange, disabled }: { title: string; detail: string; checked: boolean; onChange?: (value: boolean) => void; disabled?: boolean }) { return <div className="preference-row"><div><strong>{title}</strong><small>{detail}</small></div><button type="button" role="switch" aria-checked={checked} disabled={disabled} className={cx('availability-switch', checked && 'on')} onClick={() => onChange?.(!checked)}><i /></button></div> }
function SettingsSection({ title, description, children }: { title: string; description: string; children: React.ReactNode }) { return <div className="settings-section"><div><h3>{title}</h3><p>{description}</p></div><div className="settings-controls">{children}</div></div> }
function Faq({ question, answer }: { question: string; answer: string }) { return <details className="faq-item"><summary>{question}<ChevronRight /></summary><p>{answer}</p></details> }
