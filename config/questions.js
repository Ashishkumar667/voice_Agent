// Define the script the bot will follow on the call.
// `intro` is spoken once at the start; the bot then asks each `question` in order.
// `outro` is spoken at the end before hanging up.

module.exports = {
  // ── Stipend bounds — used by the negotiation guardrails ─────────────────
  stipend: {
    currency:     'AED',
    anchor:       1400,        // open with this number
    cap:          1450,        // never exceed this
    perPeriod:    'month',     // 'month' | 'year'
  },

  // ── Spoken intro played before the first question ───────────────────────
  intro:
    "Hello, and thank you for your interest in ADCCI — the Abu Dhabi Chamber " +
    "of Commerce and Industry. This is an automated screening call from our " +
    "recruitment team. I'll ask you a short set of questions about your background, " +
    "availability, and stipend expectations. Please answer each one clearly after " +
    "the beep. The call will take about ten minutes and is being recorded for " +
    "review by our HR team.",

  // ── Questions asked in order — each is a beep-separated prompt ──────────
  // Order matters: identity → interest → background → stipend → logistics.
  questions: [
    "Could you please confirm your full name as it appears on your CV?",

    "Have you reviewed the role description we sent you, and are you still " +
    "interested in moving forward with the application?",

    "Could you briefly walk me through your most recent role and what you " +
    "were responsible for there?",

    "Are you currently employed? If yes, what is your current monthly stipend " +
    "or salary in AED?",

    "What stipend are you expecting per month for this internship role with " +
    "ADCCI? Please give a specific number in AED.",

    "What is your notice period in days, if any, with your current employer?",

    "This role is based in Abu Dhabi. Are you able to work from our Abu Dhabi " +
    "office, and if you are not currently in the UAE, are you open to relocating?",

    "Is there anything else about your availability, work authorisation, or " +
    "circumstances we should know before scheduling the next round?",
  ],

  // ── Negotiation block — used when candidate's expected stipend > anchor ─
  // The screener uses these scripts in order:
  //   1. openingOffer         — always send this first if expected > anchor
  //   2. counterAnchor        — if candidate counters above anchor but ≤ cap
  //   3. finalOffer           — at cap, frame as final move
  //   4. escalateToHR         — if candidate rejects cap, escalate
  negotiation: {
    openingOffer:
      "Thank you for sharing that. The standard stipend for this internship " +
      "role at ADCCI is one thousand four hundred AED per month. This includes " +
      "structured mentorship, exposure to senior leadership, and a clear path " +
      "to a full-time offer based on performance. Would that work for you?",

    counterAnchor:
      "I understand. I can take this back to the team — what specific number " +
      "would make this work for you, keeping in mind this is an internship-tier " +
      "role rather than a senior position?",

    finalOffer:
      "Thank you for being open about your expectations. The absolute maximum " +
      "we can offer for this internship is one thousand four hundred and fifty " +
      "AED per month. This is a final number set by HR, but it does come with " +
      "the full benefits package. Can you accept that as a final offer?",

    escalateToHR:
      "I appreciate your honesty. The number you have in mind is above what " +
      "our HR team has approved for this role, so I will need to flag this " +
      "for them to review. Someone from our HR team will get back to you " +
      "within two business days. Thank you for your time today.",

    accepted:
      "Excellent — I'll record that you've accepted at the agreed stipend. " +
      "We'll move you forward to the next stage. You'll receive a follow-up " +
      "email within twenty-four hours with the details of the assessment round.",
  },

  // ── Spoken outro played after all questions + negotiation are done ──────
  outro:
    "Thank you very much for your time today. Your answers and our conversation " +
    "have been recorded and will be reviewed by our HR team. If you are advanced " +
    "to the next stage, you will receive an email within two business days with " +
    "the details of the technical assessment. Have a great day, and goodbye.",

  // ── Structured fields the screener should extract from each question ────
  // Maps question index → field name on transcript[].metadata.
  // The voice-to-data layer uses this to build the metadata object that
  // gets persisted via POST /candidates/:id/transcript.
  extractFields: {
    0: { field: 'confirmedName',     type: 'string' },
    1: { field: 'interestConfirmed', type: 'boolean' },
    2: { field: 'recentRoleSummary', type: 'string' },
    3: { field: 'currentSalary',     type: 'number',  unit: 'AED/month' },
    4: { field: 'expectedStipend',   type: 'number',  unit: 'AED/month' },
    5: { field: 'noticePeriodDays',  type: 'number' },
    6: { field: 'relocationOk',      type: 'boolean' },
    7: { field: 'additionalNotes',   type: 'string' },
  },
};

