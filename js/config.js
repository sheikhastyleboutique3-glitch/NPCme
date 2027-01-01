/* ===== NPCme — edit ONLY this file to set your real links and dates ===== */
window.NPCME_CONFIG = {
  // Any value that still contains "[" is shown on the site as "TBA / soon".
  CONTRACT_ADDRESS: "[ADD CONTRACT ADDRESS]",
  CHAIN: "[ADD CHAIN]",
  BUY_URL: "[ADD BUY LINK]",
  CHART_URL: "[ADD CHART LINK]",
  EXPLORER_URL: "[ADD EXPLORER LINK]",
  X_URL: "[ADD NPCme X LINK]",
  TELEGRAM_URL: "[ADD NPCme TELEGRAM LINK]",
  GITHUB_URL: "https://github.com/sheikhastyleboutique3-glitch/NPCme",
  DONATION_ADDRESS: "[ADD COMMUNITY WALLET - only if you collect donations]",

  // Launch day, format YYYY-MM-DD. Leave empty and the roadmap shows "Day +N" instead of dates.
  LAUNCH_DATE: "",

  // Relationship with NPC official. Change to "confirmed" ONLY after they agree.
  // "pending"   -> site says: community tribute, not officially affiliated.
  // "confirmed" -> site switches to the "official community" wording.
  FATHER_AGREEMENT: "pending",

  // Father (NPC official) — from the public X profile.
  FATHER_X: "https://x.com/NonPlayableCoin",
  FATHER_TG: "https://t.me/nonplayablecoin",

  // Tokenomics: fill in only what is true. Leave "[TBA]" for anything undecided.
  TOKENOMICS: {
    supply: "[TBA]",
    liquidity: "[TBA]",
    taxes: "[TBA]",
    teamAllocation: "[TBA]",
    communityAllocation: "[TBA]",
    contractRenounced: "[TBA]",
    liquidityLocked: "[TBA]"
  },

  // Optional: form endpoint (e.g. Formspree) so Support Wall submissions reach you.
  SUBMIT_ENDPOINT: "",

  // Accounts. Leave empty for preview mode. Both values are public by design (see docs/ACCOUNTS.md).
  // NEVER put the "service_role" / secret key here.
  SIGNIN_X: false, // set to true after enabling "X / Twitter (OAuth 2.0)" in Supabase
  SUPABASE_URL: "https://umlgnacywqjynpdciwiq.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_pvNVmA2r-d7jQbA6NogG9Q_YkOd1gbg"
};
