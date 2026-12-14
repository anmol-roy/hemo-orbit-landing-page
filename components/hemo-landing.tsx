'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Check, HeartPulse, Menu, Search, ShieldCheck, Users, X } from 'lucide-react'

const bloodGroups = ['A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−']

const featureItems = [
  { icon: Search, title: 'Find a compatible donor', text: 'Search by blood group and location to discover people nearby who may be able to help.' },
  { icon: HeartPulse, title: 'Make urgent needs visible', text: 'Share a clear request with the details donors need to respond with confidence.' },
  { icon: ShieldCheck, title: 'Coordinate with care', text: 'Keep requests, responses, and next steps together in one thoughtful place.' },
]

export function HemoLanding() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <main>
      <header className="site-header">
        <div className="shell nav-wrap">
          <Link href="/" className="brand" aria-label="Hemo Orbit home">
            <span className="brand-mark"><HeartPulse aria-hidden="true" /></span>
            <span>hemo<span className="brand-light">orbit</span></span>
          </Link>
          <button className="mobile-menu" type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X /> : <Menu />}
          </button>
          <nav className={`nav-links${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
            <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#blood-groups" onClick={() => setMenuOpen(false)}>Blood groups</a>
            <div className="nav-actions">
              <Link href="/auth-selector" className="login-link">Log in</Link>
              <Link href="/register" className="button button-red button-small">Join the community <ArrowUpRight aria-hidden="true" /></Link>
            </div>
          </nav>
        </div>
      </header>

      <section className="hero shell">
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse-dot" /> A community built around giving
          </div>
          <h1>One connection<br />can <span>save a life.</span></h1>
          <p className="hero-description">When someone needs blood, the right connection can change everything. Hemo Orbit brings donors and communities closer, when it matters most.</p>
          <div className="hero-actions">
            <Link href="/register" className="button button-red">Become a donor <ArrowRight aria-hidden="true" /></Link>
            <Link href="/auth-selector" className="button button-quiet"><Search aria-hidden="true" /> Find blood</Link>
          </div>
          <div className="hero-note"><div className="avatar-stack" aria-hidden="true"><span>R</span><span>A</span><span>M</span><span>+</span></div><span>Small acts. A stronger circle of care.</span></div>
        </div>
        <div className="hero-visual">
          <div className="photo-frame">
            <Image src="/hemo-donation.png" alt="A healthcare professional supporting a blood donor in a clinic" fill priority sizes="(max-width: 900px) 100vw, 52vw" />
            <div className="image-wash" />
            <div className="photo-caption"><span className="caption-icon"><HeartPulse aria-hidden="true" /></span><div><strong>Every drop matters.</strong><span>Every person makes a difference.</span></div></div>
          </div>
          <div className="floating-card"><span className="floating-icon"><Users aria-hidden="true" /></span><div><strong>One community</strong><span>Here for one another</span></div><span className="floating-check"><Check aria-hidden="true" /></span></div>
          <div className="orbit-stamp" aria-label="Connecting donors, saving lives"><span>CONNECTING DONORS · SAVING LIVES · </span></div>
        </div>
        <a className="scroll-cue" href="#how-it-works"><span>Scroll to discover</span><ArrowDown aria-hidden="true" /></a>
      </section>

      <section className="trust-band" aria-label="Our approach">
        <div className="shell trust-inner"><span>CARE, CONNECTED</span><p>Built for people who show up for each other.</p><div className="trust-points"><span><Check aria-hidden="true" /> One member account</span><span><Check aria-hidden="true" /> Donor + recipient tools</span><span><Check aria-hidden="true" /> Community first</span></div></div>
      </section>

      <section className="stats-section shell" aria-label="Illustrative platform statistics">
        <div className="stats-label"><span>COMMUNITY, IN NUMBERS</span><span>Illustrative demo figures · Not live platform data</span></div>
        <div className="stats-grid"><div><strong>1,240</strong><span>Donor profiles</span></div><div><strong>86</strong><span>Blood requests</span></div><div><strong>42</strong><span>Connections made</span></div><div><strong>18</strong><span>Cities represented</span></div></div>
      </section>

      <section className="section shell" id="how-it-works">
        <div className="section-heading"><div><div className="eyebrow">A clearer path to care</div><h2>Help can start<br />with <span>three steps.</span></h2></div><p>Whether you’re ready to give or searching for support, Hemo Orbit helps make the next step feel a little closer.</p></div>
        <div className="steps-grid">
          <article className="step-card"><span className="step-number">01</span><span className="step-symbol"><Users aria-hidden="true" /></span><h3>Join the circle</h3><p>Create one member profile. Choose to donate, request blood, or do both—your account grows with you.</p><a href="#join" aria-label="Learn about joining"><ArrowUpRight aria-hidden="true" /></a></article>
          <article className="step-card step-featured"><span className="step-number">02</span><span className="step-symbol"><Search aria-hidden="true" /></span><h3>Find the connection</h3><p>Look for potential donors by blood group and area, or share the details of a blood request.</p><a href="#blood-groups" aria-label="Explore blood groups"><ArrowUpRight aria-hidden="true" /></a></article>
          <article className="step-card"><span className="step-number">03</span><span className="step-symbol"><HeartPulse aria-hidden="true" /></span><h3>Coordinate with care</h3><p>Connect directly, share updates, and help move each request toward its next step.</p><a href="#about" aria-label="Learn about our mission"><ArrowUpRight aria-hidden="true" /></a></article>
        </div>
      </section>

      <section className="features-band" id="about"><div className="shell features-layout"><div className="features-intro"><div className="eyebrow">Designed for real moments</div><h2>Less searching.<br /><span>More showing up.</span></h2><p>Finding help should feel human. Hemo Orbit brings practical tools together around the people and moments that matter.</p><Link href="/register" className="text-link">Be part of the circle <ArrowRight aria-hidden="true" /></Link></div><div className="feature-list">{featureItems.map(({ icon: Icon, title, text }) => <article className="feature-item" key={title}><span className="feature-icon"><Icon aria-hidden="true" /></span><div><h3>{title}</h3><p>{text}</p></div><ArrowUpRight className="feature-arrow" aria-hidden="true" /></article>)}</div></div></section>

      <section className="blood-section shell" id="blood-groups"><div className="blood-heading"><div><div className="eyebrow">Every type belongs</div><h2>Find your <span>blood group.</span></h2></div><p>Knowing your blood group is a good first step. A healthcare professional can help confirm your eligibility to donate.</p></div><div className="blood-grid">{bloodGroups.map((group) => <div className="blood-type" key={group}><span className="blood-drop" aria-hidden="true">{group}</span><span>{group}</span></div>)}</div><div className="blood-footnote"><span className="tiny-pulse" /> Eight groups. One community. Many ways to help.</div></section>

      <section className="urgent-cta shell" id="join"><div className="urgent-inner"><span className="urgent-icon"><HeartPulse aria-hidden="true" /></span><div><span className="eyebrow">When every moment counts</span><h2>Need blood urgently?</h2><p>Start by connecting with your community and sharing what’s needed.</p></div><Link href="/register" className="button button-white">Get started <ArrowRight aria-hidden="true" /></Link></div></section>

      <footer className="site-footer"><div className="shell footer-main"><div className="footer-brand"><Link href="/" className="brand"><span className="brand-mark"><HeartPulse aria-hidden="true" /></span><span>hemo<span className="brand-light">orbit</span></span></Link><p>Connecting donors.<br />Saving lives.</p></div><div className="footer-col"><span>Explore</span><a href="#about">Our mission</a><a href="#how-it-works">How it works</a><a href="#blood-groups">Blood groups</a></div><div className="footer-col"><span>Get involved</span><Link href="/register">Become a donor</Link><Link href="/login">Find blood</Link><Link href="/login">Member login</Link></div><div className="footer-col footer-contact"><span>Here to help</span><p>Questions about Hemo Orbit?<br />We’d love to hear from you.</p><a href="mailto:hello@hemoorbit.org">hello@hemoorbit.org <ArrowUpRight aria-hidden="true" /></a></div></div><div className="shell footer-bottom"><span>© 2025 Hemo Orbit. Made with care.</span><div><a href="#privacy">Privacy</a><a href="#terms">Terms</a><span>For community connection, not medical advice.</span></div></div></footer>
    </main>
  )
}
