// Generates the fictional demo workspace in data/*.json.
//   node scripts/generate-demo-data.mjs        (or: npm run demo:reset)
// Seeded, so every run produces the same dataset. Product names, categories, descriptions and photos are
// Techmeland's real catalogue; everything else (prices, stock, customers, orders…) is invented demo data.
import { writeFileSync, mkdirSync } from "node:fs";

const TODAY = new Date("2026-12-12T09:00:00+01:00");
const DAY = 86_400_000;

/* ---------- seeded random ---------- */
let seed = 20261212;
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const int = (a, b) => Math.floor(rnd() * (b - a + 1)) + a;
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const weighted = (pairs) => { const t = pairs.reduce((s, [, w]) => s + w, 0); let r = rnd() * t; for (const [v, w] of pairs) { if ((r -= w) <= 0) return v; } return pairs[0][0]; };
const daysAgo = (d, h = int(8, 18)) => { const x = new Date(TODAY.getTime() - d * DAY); x.setHours(h, int(0, 59), 0, 0); return x.toISOString(); };
const daysAhead = (d) => new Date(TODAY.getTime() + d * DAY).toISOString().slice(0, 10);
const pad = (n, w = 4) => String(n).padStart(w, "0");
const roundTo = (n, step) => Math.round(n / step) * step;
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const phoneNg = () => `+234 ${pick(["803", "805", "806", "807", "809", "810", "813", "816", "703", "706", "802", "808"])} ${int(100, 999)} ${int(1000, 9999)}`;
const phoneGh = () => `+233 ${pick(["24", "20", "54", "55", "27"])} ${int(100, 999)} ${int(1000, 9999)}`;

/* ---------- team ---------- */
const team = [
  { id: "u_chidi", name: "Chidi Nwosu", role: "Head of Sales", email: "chidi@techmeland.demo" },
  { id: "u_funmi", name: "Funmilayo Adeyemi", role: "Account Executive", email: "funmi@techmeland.demo" },
  { id: "u_emeka", name: "Emeka Obi", role: "Account Executive", email: "emeka@techmeland.demo" },
  { id: "u_zainab", name: "Zainab Yusuf", role: "Business Development", email: "zainab@techmeland.demo" },
  { id: "u_kofi", name: "Kofi Asante", role: "Sales Lead, Ghana", email: "kofi@techmeland.demo" },
];
const sellers = team.map((t) => t.id);

/* ---------- suppliers ---------- */
const suppliers = [
  { id: "s_medira", name: "Medira Healthcare GmbH", country: "Germany", contactName: "Lena Hoffmann", email: "orders@medira.demo", phone: "+49 30 5550 1820", leadTimeDays: 42 },
  { id: "s_vitalis", name: "Vitalis Medical Ltd", country: "United Kingdom", contactName: "Owen Price", email: "trade@vitalis.demo", phone: "+44 20 5550 3391", leadTimeDays: 28 },
  { id: "s_sterix", name: "Sterix Surgical Co.", country: "Pakistan", contactName: "Imran Qureshi", email: "export@sterix.demo", phone: "+92 52 555 0198", leadTimeDays: 35 },
  { id: "s_labcore", name: "LabCore Instruments", country: "China", contactName: "Wei Zhang", email: "sales@labcore.demo", phone: "+86 21 5550 7712", leadTimeDays: 49 },
  { id: "s_carelink", name: "CareLink Distribution", country: "Nigeria", contactName: "Bola Akande", email: "supply@carelink.demo", phone: "+234 1 555 0147", leadTimeDays: 7 },
];

