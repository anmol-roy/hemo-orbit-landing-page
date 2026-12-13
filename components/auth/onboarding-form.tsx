'use client'

import Link from 'next/link'
import { useState, useTransition, type FormEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Check, CheckCircle2, CircleHelp, Droplet, Heart, HeartHandshake, LoaderCircle, MapPin, Repeat2, ShieldCheck, UserRound } from 'lucide-react'
import { completeMemberOnboarding } from '@/app/onboarding/actions'
import { AuthFeedback } from './auth-fields'

type ParticipationType = 'DONATE' | 'REQUEST' | 'BOTH'
type ContactMethod = 'PHONE' | 'EMAIL'
type OnboardingData = {
  participationType: ParticipationType | ''
  dateOfBirth: string
  gender: string
  country: string
  state: string
  city: string
  locality: string
  pincode: string
  bloodGroup: string
  bloodGroupUnknown: boolean
  donorAvailable: boolean | null
  preferredDonationLocation: string
  donorPreferredContactMethod: ContactMethod | ''
  lastDonationDate: string
  donationRequestsConsent: boolean
  recipientPreferredContactMethod: ContactMethod | ''
  emergencyContactName: string
  emergencyContactPhone: string
  recipientNotifications: boolean
  consent: boolean
}

const initialData: OnboardingData = {
  participationType: '', dateOfBirth: '', gender: '', country: 'India', state: '', city: '', locality: '', pincode: '', bloodGroup: '', bloodGroupUnknown: false,
  donorAvailable: null, preferredDonationLocation: '', donorPreferredContactMethod: '', lastDonationDate: '', donationRequestsConsent: false,
  recipientPreferredContactMethod: '', emergencyContactName: '', emergencyContactPhone: '', recipientNotifications: true, consent: false,
}
const demoData: OnboardingData = {
  ...initialData,
  participationType: 'DONATE',
  dateOfBirth: '1990-01-01',
  country: 'India',
  state: 'Karnataka',
  city: 'Demo City',
  locality: 'Sample Area',
  pincode: '000000',
  bloodGroup: 'O+',
  donorAvailable: true,
  preferredDonationLocation: 'Sample donation center',
  donorPreferredContactMethod: 'EMAIL',
  donationRequestsConsent: true,
}

const steps = ['Your purpose', 'About you', 'Blood group', 'Preferences', 'Review']
const statesAndTerritories = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland',
  'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir',
  'Ladakh', 'Lakshadweep', 'Puducherry',
]
const participationChoices = [
  { value: 'DONATE', title: 'I want to donate blood', description: 'Become a donor and help people who need blood.', icon: HeartHandshake },
  { value: 'REQUEST', title: 'I need blood', description: 'Find potential donors and create blood requests.', icon: Droplet },
  { value: 'BOTH', title: 'Both — I want to do both', description: 'Donate and request blood whenever needed.', icon: Repeat2 },
] as const
const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="onboarding-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}

