/**
 * 100% Client-Side Canadian Real Estate Contract Red-Flag & Loophole Scanner.
 * Runs entirely in the user's browser — files NEVER leave their device.
 * Supports PDF (pdfjs-dist), DOCX (fflate XML extraction), TXT/MD/RTF, and pasted text.
 */

const XML_ENTITIES = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&apos;': "'",
};

function decodeXml(str) {
  return str.replace(/&(amp|lt|gt|quot|apos);/g, (m) => XML_ENTITIES[m] || m);
}

/**
 * Extract plain text from an uploaded PDF, DOCX, TXT, or RTF file entirely inside the browser.
 */
export async function extractContractText(file) {
  const name = (file?.name || '').toLowerCase();

  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    const [pdfjsLib, workerUrlMod] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrlMod.default;

    const buffer = await file.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
    const maxPages = Math.min(doc.numPages, 80);
    const pageTexts = [];

    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      const strings = content.items.map((item) => ('str' in item ? item.str : '')).filter(Boolean);
      pageTexts.push(strings.join(' '));
    }

    const combined = pageTexts.join('\n\n').replace(/[ \t]{2,}/g, ' ').trim();
    if (combined.length < 40) {
      return {
        text: combined,
        pages: doc.numPages,
        warning:
          'This PDF looks like a scanned photo rather than selectable text — try copying & pasting the key clauses below or uploading a digital PDF so we can read every word.',
      };
    }
    return { text: combined, pages: doc.numPages, warning: null };
  }

  if (
    name.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const { unzipSync, strFromU8 } = await import('fflate');
    const buffer = await file.arrayBuffer();
    const files = unzipSync(new Uint8Array(buffer));
    const docXmlBytes = files['word/document.xml'];
    if (!docXmlBytes) {
      throw new Error('Could not find document text inside this .docx file.');
    }
    const rawXml = strFromU8(docXmlBytes);
    const text = decodeXml(
      rawXml
        .replace(/<\/w:p>/g, '\n')
        .replace(/<\/w:tr>/g, '\n')
        .replace(/<w:tab[^>]*\/>/g, ' ')
        .replace(/<[^>]+>/g, '')
    )
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return { text, pages: null, warning: null };
  }

  // Plain text / Markdown / RTF
  let text = await file.text();
  if (name.endsWith('.rtf')) {
    text = text
      .replace(/\\par[d]?/g, '\n')
      .replace(/\{\\[^{}]*\}/g, '')
      .replace(/\\[a-z]+\d*\s?/gi, '')
      .replace(/[{}]/g, '')
      .trim();
  }
  return { text: text.trim(), pages: null, warning: null };
}

/**
 * Grab a clean, readable excerpt centered around a regex match in the contract.
 */
function extractSnippet(text, match) {
  if (!match || typeof match.index !== 'number') return '';
  const start = Math.max(0, match.index - 55);
  const end = Math.min(text.length, match.index + match[0].length + 95);
  let slice = text.slice(start, end).replace(/\s+/g, ' ').trim();
  if (start > 0) slice = `…${slice}`;
  if (end < text.length) slice = `${slice}…`;
  return slice;
}

/**
 * Auto-detect contract category so we check the right missing protections.
 */