/* ---------- products: Techmeland's real catalogue; prices, stock and specs are demo values ---------- */
const CATALOGUE = [
  ["ultrasound-imaging-system", "Ultrasound Imaging System", "Diagnostic Equipment", "Cart-based ultrasound for general diagnostic examinations.", "A cart-based ultrasound system suited to general diagnostic work across departments. Techmeland will match probe options and configuration to the examinations your team performs.", ["General diagnostic examinations", "Outpatient and ward-based scanning", "Diagnostic centres"], 18_500_000, "s_medira", "Medira", "SonoView C7", [["Display", "21.5\" HD monitor"], ["Probes", "Convex, linear, phased array"], ["Modes", "B, M, Color Doppler, PW"], ["Storage", "1 TB SSD, DICOM 3.0"]], 3, 2, 24],
  ["wall-mounted-diagnostic-station", "Wall-Mounted Diagnostic Station", "Diagnostic Equipment", "Otoscope and ophthalmoscope set for examination rooms.", "An integrated wall station that keeps core examination instruments charged, organised and within reach in consulting and examination rooms.", ["Consulting rooms", "Emergency and triage bays", "Outpatient clinics"], 1_150_000, "s_vitalis", "Vitalis", "WS-300", [["Instruments", "Otoscope, ophthalmoscope"], ["Power", "3.5 V halogen / LED"], ["Mount", "Wall, with cable organiser"]], 14, 6, 12],
  ["digital-blood-pressure-monitor", "Digital Blood Pressure Monitor", "Diagnostic Equipment", "Automatic upper-arm monitor with a clear digital display.", "An automatic upper-arm blood pressure monitor for quick, repeatable readings during routine observation and screening.", ["Routine observations", "Screening programmes", "Clinics and general practice"], 85_000, "s_carelink", "Vitalis", "BP-60", [["Range", "0–299 mmHg"], ["Accuracy", "±3 mmHg"], ["Memory", "2 × 90 readings"], ["Cuff", "22–42 cm"]], 64, 30, 12],
  ["bedside-patient-monitor", "Bedside Patient Monitor", "Patient Monitoring Equipment", "Multi-parameter monitoring for wards and critical care.", "A bedside monitor for continuous observation of patient vital signs. Parameter modules and mounting options are confirmed against your clinical requirements at quotation.", ["General wards", "High-dependency and critical care", "Recovery areas"], 1_350_000, "s_medira", "Medira", "VM-12", [["Display", "12.1\" touchscreen"], ["Parameters", "ECG, SpO₂, NIBP, Temp, Resp"], ["Battery", "4 hours"], ["Alarms", "3-level audio/visual"]], 4, 10, 24],
  ["fingertip-pulse-oximeter", "Fingertip Pulse Oximeter", "Patient Monitoring Equipment", "Compact spot-check device for oxygen saturation and pulse.", "A portable fingertip oximeter for fast spot checks of oxygen saturation and pulse rate at the bedside or in the community.", ["Spot-check observations", "Outpatient assessment", "Community and home visits"], 28_000, "s_carelink", "Vitalis", "OX-1", [["SpO₂ range", "70–100%"], ["Pulse range", "30–250 bpm"], ["Battery", "2 × AAA, ~30 h"]], 9, 25, 12],
  ["infusion-pump", "Infusion Pump", "Patient Monitoring Equipment", "Controlled delivery of fluids and medication at the bedside.", "A bedside infusion pump for controlled fluid and medication delivery. Techmeland will advise on stacking, mounting and accessory options for your wards.", ["General wards", "Critical care", "Theatre recovery"], 690_000, "s_medira", "Medira", "IP-500", [["Flow rate", "0.1–1200 ml/h"], ["Accuracy", "±5%"], ["Battery", "6 h at 25 ml/h"], ["Drug library", "Up to 2,000 entries"]], 6, 8, 24],
  ["surgical-instrument-set", "Surgical Instrument Set", "Surgical Equipment", "Stainless-steel scissors, forceps and clamps for theatre use.", "Reusable stainless-steel instruments supplied as sets for general and speciality procedures. Set composition is agreed with your theatre team.", ["Operating theatres", "Minor procedure rooms", "Sterile services departments"], 420_000, "s_sterix", "Sterix", "GS-48", [["Pieces", "48"], ["Material", "AISI 410/420 stainless"], ["Tray", "Perforated, autoclavable"]], 22, 8, 12],
  ["operating-table-and-surgical-light", "Operating Table & Surgical Light", "Surgical Equipment", "Core theatre equipment for a fully fitted operating room.", "An operating table paired with ceiling-mounted surgical lighting for a complete theatre set-up. Configuration depends on room layout and surgical speciality.", ["Operating theatres", "Day-surgery units", "Procedure rooms"], 14_200_000, "s_medira", "Medira", "OT-9 / LuxLED 160", [["Table load", "250 kg"], ["Positions", "Electro-hydraulic, 8 functions"], ["Light", "160,000 lux, 4,300 K LED"]], 2, 1, 24],
  ["adjustable-hospital-bed", "Adjustable Hospital Bed", "Hospital Furniture", "Profiling ward bed with side rails and adjustable positions.", "An adjustable ward bed designed for patient comfort and safer handling for care teams. Mattress and accessory options are quoted alongside.", ["General wards", "Private rooms", "Long-term care"], 980_000, "s_carelink", "CareLink", "HB-3E", [["Functions", "3 electric (back, knee, height)"], ["Safe load", "220 kg"], ["Rails", "Collapsible aluminium"]], 31, 10, 24],
  ["patient-transport-stretcher", "Patient Transport Stretcher", "Hospital Furniture", "Mobile stretcher for safe transfers between departments.", "A mobile stretcher trolley for moving patients between emergency, imaging, theatre and ward areas.", ["Emergency departments", "Theatre transfer", "Imaging departments"], 640_000, "s_carelink", "CareLink", "TS-2", [["Height", "Hydraulic, 55–90 cm"], ["Safe load", "200 kg"], ["Castors", "150 mm, central locking"]], 12, 5, 12],
  ["stereo-microscope", "Stereo Microscope", "Laboratory Equipment", "Bench microscope for routine laboratory examination.", "A bench-top stereo microscope for routine laboratory examination and teaching. Optics and illumination options are confirmed at quotation.", ["Clinical laboratories", "Teaching laboratories", "Research settings"], 760_000, "s_labcore", "LabCore", "SZ-45", [["Zoom", "0.7×–4.5×"], ["Eyepieces", "WF10×/22 mm"], ["Illumination", "LED, top and bottom"]], 7, 4, 12],
  ["benchtop-centrifuge", "Benchtop Centrifuge", "Laboratory Equipment", "Compact centrifuge for routine sample preparation.", "A compact bench-top centrifuge for routine sample separation. Rotor type and capacity are matched to your laboratory's workload.", ["Clinical laboratories", "Sample collection centres", "Research laboratories"], 1_650_000, "s_labcore", "LabCore", "CF-16", [["Max speed", "16,000 rpm"], ["Capacity", "24 × 1.5/2.0 ml"], ["Timer", "1–99 min"]], 5, 3, 12],
  ["examination-gloves", "Examination Gloves", "Medical Consumables", "Single-use gloves for examination and general clinical tasks.", "Single-use examination gloves supplied in bulk for wards, clinics and laboratories. Material and size ranges are available on request.", ["Wards and clinics", "Laboratories", "Infection prevention and control"], 14_500, "s_carelink", "CareLink", "Nitrile, box of 100", [["Material", "Nitrile, powder-free"], ["Sizes", "XS–XL"], ["Pack", "100 per box"]], 420, 150, 0],
  ["face-masks-and-sample-collection-tubes", "Face Masks & Sample Collection Tubes", "Medical Consumables", "Routine protective and specimen-collection supplies.", "Everyday protective and specimen-collection consumables supplied to keep clinical areas and phlebotomy services stocked.", ["Phlebotomy services", "Outpatient clinics", "Ward stock rooms"], 22_000, "s_carelink", "CareLink", "Combo pack", [["Masks", "3-ply, box of 50"], ["Tubes", "EDTA / plain, 100 per rack"]], 260, 120, 0],
  ["diagnostic-imaging-system", "Diagnostic Imaging System", "Imaging Equipment", "Gantry-based imaging for hospitals and diagnostic centres.", "A gantry-based imaging system for hospital radiology departments and stand-alone diagnostic centres. Supply is scoped around your site, room and service requirements.", ["Radiology departments", "Diagnostic centres", "Speciality hospitals"], 165_000_000, "s_medira", "Medira", "CT-64 Vista", [["Slices", "64"], ["Gantry bore", "70 cm"], ["Rotation", "0.35 s"]], 1, 1, 36],
  ["compressor-nebuliser", "Compressor Nebuliser", "Respiratory Equipment", "Aerosol therapy unit with mask and tubing.", "A compressor nebuliser for delivering aerosol therapy in clinical and home-care settings, supplied with mask and tubing.", ["Respiratory clinics", "Paediatric and general wards", "Home care"], 65_000, "s_vitalis", "Vitalis", "NB-200", [["Particle size", "MMAD 3 µm"], ["Nebulisation rate", "≥0.2 ml/min"], ["Noise", "<55 dB"]], 38, 15, 12],
  ["oxygen-flowmeter-and-regulator", "Oxygen Flowmeter & Regulator", "Respiratory Equipment", "Wall-outlet oxygen delivery for bedside therapy.", "A wall-outlet flowmeter and regulator for controlled bedside oxygen delivery from a piped medical gas supply.", ["General wards", "Emergency departments", "Recovery areas"], 95_000, "s_vitalis", "Vitalis", "OF-15", [["Range", "0–15 L/min"], ["Fitting", "BS / DISS wall outlet"], ["Humidifier", "Included"]], 44, 20, 12],
  ["anaesthesia-workstation", "Anaesthesia Workstation", "Respiratory Equipment", "Integrated anaesthesia delivery and ventilation for theatres.", "An integrated workstation combining anaesthesia delivery, ventilation and monitoring for operating theatres.", ["Operating theatres", "Day-surgery units", "Procedure suites"], 26_000_000, "s_medira", "Medira", "AW-7", [["Ventilation", "VCV, PCV, SIMV, PSV"], ["Vaporisers", "2 mounts"], ["Display", "15\" touchscreen"]], 2, 1, 24],
];
const CAT_CODE = { "Diagnostic Equipment": "DX", "Patient Monitoring Equipment": "PM", "Surgical Equipment": "SG", "Hospital Furniture": "HF", "Laboratory Equipment": "LB", "Medical Consumables": "MC", "Imaging Equipment": "IM", "Respiratory Equipment": "RS" };
const products = CATALOGUE.map(([s, name, category, summary, description, uses, price, supplierId, brand, model, specs, stock, minStock, warranty], i) => ({
  id: `p_${s}`, slug: s, name, sku: `${CAT_CODE[category]}-${pad(1000 + i * 37, 4)}`, category, brand,
  manufacturer: suppliers.find((x) => x.id === supplierId).name, model, summary, description,
  specs: specs.map(([label, value]) => ({ label, value })), uses, price, cost: roundTo(price * (0.62 + rnd() * 0.12), 500),
  stock, minStock, supplierId, warrantyMonths: warranty, status: "active", image: `/products/${s}.jpg`, createdAt: daysAgo(400 + i * 3),
}));

