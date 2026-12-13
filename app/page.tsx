import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Sparkles, CheckCircle2, ArrowRight, Rocket } from 'lucide-react';
import LandingTendersBrowser from '@/components/LandingTendersBrowser';
import NavProposalCounter from '@/components/NavProposalCounter';
import DownloadProposalButton from '@/components/DownloadProposalButton';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://tender.pryro.com';

export const metadata: Metadata = {
  title: 'PryroTender – Rwanda Tenders & AI Proposal Generator',
  description:
    'Access every Rwanda government and private tender in one place. Generate professional proposals with AI in seconds. Trusted by Rwandan businesses.',
  alternates: { canonical: APP_URL },
  openGraph: {
    title: 'PryroTender – Rwanda Tenders & AI Proposal Generator',
    description: 'Find and win Rwanda tenders faster with AI-powered proposal generation.',
    url: APP_URL,
    siteName: 'PryroTender',
    type: 'website',
  },
};

export default async function LandingPage() {
  return (
    <div className="min-h-screen relative text-gray-900" style={{ backgroundColor: '#F8FAFC', backgroundImage: 'radial-gradient(#E2E8F0 0.75px, transparent 0.75px)', backgroundSize: '20px 20px' }}>

      {/* Sticky Nav */}
      <header className="sticky top-0 z-30 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <Link href="/">
              <Image src="/logo.png" alt="PryroTender" width={60} height={20} style={{ height: 'auto' }} className="object-contain" priority />
            </Link>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600 mr-2">
              <a href="#tenders" className="hover:text-slate-900 transition">Tenders</a>
              <a href="#features" className="hover:text-slate-900 transition">Features</a>
              <a href="mailto:hello@pryro.com" className="hover:text-slate-900 transition">Contact</a>
            </div>
            <div className="hidden md:flex items-center gap-1 bg-gray-100 rounded-[4px] px-1 py-1">
              <NavProposalCounter />
              <Link
                href="/login"
                className="text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 px-3.5 py-1.5 rounded-[4px] transition shadow-sm"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      {/* White gradient overlay — fades dot-grid into white through the hero */}
      <div className="pointer-events-none absolute top-16 left-0 right-0 h-[520px] z-0" style={{ background: 'linear-gradient(to bottom, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.75) 40%, rgba(255,255,255,0) 100%)' }} />

      <section className="relative z-10 max-w-4xl mx-auto px-4 md:px-6 pt-12 md:pt-16 pb-0 text-center">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold leading-tight tracking-tight mb-5 text-slate-900">
          Find tenders. Win contracts.
          <br />
          Powered by AI.
        </h1>
        <p className="text-sm md:text-base text-slate-900 max-w-xl mx-auto mb-8 leading-relaxed">
          Access every Rwanda government and private tender in one place.
          Generate RPPA-compliant proposals in 30 seconds.
        </p>
        <div className="flex items-center justify-center mb-12 md:mb-16">
          <div className="flex bg-gray-100 p-1 gap-1 rounded-[5px]">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-[5px] shadow-sm transition"
            >
              <Rocket className="w-3.5 h-3.5" /> Start for Free
            </Link>
            <Link
              href="/tenders"
              className="inline-flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-slate-900 text-sm font-semibold rounded-[5px] transition"
            >
              Browse Tenders <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>


      </section>

      {/* Mockup on gradient background */}
      <section className="relative mx-2 md:mx-12 rounded-[4px] overflow-hidden" style={{ background: 'linear-gradient(to bottom, #0083ff 0%, #ffffff 100%)', minHeight: 480 }}>
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        <div className="relative z-10 flex flex-col md:flex-row items-start justify-center gap-4 px-4 md:px-6 pt-8 md:pt-12 pb-0 max-w-6xl mx-auto">
          {/* Left — stacked tender cards */}
          <div className="w-full md:w-[320px] md:shrink-0 space-y-2" style={{fontFamily:'Inter,system-ui,sans-serif', background:'rgba(255,255,255,0.18)', borderRadius:'4px', padding:'12px', backdropFilter:'blur(2px)'}}>
            {/* Card 1 — selected */}
            <div className="bg-white px-4 py-3.5" style={{borderRadius:'4px'}}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-semibold px-2 py-0.5 bg-gray-700 text-white" style={{borderRadius:'4px'}}>Tender</span>
                    <span className="text-xs font-bold text-gray-900">BRD</span>
                  </div>
                  <p className="text-sm font-semibold text-gray-800 leading-snug">Tender Notice for Supply of Three (3) Interactive Smart Screen to BRD</p>
                </div>
                <span className="shrink-0 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold" style={{borderRadius:'4px'}}>Generate</span>
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <span className="text-xs text-gray-400">29-10-2026</span>
                <span className="text-xs font-bold px-2 py-0.5 bg-gray-100 text-gray-500" style={{borderRadius:'4px'}}>Job in Rwanda</span>
              </div>
            </div>
            {/* Card 2 */}
            <div className="bg-white px-4 py-3.5" style={{borderRadius:'4px'}}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-semibold px-2 py-0.5 bg-gray-700 text-white" style={{borderRadius:'4px'}}>Tender</span>
                    <span className="text-xs font-bold text-gray-900">Irembo Ltd</span>
                  </div>
                  <p className="text-sm font-semibold text-gray-800 leading-snug">Tender Notice for Supply of Audio-Visual Equipment</p>
                </div>
                <span className="shrink-0 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold" style={{borderRadius:'4px'}}>Generate</span>
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <span className="text-xs text-gray-400">09-11-2026</span>
                <span className="text-xs font-bold px-2 py-0.5 bg-gray-100 text-gray-500" style={{borderRadius:'4px'}}>Job in Rwanda</span>
              </div>
            </div>
            {/* Card 3 */}
            <div className="bg-white px-4 py-3.5" style={{borderRadius:'4px'}}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-semibold px-2 py-0.5 bg-gray-700 text-white" style={{borderRadius:'4px'}}>Tender</span>
                    <span className="text-xs font-bold text-gray-900">RURA</span>
                  </div>
                  <p className="text-sm font-semibold text-gray-800 leading-snug">Procurement of Consultancy Services for ICT Strategy Development</p>
                </div>
                <span className="shrink-0 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold" style={{borderRadius:'4px'}}>Generate</span>
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <span className="text-xs text-gray-400">15-12-2026</span>
                <span className="text-xs font-bold px-2 py-0.5 bg-gray-100 text-gray-500" style={{borderRadius:'4px'}}>Umucyo Gov</span>
              </div>
            </div>
            {/* Card 4 */}
            <div className="bg-white px-4 py-3.5" style={{borderRadius:'4px'}}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-semibold px-2 py-0.5 bg-gray-700 text-white" style={{borderRadius:'4px'}}>Tender</span>
                    <span className="text-xs font-bold text-gray-900">Irembo Ltd</span>
                  </div>
                  <p className="text-sm font-semibold text-gray-800 leading-snug">Request for Proposals – Framework Supply of IT Infrastructure</p>
                </div>
                <span className="shrink-0 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold" style={{borderRadius:'4px'}}>Generate</span>
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <span className="text-xs text-gray-400">09-11-2026</span>
                <span className="text-xs font-bold px-2 py-0.5 bg-gray-100 text-gray-500" style={{borderRadius:'4px'}}>Job in Rwanda</span>
              </div>
            </div>
            {/* Card 5 */}
            <div className="bg-white px-4 py-3.5" style={{borderRadius:'4px'}}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-semibold px-2 py-0.5 bg-gray-700 text-white" style={{borderRadius:'4px'}}>Tender</span>
                    <span className="text-xs font-bold text-gray-900">RSSB</span>
                  </div>
                  <p className="text-sm font-semibold text-gray-800 leading-snug">Supply of Medical Equipment & Laboratory Consumables</p>
                </div>
                <span className="shrink-0 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold" style={{borderRadius:'4px'}}>Generate</span>
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <span className="text-xs text-gray-400">20-01-2027</span>
                <span className="text-xs font-bold px-2 py-0.5 bg-gray-100 text-gray-500" style={{borderRadius:'4px'}}>Umucyo Gov</span>
              </div>
            </div>
          </div>

          {/* Right — Generated Proposal panel */}
          <div className="hidden md:block" style={{background:'rgba(255,255,255,0.18)', borderRadius:'4px', padding:'12px', backdropFilter:'blur(2px)'}}>
          <div className="bg-white shadow-2xl w-[780px] shrink-0 overflow-hidden" style={{fontFamily:'Inter,system-ui,sans-serif', borderRadius:'4px'}}>
            <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-800">Generated Proposal</h2>
              <span className="text-gray-600 text-base">✕</span>
            </div>
            <div className="px-5 py-4 bg-gray-100">
              <p className="text-xs font-semibold text-gray-800 mb-3">Tender Notice for Supply of Three (3) Interactive Smart Screen to BRD Head Office</p>
              {/* Scroll container — fixed height, tall document inside scrolls */}
              <div className="overflow-y-auto bg-white" style={{height:'600px', fontFamily:'"Times New Roman", Times, serif'}}>

                {/* ── PAGE 1 — Cover & Submission Details ── */}
                <div style={{minHeight:'1000px', paddingBottom:'48px'}}>
                  <div className="px-6 pt-6 pb-4 flex items-center justify-between">
                    <Image src="/logo.png" alt="PryroTender" width={50} height={17} style={{height:'auto'}} className="object-contain" />
                    <div className="text-right">
                      <p className="text-xs text-black">REF-2026-001</p>
                      <p className="text-xs text-black">28 October 2026</p>
                    </div>
                  </div>
                  <div className="px-6 py-6 space-y-4">
                    <p className="text-sm font-bold text-black text-center tracking-widest uppercase">Technical and Financial Proposal</p>
                    <p className="text-xs text-black text-center">Tender Notice for Supply of Three (3) Interactive Smart Screens — BRD Head Office</p>
                    <div className="space-y-1.5 text-xs text-black mt-2">
                      <p><span className="font-bold">Submitted By:</span> Tech Supplies Rwanda Ltd</p>
                      <p><span className="font-bold">Address:</span> KG 7 Ave, Kigali, Rwanda</p>
                      <p><span className="font-bold">Email:</span> info@techsupplies.rw</p>
                      <p><span className="font-bold">Tel:</span> +250 788 000 000</p>
                      <p><span className="font-bold">Website:</span> www.techsupplies.rw</p>
                      <p><span className="font-bold">Tax ID:</span> 102000012345</p>
                      <p><span className="font-bold">Proposal Reference:</span> REF-2026-001</p>
                      <p><span className="font-bold">Submission Date:</span> 28 October 2026</p>
                      <p><span className="font-bold">Validity Period:</span> 90 days from submission date</p>
                      <p><span className="font-bold">Prepared By:</span> Jean-Pierre Ndayisaba, Proposals Manager</p>
                    </div>
                    <p className="text-xs text-black leading-relaxed pt-2">
                      This proposal has been prepared exclusively in response to the Rwanda Development Bank (BRD) tender notice dated 10 October 2026 and contains proprietary and confidential information. Any unauthorised disclosure or reproduction is strictly prohibited under the laws of Rwanda.
                    </p>
                    <p className="text-xs text-black leading-relaxed">
                      Tech Supplies Rwanda Ltd confirms full compliance with all tender requirements as specified in the tender document issued by BRD. We commit to the delivery timeline, warranty obligations, and after-sales support described herein.
                    </p>
                    <p className="text-xs text-black leading-relaxed">
                      Our organisation has thoroughly reviewed the tender requirements and is fully capable of supplying, installing, and commissioning the three (3) Interactive Smart Screens at BRD Head Office, KN 4 Ave, Kigali, within the timeframe specified. We confirm that all proposed equipment is brand new, unused, and sourced directly from the original manufacturer&apos;s authorised distributor.
                    </p>
                    <p className="text-xs text-black leading-relaxed">
                      We further confirm that Tech Supplies Rwanda Ltd is not under any sanction, debarment, or litigation that would prevent us from fulfilling this contract. All company documents, including our trading licence, tax clearance certificate, and RDB registration, are current and valid.
                    </p>
                    <div style={{marginTop:'60px', paddingTop:'16px'}}>
                      <p className="text-xs font-bold text-black">Authorised Signatory</p>
                      <div style={{marginTop:'40px', borderBottom:'1px solid #000', width:'200px'}} />
                      <p className="text-xs text-black mt-1">Director / CEO — Tech Supplies Rwanda Ltd</p>
                      <div style={{marginTop:'32px', borderBottom:'1px solid #000', width:'200px'}} />
                      <p className="text-xs text-black mt-1">Company Stamp</p>
                      <div style={{marginTop:'32px', borderBottom:'1px solid #000', width:'200px'}} />
                      <p className="text-xs text-black mt-1">Date</p>
                    </div>
                  </div>
                </div>

                {/* ── PAGE 2 — Executive Summary & Company Profile ── */}
                <div style={{minHeight:'1000px', paddingBottom:'48px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 2 of 5</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">1. Executive Summary</p>
                    <p className="text-xs text-black leading-relaxed">
                      Tech Supplies Rwanda Ltd is pleased to submit this Technical and Financial Proposal in response to the Rwanda Development Bank (BRD) tender for the supply of three (3) Interactive Smart Screens to BRD Head Office, Kigali. With over eight years of proven experience delivering ICT equipment and enterprise solutions to government institutions, NGOs, and private sector organisations across Rwanda, we are uniquely positioned to meet BRD&apos;s requirements.
                    </p>
                    <p className="text-xs text-black leading-relaxed">
                      Our proposed solution fully meets all stated technical specifications. We place particular emphasis on product quality, long-term reliability, and comprehensive after-sales support. Our three-year on-site warranty and dedicated local support team ensure BRD&apos;s investment is protected throughout the product lifecycle.
                    </p>
                    <p className="text-xs text-black leading-relaxed">
                      We are committed to completing delivery and installation within 18 working days of contract signing, with minimal disruption to BRD&apos;s operations. Our project manager will be on-site throughout the installation phase and will provide weekly progress reports to BRD&apos;s designated contact person.
                    </p>
                    <p className="text-xs text-black leading-relaxed">
                      Our financial proposal represents the best value for money available in the Rwandan market. We have negotiated preferential pricing with our manufacturer partner to ensure a competitive total cost while maintaining the highest quality standards. Post-warranty maintenance packages are also available at competitive rates.
                    </p>
                    <p className="text-xs font-bold text-black uppercase tracking-wide pt-2">2. Company Profile</p>
                    <p className="text-xs text-black leading-relaxed">
                      Incorporated in 2016 under RDB registration No. 100012345, Tech Supplies Rwanda Ltd specialises in the supply, installation, and maintenance of interactive display solutions, networking infrastructure, and enterprise ICT hardware. Our team of 24 certified engineers has executed over 47 contracts with institutions including RDB, RURA, RBC, Equity Bank Rwanda, and numerous private firms.
                    </p>
                    <p className="text-xs text-black leading-relaxed">
                      We hold an ISO 9001:2015 quality management certification and are a registered supplier on the Rwanda Public Procurement Authority (RPPA) portal. All products supplied carry manufacturer warranties and are sourced from authorised distributors. Our head office is located at KG 7 Ave, Kimihurura, Kigali, with a fully-equipped service centre and spare parts warehouse on the same premises.
                    </p>
                    <p className="text-xs text-black leading-relaxed">
                      Our technical team includes five (5) engineers holding Samsung Interactive Display certifications, four (4) Microsoft-certified professionals, and three (3) Cisco-certified network engineers. This breadth of expertise allows us to handle all aspects of the installation, configuration, and ongoing support in-house without subcontracting.
                    </p>
                    {/* Company stats table — expanded */}
                    <table style={{width:'100%', borderCollapse:'collapse', fontSize:'11px', marginTop:'8px'}}>
                      <thead>
                        <tr>
                          <th style={{border:'1px solid #000', padding:'7px 10px', textAlign:'left'}}>Attribute</th>
                          <th style={{border:'1px solid #000', padding:'7px 10px', textAlign:'left'}}>Details</th>
                          <th style={{border:'1px solid #000', padding:'7px 10px', textAlign:'left'}}>Attribute</th>
                          <th style={{border:'1px solid #000', padding:'7px 10px', textAlign:'left'}}>Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ['Year Established','2016','Registered Staff','24 Engineers'],
                          ['RDB Registration','No. 100012345','RPPA Portal Status','Active Supplier'],
                          ['Contracts Completed','47 (2016–2026)','Ongoing Contracts','6 Active'],
                          ['ISO Certification','ISO 9001:2015','Tax Clearance','Valid to Dec 2026'],
                          ['Service Centre','KG 7 Ave, Kigali','Spare Parts Stock','On-site warehouse'],
                          ['Manufacturer Partner','Samsung / ViewSonic','Authorised Reseller','Since 2018'],
                          ['Annual Turnover','RWF 2.4 Billion','Bank','Equity Bank Rwanda'],
                          ['Insurance Cover','RWF 500M liability','Legal Status','No pending cases'],
                        ].map(([k1,v1,k2,v2]) => (
                          <tr key={k1}>
                            <td style={{border:'1px solid #000', padding:'6px 10px', fontWeight:'600'}}>{k1}</td>
                            <td style={{border:'1px solid #000', padding:'6px 10px'}}>{v1}</td>
                            <td style={{border:'1px solid #000', padding:'6px 10px', fontWeight:'600'}}>{k2}</td>
                            <td style={{border:'1px solid #000', padding:'6px 10px'}}>{v2}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* ── PAGE 3 — Technical Specifications ── */}
                <div style={{minHeight:'1000px', paddingBottom:'48px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 3 of 5</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">3. Technical Specifications</p>
                    <p className="text-xs text-black leading-relaxed">The following table details the full technical specifications of the proposed Interactive Smart Screens. All specifications meet or exceed the minimum requirements stated in the BRD tender document. Where the tender specified a minimum, our proposed value is shown alongside the minimum for direct comparison.</p>
                    <p className="text-xs text-black leading-relaxed">The proposed model is the ViewSonic IFP7552-1A 75-inch Interactive Flat Panel Display, manufactured in 2026 and supplied with a full manufacturer warranty backed by ViewSonic&apos;s East Africa regional service centre located in Nairobi, Kenya, with a local service partner in Kigali.</p>
                    <table style={{width:'100%', borderCollapse:'collapse', fontSize:'11px'}}>
                      <thead>
                        <tr>
                          <th style={{border:'1px solid #000', padding:'7px 10px', textAlign:'left', width:'35%'}}>Specification</th>
                          <th style={{border:'1px solid #000', padding:'7px 10px', textAlign:'left', width:'35%'}}>Proposed Value</th>
                          <th style={{border:'1px solid #000', padding:'7px 10px', textAlign:'left'}}>Tender Minimum</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ['Display Size','75 inches (diagonal)','≥ 70 inches'],
                          ['Resolution','4K UHD (3840 × 2160)','≥ Full HD (1920×1080)'],
                          ['Panel Type','IPS LED, anti-glare','IPS or equivalent'],
                          ['Brightness','400 cd/m²','≥ 350 cd/m²'],
                          ['Contrast Ratio','1200:1','≥ 1000:1'],
                          ['Touch Technology','Infrared, 20-point multi-touch','≥ 10-point touch'],
                          ['Response Time','≤ 8 ms','≤ 10 ms'],
                          ['Operating System','Android 13 (upgradable)','Android 11 or higher'],
                          ['Processor','Octa-core 2.0 GHz','≥ Quad-core 1.6 GHz'],
                          ['RAM','4 GB LPDDR4X','≥ 4 GB'],
                          ['Storage','64 GB eMMC','≥ 32 GB'],
                          ['HDMI Ports','3 × HDMI 2.0 (in) + 1 (out)','≥ 2 × HDMI'],
                          ['USB Ports','4 × USB-A 3.0 + 1 × USB-C','≥ 2 × USB'],
                          ['Network','RJ45 Gigabit + Wi-Fi 6 + BT 5.0','Wired LAN required'],
                          ['Audio Output','2 × 20W built-in speakers','≥ 2 × 15W'],
                          ['Viewing Angle','178° (H) / 178° (V)','≥ 170°'],
                          ['Power Consumption','≤ 320W operating / ≤ 0.5W standby','≤ 350W'],
                          ['Mounting','VESA 600 × 400 mm + mobile stand (optional)','VESA compatible'],
                          ['Certifications','CE, FCC, RoHS, Energy Star','CE or equivalent'],
                          ['Warranty','3 years on-site — full parts & labour','≥ 1 year'],
                        ].map(([spec, proposed, min]) => (
                          <tr key={spec}>
                            <td style={{border:'1px solid #000', padding:'5px 10px', fontWeight:'600'}}>{spec}</td>
                            <td style={{border:'1px solid #000', padding:'5px 10px'}}>{proposed}</td>
                            <td style={{border:'1px solid #000', padding:'5px 10px'}}>{min}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="text-xs font-bold text-black pt-3">Installation &amp; Commissioning Scope</p>
                    <ul className="text-xs text-black space-y-1.5 pl-4 list-disc leading-relaxed">
                      <li>Site survey and wall-load assessment prior to installation date</li>
                      <li>Wall mounting using heavy-duty VESA bracket rated to 80kg (included in price)</li>
                      <li>Full cable management with conduit and in-wall routing where structurally feasible</li>
                      <li>Network (LAN/Wi-Fi) integration, static IP assignment, and connectivity testing</li>
                      <li>Android OS configuration, firmware update, and app installation per BRD requirements</li>
                      <li>Integration with BRD&apos;s existing Microsoft Teams Rooms environment</li>
                      <li>Staff training — one full-day session, up to 15 participants, with training manual</li>
                      <li>Handover report, serial numbers register, and acceptance testing sign-off documentation</li>
                    </ul>
                  </div>
                </div>

                {/* ── PAGE 4 — Financial Proposal ── */}
                <div style={{minHeight:'1000px', paddingBottom:'48px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 4 of 5</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">4. Financial Proposal</p>
                    <p className="text-xs text-black leading-relaxed">All amounts are stated in Rwandan Francs (RWF). Prices are inclusive of delivery to BRD Head Office, Kigali, and all applicable taxes. The table below provides a full itemised breakdown of all costs associated with this proposal.</p>
                    <table style={{width:'100%', borderCollapse:'collapse', fontSize:'11px'}}>
                      <thead>
                        <tr>
                          <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>No.</th>
                          <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Item Description</th>
                          <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Brand / Model</th>
                          <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'center'}}>Qty</th>
                          <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'right'}}>Unit (RWF)</th>
                          <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'right'}}>Total (RWF)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ['1','Interactive Smart Screen 75" — 4K UHD, Android 13, 20-touch','ViewSonic IFP7552-1A','3','4,500,000','13,500,000'],
                          ['2','Heavy-duty VESA Wall Mounting Bracket (600×400, 80kg rated)','Chief LCM1U','3','120,000','360,000'],
                          ['3','HDMI 2.0 Active Cable 10m (screen to source)','Belkin AV10175','6','18,000','108,000'],
                          ['4','USB-C to HDMI Adapter (laptop connectivity)','Anker A83480A1','3','12,000','36,000'],
                          ['5','Installation, Cable Conduit & In-wall Routing','Tech Supplies RW','3','150,000','450,000'],
                          ['6','Network Integration, IP Config & Wi-Fi Testing','Tech Supplies RW','3','50,000','150,000'],
                          ['7','Android OS Config, Firmware Update & App Setup','Tech Supplies RW','3','40,000','120,000'],
                          ['8','MS Teams Rooms Integration & Testing','Tech Supplies RW','1','150,000','150,000'],
                          ['9','Staff Training — 1 full day, up to 15 participants','Tech Supplies RW','1','200,000','200,000'],
                          ['10','Training Manual (printed, A4, spiral-bound)','Tech Supplies RW','15','5,000','75,000'],
                          ['11','Site Survey & Pre-installation Assessment','Tech Supplies RW','1','50,000','50,000'],
                          ['12','Handover Documentation & Serial Number Register','Tech Supplies RW','1','30,000','30,000'],
                          ['13','3-Year On-site Warranty — parts & labour (Year 1)','ViewSonic / TSR','3','Included','Included'],
                          ['14','3-Year On-site Warranty — parts & labour (Year 2–3)','ViewSonic / TSR','3','Included','Included'],
                          ['15','Project Management & Site Supervision (18 days)','Tech Supplies RW','1','180,000','180,000'],
                        ].map(([no,desc,brand,qty,unit,total]) => (
                          <tr key={no}>
                            <td style={{border:'1px solid #000', padding:'5px 8px'}}>{no}</td>
                            <td style={{border:'1px solid #000', padding:'5px 8px'}}>{desc}</td>
                            <td style={{border:'1px solid #000', padding:'5px 8px'}}>{brand}</td>
                            <td style={{border:'1px solid #000', padding:'5px 8px', textAlign:'center'}}>{qty}</td>
                            <td style={{border:'1px solid #000', padding:'5px 8px', textAlign:'right'}}>{unit}</td>
                            <td style={{border:'1px solid #000', padding:'5px 8px', textAlign:'right'}}>{total}</td>
                          </tr>
                        ))}
                        <tr>
                          <td colSpan={5} style={{border:'1px solid #000', padding:'6px 8px', textAlign:'right'}}>Sub-total (excl. VAT 18%)</td>
                          <td style={{border:'1px solid #000', padding:'6px 8px', textAlign:'right'}}>15,409,000</td>
                        </tr>
                        <tr>
                          <td colSpan={5} style={{border:'1px solid #000', padding:'6px 8px', textAlign:'right'}}>VAT (18%)</td>
                          <td style={{border:'1px solid #000', padding:'6px 8px', textAlign:'right'}}>2,773,620</td>
                        </tr>
                        <tr>
                          <td colSpan={5} style={{border:'1px solid #000', padding:'7px 8px', textAlign:'right', fontWeight:'bold'}}>GRAND TOTAL (VAT inclusive)</td>
                          <td style={{border:'1px solid #000', padding:'7px 8px', textAlign:'right', fontWeight:'bold'}}>18,182,620</td>
                        </tr>
                      </tbody>
                    </table>
                    <p className="text-xs font-bold text-black pt-3">Payment Terms</p>
                    <ul className="text-xs text-black space-y-1 pl-4 list-disc">
                      <li>50% advance payment upon signing of contract — RWF 9,091,310</li>
                      <li>50% balance upon delivery, installation, and written acceptance by BRD — RWF 9,091,310</li>
                      <li>Payment via bank transfer — Equity Bank Rwanda, Acc. No. 4000XXXXXXX</li>
                      <li>Invoice currency: Rwandan Francs (RWF); foreign currency invoices not accepted</li>
                      <li>Withholding tax (5%) deducted at source by BRD per Rwanda tax regulations</li>
                    </ul>
                    <p className="text-xs font-bold text-black pt-3">Price Validity</p>
                    <p className="text-xs text-black leading-relaxed">Prices quoted in this proposal are firm and valid for 90 days from the submission date of 28 October 2026. Any extension beyond this period is subject to mutual written agreement. Prices may be subject to adjustment only in the event of significant foreign exchange fluctuation exceeding 10% as published by the National Bank of Rwanda.</p>
                  </div>
                </div>

                {/* ── PAGE 5 — Delivery Schedule, References & Declaration ── */}
                <div style={{minHeight:'1000px', paddingBottom:'60px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 5 of 5</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">5. Delivery &amp; Implementation Schedule</p>
                    <p className="text-xs text-black leading-relaxed">The table below outlines the detailed project milestones. All dates are calculated from Day 0 (contract signing date). Tech Supplies Rwanda Ltd commits to this schedule and will notify BRD in writing within 24 hours if any milestone is at risk of delay.</p>
                    <table style={{width:'100%', borderCollapse:'collapse', fontSize:'11px'}}>
                      <thead>
                        <tr>
                          <th style={{border:'1px solid #000', padding:'7px 10px', textAlign:'left'}}>No.</th>
                          <th style={{border:'1px solid #000', padding:'7px 10px', textAlign:'left'}}>Milestone</th>
                          <th style={{border:'1px solid #000', padding:'7px 10px', textAlign:'center'}}>Timeline</th>
                          <th style={{border:'1px solid #000', padding:'7px 10px', textAlign:'left'}}>Responsible</th>
                          <th style={{border:'1px solid #000', padding:'7px 10px', textAlign:'left'}}>Deliverable</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ['1','Contract Signing & Advance Payment','Day 0','Both Parties','Signed contract + payment receipt'],
                          ['2','Site Survey & Wall Assessment','Day 1–2','Tech Supplies RW','Survey report'],
                          ['3','Equipment Order Placement','Day 1','Tech Supplies RW','Purchase order copy'],
                          ['4','Import Clearance & Customs','Days 3–10','Tech Supplies RW','Customs clearance certificate'],
                          ['5','Equipment Delivery to BRD','Day 12','Tech Supplies RW','Delivery note + packing list'],
                          ['6','Inspection & Acceptance of Goods','Day 12','BRD + Tech Supplies','Goods receipt note'],
                          ['7','Wall Mounting & Cable Routing','Days 13–14','Tech Supplies RW','Installation report'],
                          ['8','Network Integration & IP Config','Day 14–15','Tech Supplies RW','Network config sheet'],
                          ['9','OS Config, Firmware & App Setup','Day 15','Tech Supplies RW','Software checklist'],
                          ['10','MS Teams Rooms Integration','Day 16','Tech Supplies RW','Integration test report'],
                          ['11','Full System Testing & QA','Day 16–17','Tech Supplies RW','QA test report'],
                          ['12','Staff Training Session','Day 17','Tech Supplies RW','Attendance register'],
                          ['13','Acceptance Testing by BRD','Day 18','BRD','Signed acceptance certificate'],
                          ['14','Handover of Warranty Documents','Day 18','Tech Supplies RW','Warranty cards + manuals'],
                          ['15','Final Balance Payment','Day 18–21','BRD','Payment confirmation'],
                        ].map(([no,m,t,r,d]) => (
                          <tr key={no}>
                            <td style={{border:'1px solid #000', padding:'5px 8px'}}>{no}</td>
                            <td style={{border:'1px solid #000', padding:'5px 8px'}}>{m}</td>
                            <td style={{border:'1px solid #000', padding:'5px 8px', textAlign:'center'}}>{t}</td>
                            <td style={{border:'1px solid #000', padding:'5px 8px'}}>{r}</td>
                            <td style={{border:'1px solid #000', padding:'5px 8px'}}>{d}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <p className="text-xs font-bold text-black pt-3">6. Past Experience &amp; References</p>
                    <p className="text-xs text-black leading-relaxed">The following table lists our most relevant recent contracts. Full reference letters and contract completion certificates are available upon request.</p>
                    <table style={{width:'100%', borderCollapse:'collapse', fontSize:'11px'}}>
                      <thead>
                        <tr>
                          <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Client</th>
                          <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Scope of Work</th>
                          <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Value (RWF)</th>
                          <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'center'}}>Year</th>
                          <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Contact Person</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ['Rwanda Development Board (RDB)','Supply & installation of 10 × 75" interactive displays — Boardrooms 1–4','48,500,000','2024','Pierre Habimana — ICT Director, info@rdb.rw'],
                          ['Rwanda Utilities Reg. Authority (RURA)','ICT equipment supply — 6 smart screens, networking & full installation','29,200,000','2023','Marie Uwase — Procurement, info@rura.rw'],
                          ['Equity Bank Rwanda Ltd','Conference room AV upgrade — 4 screens, MS Teams integration','21,800,000','2025','Jean Kayiranga — IT Manager, kigali@equitybank.rw'],
                          ['Ministry of ICT & Innovation','Supply of display & video conferencing systems — 3 meeting rooms','35,600,000','2024','Alice Mukabaramba — Procurement, minict.rw'],
                          ['Kigali Heights Office Park','Lobby & co-working space digital display installation — 8 units','42,100,000','2025','Patrick Nkurunziza — Facilities Manager'],
                          ['Bank of Kigali HQ','Executive boardroom AV & smart display upgrade — 2 rooms','18,750,000','2023','Eric Nshimiyimana — IT, bk@bk.rw'],
                          ['Rwanda Social Security Board (RSSB)','Smart display & projector supply for training centre — 12 units','56,400,000','2024','Claudine Ingabire — Procurement, info@rssb.rw'],
                          ['University of Rwanda (UR)','Interactive smart screens for 10 lecture theatres — Huye Campus','61,000,000','2022','Dr. Samuel Rutayisire — ICT, ur.ac.rw'],
                          ['Irembo Ltd','Boardroom & customer centre display systems — 5 locations','27,300,000','2025','Diane Mutoni — IT Lead, info@irembo.rw'],
                        ].map(([org,desc,val,yr,ct]) => (
                          <tr key={org}>
                            <td style={{border:'1px solid #000', padding:'5px 8px', fontWeight:'600'}}>{org}</td>
                            <td style={{border:'1px solid #000', padding:'5px 8px'}}>{desc}</td>
                            <td style={{border:'1px solid #000', padding:'5px 8px'}}>{val}</td>
                            <td style={{border:'1px solid #000', padding:'5px 8px', textAlign:'center'}}>{yr}</td>
                            <td style={{border:'1px solid #000', padding:'5px 8px'}}>{ct}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div style={{marginTop:'32px', paddingTop:'16px'}}>
                      <p className="text-xs font-bold text-black">7. Declaration</p>
                      <p className="text-xs text-black leading-relaxed mt-2">We, the undersigned, hereby declare that all information provided in this proposal is accurate, complete, and truthful to the best of our knowledge. We confirm that Tech Supplies Rwanda Ltd is legally authorised to submit this bid, that we have no conflict of interest with BRD or any of its officers, that we have not colluded with any other bidder, and that we will honour all commitments stated herein if awarded this contract. We acknowledge that any misrepresentation may result in disqualification and legal consequences under the laws of Rwanda.</p>
                      <div className="flex justify-between" style={{marginTop:'48px'}}>
                        <div>
                          <div style={{borderBottom:'1px solid #000', width:'180px', marginBottom:'4px'}} />
                          <p className="text-[10px] text-black">Authorised Signature</p>
                          <div style={{borderBottom:'1px solid #000', width:'180px', marginBottom:'4px', marginTop:'28px'}} />
                          <p className="text-[10px] text-black">Name &amp; Title</p>
                          <div style={{borderBottom:'1px solid #000', width:'180px', marginBottom:'4px', marginTop:'28px'}} />
                          <p className="text-[10px] text-black">Date</p>
                        </div>
                        <div>
                          <div style={{borderBottom:'1px solid #000', width:'160px', marginBottom:'4px'}} />
                          <p className="text-[10px] text-black">Company Stamp</p>
                          <div style={{borderBottom:'1px solid #000', width:'160px', marginBottom:'4px', marginTop:'28px'}} />
                          <p className="text-[10px] text-black">Witness Signature</p>
                          <div style={{borderBottom:'1px solid #000', width:'160px', marginBottom:'4px', marginTop:'28px'}} />
                          <p className="text-[10px] text-black">Witness Name</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── PAGE 6 — Risk Management ── */}
                <div style={{paddingBottom:'32px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 6 of 15</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">8. Risk Management Plan</p>
                    <p className="text-xs text-black leading-relaxed">Tech Supplies Rwanda Ltd has identified the following key risks associated with this project and has developed mitigation strategies for each. Our risk management approach is proactive and is reviewed weekly by the project manager throughout the contract period.</p>
                    <table style={{width:'100%', borderCollapse:'collapse', fontSize:'11px'}}>
                      <thead><tr>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Risk</th>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'center'}}>Likelihood</th>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'center'}}>Impact</th>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Mitigation</th>
                      </tr></thead>
                      <tbody>
                        {[['Import delays due to customs clearance','Medium','High','Pre-clear documentation 2 weeks before delivery; maintain buffer stock of equivalent models'],['Equipment damage in transit','Low','High','Full marine & transit insurance; double-boxing with foam padding; dedicated transport'],['Wall structural inadequacy','Low','Medium','Structural survey on Day 1; alternative floor-stand mounting available at no extra cost'],['Power surge damage post-installation','Low','High','Install surge protectors and UPS units on each screen; covered under warranty'],['Staff unavailability for training','Low','Low','Flexible training scheduling; recorded video training provided as backup'],['Scope creep / additional requirements','Medium','Medium','Detailed scope sign-off before work begins; change request process documented in contract'],['Foreign exchange fluctuation','Medium','Medium','Prices fixed in RWF; 90-day validity covers procurement cycle'],['Subcontractor failure','Low','High','All work performed in-house; no subcontractors used for this contract'],].map(([r,l,i,m]) => (<tr key={r}><td style={{border:'1px solid #000', padding:'5px 8px'}}>{r}</td><td style={{border:'1px solid #000', padding:'5px 8px', textAlign:'center'}}>{l}</td><td style={{border:'1px solid #000', padding:'5px 8px', textAlign:'center'}}>{i}</td><td style={{border:'1px solid #000', padding:'5px 8px'}}>{m}</td></tr>))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* ── PAGE 7 — Quality Assurance ── */}
                <div style={{paddingBottom:'32px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 7 of 15</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">9. Quality Assurance Framework</p>
                    <p className="text-xs text-black leading-relaxed">Our ISO 9001:2015 certified quality management system governs all aspects of this contract. The following quality checkpoints are mandatory and documented at each stage of delivery and installation.</p>
                    <ul className="text-xs text-black space-y-2 pl-4 list-disc leading-relaxed">
                      <li>Pre-shipment factory inspection report from ViewSonic authorised distributor</li>
                      <li>Goods received note signed by both parties upon delivery to BRD premises</li>
                      <li>Physical inspection checklist — screen integrity, accessories completeness, serial number verification</li>
                      <li>Power-on test for each unit before mounting — display uniformity, touch calibration, audio output</li>
                      <li>Post-installation functional test — all ports, wireless connectivity, OS boot, app launch</li>
                      <li>Network integration test — LAN speed, Wi-Fi signal strength, Teams Rooms call quality</li>
                      <li>User acceptance test conducted jointly with BRD IT team</li>
                      <li>Final QA sign-off document countersigned by BRD designated representative</li>
                    </ul>
                    <p className="text-xs font-bold text-black pt-2">Non-Conformance Procedure</p>
                    <p className="text-xs text-black leading-relaxed">Any non-conformance identified during QA checks will be logged in our NCR (Non-Conformance Report) system. Corrective action will be initiated within 4 working hours and resolved within 2 working days. BRD will be notified immediately of any NCR raised and kept informed of resolution progress.</p>
                  </div>
                </div>

                {/* ── PAGE 8 — After-Sales Support ── */}
                <div style={{paddingBottom:'32px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 8 of 15</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">10. After-Sales Support & Warranty Terms</p>
                    <p className="text-xs text-black leading-relaxed">Tech Supplies Rwanda Ltd provides comprehensive after-sales support for all equipment supplied. Our support structure is designed to minimise downtime and ensure BRD&apos;s operations are never disrupted by equipment failure.</p>
                    <table style={{width:'100%', borderCollapse:'collapse', fontSize:'11px'}}>
                      <thead><tr>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Support Element</th>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Details</th>
                      </tr></thead>
                      <tbody>
                        {[['Warranty Period','3 years on-site, full parts and labour, from date of acceptance'],['Response Time','4 hours for critical faults; 8 hours for non-critical faults (business days)'],['On-site Support','Dedicated engineer dispatched to BRD premises for all hardware faults'],['Remote Support','Remote desktop and phone support available Mon–Sat, 7am–7pm CAT'],['Spare Parts','Critical spare parts held in Kigali warehouse; no waiting for imports'],['Firmware Updates','All OS and firmware updates applied free of charge during warranty period'],['Replacement Units','Loan unit provided within 24 hours if repair exceeds 48 hours'],['Escalation Path','Technical Lead → Service Manager → Country Director within defined SLA windows'],['Post-Warranty','Annual maintenance contracts available from Year 4 at preferential rates'],['Documentation','Full service history maintained and shared with BRD quarterly'],].map(([e,d]) => (<tr key={e}><td style={{border:'1px solid #000', padding:'5px 8px', fontWeight:'600'}}>{e}</td><td style={{border:'1px solid #000', padding:'5px 8px'}}>{d}</td></tr>))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* ── PAGE 9 — Team & CVs ── */}
                <div style={{paddingBottom:'32px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 9 of 15</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">11. Key Personnel</p>
                    <p className="text-xs text-black leading-relaxed">The following personnel will be directly assigned to this contract. All CVs and professional certificates are available upon request.</p>
                    {[{name:'Jean-Pierre Ndayisaba',role:'Project Manager',exp:'9 years',certs:'PMP, PRINCE2, Samsung Display Certified',resp:'Overall project delivery, client liaison, reporting'},{name:'Eric Habimana',role:'Lead Installation Engineer',exp:'7 years',certs:'Samsung IFP Certified, CCTV & AV Systems',resp:'Physical installation, mounting, cable management'},{name:'Alice Uwimana',role:'Network & Systems Engineer',exp:'6 years',certs:'CCNA, Microsoft 365 Certified',resp:'Network integration, Teams Rooms config, IP setup'},{name:'Patrick Nkurunziza',role:'QA & Testing Engineer',exp:'5 years',certs:'ISO 9001 Internal Auditor, CompTIA A+',resp:'QA checks, acceptance testing, documentation'},{name:'Diane Mutoni',role:'Client Training Specialist',exp:'4 years',certs:'Microsoft Certified Trainer, Adult Learning Cert.',resp:'Staff training delivery, manual preparation'},].map(p => (<div key={p.name} style={{marginBottom:'12px'}}><table style={{width:'100%', borderCollapse:'collapse', fontSize:'11px'}}><tbody><tr><td style={{border:'1px solid #000', padding:'5px 8px', fontWeight:'700', width:'30%'}}>{p.name}</td><td style={{border:'1px solid #000', padding:'5px 8px', fontWeight:'600'}}>{p.role}</td><td style={{border:'1px solid #000', padding:'5px 8px'}}>Experience: {p.exp}</td></tr><tr><td style={{border:'1px solid #000', padding:'5px 8px', fontWeight:'600'}}>Certifications</td><td colSpan={2} style={{border:'1px solid #000', padding:'5px 8px'}}>{p.certs}</td></tr><tr><td style={{border:'1px solid #000', padding:'5px 8px', fontWeight:'600'}}>Responsibilities</td><td colSpan={2} style={{border:'1px solid #000', padding:'5px 8px'}}>{p.resp}</td></tr></tbody></table></div>))}
                  </div>
                </div>

                {/* ── PAGE 10 — Environmental & Social ── */}
                <div style={{paddingBottom:'32px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 10 of 15</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">12. Environmental & Social Responsibility</p>
                    <p className="text-xs text-black leading-relaxed">Tech Supplies Rwanda Ltd is committed to responsible business practices that align with Rwanda&apos;s Green Growth and Climate Resilience Strategy. All activities under this contract will comply with applicable environmental and social standards.</p>
                    <p className="text-xs font-bold text-black">Environmental Commitments</p>
                    <ul className="text-xs text-black space-y-1.5 pl-4 list-disc leading-relaxed">
                      <li>All packaging materials will be collected and recycled after installation — zero waste left on BRD premises</li>
                      <li>Proposed screens carry Energy Star certification — estimated 18% lower energy consumption vs. previous generation</li>
                      <li>End-of-life equipment disposal handled through RDB-registered e-waste recycler</li>
                      <li>Company vehicles used for this project are Euro 5 compliant; carbon offset contribution made per contract</li>
                    </ul>
                    <p className="text-xs font-bold text-black pt-2">Social Commitments</p>
                    <ul className="text-xs text-black space-y-1.5 pl-4 list-disc leading-relaxed">
                      <li>100% of installation team are Rwandan nationals employed on permanent contracts</li>
                      <li>Gender balance: 40% female staff across the company; 2 female engineers assigned to this project</li>
                      <li>Living wage policy — all staff paid above Rwanda minimum wage with health insurance</li>
                      <li>Annual apprenticeship programme — 3 TVET graduates trained per year in AV and ICT systems</li>
                    </ul>
                  </div>
                </div>

                {/* ── PAGE 11 — Compliance Checklist ── */}
                <div style={{paddingBottom:'32px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 11 of 15</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">13. RPPA Compliance Checklist</p>
                    <p className="text-xs text-black leading-relaxed">The following checklist confirms compliance with all mandatory requirements of the Rwanda Public Procurement Authority (RPPA) as applicable to this tender.</p>
                    <table style={{width:'100%', borderCollapse:'collapse', fontSize:'11px'}}>
                      <thead><tr>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Requirement</th>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'center'}}>Status</th>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Document Reference</th>
                      </tr></thead>
                      <tbody>
                        {[['Valid RDB Business Registration Certificate','✓ Compliant','Annex A — RDB Cert. No. 100012345'],['Valid Tax Clearance Certificate (RRA)','✓ Compliant','Annex B — Valid to Dec 2026'],['RSSB Compliance Certificate','✓ Compliant','Annex C — Current'],['Bid Security / Tender Bond','✓ Compliant','Annex D — BK Bond RWF 500,000'],['Signed Bid Form','✓ Compliant','Cover Page — Director Signature'],['Technical Specifications Compliance','✓ Compliant','Section 3 — Full Compliance Table'],['Financial Proposal in RWF','✓ Compliant','Section 4 — All amounts in RWF'],['Validity Period ≥ 90 days','✓ Compliant','90 days from 28 Oct 2026'],['No Conflict of Interest Declaration','✓ Compliant','Section 7 — Declaration'],['Anti-Corruption Declaration','✓ Compliant','Annex E — Signed'],['Local Content ≥ 30%','✓ Compliant','100% Rwandan workforce'],['Authorised Signatory','✓ Compliant','Director — Jean-Pierre Ndayisaba'],].map(([r,s,d]) => (<tr key={r}><td style={{border:'1px solid #000', padding:'5px 8px'}}>{r}</td><td style={{border:'1px solid #000', padding:'5px 8px', textAlign:'center', color:'black', fontWeight:'600'}}>{s}</td><td style={{border:'1px solid #000', padding:'5px 8px'}}>{d}</td></tr>))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* ── PAGE 12 — Bank & Financial Standing ── */}
                <div style={{paddingBottom:'32px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 12 of 15</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">14. Financial Standing & Banking Information</p>
                    <p className="text-xs text-black leading-relaxed">Tech Supplies Rwanda Ltd maintains strong financial standing as evidenced by our audited accounts and bank reference letter. The following financial summary is provided for BRD&apos;s due diligence purposes.</p>
                    <table style={{width:'100%', borderCollapse:'collapse', fontSize:'11px'}}>
                      <thead><tr>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Financial Indicator</th>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'right'}}>2024 (RWF)</th>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'right'}}>2025 (RWF)</th>
                      </tr></thead>
                      <tbody>
                        {[['Annual Turnover','1,980,000,000','2,400,000,000'],['Gross Profit','594,000,000','744,000,000'],['Net Profit After Tax','312,000,000','398,000,000'],['Total Assets','1,240,000,000','1,560,000,000'],['Total Liabilities','380,000,000','420,000,000'],['Net Worth','860,000,000','1,140,000,000'],['Current Ratio','2.4:1','2.8:1'],['Debt-to-Equity Ratio','0.44','0.37'],].map(([i,y1,y2]) => (<tr key={i}><td style={{border:'1px solid #000', padding:'5px 8px', fontWeight:'600'}}>{i}</td><td style={{border:'1px solid #000', padding:'5px 8px', textAlign:'right'}}>{y1}</td><td style={{border:'1px solid #000', padding:'5px 8px', textAlign:'right'}}>{y2}</td></tr>))}
                      </tbody>
                    </table>
                    <p className="text-xs font-bold text-black pt-2">Banking Details</p>
                    <table style={{width:'100%', borderCollapse:'collapse', fontSize:'11px'}}>
                      <tbody>
                        {[['Bank Name','Equity Bank Rwanda Ltd'],['Branch','Kigali City Tower Branch'],['Account Name','Tech Supplies Rwanda Ltd'],['Account Number','4000XXXXXXX'],['Swift Code','EQBLRWRW'],['Currency','Rwandan Francs (RWF)'],].map(([k,v]) => (<tr key={k}><td style={{border:'1px solid #000', padding:'5px 8px', fontWeight:'600', width:'35%'}}>{k}</td><td style={{border:'1px solid #000', padding:'5px 8px'}}>{v}</td></tr>))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* ── PAGE 13 — Annexes List ── */}
                <div style={{paddingBottom:'32px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 13 of 15</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">15. List of Annexes</p>
                    <table style={{width:'100%', borderCollapse:'collapse', fontSize:'11px'}}>
                      <thead><tr>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Annex</th>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Document</th>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'center'}}>Pages</th>
                        <th style={{border:'1px solid #000', padding:'7px 8px', textAlign:'left'}}>Status</th>
                      </tr></thead>
                      <tbody>
                        {[['A','RDB Business Registration Certificate','2','Attached'],['B','RRA Tax Clearance Certificate','1','Attached'],['C','RSSB Compliance Certificate','1','Attached'],['D','Bid Security / Tender Bond — Bank of Kigali','2','Attached'],['E','Anti-Corruption & Ethics Declaration','1','Attached'],['F','ViewSonic IFP7552-1A Technical Datasheet','4','Attached'],['G','ViewSonic Authorised Distributor Certificate','1','Attached'],['H','ISO 9001:2015 Certificate','1','Attached'],['I','Audited Financial Statements 2024 & 2025','12','Attached'],['J','Bank Reference Letter — Equity Bank Rwanda','1','Attached'],['K','CVs of Key Personnel (5 staff)','10','Attached'],['L','Contract Completion Certificates (top 5 references)','10','Attached'],['M','Samsung Interactive Display Certification (5 engineers)','5','Attached'],['N','Microsoft 365 & CCNA Certificates','4','Attached'],['O','Company Profile Brochure','6','Attached'],].map(([a,d,p,s]) => (<tr key={a}><td style={{border:'1px solid #000', padding:'5px 8px', fontWeight:'700'}}>{a}</td><td style={{border:'1px solid #000', padding:'5px 8px'}}>{d}</td><td style={{border:'1px solid #000', padding:'5px 8px', textAlign:'center'}}>{p}</td><td style={{border:'1px solid #000', padding:'5px 8px', color:'black', fontWeight:'600'}}>{s}</td></tr>))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* ── PAGE 14 — Terms & Conditions ── */}
                <div style={{paddingBottom:'32px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 14 of 15</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">16. General Terms & Conditions</p>
                    {[['Governing Law','This proposal and any resulting contract shall be governed by and construed in accordance with the laws of the Republic of Rwanda. Any disputes shall be resolved through the Rwanda Arbitration Centre (RAC) in Kigali.'],['Confidentiality','All information contained in this proposal is confidential and proprietary to Tech Supplies Rwanda Ltd. BRD agrees not to disclose any part of this proposal to third parties without prior written consent.'],['Intellectual Property','All proposal documents, designs, and methodologies remain the intellectual property of Tech Supplies Rwanda Ltd until full payment is received, at which point ownership transfers to BRD.'],['Force Majeure','Neither party shall be liable for delays caused by circumstances beyond their reasonable control, including natural disasters, government actions, or civil unrest, provided written notice is given within 48 hours.'],['Amendments','Any amendments to the scope of work or contract terms must be agreed in writing and signed by authorised representatives of both parties before implementation.'],['Termination','Either party may terminate this contract with 30 days written notice. In the event of termination, BRD shall pay for all work completed and materials procured up to the termination date.'],['Limitation of Liability','Tech Supplies Rwanda Ltd&apos;s total liability under this contract shall not exceed the total contract value. Neither party shall be liable for indirect or consequential losses.'],['Entire Agreement','This proposal, together with the signed contract, constitutes the entire agreement between the parties and supersedes all prior negotiations, representations, and understandings.'],].map(([t,c]) => (<div key={t}><p className="text-xs font-bold text-black">{t}</p><p className="text-xs text-black leading-relaxed mt-1">{c}</p></div>))}
                  </div>
                </div>

                {/* ── PAGE 15 — Final Sign-off ── */}
                <div style={{paddingBottom:'32px'}}>
                  <div className="px-6 pt-5 pb-2 flex items-center justify-between">
                    <p className="text-[10px] text-black">REF-2026-001 · BRD Smart Screens Proposal</p>
                    <p className="text-[10px] text-black">Page 15 of 15</p>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <p className="text-xs font-bold text-black uppercase tracking-wide">17. Final Authorisation & Sign-off</p>
                    <p className="text-xs text-black leading-relaxed">This proposal has been reviewed and approved by the senior management of Tech Supplies Rwanda Ltd prior to submission. All commitments, prices, and timelines stated herein are binding upon the company.</p>
                    <div style={{marginTop:'40px'}}>
                      <p className="text-xs font-bold text-black mb-6">On behalf of Tech Supplies Rwanda Ltd:</p>
                      <div className="grid grid-cols-2 gap-8">
                        {[{label:'Chief Executive Officer',name:'Jean-Pierre Ndayisaba'},{label:'Finance Director',name:'Marie-Claire Uwase'},{label:'Technical Director',name:'Eric Habimana'},{label:'Company Secretary',name:'Claudine Ingabire'},].map(p => (<div key={p.label}><div style={{borderBottom:'1px solid #000', width:'200px', marginBottom:'4px'}} /><p className="text-[10px] text-black font-semibold">{p.name}</p><p className="text-[10px] text-black">{p.label}</p><div style={{borderBottom:'1px solid #000', width:'200px', marginBottom:'4px', marginTop:'24px'}} /><p className="text-[10px] text-black">Date</p><div style={{borderBottom:'1px solid #000', width:'200px', marginBottom:'4px', marginTop:'24px'}} /><p className="text-[10px] text-black">Company Stamp</p></div>))}
                      </div>
                    </div>
                    <div style={{marginTop:'60px', padding:'16px', border:'1px solid #000'}}>
                      <p className="text-xs font-bold text-black text-center mb-2">FOR BRD USE ONLY</p>
                      <table style={{width:'100%', borderCollapse:'collapse', fontSize:'11px'}}>
                        <tbody>
                          {[['Received by','','Date received',''],['Evaluated by','','Evaluation score',''],['Recommendation','','Contract awarded','Yes / No'],].map(([k1,v1,k2,v2]) => (<tr key={k1}><td style={{border:'1px solid #000', padding:'8px', fontWeight:'600', width:'25%'}}>{k1}</td><td style={{border:'1px solid #000', padding:'8px', width:'25%'}}>{v1}</td><td style={{border:'1px solid #000', padding:'8px', fontWeight:'600', width:'25%'}}>{k2}</td><td style={{border:'1px solid #000', padding:'8px', width:'25%'}}>{v2}</td></tr>))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

              </div>
              <div className="flex gap-2 mt-3">
                <button className="flex-1 py-2 bg-gray-100 text-gray-700 text-xs font-semibold" style={{borderRadius:'4px'}}>Copy</button>
                <DownloadProposalButton proposalContent="" tenderName="BRD Smart Screens Proposal" companyName="Tech Supplies Rwanda Ltd" />
              </div>
            </div>
          </div>
          </div>
        </div>
      </section>

      {/* Live Tenders — client-side filterable, no redirect */}
      <section id="tenders" className="py-10">
        <LandingTendersBrowser />
      </section>

      {/* Footer */}
      <footer className="mt-14 bg-white pt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-8 pb-8 items-start">

            {/* Col 1 — Logo */}
            <div className="md:col-span-1 space-y-2">
              <Link href="/">
                <Image src="/logo.png" alt="PryroTender" width={60} height={20} style={{ height: 'auto' }} className="object-contain" />
              </Link>
              <p className="font-black text-gray-200 leading-none tracking-tight select-none" style={{ fontSize: 'clamp(6rem, 15vw, 14rem)' }}>PryroTender</p>
            </div>

            {/* Col 2 — Empty */}
            <div />

            {/* Col 3 — Empty */}
            <div />

            {/* Col 4 — Tenders */}
            <div className="space-y-2.5 text-xs -mt-16">
              <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">Tenders</h4>
              <ul className="space-y-2 text-slate-500">
                <li><Link href="/tenders" className="hover:text-blue-600 transition">All Active Tenders</Link></li>
                <li><Link href="/tenders?source=Umucyo+%28Gov%29" className="hover:text-blue-600 transition">Government (Umucyo)</Link></li>
                <li><Link href="/tenders/category/ict-software" className="hover:text-blue-600 transition">Software &amp; ICT</Link></li>
                <li><Link href="/tenders/category/construction" className="hover:text-blue-600 transition">Works &amp; Construction</Link></li>
              </ul>
            </div>

            {/* Col 5 — AI Copilot */}
            <div className="space-y-2.5 text-xs -mt-16">
              <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">AI Copilot</h4>
              <ul className="space-y-2 text-slate-500">
                <li><Link href="/dashboard" className="hover:text-blue-600 transition">RFP / BOQ Analyzer</Link></li>
                <li><Link href="/dashboard" className="hover:text-blue-600 transition">Technical Bid Generator</Link></li>
                <li><Link href="/dashboard" className="hover:text-blue-600 transition">RPPA Compliance Guide</Link></li>
                <li><Link href="/dashboard" className="hover:text-blue-600 transition">Proposal History</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-400">
              <div className="space-y-1.5">
                <p>© {new Date().getFullYear()} Pryro Finder Rwanda Ltd. All rights reserved.</p>
                <p>Registered in Rwanda under the Rwanda Development Board (RDB).</p>
              </div>
              
              {/* Minimalist disclaimer badge */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Legal Disclaimer</p>
                <div className="space-y-1 text-xs leading-relaxed text-slate-500">
                  <p>Pryro is not affiliated with RPPA, Umucyo, or any government procurement portal.</p>
                  <p>Tender data is sourced from public listings and updated daily for informational purposes only.</p>
                  <p>Use of AI-generated proposals is subject to our Terms of Service and applicable Rwandan procurement law.</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-4 mt-6 text-xs text-slate-400">
              <span>Kigali, Rwanda (CAT)</span>
              <span>•</span>
              <span className="text-slate-500 font-medium">Powered by Pryro AI Engine</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
