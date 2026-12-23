/** SERVICES and DOMAINS come from the NMM Softwares company profile. SCREEN is the movies & games side. */

export const SERVICES = [
  { tag: "Build", t: "Application Development", lede: "Custom web, mobile and desktop apps built to your requirements, from the first idea to a production-ready product.",
    items: ["Requirement analysis and technical consulting", "UI/UX design and prototyping", "Native and cross-platform mobile apps (Android, iOS)", "Web applications and progressive web apps (PWAs)", "Backend, API and database development", "Third-party integrations (payments, maps, SMS, email, CRMs)"] },
  { tag: "Sustain", t: "Application Maintenance & Support", lede: "Keep your apps secure, fast and up to date after launch.",
    items: ["Bug fixes and performance tuning", "OS, framework and security updates", "Feature enhancements and version upgrades", "Server monitoring and uptime management", "Monthly or annual maintenance contracts (AMC)", "Legacy app modernization and migration"] },
  { tag: "Launch", t: "Website Design & Development", lede: "Websites that help your business get found and win customers.",
    items: ["Business and corporate websites", "Landing pages for campaigns and product launches", "E-commerce stores", "Portfolio and personal brand websites", "CMS-based sites (WordPress, headless CMS) you can update yourself", "SEO-ready, mobile-responsive, fast-loading builds"] },
  { tag: "Operate", t: "Complete Hosting & Post-Production DevOps", lede: "We host your application, take it live and keep it running smoothly after production, so you never have to manage servers yourself.",
    items: ["End-to-end hosting: domain, DNS, SSL and business email", "Cloud servers on AWS, Azure, Google Cloud, DigitalOcean", "Deployment and app store publishing (Google Play, App Store)", "CI/CD pipelines for automated, low-downtime releases", "Server monitoring, uptime alerts and log management", "Auto-scaling and load balancing for traffic spikes", "Automated backups and disaster recovery", "Security patching, firewall setup and SSL renewals", "Database administration and performance tuning", "Cloud cost optimization"] },
  { tag: "Shape", t: "UI/UX Design", lede: "Interfaces people understand at first glance, and enjoy coming back to.",
    items: ["Wireframes, mockups and clickable prototypes", "Design systems and brand-consistent interfaces", "Redesigns of existing apps and websites"] },
  { tag: "Verify", t: "Quality Assurance & Testing", lede: "Every release checked before your customers ever see it.",
    items: ["Manual and automated testing", "Performance, load and security testing", "Cross-device and cross-browser testing"] },
];

/** need = the value of the matching "I need help with" option in the contact brief */
export const SCREEN = [
  { tag: "License", t: "OTT Movie Rights", need: "OTT movie rights", lede: "Digital streaming rights for your movie, with what is licensed, where and for how long agreed up front.",
    items: ["Streaming rights for finished movies", "Terms by territory, language and duration", "Exclusive or non-exclusive licences"] },
  { tag: "Listen", t: "Audio Rights", need: "Audio rights", lede: "The music and sound of your movie, handled as rights of their own.",
    items: ["Songs and soundtrack albums", "Background score", "Release on music streaming platforms"] },
  { tag: "Broadcast", t: "Satellite Rights", need: "Satellite rights", lede: "Television broadcast rights for your movie, handled separately from streaming.",
    items: ["Rights for TV channels", "Terms by language and region", "TV premiere timing alongside OTT"] },
  { tag: "Stream", t: "Movie OTT Distribution", need: "Movie OTT distribution", lede: "Your movie delivered to OTT platforms, ready for TV, tablet and phone.",
    items: ["Placement with OTT platforms", "Masters, subtitles and artwork prepared", "Release date planning"] },
  { tag: "Binge", t: "Web Series OTT Distribution", need: "Web series OTT distribution", lede: "Seasons and episodes taken to streaming, in the right order and on schedule.",
    items: ["Full-season or weekly release", "Episode-by-episode delivery", "Artwork and synopses for each episode"] },
  { tag: "Screen", t: "Theatre Distribution", need: "Theatre distribution", lede: "Getting your movie into cinemas and in front of an audience.",
    items: ["Release planning by city and region", "Coordination with theatres", "Theatre-to-OTT window planning"] },
  { tag: "Promote", t: "Movie Marketing", need: "Movie marketing", lede: "Build the audience before release day, and keep them coming after it.",
    items: ["Trailer, teaser and poster campaigns", "Social media promotion", "Movie websites and landing pages"] },
  { tag: "Play", t: "Game Development", need: "Game development", lede: "Games designed, built and tested by the same team that builds our apps.",
    items: ["Mobile, web and desktop games", "Game design, UI and 3D", "Testing across devices", "App store publishing"] },
];