/* ---------- customers ---------- */
const NG = [["Lagos", "Lagos"], ["Ikeja", "Lagos"], ["Lekki", "Lagos"], ["Abuja", "FCT"], ["Port Harcourt", "Rivers"], ["Ibadan", "Oyo"], ["Kano", "Kano"], ["Enugu", "Enugu"], ["Benin City", "Edo"], ["Abeokuta", "Ogun"], ["Uyo", "Akwa Ibom"], ["Kaduna", "Kaduna"]];
const GH = [["Accra", "Greater Accra"], ["Kumasi", "Ashanti"], ["Takoradi", "Western"]];
const CUSTOMER_NAMES = [
  ["Lakeshore Specialist Hospital", "Private hospital"], ["Crestview Diagnostics", "Diagnostic centre"], ["Harbour Family Clinic", "Private clinic"],
  ["Northgate Medical Centre", "Medical centre"], ["Accra Care Partners", "Distributor"], ["St. Brendan's Hospital", "Private hospital"],
  ["Meridian Medical Laboratories", "Laboratory"], ["Palmview Women's Hospital", "Specialist hospital"], ["Kano Specialist Hospital", "Specialist hospital"],
  ["Greenfield Paediatric Clinic", "Private clinic"], ["Unity Diagnostics", "Diagnostic centre"], ["Royal Cross Hospital", "Private hospital"],
  ["Coastline Dental & Imaging", "Diagnostic centre"], ["Hilltop Eye Clinic", "Specialist practice"], ["Sapphire Medical Centre", "Medical centre"],
  ["Evergreen Hospital", "Private hospital"], ["Rivers Kidney Centre", "Specialist practice"], ["Cedar Point Laboratories", "Laboratory"],
  ["Ashanti Health Partners", "Distributor"], ["Victoria Island Clinic", "Private clinic"], ["Federal Staff Hospital", "Public hospital"],
  ["Mainland Orthopaedic Centre", "Specialist hospital"], ["Bluebell Maternity Home", "Private clinic"], ["Oasis Cardiac Centre", "Specialist hospital"],
  ["Pinnacle Diagnostics", "Diagnostic centre"], ["Garki Family Hospital", "Private hospital"], ["Lifeline Medical Supplies", "Distributor"],
  ["Goldcoast Specialist Clinic", "Private clinic"], ["Riverside Surgical Centre", "Specialist hospital"], ["Oakwood Laboratories", "Laboratory"],
  ["New Dawn Hospital", "Private hospital"], ["Bethel Medical Centre", "Medical centre"], ["Summit Imaging Centre", "Diagnostic centre"],
  ["Ikoyi Wellness Clinic", "Private clinic"], ["Takoradi General Clinic", "Private clinic"], ["Enugu Heart & Vascular", "Specialist hospital"],
];
const FIRST = ["Adaeze", "Tunde", "Ngozi", "Ibrahim", "Kwame", "Folake", "Chinedu", "Amaka", "Yusuf", "Bisi", "Segun", "Halima", "Uche", "Kemi", "Efua", "Nnamdi", "Aisha", "Ifeanyi", "Sade", "Kojo", "Ruth", "Obinna", "Grace", "Musa"];
const LAST = ["Okafor", "Bello", "Eze", "Musa", "Mensah", "Adebayo", "Okeke", "Nwankwo", "Abubakar", "Ogunleye", "Balogun", "Danjuma", "Okonkwo", "Coker", "Owusu", "Ibe", "Lawal", "Onyeka", "Alade", "Boateng", "Ajayi", "Eze", "Okoro", "Sani"];
const ROLES = ["Procurement Manager", "Medical Director", "Head of Biomedical Engineering", "Hospital Administrator", "Laboratory Manager", "Chief Nursing Officer", "Facility Manager"];
const person = () => `${pick(FIRST)} ${pick(LAST)}`;

