/* Community board settings. ONLY the maintainer edits this file. */
window.NPCME_COMMUNITY = {
  repo: "sheikhastyleboutique3-glitch/NPCme",
  requireApproval: true,   // show only posts with the "approved" label. false = show every "[Project]" post until you close it.

  /* A donate button appears ONLY for links listed here, by issue number.
     Check who is behind the page before adding it. Authors cannot change this. */
  verifiedDonations: {
    // 12: "https://www.gofundme.com/f/example"
  },
  donationHosts: ["gofundme.com", "opencollective.com", "ko-fi.com", "github.com", "patreon.com", "buymeacoffee.com", "launchgood.com", "kickstarter.com", "indiegogo.com"],

  /* Established charities, linked to their own official sites. NPCme is not affiliated with them. */
  charities: [
    { name: "UNICEF", url: "https://www.unicef.org", en: "Children in need, worldwide.", ar: "الأطفال المحتاجون حول العالم." },
    { name: "Médecins Sans Frontières", url: "https://www.msf.org", en: "Medical care in crises.", ar: "الرعاية الطبية في الأزمات." },
    { name: "ICRC", url: "https://www.icrc.org", en: "Help for people affected by war.", ar: "مساعدة المتضررين من الحروب." },
    { name: "World Food Programme", url: "https://www.wfp.org", en: "Food for hungry communities.", ar: "الغذاء للمجتمعات الجائعة." }
  ]
};