export const DOMAINS = [
  { t: "Media & Entertainment", g: ["#2f1b6b", "#7b2ff7", "#f107a3"], icon: "play", items: [
    ["Custom OTT platforms", "White-label, customer-owned video streaming apps with subscriptions, pay-per-view, live streaming and smart TV apps (Android TV, Fire TV)."],
    ["Music streaming apps", "Playlists, offline downloads, artist profiles, podcasts and audio streaming."],
    ["Podcast and audiobook platforms", ""],
  ] },
  { t: "Business & Enterprise", g: ["#0b1d4d", "#2f6bff", "#8fd3ff"], icon: "grid", items: [
    ["Business management apps", "CRM, ERP, HR and payroll, attendance."],
    ["Inventory management systems", "Stock tracking, barcode/QR scanning, purchase orders, multi-warehouse support, low-stock alerts."],
    ["Point of Sale (POS) systems", "For retail and restaurants."],
    ["Billing, invoicing and GST-ready accounting tools", ""],
    ["Field service and workforce tracking apps", ""],
    ["Internal dashboards and reporting tools", ""],
  ] },
  { t: "Commerce & Marketplaces", g: ["#3a1500", "#ff7a18", "#ffd36e"], icon: "bag", items: [
    ["E-commerce apps", "With web, Android and iOS storefronts."],
    ["Multi-vendor marketplaces", ""],
    ["Booking and reservation systems", "For salons, clinics, hotels and events."],
  ] },
  { t: "Education & Learning", g: ["#062a2a", "#0fb9b1", "#b9ffe9"], icon: "cap", items: [
    ["E-learning / LMS platforms", "Courses, quizzes, certificates."],
    ["Online coaching and live class apps", ""],
    ["School and college management systems", ""],
  ] },
  { t: "Health & Wellness", g: ["#04261a", "#16c47f", "#c6ffe0"], icon: "heart", items: [
    ["Telemedicine and doctor appointment apps", ""],
    ["Fitness, yoga and diet tracking apps", ""],
    ["Clinic and pharmacy management systems", ""],
  ] },
  { t: "Finance & FinTech", g: ["#141a05", "#9bd31f", "#f0ffb0"], icon: "wallet", items: [
    ["Digital wallets and UPI-integrated payment apps", ""],
    ["Expense trackers and personal finance apps", ""],
  ] },
  { t: "Social & Community", g: ["#2a0620", "#ff4f8b", "#ffc1d6"], icon: "chat", items: [
    ["Social networking and community apps", ""],
    ["Real-time chat and messaging apps", ""],
    ["Event and ticketing platforms", ""],
  ] },
  { t: "Logistics & Mobility", g: ["#1d1300", "#f5b400", "#fff0b3"], icon: "pin", items: [
    ["Taxi and ride-hailing apps", ""],
    ["Fleet management and GPS tracking", ""],
    ["Courier and delivery tracking apps", ""],
  ] },
  { t: "Real Estate & Property", g: ["#1b0d33", "#8a7dff", "#e3ddff"], icon: "home", items: [
    ["Property listing portals", ""],
    ["Rental and property management apps", ""],
  ] },
  { t: "Emerging Technology", g: ["#00162b", "#00b3ff", "#d4f3ff"], icon: "spark", items: [
    ["AI-powered apps", "Chatbots, AI assistants, recommendation engines, document automation."],
    ["SaaS products", "Multi-tenant subscription software."],
  ] },
];



export const ICONS = {
  play: '<rect x="8" y="14" width="48" height="34" rx="6"/><path d="M28 24l12 7-12 7z"/>',
  grid: '<rect x="8" y="8" width="20" height="20" rx="4"/><rect x="36" y="8" width="20" height="20" rx="4"/><rect x="8" y="36" width="20" height="20" rx="4"/><path d="M36 46h20M46 36v20"/>',
  bag: '<path d="M12 22h40l-4 32H16z"/><path d="M24 22v-4a8 8 0 0 1 16 0v4"/>',
  cap: '<path d="M4 26l28-12 28 12-28 12z"/><path d="M16 32v12c8 6 24 6 32 0V32"/>',
  heart: '<path d="M32 54S8 40 8 24a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 16-24 30-24 30z"/>',
  wallet: '<rect x="6" y="16" width="52" height="36" rx="6"/><path d="M6 26h52M42 38h8"/>',
  chat: '<path d="M8 14h36v24H22l-10 8v-8H8z"/><path d="M48 24h8v22h-4v6l-8-6H30v-4"/>',
  pin: '<path d="M32 58s18-16 18-30a18 18 0 0 0-36 0c0 14 18 30 18 30z"/><circle cx="32" cy="28" r="6"/>',
  home: '<path d="M8 30L32 10l24 20"/><path d="M14 26v28h36V26"/><path d="M26 54V40h12v14"/>',
  spark: '<path d="M32 6l5 17 17 5-17 5-5 17-5-17-17-5 17-5z"/>',
};