const customers = CUSTOMER_NAMES.map(([name, type], i) => {
  const ghana = /Accra|Ashanti|Goldcoast|Takoradi/.test(name);
  const [city, state] = ghana ? (name.includes("Takoradi") ? GH[2] : name.includes("Ashanti") ? GH[1] : GH[0]) : name.includes("Kano") ? ["Kano", "Kano"] : name.includes("Rivers") ? ["Port Harcourt", "Rivers"] : name.includes("Garki") ? ["Abuja", "FCT"] : name.includes("Enugu") ? ["Enugu", "Enugu"] : name.includes("Victoria Island") || name.includes("Ikoyi") || name.includes("Mainland") ? ["Lagos", "Lagos"] : pick(NG);
  const contactName = i === 0 ? "Adaeze Okafor" : i === 1 ? "Tunde Bello" : i === 3 ? "Ibrahim Musa" : person();
  const domain = slug(name).replace(/-/g, "").slice(0, 18);
  return {
    id: `c_${pad(i + 1, 3)}`, name, type, contactName, contactRole: pick(ROLES),
    email: `${contactName.split(" ")[0].toLowerCase()}@${domain}.demo`, phone: ghana ? phoneGh() : phoneNg(),
    city, state, country: ghana ? "Ghana" : "Nigeria", status: "active",
    ownerId: ghana ? "u_kofi" : pick(sellers.slice(0, 4)), tags: [], createdAt: daysAgo(int(40, 420)),
  };
});

/* ---------- orders + invoices over the last 12 months (gentle growth, December strong) ---------- */
const orders = [];
let orderNo = 1040;
const sellableForType = (type) => products.filter((p) =>
  type.includes("Laboratory") ? /Laboratory|Consumables|Patient Monitoring/.test(p.category)
  : type === "Diagnostic centre" ? /Diagnostic|Imaging|Consumables|Monitoring/.test(p.category)
  : type === "Distributor" ? /Consumables|Diagnostic|Monitoring|Respiratory/.test(p.category)
  : type.includes("clinic") || type === "Specialist practice" || type === "Medical centre" ? /Diagnostic|Consumables|Furniture|Monitoring|Respiratory/.test(p.category)
  : true);

