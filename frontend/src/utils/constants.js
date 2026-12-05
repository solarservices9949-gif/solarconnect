export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Bihar',
  'Delhi',
  'Gujarat',
  'Haryana',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'West Bengal',
  'Other',
];

export const DISCOM_OPTIONS = [
  'MSEDCL (Mahavitaran)',
  'BESCOM (Bangalore)',
  'Tata Power',
  'Adani Electricity Mumbai',
  'BSES Rajdhani / Yamuna',
  'UGVCL / MGVCL / PGVCL / DGVCL',
  'Torrent Power',
  'TANGEDCO (Tamil Nadu)',
  'TSSPDCL / TSNPDCL',
  'UPPCL (Madhyanchal / Pashchimanchal / Dakshinanchal / Purvanchal)',
  'JVVNL / AVVNL / JdVVNL (Rajasthan)',
  'KSEB (Kerala)',
  'PSPCL (Punjab)',
  'DHBVN / UHBVN (Haryana)',
  'CESC / WBSEDCL (West Bengal)',
  'Other State DISCOM',
];

export const CAPACITY_OPTIONS = [1, 2, 3, 5, 10];

export const SYSTEM_TYPES = [
  {
    value: 'On-Grid',
    title: 'On-Grid (Grid-Tied)',
    desc: 'Connected to your DISCOM net meter. Maximum ROI and eligible for residential PM Surya Ghar central subsidy.',
  },
  {
    value: 'Hybrid',
    title: 'Hybrid (Grid + Battery)',
    desc: 'Combines net-metering savings with LiFePO4 battery backup during grid outages.',
  },
  {
    value: 'Off-Grid',
    title: 'Off-Grid (Standalone)',
    desc: 'Independent solar + battery system ideal for remote areas or sites with frequent power cuts.',
  },
];

export const PROPERTY_TYPES = [
  'Residential Independent House',
  'Residential Apartment / Housing Society (RWA)',
  'Commercial / Retail / Office',
  'Institutional / School / Clinic',
  'Agricultural / Farm',
];

export const ROOFTOP_OPTIONS = [
  'Own Clear RCC Rooftop',
  'Own Sloped / Metal Sheet Roof',
  'Shared / Rented Rooftop (with NOC)',
  'Ground / Carport Mount Space',
  'Needs Engineering Assessment',
];

export const INSTALLATION_READINESS_OPTIONS = [
  'Planning New Installation',
  'Site Survey Done',
  'Existing System – Registration / Expansion',
];

export const APPLICATION_STATUSES = [
  'Submitted',
  'Under Verification',
  'Documents Required',
  'Approved',
  'Installation in Progress',
  'Installation Completed',
  'Rejected',
];

export const STATUS_BADGE_STYLES = {
  Submitted: 'bg-slate-100 text-slate-800 border-slate-300',
  'Under Verification': 'bg-amber-50 text-amber-800 border-amber-300',
  'Documents Required': 'bg-orange-50 text-orange-800 border-orange-300',
  Approved: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  'Installation in Progress': 'bg-sky-50 text-sky-800 border-sky-300',
  'Installation Completed': 'bg-green-100 text-green-900 border-green-400',
  Rejected: 'bg-rose-50 text-rose-800 border-rose-300',
};

export const SUBSIDY_CHECKLIST = [
  {
    id: 'bill',
    title: 'Latest Electricity Bill (Last 3 Months)',
    detail: 'Must clearly show your Consumer Number, Sanctioned Load, and DISCOM name matching the applicant/property.',
  },
  {
    id: 'identity',
    title: 'Identity Proof (Aadhaar Card / PAN / Voter ID)',
    detail: 'Government-issued photo ID of the electricity connection holder.',
  },
  {
    id: 'address',
    title: 'Property Ownership / Address Proof',
    detail: 'Property tax receipt, index II, sale deed, or NOC if rooftop is shared.',
  },
  {
    id: 'bank',
    title: 'Bank Account & Cancelled Cheque (for DBT)',
    detail: 'Required on the official National Portal (pmsuryaghar.gov.in) for direct subsidy credit.',
  },
  {
    id: 'rooftop',
    title: 'Clear Rooftop Photos & Shade-Free Area',
    detail: 'Approx. 80–100 sq.ft of shadow-free roof area per kW of solar capacity.',
  },
];

export const FAQ_ITEMS = [
  {
    q: 'Is SolarConnect a government portal or affiliated with PM Surya Ghar?',
    a: 'No. SolarConnect is an independent solar registration, engineering, and installation platform. We help customers prepare documents, size systems, track DISCOM workflows, and guide them on applying for subsidies—while official government subsidies must be applied for directly on https://pmsuryaghar.gov.in/ and are subject to government eligibility.',
  },
  {
    q: 'How much subsidy is available under PM Surya Ghar: Muft Bijli Yojana?',
    a: 'For eligible residential grid-connected rooftop solar installations, central financial assistance is ₹30,000 per kW up to 2 kW, and ₹18,000 for additional capacity up to 3 kW, capped at ₹78,000 for 3 kW and above (subject to official rules and DISCOM approval).',
  },
  {
    q: 'How much roof space do I need for a 3 kW or 5 kW solar system?',
    a: 'Typically 80–100 sq.ft of shadow-free rooftop area is needed per kW using high-efficiency Mono-PERC or TOPCon modules. A 3 kW system needs around 260–300 sq.ft, and a 5 kW system needs 420–500 sq.ft.',
  },
  {
    q: 'What is the difference between On-Grid, Hybrid, and Off-Grid solar?',
    a: 'On-Grid connects to the utility grid via net metering to slash electricity bills and qualifies for residential subsidies. Hybrid adds battery backup for power outages while staying grid-tied. Off-Grid works independently with batteries in areas without reliable grid supply.',
  },
  {
    q: 'How long does installation and net metering take?',
    a: 'Physical rooftop installation usually takes 2–4 days once engineering approval is complete. End-to-end DISCOM feasibility, installation, and bi-directional net-meter commissioning typically takes 2–4 weeks depending on your local utility.',
  },
  {
    q: 'Can I book maintenance or panel cleaning if my system was installed elsewhere?',
    a: 'Yes! Through our Installation Services page, anyone can book solar panel cleaning, preventive maintenance, inverter diagnostics, system inspection, or capacity upgrades.',
  },
];

export function formatINR(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}