function ChoicePills<T extends string>({ label, value, options, onChange }: { label: string; value: T | ''; options: { value: T; label: string }[]; onChange: (value: T) => void }) {
  return (
    <fieldset className="onboarding-choice-set">
      <legend>{label}</legend>
      <div className="onboarding-pills">
        {options.map((option) => (
          <button key={option.value} className="onboarding-pill" type="button" data-selected={value === option.value} aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
            {value === option.value && <Check aria-hidden="true" />}{option.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return <div className="onboarding-summary-row"><span>{label}</span><strong>{value || 'Not provided'}</strong></div>
}

export function OnboardingForm({ name, demoMode = false }: { name: string; demoMode?: boolean }) {
  const router = useRouter()
  const [step, setStep] = useState(demoMode ? 3 : 1)
  const [data, setData] = useState<OnboardingData>(demoMode ? demoData : initialData)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  function update<K extends keyof OnboardingData>(key: K, value: OnboardingData[K]) {
    setData((current) => ({ ...current, [key]: value }))
  }

  function continueStep() {
    setError('')
    if (step === 1 && !data.participationType) return setError('Choose how you would like to take part.')
    if (step === 2) {
      if (!data.dateOfBirth || new Date(`${data.dateOfBirth}T00:00:00`) >= new Date()) return setError('Enter a date of birth in the past.')
      if (!data.country.trim() || !data.state.trim() || !data.city.trim() || !data.locality.trim()) return setError('Complete your country, state, city and area.')
      if (!/^[A-Za-z0-9 -]{4,10}$/.test(data.pincode.trim())) return setError('Enter a valid PIN code.')
    }
    if (step === 4) {
      const donor = data.participationType === 'DONATE' || data.participationType === 'BOTH'
      const recipient = data.participationType === 'REQUEST' || data.participationType === 'BOTH'
      if (donor && data.donorAvailable === null) return setError('Tell us whether you are currently available to donate.')
      if (donor && !data.preferredDonationLocation.trim()) return setError('Add your preferred donation location.')
      if (donor && !data.donorPreferredContactMethod) return setError('Choose a donor contact method.')
      if (recipient && !data.recipientPreferredContactMethod) return setError('Choose a recipient contact method.')
    }
    setStep((current) => Math.min(current + 1, 5))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (demoMode) {
      router.replace('/')
      return
    }
    startTransition(async () => {
      const result = await completeMemberOnboarding(data)
      if (result.error) {
        setError(result.error)
        return
      }
      router.replace('/dashboard')
      router.refresh()
    })
  }

  const donor = data.participationType === 'DONATE' || data.participationType === 'BOTH'
  const recipient = data.participationType === 'REQUEST' || data.participationType === 'BOTH'
  const firstName = name.trim().split(/\s+/)[0]
  const contactLabel = (value: string) => value === 'PHONE' ? 'Phone' : value === 'EMAIL' ? 'Email' : 'Not selected'

  return (
    <main className="member-setup-page onboarding-wizard-page">
      <header className="onboarding-wizard-header">
        <Link href="/" className="brand onboarding-brand" aria-label="Hemo Orbit home">
          <span className="brand-mark"><Heart aria-hidden="true" /></span><span>hemo<span className="brand-light">orbit</span></span>
        </Link>
        <div className="onboarding-header-status"><ShieldCheck aria-hidden="true" /><span>{demoMode ? 'Demo User · nothing is saved' : 'Your details stay private'}</span></div>
      </header>

      <div className="onboarding-main">
        <div className="onboarding-progress" aria-label={`Step ${step} of 5: ${steps[step - 1]}`}>
          <div className="onboarding-progress-top"><span>MEMBER ONBOARDING</span><span>STEP {step} <i>/</i> 5</span></div>
          <div className="onboarding-progress-track" role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={step} aria-label="Onboarding progress">
            {steps.map((label, index) => <span key={label} data-complete={index + 1 <= step} />)}
          </div>
          <div className="onboarding-step-labels">{steps.map((label, index) => <span key={label} data-current={index + 1 === step}>{label}</span>)}</div>
        </div>

        <section className="member-setup-card onboarding-card" aria-labelledby="onboarding-title" key={step}>
          {step > 1 && <button className="onboarding-back" type="button" onClick={() => { setError(''); setStep((current) => current - 1) }}><ArrowLeft aria-hidden="true" /> Back</button>}
          <span className="auth-form-kicker">{step === 1 ? 'YOUR NEXT STEP' : `STEP 0${step}`}</span>
          <h1 id="onboarding-title">{[
            `How would you like to be part of Hemo Orbit${firstName ? `, ${firstName}` : ''}?`,
            'Tell us a little about yourself.',
            'What’s your blood group?',
            'Set your activity preferences.',
            'You’re almost there!',
          ][step - 1]}</h1>
          <p className="onboarding-intro">{[
            'One account. Multiple ways to make a difference. Choose how you want to participate.',
            'A few details help us connect you with your local community.',
            'Select your blood group if you know it. You can update it later.',
            'Your preferences are a starting point, not a permanent limit. Change them anytime.',
            'Review your information before joining the Hemo Orbit community.',
          ][step - 1]}</p>

          {step < 5 ? <form onSubmit={(event) => { event.preventDefault(); continueStep() }} noValidate>
            {step === 1 && <fieldset className="onboarding-purpose-list"><legend className="sr-only">Choose your purpose</legend>{participationChoices.map(({ value, title, description, icon: Icon }) => <button key={value} className="onboarding-purpose-card" type="button" data-selected={data.participationType === value} aria-pressed={data.participationType === value} onClick={() => update('participationType', value)}><span className="onboarding-purpose-icon"><Icon aria-hidden="true" /></span><span className="onboarding-purpose-copy"><strong>{title}</strong><small>{description}</small></span><span className="onboarding-card-check" aria-hidden="true">{data.participationType === value && <Check />}</span></button>)}</fieldset>}

            {step === 2 && <div className="onboarding-fields-grid">
              <Field label="Date of birth"><input type="date" value={data.dateOfBirth} max={new Date().toISOString().slice(0, 10)} onChange={(event) => update('dateOfBirth', event.target.value)} required /></Field>
              <Field label="Gender (optional)"><select value={data.gender} onChange={(event) => update('gender', event.target.value)}><option value="">Prefer not to say</option><option value="WOMAN">Woman</option><option value="MAN">Man</option><option value="NON_BINARY">Non-binary</option><option value="SELF_DESCRIBED">Self-describe</option></select></Field>
              <Field label="Country"><input value={data.country} maxLength={80} onChange={(event) => update('country', event.target.value)} autoComplete="country-name" required /></Field>
              <Field label="State / union territory"><input list="india-states" value={data.state} onChange={(event) => update('state', event.target.value)} autoComplete="address-level1" placeholder="Search or enter your state" required /><datalist id="india-states">{statesAndTerritories.map((state) => <option key={state} value={state} />)}</datalist></Field>
              <Field label="City"><input value={data.city} maxLength={100} onChange={(event) => update('city', event.target.value)} autoComplete="address-level2" required /></Field>
              <Field label="Area / locality"><input value={data.locality} maxLength={120} onChange={(event) => update('locality', event.target.value)} autoComplete="address-line1" required /></Field>
              <Field label="PIN code"><input value={data.pincode} maxLength={10} onChange={(event) => update('pincode', event.target.value)} autoComplete="postal-code" inputMode="text" required /></Field>
            </div>}

            {step === 3 && <><div className="onboarding-blood-grid" role="group" aria-label="Blood group"><>{bloodGroups.map((group) => <button key={group} className="onboarding-blood-card" type="button" data-selected={data.bloodGroup === group} aria-pressed={data.bloodGroup === group} onClick={() => { update('bloodGroup', group); update('bloodGroupUnknown', false) }}><Droplet aria-hidden="true" /><strong>{group}</strong>{data.bloodGroup === group && <span><Check aria-hidden="true" /></span>}</button>)}</></div><label className="onboarding-unknown"><input type="checkbox" checked={data.bloodGroupUnknown} onChange={(event) => { update('bloodGroupUnknown', event.target.checked); if (event.target.checked) update('bloodGroup', '') }} /><CircleHelp aria-hidden="true" /><span>I don’t know my blood group</span></label><p className="onboarding-note">This is self-reported information and has not been medically verified.</p></>}

            {step === 4 && <div className="onboarding-preference-sections">
              {donor && <section className="onboarding-preference-section" aria-labelledby="donor-heading"><div className="onboarding-section-heading"><span><HeartHandshake aria-hidden="true" /></span><div><h2 id="donor-heading">Donor preferences</h2><p>Choose how you’d like to hear about donation opportunities.</p></div></div><ChoicePills label="Currently available to donate?" value={data.donorAvailable === null ? '' : data.donorAvailable ? 'YES' : 'NO'} options={[{ value: 'YES', label: 'Yes, available' }, { value: 'NO', label: 'Not right now' }]} onChange={(value) => update('donorAvailable', value === 'YES')} /><div className="onboarding-fields-grid"><Field label="Preferred donation location"><span className="onboarding-input-icon"><MapPin aria-hidden="true" /><input value={data.preferredDonationLocation} maxLength={160} onChange={(event) => update('preferredDonationLocation', event.target.value)} placeholder="City, hospital, or nearby area" required /></span></Field><Field label="Last donation date (optional)"><input type="date" max={new Date().toISOString().slice(0, 10)} value={data.lastDonationDate} onChange={(event) => update('lastDonationDate', event.target.value)} /></Field></div><ChoicePills label="Preferred contact method" value={data.donorPreferredContactMethod} options={[{ value: 'PHONE', label: 'Phone' }, { value: 'EMAIL', label: 'Email' }]} onChange={(value) => update('donorPreferredContactMethod', value)} /><label className="onboarding-checkbox"><input type="checkbox" checked={data.donationRequestsConsent} onChange={(event) => update('donationRequestsConsent', event.target.checked)} /><span>I agree to receive blood donation requests from Hemo Orbit members.</span></label></section>}
              {recipient && <section className="onboarding-preference-section" aria-labelledby="recipient-heading"><div className="onboarding-section-heading"><span><Droplet aria-hidden="true" /></span><div><h2 id="recipient-heading">Recipient preferences</h2><p>Set how we can reach you if you need support.</p></div></div><ChoicePills label="Preferred contact method" value={data.recipientPreferredContactMethod} options={[{ value: 'PHONE', label: 'Phone' }, { value: 'EMAIL', label: 'Email' }]} onChange={(value) => update('recipientPreferredContactMethod', value)} /><div className="onboarding-fields-grid"><Field label="Emergency contact name (optional)"><input value={data.emergencyContactName} maxLength={120} onChange={(event) => update('emergencyContactName', event.target.value)} autoComplete="off" /></Field><Field label="Emergency contact phone (optional)"><input type="tel" value={data.emergencyContactPhone} maxLength={32} onChange={(event) => update('emergencyContactPhone', event.target.value)} autoComplete="off" /></Field></div><label className="onboarding-checkbox"><input type="checkbox" checked={data.recipientNotifications} onChange={(event) => update('recipientNotifications', event.target.checked)} /><span>Send me notifications about relevant blood requests and updates.</span></label></section>}
            </div>}

            {error && <AuthFeedback kind="error">{error}</AuthFeedback>}
            <button className="auth-submit onboarding-continue" type="submit">Continue <ArrowRight aria-hidden="true" /></button>
          </form> : <form onSubmit={submit}>
            <div className="onboarding-review-list">
              <section className="onboarding-review-section"><div className="onboarding-review-heading"><span className="onboarding-review-icon"><UserRound aria-hidden="true" /></span><h2>Personal information</h2><button type="button" onClick={() => setStep(2)}>Edit</button></div><SummaryRow label="Date of birth" value={data.dateOfBirth} /><SummaryRow label="Gender" value={data.gender.replaceAll('_', ' ').toLowerCase()} /><SummaryRow label="Location" value={[data.locality, data.city, data.state, data.country, data.pincode].filter(Boolean).join(', ')} /></section>
              <section className="onboarding-review-section"><div className="onboarding-review-heading"><span className="onboarding-review-icon"><Droplet aria-hidden="true" /></span><h2>Blood information</h2><button type="button" onClick={() => setStep(3)}>Edit</button></div><SummaryRow label="Blood group" value={data.bloodGroup || (data.bloodGroupUnknown ? 'I don’t know' : 'Not provided')} /><SummaryRow label="Verification" value={data.bloodGroup ? 'Self-reported · not verified' : 'Not provided'} /></section>
              <section className="onboarding-review-section"><div className="onboarding-review-heading"><span className="onboarding-review-icon"><Repeat2 aria-hidden="true" /></span><h2>Participation preferences</h2><button type="button" onClick={() => setStep(1)}>Edit</button></div><SummaryRow label="Taking part as" value={data.participationType === 'BOTH' ? 'Donor and recipient' : data.participationType === 'DONATE' ? 'Donor' : 'Recipient'} /></section>
              {donor && <section className="onboarding-review-section"><div className="onboarding-review-heading"><span className="onboarding-review-icon"><HeartHandshake aria-hidden="true" /></span><h2>Donor preferences</h2><button type="button" onClick={() => setStep(4)}>Edit</button></div><SummaryRow label="Available now" value={data.donorAvailable ? 'Yes' : 'Not right now'} /><SummaryRow label="Donation location" value={data.preferredDonationLocation} /><SummaryRow label="Contact by" value={contactLabel(data.donorPreferredContactMethod)} /></section>}
              {recipient && <section className="onboarding-review-section"><div className="onboarding-review-heading"><span className="onboarding-review-icon"><Droplet aria-hidden="true" /></span><h2>Recipient preferences</h2><button type="button" onClick={() => setStep(4)}>Edit</button></div><SummaryRow label="Contact by" value={contactLabel(data.recipientPreferredContactMethod)} /><SummaryRow label="Notifications" value={data.recipientNotifications ? 'On' : 'Off'} /></section>}
            </div>
            {!demoMode && <label className="auth-checkbox auth-terms-check onboarding-consent"><input type="checkbox" checked={data.consent} onChange={(event) => update('consent', event.target.checked)} required /><span>I confirm that the information provided is accurate and agree to the Hemo Orbit <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link>.</span></label>}
            {demoMode && <p className="onboarding-footer-note">This is a sample profile. Your choices stay in this browser session and are never saved.</p>}
            {error && <AuthFeedback kind="error">{error}</AuthFeedback>}
            <button className="auth-submit onboarding-continue" type="submit" disabled={pending || (!demoMode && !data.consent)}>{pending ? <><LoaderCircle className="onboarding-loader" aria-hidden="true" /> Saving your setup…</> : demoMode ? <>Finish demo <CheckCircle2 aria-hidden="true" /></> : <>Complete Setup <CheckCircle2 aria-hidden="true" /></>}</button>
          </form>}
        </section>
        {!demoMode && <p className="onboarding-footer-note">Your participation choice sets your starting preferences. You can change how you help or request support at any time.</p>}
      </div>
    </main>
  )
}