// Calendar months, oldest first. Each month fills orders up to a revenue target that grows ~4% a month.
for (let m = 11; m >= 0; m--) {
  const start = new Date(TODAY.getFullYear(), TODAY.getMonth() - m, 1, 12);
  const daysIn = m === 0 ? TODAY.getDate() : new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  const target = 42_000_000 * Math.pow(1.045, 11 - m) * (0.9 + rnd() * 0.2) * (m === 0 ? daysIn / 31 * 1.25 : 1);
  let sum = 0;
  while (sum < target) {
    const at = new Date(start.getTime() + int(0, daysIn - 1) * DAY);
    at.setHours(int(8, 18), int(0, 59), 0, 0);
    const dayOffset = Math.max(0, Math.round((TODAY - at) / DAY));
    const customer = weighted(customers.map((c, idx) => [c, idx < 8 ? 3 : 1]));
    const pool = sellableForType(customer.type).filter((p) => p.price < 10_000_000 || rnd() < 0.08);
    const lines = [];
    for (let l = 0; l < int(1, 3); l++) {
      const p = pick(pool);
      if (lines.some((x) => x.productId === p.id)) continue;
      const qty = p.price > 5_000_000 ? 1 : p.price > 500_000 ? int(1, 6) : p.price > 50_000 ? int(4, 30) : int(20, 120);
      lines.push({ productId: p.id, name: p.name, sku: p.sku, qty, unitPrice: p.price });
    }
    const subtotal = lines.reduce((s, x) => s + x.qty * x.unitPrice, 0);
    const discount = subtotal > 10_000_000 ? roundTo(subtotal * 0.05, 1000) : 0;
    const total = subtotal - discount;
    const createdAt = at.toISOString();
    const age = dayOffset;
    const dueDate = new Date(at.getTime() + 30 * DAY).toISOString().slice(0, 10);
    let payStatus = age > 45 ? weighted([["paid", 92], ["overdue", 5], ["partial", 3]]) : age > 30 ? weighted([["paid", 60], ["overdue", 25], ["partial", 15]]) : weighted([["paid", 35], ["pending", 45], ["partial", 20]]);
    const amountPaid = payStatus === "paid" ? total : payStatus === "partial" ? roundTo(total * (0.3 + rnd() * 0.4), 1000) : 0;
    const status = age > 20 ? weighted([["delivered", 95], ["cancelled", 5]]) : age > 7 ? weighted([["delivered", 50], ["shipped", 40], ["processing", 10]]) : weighted([["processing", 70], ["shipped", 30]]);
    if (status === "cancelled") payStatus = "void";
    else sum += total;
    orders.push({
      id: `o_${orderNo}`, number: `ORD-${orderNo}`, customerId: customer.id, ownerId: customer.ownerId, items: lines,
      subtotal, discount, total, status, createdAt,
      invoice: { number: `INV-${orderNo}`, issuedAt: createdAt, dueDate, status: payStatus, amountPaid: payStatus === "void" ? 0 : amountPaid },
    });
    orderNo++;
  }
}
orders.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
// Northgate: the overdue invoice the assistant talks about
const ng = orders.filter((o) => o.customerId === "c_004" && o.status !== "cancelled").at(-1);
if (ng) { ng.invoice.status = "overdue"; ng.invoice.amountPaid = 0; ng.invoice.dueDate = daysAhead(-19); }

/* customer status from order history */
for (const c of customers) {
  const last = orders.filter((o) => o.customerId === c.id).at(-1);
  const since = last ? (TODAY - new Date(last.createdAt)) / DAY : 999;
  c.status = !last ? "inactive" : since > 150 ? "inactive" : since > 75 ? "at_risk" : "active";
}

/* ---------- inventory history: opening receipts, a sale line per delivered order, a few adjustments ---------- */
const inventory = [];
let txn = 1;
for (const p of products) {
  const sold = orders.filter((o) => o.status !== "cancelled").flatMap((o) => o.items.filter((i) => i.productId === p.id).map((i) => ({ o, i })));
  const soldQty = sold.reduce((s, x) => s + x.i.qty, 0);
  const received = soldQty + p.stock;
  const firstAt = daysAgo(380);
  const parts = received > 10 ? [Math.ceil(received * 0.55), received - Math.ceil(received * 0.55)] : [received];
  parts.forEach((q, idx) => inventory.push({ id: `t_${pad(txn++, 5)}`, productId: p.id, type: "receipt", qty: q, reason: idx === 0 ? "Opening stock" : `PO from ${p.manufacturer}`, at: idx === 0 ? firstAt : daysAgo(int(60, 200)), by: "u_chidi" }));
  for (const { o, i } of sold) inventory.push({ id: `t_${pad(txn++, 5)}`, productId: p.id, type: "sale", qty: -i.qty, reason: `Sold on ${o.number}`, ref: o.id, at: o.createdAt, by: o.ownerId });
}
// keep totals consistent with a couple of visible adjustments
const adj = [["p_bedside-patient-monitor", -1, "Damaged in transit, written off"], ["p_examination-gloves", -20, "Expired stock removed"], ["p_infusion-pump", 2, "Stock count correction"]];
for (const [pid, q, reason] of adj) {
  inventory.push({ id: `t_${pad(txn++, 5)}`, productId: pid, type: "adjustment", qty: q, reason, at: daysAgo(int(3, 20)), by: "u_chidi" });
  const r = inventory.find((t) => t.productId === pid && t.type === "receipt");
  r.qty -= q; // so the running total still lands on the current stock
}
inventory.sort((a, b) => a.at.localeCompare(b.at));