export function detectContractType(text) {
  const lower = text.toLowerCase();
  const scores = {
    precon: 0,
    lease: 0,
    bra: 0,
    purchase: 0,
  };

  if (/\b(pre-?construction|interim occupancy|tarion|development charge|educational lev|declarant|builder|vendor reserves the right)\b/i.test(lower)) {
    scores.precon += 7;
  }
  if (/\b(landlord|tenant|monthly rent|residential tenancies|lease agreement|rental unit|security deposit|last month'?s rent)\b/i.test(lower)) {
    scores.lease += 7;
  }
  if (/\b(buyer representation agreement|listing agreement|holdover period|form 300|form 200|commission shortfall)\b/i.test(lower)) {
    scores.bra += 7;
  } else if (/\b(buyer representation|brokerage commission)\b/i.test(lower)) {
    scores.bra += 3;
  }
  if (/\b(agreement of purchase and sale|purchase price|completion date|closing date|chattels|fixtures|requisition date|schedule a)\b/i.test(lower)) {
    scores.purchase += 6;
  }

  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  if (!best || best[1] === 0) return 'purchase';
  return best[0];
}

export const CONTRACT_TYPE_LABELS = {
  purchase: { en: 'Home Purchase Agreement (Resale)', fr: 'Promesse d’achat (Revente)' },
  precon: { en: 'Pre-Construction / Builder Contract', fr: 'Contrat de préconstruction' },
  lease: { en: 'Residential Rental Lease', fr: 'Bail résidentiel (Location)' },
  bra: { en: 'Realtor / Brokerage Agreement', fr: 'Contrat de courtage immobilier' },
};

/**
 * Red Flags & Loophole Rules (each explained in plain, 5-year-old English).
 */
const CLAUSE_RULES = [
  {
    id: 'as-is-where-is',
    severity: 'red_flag',
    appliesTo: ['purchase', 'precon'],
    pattern: /\b(as[\s-]*is[\s,/-]*where[\s-]*is|strictly\s+as[\s-]*is|without\s+any\s+warrant(?:y|ies)\s+as\s+to\s+condition|buyer\s+accepts\s+the\s+property\s+in\s+its\s+present\s+condition)\b/i,
    title: '"As-Is, Where-Is" Clause (No Seller Promises)',
    eli5: 'You buy the home with every hidden problem — even if the furnace dies, the roof leaks, or appliances break before move-in day, the seller does not have to fix them.',
    action: 'Ask your realtor to remove "as-is" OR require a full home inspection plus a warranty that heating, plumbing, and appliances work on closing day.',
    question: 'Why is this home being sold "as-is, where-is", and can we add a working-order warranty for appliances, furnace, and A/C on closing day?',
  },
  {
    id: 'rental-equipment-buyout',
    severity: 'red_flag',
    appliesTo: ['purchase', 'precon'],
    pattern: /\b(buyer\s+(?:agrees\s+to\s+)?assume[s]?\s+(?:the\s+)?rental|rental\s+(?:hot\s+water|water\s+heater|furnace|hvac|air\s+conditioner|equipment)|enercare|reliance\s+home\s+comfort|water\s+heater\s+is\s+a\s+rental)\b/i,
    title: 'Sneaky Rental Equipment Trap (Water Heater / Furnace / A/C)',
    eli5: 'In Ontario & the GTA, assuming a rented furnace or water heater can trap you in $50–$160/month payments for 10+ years or a surprise $4,000–$12,000 buyout fee!',
    action: 'Ask to see the exact monthly rental bill and buyout cost BEFORE signing — or ask the seller to buy out the rental contract before closing.',
    question: 'Can the seller provide the exact monthly fee, contract length, and buyout price for every rental item (water heater, furnace, A/C) — or buy them out before closing?',
  },
  {
    id: 'uncapped-dev-charges',
    severity: 'red_flag',
    appliesTo: ['precon', 'purchase'],
    pattern: /\b(development\s+charge|educational\s+lev(?:y|ies)|parkland\s+lev(?:y|ies)|municipal\s+lev(?:y|ies)|section\s+37|builder\s+adjustments?)\b/i,
    negativeGuard: /\b(cap(?:ped)?\s+at\s+\$|maximum\s+(?:cap\s+)?of\s+\$|not\s+to\s+exceed\s+\$)\b/i,
    title: 'Uncapped Builder Development Charges / Levies',
    eli5: 'The builder can tack on $15,000 to $80,000+ in surprise city fees right before you get the keys unless there is a strict dollar cap written in the contract!',
    action: 'NEVER sign a pre-construction contract without a written dollar cap (for example, "$10,000 maximum total cap on all levies and adjustments").',
    question: 'Will the builder add a written maximum dollar cap on all development charges, municipal levies, and closing adjustments?',
  },
  {
    id: 'forfeit-deposit',
    severity: 'red_flag',
    appliesTo: ['purchase', 'precon'],
    pattern: /\b(non[\s-]*refundable\s+deposit|deposit\s+shall\s+be\s+(?:immediately\s+)?forfeited|forfeited\s+as\s+liquidated\s+damages|waive[s]?\s+any\s+right\s+to\s+(?:a\s+)?refund\s+of\s+(?:the\s+)?deposit)\b/i,
    title: 'Non-Refundable / Automatic Deposit Forfeiture',
    eli5: 'If anything goes wrong — even if you cancel using a valid condition — this wording tries to let the seller keep your entire deposit automatically.',
    action: 'Make sure your deposit is held safely in a licensed Brokerage Trust Account and is 100% refundable if any written condition is not met.',
    question: 'Can we confirm the deposit stays in a real estate trust account and is 100% refundable if financing or inspection fails?',
  },
  {
    id: 'unpermitted-basement',
    severity: 'red_flag',
    appliesTo: ['purchase', 'precon'],
    pattern: /\b(does\s+not\s+warrant\s+(?:the\s+)?retrofit|retrofit\s+status\s+of\s+(?:the\s+)?basement|non[\s-]*conforming\s+(?:basement|suite|apartment)|unpermitted\s+(?:basement|suite|renovation|addition)|not\s+warrant(?:ed)?\s+as\s+a\s+legal\s+(?:suite|apartment|duplex))\b/i,
    title: 'Unverified / Potentially Illegal Basement Suite',
    eli5: 'The seller is refusing to promise the basement apartment is legal — the city could order you to stop renting it out or spend $20,000+ to fix fire & egress code issues.',
    action: 'If you are counting on basement rent to afford the mortgage, verify legal second-suite registration with the city before waiving conditions.',
    question: 'Is the basement apartment officially registered with the city as a legal second unit, and will home insurance cover it?',
  },
  {
    id: 'waiver-cooling-off',
    severity: 'red_flag',
    appliesTo: ['purchase', 'precon', 'bra'],
    pattern: /\b(waive[s]?\s+(?:the\s+)?(?:10[\s-]*day\s+)?cooling[\s-]*off|waive[s]?\s+(?:independent\s+)?legal\s+advice|no\s+lawyer\s+review|firm\s+and\s+binding\s+without\s+conditions|unconditional\s+offer)\b/i,
    title: 'Unconditional / Waiver of Lawyer Review or Cooling-Off',
    eli5: 'This wording tries to lock you in immediately with zero escape hatch — if a lawyer finds a hidden trap tomorrow, it is already too late to back out.',
    action: 'Never waive legal review or statutory cooling-off rights (Ontario condos give a mandatory 10-day cooling-off period by law).',
    question: 'Can we add a 3–5 business day solicitor review condition before this agreement becomes firm?',
  },
  {
    id: 'bra-holdover-commission',
    severity: 'red_flag',
    appliesTo: ['bra', 'purchase'],
    pattern: /\b(holdover\s+period\s+of\s+(?:1[0-9]{2}|[2-9][0-9]{2}|9[1-9])\s+days|buyer\s+(?:agrees\s+to\s+|shall\s+)?pay\s+(?:the\s+)?(?:difference|deficiency|shortfall)\s+(?:in\s+)?commission|commission\s+shortfall)\b/i,
    title: 'Realtor Commission Shortfall / Long Holdover Loophole',
    eli5: 'If the seller offers lower realtor commission (or you buy a home months after ending the contract), this clause could force YOU to pay thousands in realtor fees out of your own pocket!',
    action: 'Ask to cap the holdover period at 30–60 days and cross out any line that makes you pay commission out of pocket if the seller pays less.',
    question: 'Can we shorten the holdover period to 30–60 days and state that I will not owe out-of-pocket commission if a seller offers less?',
  },
  {
    id: 'lease-no-pets',
    severity: 'red_flag',
    appliesTo: ['lease'],
    pattern: /\b(no\s+pets?\s+(?:allowed|permitted|whatsoever)|pets?\s+are\s+strictly\s+prohibited|tenant\s+shall\s+not\s+keep\s+any\s+pet)\b/i,
    title: 'Blanket "No Pets" Clause (Often Illegal in Ontario)',
    eli5: 'In Ontario, a landlord generally cannot evict you for having a pet under the Residential Tenancies Act (unless a condo building bans pets or it causes allergies/damage).',
    action: 'Check whether the building is a condo with strict bylaws; otherwise know your provincial tenant rights before signing.',
    question: 'Is this "no pets" rule coming from a registered condo bylaw, or is it just a landlord preference?',
  },
  {
    id: 'lease-illegal-deposit',
    severity: 'red_flag',
    appliesTo: ['lease'],
    pattern: /\b((?:damage|security|pet|cleaning)\s+deposit|non[\s-]*refundable\s+(?:key|cleaning|move[\s-]*in)\s+fee|two\s+months['’]?\s+(?:rent\s+)?deposit)\b/i,
    title: 'Extra Damage / Pet / Security Deposit Warning',
    eli5: 'In Ontario, landlords can ONLY collect last month’s rent and a small refundable key replacement deposit — charging a "damage deposit", "pet deposit", or extra cleaning fee is illegal.',
    action: 'Check your province’s rules (Alberta & BC allow up to 1 month/half-month security deposits; Ontario strictly forbids damage & pet deposits).',
    question: 'Why is an extra damage/pet/cleaning deposit listed here, and does it follow our province’s tenancy law?',
  },
  {
    id: 'lease-tenant-repairs',
    severity: 'red_flag',
    appliesTo: ['lease'],
    pattern: /\b(tenant\s+(?:is\s+|shall\s+be\s+)?responsible\s+for\s+(?:all\s+)?(?:repairs|maintenance|appliances|plumbing|heating|furnace)|first\s+\$\d+\s+of\s+(?:any\s+|each\s+)?repair)\b/i,
    title: 'Tenant Forced to Pay Landlord Repairs Loophole',
    eli5: 'This clause tries to push the landlord’s legal job — fixing the furnace, plumbing, roof, or fridge — onto the tenant’s bank account.',
    action: 'Cross this out before signing: tenants only pay for damage they purposely or carelessly cause, not normal wear-and-tear or broken appliances.',
    question: 'Can we remove the clause making the tenant pay for appliance and maintenance repairs so it matches the standard provincial lease?',
  },
  {
    id: 'lease-illegal-rent-hike',
    severity: 'red_flag',
    appliesTo: ['lease'],
    pattern: /\b(automatic\s+(?:annual\s+)?rent\s+increase|rent\s+(?:shall|will)\s+automatically\s+increase\s+by\s+\d+%|waive[s]?\s+(?:90[\s-]*day\s+)?notice\s+of\s+rent\s+increase)\b/i,
    title: 'Automatic Rent Hike / Notice Waiver Trap',
    eli5: 'Landlords cannot sneak automatic yearly rent jumps into a lease or skip mandatory written notice (90 days in Ontario/BC/Quebec rules).',
    action: 'Ask to use the official Government Standard Lease form and check if the building is rent-controlled.',
    question: 'Can we use the official Provincial Standard Lease form and confirm whether this building is rent-controlled?',
  },
  {
    id: 'unilateral-closing-extension',
    severity: 'loophole',
    appliesTo: ['precon', 'purchase'],
    pattern: /\b((?:vendor|builder|seller)\s+may\s+(?:unilaterally\s+)?extend\s+(?:the\s+)?(?:closing|occupancy|completion)\s+date|extend\s+closing\s+(?:up\s+to|by)\s+\d+\s+(?:days|months|years)|outside\s+occupancy\s+date)\b/i,
    title: 'One-Sided Closing Date Delay Loophole',
    eli5: 'Lets the builder or seller push back your move-in date for months while your mortgage rate hold expires and you scramble for temporary housing.',
    action: 'Ask your lawyer to confirm the maximum delay date, delayed-closing compensation rights (e.g., Tarion up to $7,500 in Ontario), and mortgage rate-hold timing.',
    question: 'What is the absolute latest outside closing date, and what daily compensation do I get if closing is delayed?',
  },
  {
    id: 'assignment-ban-fee',
    severity: 'loophole',
    appliesTo: ['precon', 'purchase'],
    pattern: /\b((?:no|prohibit(?:ed|s)?|not\s+permitted\s+to)\s+assign(?:ment)?|assignment\s+(?:fee|consent)\s+(?:of\s+)?\$?\d|may\s+not\s+assign\s+this\s+agreement)\b/i,
    title: 'Assignment Ban or Steep Assignment Fee',
    eli5: 'If your life changes before a pre-construction home finishes, this clause blocks you from selling your contract to someone else — or charges a hefty $5,000–$15,000 fee.',
    action: 'Ask the builder for a free (or low-fee, e.g., $1,500) right to assign the agreement before signing.',
    question: 'Can we include a free or reduced-fee assignment clause in case our situation changes before closing?',
  },
  {
    id: 'interim-occupancy',
    severity: 'loophole',
    appliesTo: ['precon'],
    pattern: /\b(interim\s+occupancy|occupancy\s+fee|phantom\s+rent|occupancy\s+closing)\b/i,
    title: 'Interim Occupancy ("Phantom Rent") Period',
    eli5: 'For new condos, you may have to move in and pay thousands per month BEFORE you officially own the unit — and $0 of that monthly fee pays down your mortgage.',
    action: 'Ask for an estimate of monthly occupancy fees and whether you are allowed to lease the unit out during interim occupancy.',
    question: 'How long is interim occupancy expected to last, what is the estimated monthly fee, and can I rent the unit out during occupancy?',
  },
  {
    id: 'dual-agency',
    severity: 'loophole',
    appliesTo: ['purchase', 'bra'],
    pattern: /\b(multiple\s+representation|dual\s+agency|designated\s+representation|brokerage\s+represents\s+both\s+(?:the\s+)?buyer\s+and\s+(?:the\s+)?seller)\b/i,
    title: 'Dual Agency / Multiple Representation Alert',
    eli5: 'The same real estate brokerage is working for BOTH the buyer and the seller — so the agent cannot share secret negotiation strategies exclusively with you.',
    action: 'Make sure you understand who the agent legally works for, or ask for your own independent buyer agent.',
    question: 'Is the brokerage representing both sides of this deal, and what information must remain confidential?',
  },
  {
    id: 'excluded-chattels',
    severity: 'loophole',
    appliesTo: ['purchase'],
    pattern: /\b(fixtures?\s+excluded|chattels?\s+excluded|excluded\s+from\s+(?:the\s+)?(?:sale|purchase)|appliances?\s+(?:are\s+)?not\s+included)\b/i,
    title: 'Excluded Appliances / Fixtures Check',
    eli5: 'The seller is specifically taking certain items (like light fixtures, curtains, EV charger, or appliances) when they leave — make sure nothing you expected to keep is listed here!',
    action: 'Double-check every single item under "Fixtures Excluded" and make sure all appliances you want are written under "Chattels Included".',
    question: 'Can we double-check the exact list of excluded fixtures and included appliances (with serial numbers or brand names if high-end)?',
  },
  {
    id: 'environmental-uffi',
    severity: 'loophole',
    appliesTo: ['purchase'],
    pattern: /\b(uffi|urea\s+formaldehyde|knob[\s-]*and[\s-]*tube|asbestos|oil\s+tank|kitec\s+plumbing|poly[\s-]*b)\b/i,
    title: 'Older Building Hazard Mentioned (Kitec / Knob-and-Tube / UFFI / Oil Tank)',
    eli5: 'The contract mentions an older wiring, plumbing, or insulation material that Canadian insurance companies often refuse to insure or charge big money to replace ($8,000–$25,000+).',
    action: 'Call a home insurance broker BEFORE removing conditions to confirm you can actually insure this home affordably.',
    question: 'Has this material (Kitec / knob-and-tube / Poly-B / UFFI / oil tank) been professionally removed with receipts, and will insurers cover the home?',
  },
  {
    id: 'lease-post-dated-cheques',
    severity: 'loophole',
    appliesTo: ['lease'],
    pattern: /\b(post[\s-]*dated\s+cheques?\s+(?:are\s+)?(?:required|mandatory|must\s+be\s+provided)|must\s+pay\s+(?:exclusively\s+)?by\s+pre[\s-]*authorized\s+debit)\b/i,
    title: 'Mandatory Post-Dated Cheques / Auto-Debit',
    eli5: 'In Ontario, a landlord cannot force you to hand over 12 post-dated cheques or sign up for automatic bank withdrawals if you prefer paying by e-Transfer each month.',
    action: 'Ask to agree on a convenient payment method like Interac e-Transfer instead.',
    question: 'Can we pay rent monthly via Interac e-Transfer instead of providing mandatory post-dated cheques?',
  },
];

/**
 * Positive protections to detect & celebrate (and flag when MISSING on Purchase / Pre-Con!).
 */
const PROTECTION_CHECKS = [
  {
    id: 'financing-condition',
    appliesTo: ['purchase', 'precon'],
    pattern: /\b(conditional\s+upon\s+(?:the\s+)?buyer\s+obtaining\s+(?:satisfactory\s+)?financing|financing\s+condition|subject\s+to\s+(?:the\s+)?(?:buyer\s+)?(?:arranging|obtaining)\s+(?:a\s+)?(?:new\s+)?mortgage|mortgage\s+approval\s+condition)\b/i,
    foundTitle: 'Financing / Mortgage Condition Found',
    foundEli5: 'Great! If your bank rejects the mortgage or appraises the house too low, this clause protects your deposit so you can walk away safely.',
    missingSeverity: 'red_flag',
    missingTitle: 'MISSING: Financing / Mortgage Condition!',
    missingEli5: 'Huge risk! We did not see a mortgage financing condition — if your bank says no or appraises the house lower than you paid, you could lose your entire deposit and get sued.',
    missingAction: 'Add a 5-business-day Financing Condition unless you are paying 100% cash with zero mortgage.',
    missingQuestion: 'Why is there no Financing Condition in this offer? Can we add a 5-business-day financing clause to protect my deposit?',
  },
  {
    id: 'inspection-condition',
    appliesTo: ['purchase'],
    pattern: /\b(home\s+inspection|property\s+inspection|building\s+inspection|conditional\s+upon\s+(?:the\s+)?inspection)\b/i,
    foundTitle: 'Home Inspection Condition Found',
    foundEli5: 'Awesome! You have the right to bring a licensed inspector to check the roof, foundation, wiring, and furnace before you are locked in.',
    missingSeverity: 'red_flag',
    missingTitle: 'MISSING: Home Inspection Condition!',
    missingEli5: 'You are buying without a safety check — if a hidden roof leak, wet basement, or dying furnace costs $20,000 next week, you have to pay it yourself.',
    missingAction: 'Add a 5-business-day Home Inspection condition (or do a pre-offer inspection before submitting).',
    missingQuestion: 'Can we add a Home Inspection condition so a licensed inspector can check the roof, furnace, and foundation first?',
  },
  {
    id: 'status-certificate-condition',
    appliesTo: ['purchase'],
    onlyIfTextMatches: /\b(condo(?:minium)?|strata|status\s+certificate|common\s+elements|condo\s+corp|maintenance\s+fee)\b/i,
    pattern: /\b(status\s+certificate|strata\s+documents?|condominium\s+documents?|review\s+of\s+(?:the\s+)?status\s+certificate)\b/i,
    foundTitle: 'Condo Status Certificate / Strata Review Found',
    foundEli5: 'Smart! Your lawyer gets to check the condo building’s bank account and lawsuits before your deal goes firm.',
    missingSeverity: 'red_flag',
    missingTitle: 'MISSING: Condo Status Certificate / Strata Review!',
    missingEli5: 'This looks like a condo, but we didn’t see a Status Certificate condition — you could accidentally inherit a $25,000 building repair bill or lawsuit!',
    missingAction: 'ALWAYS add a 5–10 business day Status Certificate / Strata Document review by your real estate lawyer.',
    missingQuestion: 'Since this is a condo/strata property, can we make the offer conditional on my lawyer approving the Status Certificate?',
  },
  {
    id: 'lawyer-review-condition',
    appliesTo: ['purchase', 'precon'],
    pattern: /\b(solicitor\s+review|lawyer['’]?s?\s+review|legal\s+review|10[\s-]*day\s+cooling[\s-]*off|ten\s+\(10\)\s+(?:calendar\s+)?days\s+to\s+rescind)\b/i,
    foundTitle: 'Lawyer Review / Cooling-Off Period Found',
    foundEli5: 'Good news — this contract gives a real estate lawyer time to double-check all the fine print before your money is locked in.',
    missingSeverity: 'loophole',
    missingTitle: 'No Explicit Lawyer Review Clause Spotted',
    missingEli5: 'We didn’t see a dedicated lawyer review window — having a real estate lawyer skim the fine print for $500–$800 can save you tens of thousands.',
    missingAction: 'Ask your realtor to include a 3–5 business day solicitor review clause (especially on private sales, estate sales, or pre-construction).',
    missingQuestion: 'Can we include a brief lawyer review condition before this agreement becomes final?',
  },
  {
    id: 'chattels-included',
    appliesTo: ['purchase'],
    pattern: /\b(chattels?\s+included|included\s+in\s+(?:the\s+)?purchase\s+price).{0,140}(fridge|refrigerator|stove|range|washer|dryer|dishwasher|appliances?)/is,
    foundTitle: 'Included Appliances (Chattels) Listed',
    foundEli5: 'Nice! Key appliances appear to be written right into the agreement so the seller cannot take them on moving day.',
    missingSeverity: 'loophole',
    missingTitle: 'Appliances (Fridge, Stove, Washer/Dryer) Not Clearly Listed',
    missingEli5: 'If the fridge, stove, dishwasher, washer, and dryer aren’t written down under "Chattels Included", the seller can legally take them with them!',
    missingAction: 'List every single appliance, window blind, and garage door opener explicitly in "Chattels Included".',
    missingQuestion: 'Can we write every appliance (fridge, stove, dishwasher, washer, dryer, garage remotes) explicitly under Chattels Included?',
  },
  {
    id: 'capped-levies-found',
    appliesTo: ['precon'],
    pattern: /\b(cap(?:ped)?\s+at\s+\$[\d,]+|maximum\s+(?:cap\s+)?of\s+\$[\d,]+|not\s+to\s+exceed\s+\$[\d,]+)\b/i,
    foundTitle: 'Dollar Cap on Closing Levies / Charges Found',
    foundEli5: 'Great catch! A written dollar cap protects you from surprise $50,000+ builder closing fee shocks.',
    missingSeverity: null, // Handled by uncapped-dev-charges red flag when levies appear
  },
];

/**
 * Extract prominent dollar amounts and dates spotted in the contract for quick verification.
 */
function extractKeyFacts(text) {
  const dollarMatches = [...text.matchAll(/\$[\d,]+(?:\.\d{2})?/g)]
    .map((m) => m[0])
    .filter((v) => v.length >= 4);
  const uniqueDollars = [...new Set(dollarMatches)].slice(0, 6);

  const dateMatches = [
    ...text.matchAll(
      /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/gi
    ),
  ].map((m) => m[0]);
  const uniqueDates = [...new Set(dateMatches)].slice(0, 5);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  return { uniqueDollars, uniqueDates, wordCount };
}

/**
 * Main Scanner Entrypoint: Analyzes Canadian real estate contract text and returns
 * a complete, ELI5-explained Red-Flag & Loophole Report.
 */
export function analyzeRealEstateContract(rawText, overrideType = 'auto') {
  const text = String(rawText || '').trim();
  const detectedType = overrideType === 'auto' ? detectContractType(text) : overrideType;
  const facts = extractKeyFacts(text);

  const findings = [];
  let clauseRulesChecked = 0;
  let protectionChecksChecked = 0;

  // 1. Scan for sneaky clauses & loopholes present in the text
  for (const rule of CLAUSE_RULES) {
    if (!rule.appliesTo.includes(detectedType) && detectedType !== 'purchase') {
      // Allow lease/precon/bra rules only on matching contracts, plus check universal purchase rules when applicable
      continue;
    }
    if (detectedType === 'purchase' && !rule.appliesTo.includes('purchase')) continue;
    clauseRulesChecked += 1;

    const match = text.match(rule.pattern);
    if (!match) continue;
    if (rule.negativeGuard && rule.negativeGuard.test(text)) continue;

    findings.push({
      id: rule.id,
      category: rule.severity, // 'red_flag' | 'loophole'
      title: rule.title,
      eli5: rule.eli5,
      action: rule.action,
      question: rule.question,
      snippet: extractSnippet(text, match),
    });
  }

  // 2. Scan for critical protections present OR dangerously missing
  for (const check of PROTECTION_CHECKS) {
    if (!check.appliesTo.includes(detectedType)) continue;
    if (check.onlyIfTextMatches && !check.onlyIfTextMatches.test(text)) continue;
    protectionChecksChecked += 1;

    const match = text.match(check.pattern);
    if (match) {
      findings.push({
        id: `${check.id}-found`,
        category: 'good',
        title: check.foundTitle,
        eli5: check.foundEli5,
        action: 'Still confirm the exact deadline date (e.g., 5 business days) so you don’t miss it.',
        question: null,
        snippet: extractSnippet(text, match),
      });
    } else if (check.missingSeverity) {
      findings.push({
        id: `${check.id}-missing`,
        category: 'missing',
        severity: check.missingSeverity,
        title: check.missingTitle,
        eli5: check.missingEli5,
        action: check.missingAction,
        question: check.missingQuestion,
        snippet: null,
      });
    }
  }

  // Sort: Red Flags first, then Missing Red Flags, then Loopholes, then Missing Loopholes, then Good Protections
  const rank = (item) => {
    if (item.category === 'red_flag') return 1;
    if (item.category === 'missing' && item.severity === 'red_flag') return 2;
    if (item.category === 'loophole') return 3;
    if (item.category === 'missing') return 4;
    return 5;
  };
  findings.sort((a, b) => rank(a) - rank(b));

  const redCount = findings.filter(
    (f) => f.category === 'red_flag' || (f.category === 'missing' && f.severity === 'red_flag')
  ).length;
  const amberCount = findings.filter(
    (f) => f.category === 'loophole' || (f.category === 'missing' && f.severity !== 'red_flag')
  ).length;
  const goodCount = findings.filter((f) => f.category === 'good').length;

  // Counts-based verdict only. There is deliberately no numeric "safety
  // score": this is a keyword heuristic over the text provided, with no
  // calibration against real contracts, so a 0–100 number would imply a
  // precision and coverage it does not have. A short excerpt (or a text
  // with no keyword hits) must never read as "clean" — absence of a hit
  // only means none of the checked phrases appeared in what was pasted.
  const MIN_WORDS_FOR_NO_FLAG_VERDICT = 300;
  const thinInput = facts.wordCount < MIN_WORDS_FOR_NO_FLAG_VERDICT;

  let tone;
  let verdict;
  let summary;

  if (redCount >= 2) {
    tone = 'rose';
    verdict = 'High Risk — Pause & Review With a Lawyer!';
    summary = `We spotted ${redCount} serious red flags and ${amberCount} watch-out${amberCount === 1 ? '' : 's'} that could cost you thousands if you sign as-is.`;
  } else if (redCount === 1 || amberCount >= 2) {
    tone = 'amber';
    verdict = 'Caution — Clarify a Few Clauses First';
    summary = `This contract has ${redCount + amberCount} item${redCount + amberCount === 1 ? '' : 's'} to tighten up or ask your realtor/lawyer about before signing.`;
  } else if (amberCount === 1) {
    tone = 'amber';
    verdict = 'Caution — One Watch-Out to Clarify';
    summary =
      'One watch-out below is worth clarifying before signing. No red-flag phrases from our checklist appeared in the text provided — that is not the same as the contract being safe.';
  } else if (thinInput) {
    tone = 'amber';
    verdict = 'Too Little Text to Assess — Not a Clean Bill';
    summary = `No checked red-flag phrases appeared, but only ${facts.wordCount} word${facts.wordCount === 1 ? '' : 's'} were provided (under the ${MIN_WORDS_FOR_NO_FLAG_VERDICT}-word minimum for even a no-flags verdict). Paste the full contract including schedules and addenda — a short excerpt with no keyword hits says nothing about the rest of the document.`;
  } else {
    tone = 'emerald';
    verdict = 'No Keyword Flags Found in the Text Provided';
    summary =
      'None of the checked red-flag or watch-out phrases appeared in the text provided. That is not a finding that the contract is clean or well-protected — still have a licensed Canadian real estate lawyer double-check the final copy before signing.';
  }

  // De-duplicate: the waiver red flag and the missing-lawyer-review check
  // ask for the same solicitor-review condition, so keep only one.
  const hasWaiverFinding = findings.some((f) => f.id === 'waiver-cooling-off');
  const lawyerQuestions = [
    ...new Set(
      findings
        .filter((f) => !(hasWaiverFinding && f.id === 'lawyer-review-condition-missing'))
        .map((f) => f.question)
        .filter(Boolean)
    ),
  ];

  return {
    detectedType,
    coverage: {
      wordCount: facts.wordCount,
      clauseRulesChecked,
      protectionChecksChecked,
      checksRun: clauseRulesChecked + protectionChecksChecked,
      thinInput,
      minWordsForNoFlagVerdict: MIN_WORDS_FOR_NO_FLAG_VERDICT,
    },
    tone,
    verdict,
    summary,
    redCount,
    amberCount,
    goodCount,
    findings,
    lawyerQuestions,
    facts,
  };
}

/**
 * 3 Realistic 1-Click Sample Canadian Real Estate Contracts so users can try the scanner immediately.
 */
export const SAMPLE_CONTRACTS = [
  {
    id: 'sample-ontario-aps',
    label: 'Sample Ontario Purchase Offer (Risky)',
    type: 'purchase',
    text: `AGREEMENT OF PURCHASE AND SALE — ONTARIO RESIDENTIAL (SCHEDULE A)
Property: 42 Maple Grove Crescent, Brampton, ON
Purchase Price: $845,000.00 | Deposit: $40,000.00 | Completion Date: March 15, 2027

1. AS-IS CONDITION: The Buyer acknowledges and agrees that the property, including all buildings and appliances, is being sold strictly as-is, where-is without any warranty as to condition or fitness.
2. DEPOSIT: In the event the Buyer fails to complete this transaction for any reason, the deposit shall be immediately forfeited as liquidated damages and the Buyer waives any right to a refund of the deposit.
3. RENTAL EQUIPMENT: The Buyer agrees to assume the rental hot water tank and rental furnace with Reliance Home Comfort on closing at the Buyer's sole expense.
4. BASEMENT APARTMENT: The Seller does not warrant the retrofit status of the basement apartment and makes no representation that it is a legal second suite.
5. FIXTURES EXCLUDED: Dining room chandelier, EV wall charger, and smart thermostat are fixtures excluded from the sale.
6. REPRESENTATION: Both parties acknowledge Multiple Representation where the brokerage represents both the Buyer and the Seller.
7. FIRM OFFER: This is a firm and binding unconditional offer with no financing or inspection conditions attached.`,
  },
  {
    id: 'sample-precon-condo',
    label: 'Sample Pre-Construction Condo',
    type: 'precon',
    text: `PRE-CONSTRUCTION CONDOMINIUM AGREEMENT OF PURCHASE AND SALE
Project: Skyline Towers Phase 2 — Unit 1804, Mississauga, ON
Purchase Price: $689,000.00 | Total Deposit: $103,350.00 | Tentative Occupancy: November 1, 2028

1. INTERIM OCCUPANCY: The Purchaser shall take interim occupancy and pay a monthly occupancy fee including estimated taxes, common expenses, and interest on the unpaid balance prior to final closing.
2. CLOSING EXTENSIONS: The Vendor may unilaterally extend the occupancy date and closing date by up to 24 months subject to Tarion outside occupancy date guidelines.
3. DEVELOPMENT CHARGES: On final closing, the Purchaser shall reimburse the Vendor for all municipal development charges, educational levies, parkland levies, and Section 37 builder adjustments imposed by the City.
4. ASSIGNMENT: The Purchaser may not assign this agreement prior to final closing without written consent and payment of a $10,000 assignment fee.
5. COOLING-OFF PERIOD: Pursuant to the Condominium Act, the Purchaser has ten (10) calendar days to rescind this agreement and conduct a lawyer's review.`,
  },
  {
    id: 'sample-ontario-lease',
    label: 'Sample Rental Lease (Tricky Clauses)',
    type: 'lease',
    text: `RESIDENTIAL LEASE AGREEMENT — SCHEDULE A ADDENDUM
Rental Unit: Basement Suite, 18 Cedar Lane, Toronto, ON
Monthly Rent: $2,350.00 | Lease Start: February 1, 2027

1. DEPOSITS: Tenant shall pay first and last month's rent plus a $1,000 refundable damage deposit and a $250 non-refundable cleaning fee prior to move-in.
2. PET POLICY: No pets allowed whatsoever on the premises. Pets are strictly prohibited and will result in immediate eviction.
3. REPAIRS & APPLIANCES: Tenant is responsible for all repairs and maintenance to appliances, plumbing, and heating, including the first $250 of each repair call.
4. PAYMENT METHOD: Twelve (12) post-dated cheques are required at lease signing.
5. RENT INCREASES: Monthly rent will automatically increase by 8% on every anniversary date and Tenant waives 90-day notice of rent increase.`,
  },
];