/* ---------- leads ---------- */
const LEAD_NAMES = [
  ["Kano Specialist Hospital Annex", "Specialist hospital"], ["Harbour View Medical", "Medical centre"], ["Dunamis Diagnostics", "Diagnostic centre"],
  ["Ibadan Children's Clinic", "Private clinic"], ["Ogun State Fertility Centre", "Specialist practice"], ["Prime Path Labs", "Laboratory"],
  ["Kumasi Premier Hospital", "Private hospital"], ["Asokoro Medical Suites", "Private clinic"], ["Delta Renal Care", "Specialist practice"],
  ["Lagoon Imaging", "Diagnostic centre"], ["Westbury Clinic", "Private clinic"], ["Ultima Health Laboratories", "Laboratory"],
  ["Calabar Teaching Clinic", "Medical centre"], ["Gwarinpa General Hospital", "Private hospital"], ["Benue Mission Hospital", "Private hospital"],
  ["Sunrise Maternity", "Private clinic"], ["Ascent Orthopaedics", "Specialist hospital"], ["Clearwater Eye Centre", "Specialist practice"],
  ["Ilorin Diagnostic Hub", "Diagnostic centre"], ["Tema Medical Centre", "Medical centre"], ["Owerri Heart Clinic", "Specialist practice"],
  ["Jos Plateau Hospital", "Private hospital"], ["Ikeja Surgical Suites", "Specialist hospital"], ["BioTrust Laboratories", "Laboratory"],
  ["Medex Distributors Ltd", "Distributor"], ["Kaduna Women's Health", "Specialist practice"], ["Port City Polyclinic", "Medical centre"],
  ["Onitsha Medical Centre", "Medical centre"], ["Abeokuta Kidney Clinic", "Specialist practice"], ["Lekki Smile Dental", "Specialist practice"],
  ["Warri Diagnostic Centre", "Diagnostic centre"], ["Cape Coast Hospital", "Private hospital"], ["Akure Family Clinic", "Private clinic"],
  ["Zaria Medical Labs", "Laboratory"], ["Ajah Community Hospital", "Private hospital"], ["Maitama Wellness", "Private clinic"],
  ["Uyo Specialist Hospital", "Specialist hospital"], ["HealthBridge Supplies", "Distributor"], ["Festac Diagnostics", "Diagnostic centre"],
  ["Crestview Diagnostics Lekki", "Diagnostic centre"],
];
const SOURCES = ["Lead Finder", "WhatsApp", "Website quote form", "Referral", "Email campaign", "Trade show"];
const leads = LEAD_NAMES.map(([company, type], i) => {
  const gh = /Kumasi|Tema|Cape Coast/.test(company);
  const [city, state] = gh ? (company.includes("Kumasi") ? GH[1] : GH[0]) : pick(NG);
  const contactName = person();
  const status = i < 3 ? "qualified" : weighted([["new", 30], ["contacted", 30], ["qualified", 22], ["unqualified", 10], ["converted", 8]]);
  const score = status === "unqualified" ? int(12, 35) : status === "new" ? int(30, 68) : status === "contacted" ? int(45, 80) : int(65, 92);
  const domain = slug(company).replace(/-/g, "").slice(0, 16);
  const created = int(2, 120);
  return {
    id: `l_${pad(i + 1, 3)}`, company, type, contactName, contactRole: pick(ROLES),
    email: rnd() < 0.85 ? `${contactName.split(" ")[0].toLowerCase()}@${domain}.demo` : "",
    phone: rnd() < 0.9 ? (gh ? phoneGh() : phoneNg()) : "", website: rnd() < 0.7 ? `https://${domain}.demo` : "",
    city, state, country: gh ? "Ghana" : "Nigeria", source: pick(SOURCES), status, score,
    productInterest: pick(products).category, ownerId: gh ? "u_kofi" : pick(sellers.slice(1, 4)),
    verified: rnd() < 0.7, createdAt: daysAgo(created), lastContactAt: status === "new" ? null : daysAgo(int(0, Math.min(created, 30))),
  };
});
// The three hottest leads the assistant mentions
Object.assign(leads[0], { score: 81, status: "qualified", source: "Website quote form" });
Object.assign(leads[1], { company: "Harbour Family Clinic Annex", score: 87, status: "qualified", source: "WhatsApp" });
Object.assign(leads[39], { score: 92, status: "qualified", source: "WhatsApp", lastContactAt: daysAgo(1) });

/* ---------- opportunities ---------- */
const STAGES = ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"];
const opportunities = [];
const oppDefs = [
  ["c_002", "Haematology & centrifuge upgrade", "negotiation", 12_600_000, "Referral"],
  ["c_001", "ICU monitor expansion (6 beds)", "proposal", 8_400_000, "Existing customer"],
  ["c_009", "Theatre 3 fit-out", "qualified", 41_000_000, "Trade show"],
  ["c_006", "Ward bed replacement (20)", "proposal", 19_600_000, "Existing customer"],
  ["c_008", "Maternity monitoring bundle", "contacted", 5_900_000, "WhatsApp"],
  ["c_024", "Cardiac cath lab consumables", "negotiation", 7_250_000, "Existing customer"],
  ["c_011", "Second ultrasound unit", "won", 18_500_000, "Existing customer"],
  ["c_016", "Anaesthesia workstation", "won", 26_000_000, "Referral"],
  ["c_019", "Ghana distributor stock order", "qualified", 9_800_000, "Existing customer"],
  ["c_012", "Recovery bay oxygen points", "lost", 2_850_000, "Email campaign"],
  ["c_033", "CT scanner (64-slice)", "negotiation", 165_000_000, "Trade show"],
  ["c_007", "Lab microscopes (4)", "new", 3_040_000, "Website quote form"],
  ["c_022", "Orthopaedic instrument sets", "contacted", 3_360_000, "WhatsApp"],
  ["c_030", "Benchtop centrifuges (3)", "proposal", 4_950_000, "Email campaign"],
  ["c_014", "Diagnostic stations (8 rooms)", "won", 9_200_000, "Existing customer"],
  ["c_027", "Consumables framework 2027", "qualified", 14_000_000, "Existing customer"],
];
oppDefs.forEach(([cid, title, stage, value, source], i) => {
  const c = customers.find((x) => x.id === cid);
  opportunities.push({
    id: `op_${pad(i + 1, 3)}`, title, customerId: cid, leadId: null, company: c.name, contactName: c.contactName,
    value, stage, ownerId: c.ownerId, source, createdAt: daysAgo(int(15, 90)),
    expectedClose: stage === "won" || stage === "lost" ? daysAhead(-int(3, 30)) : daysAhead(int(-6, 60)),
    lastActivityAt: daysAgo(cid === "c_002" ? 12 : int(0, 18)),
  });
});
leads.filter((l) => l.status === "qualified").slice(0, 6).forEach((l, i) => {
  const value = roundTo(int(2, 25) * 1_000_000, 50_000);
  opportunities.push({
    id: `op_${pad(opportunities.length + 1, 3)}`, title: `${l.productInterest.replace(" Equipment", "")} for ${l.company.split(" ")[0]}`,
    customerId: null, leadId: l.id, company: l.company, contactName: l.contactName, value,
    stage: i < 3 ? "new" : "contacted", ownerId: l.ownerId, source: l.source, createdAt: daysAgo(int(2, 25)),
    expectedClose: daysAhead(int(20, 90)), lastActivityAt: daysAgo(int(0, 9)),
  });
});

/* ---------- quotations ---------- */
const quotations = [];
opportunities.filter((o) => ["proposal", "negotiation", "won"].includes(o.stage) && o.customerId).forEach((o, i) => {
  const items = [];
  let remaining = o.value;
  const fits = products.filter((p) => p.price <= o.value).sort((a, b) => b.price - a.price);
  for (const p of fits) { const q = Math.floor(remaining / p.price); if (q > 0) { items.push({ productId: p.id, name: p.name, sku: p.sku, qty: Math.min(q, 40), unitPrice: p.price }); remaining -= Math.min(q, 40) * p.price; } if (items.length === 3) break; }
  const subtotal = items.reduce((s, x) => s + x.qty * x.unitPrice, 0);
  const discountPct = subtotal > 15_000_000 ? 5 : 0;
  quotations.push({
    id: `q_${pad(i + 1, 3)}`, number: `QT-${pad(180 + i, 4)}`, customerId: o.customerId, opportunityId: o.id, ownerId: o.ownerId, items,
    discountPct, subtotal, total: Math.round(subtotal * (1 - discountPct / 100)),
    status: o.stage === "won" ? "accepted" : o.stage === "negotiation" ? "sent" : weighted([["sent", 70], ["draft", 30]]),
    validUntil: daysAhead(int(5, 30)), createdAt: daysAgo(int(4, 30)), notes: "Prices include delivery within Lagos and Abuja. Installation and user training quoted separately.",
  });
});

/* ---------- tasks ---------- */
const tasks = [
  { title: "Chase overdue invoice", entityType: "customer", entityId: "c_004", dueAt: daysAhead(0), ownerId: "u_emeka" },
  { title: "Send revised haematology quote", entityType: "opportunity", entityId: "op_001", dueAt: daysAhead(1), ownerId: "u_funmi" },
  { title: "Book demo call for monitors", entityType: "lead", entityId: "l_002", dueAt: daysAhead(2), ownerId: "u_zainab" },
  { title: "Service renewal check-in", entityType: "customer", entityId: "c_001", dueAt: daysAhead(-1), ownerId: "u_funmi" },
  { title: "Confirm CT site survey date", entityType: "opportunity", entityId: "op_011", dueAt: daysAhead(4), ownerId: "u_chidi" },
  { title: "Follow up on catalogue request", entityType: "lead", entityId: "l_040", dueAt: daysAhead(0), ownerId: "u_emeka" },
  { title: "Reorder pulse oximeters", entityType: "product", entityId: "p_fingertip-pulse-oximeter", dueAt: daysAhead(1), ownerId: "u_chidi" },
  { title: "Quarterly review with Ghana distributor", entityType: "customer", entityId: "c_005", dueAt: daysAhead(6), ownerId: "u_kofi" },
].map((t, i) => ({ id: `k_${pad(i + 1, 3)}`, done: false, createdAt: daysAgo(int(1, 10)), ...t }));

/* ---------- activity timeline ---------- */
const activities = [];
let act = 1;
const addAct = (a) => activities.push({ id: `a_${pad(act++, 5)}`, ...a });
for (const o of orders) {
  addAct({ type: "order", entityType: "customer", entityId: o.customerId, title: `Order ${o.number} placed`, body: `${o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}`, at: o.createdAt, by: o.ownerId, ref: o.id });
  if (o.invoice.status === "paid") addAct({ type: "payment", entityType: "customer", entityId: o.customerId, title: `Invoice ${o.invoice.number} paid in full`, at: new Date(new Date(o.createdAt).getTime() + int(3, 25) * DAY).toISOString(), by: o.ownerId, ref: o.id });
}
const CHANNEL_NOTES = [
  ["whatsapp", "WhatsApp message", "Shared the updated catalogue and asked about Q1 budget."],
  ["email", "Email sent", "Sent product specification sheets and warranty terms."],
  ["call", "Call logged", "Spoke with procurement about delivery timelines and installation."],
  ["note", "Note added", "Decision expected after the board meeting next month."],
  ["meeting", "Site visit", "Walked the ward with biomedical engineering to confirm mounting points."],
];
for (const c of customers) for (let k = 0; k < int(2, 5); k++) { const [type, title, body] = pick(CHANNEL_NOTES); addAct({ type, entityType: "customer", entityId: c.id, title, body, at: daysAgo(int(0, 120)), by: c.ownerId }); }
for (const l of leads) {
  addAct({ type: "created", entityType: "lead", entityId: l.id, title: `Lead captured from ${l.source}`, at: l.createdAt, by: l.ownerId });
  if (l.lastContactAt) { const [type, title, body] = pick(CHANNEL_NOTES.slice(0, 3)); addAct({ type, entityType: "lead", entityId: l.id, title, body, at: l.lastContactAt, by: l.ownerId }); }
}
for (const o of opportunities) addAct({ type: "stage", entityType: "opportunity", entityId: o.id, title: `Moved to ${o.stage[0].toUpperCase() + o.stage.slice(1)}`, at: o.lastActivityAt, by: o.ownerId });
addAct({ type: "whatsapp", entityType: "lead", entityId: "l_040", title: "WhatsApp reply", body: "“Please send a quote for the haematology analyser and two centrifuges.”", at: daysAgo(1, 15), by: "u_emeka" });
activities.sort((a, b) => b.at.localeCompare(a.at));

/* ---------- outbound campaigns (Phase 4 preview) ---------- */
const campaigns = [
  { id: "cp_001", name: "Lagos private hospitals", channel: "whatsapp", status: "completed", segment: "Private hospitals · Lagos", recipients: 212, sent: 209, delivered: 201, read: 168, opened: null, clicked: null, replies: 37, positive: 14, failed: 8, bounced: null, startedAt: daysAgo(34), demo: true },
  { id: "cp_002", name: "Abuja diagnostic labs", channel: "whatsapp", status: "completed", segment: "Laboratories · FCT", recipients: 124, sent: 124, delivered: 119, read: 96, opened: null, clicked: null, replies: 12, positive: 5, failed: 5, bounced: null, startedAt: daysAgo(21), demo: true },
  { id: "cp_003", name: "Ghana distributors", channel: "whatsapp", status: "active", segment: "Distributors · Ghana", recipients: 83, sent: 61, delivered: 58, read: 41, opened: null, clicked: null, replies: 6, positive: 3, failed: 3, bounced: null, startedAt: daysAgo(6), demo: true },
  { id: "cp_004", name: "Lab catalogue 2027", channel: "email", status: "completed", segment: "Laboratories · Nigeria", recipients: 340, sent: 340, delivered: 327, read: null, opened: 141, clicked: 52, replies: 29, positive: 9, failed: 0, bounced: 13, startedAt: daysAgo(18), demo: true },
  { id: "cp_005", name: "Clinic follow-up", channel: "email", status: "active", segment: "Private clinics · South West", recipients: 196, sent: 150, delivered: 146, read: null, opened: 58, clicked: 17, replies: 13, positive: 4, failed: 0, bounced: 4, startedAt: daysAgo(4), demo: true },
];

/* ---------- write ---------- */
mkdirSync(new URL("../data/", import.meta.url), { recursive: true });
const out = { searches: [], messages: [], optouts: [], statusevents: [], templates: [], emailaccounts: [], team, suppliers, products, customers, leads, opportunities, orders, quotations, inventory, tasks, activities, campaigns };
for (const [name, rows] of Object.entries(out)) writeFileSync(new URL(`../data/${name}.json`, import.meta.url), JSON.stringify(rows, null, 2) + "\n");
writeFileSync(new URL("../data/meta.json", import.meta.url), JSON.stringify({ demo: true, generatedFor: TODAY.toISOString(), note: "Fictional demo workspace. Regenerate with npm run demo:reset." }, null, 2) + "\n");
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join(" · "));
