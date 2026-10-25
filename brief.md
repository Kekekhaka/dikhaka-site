# Brief 1: Khaka Group website

Build a full single-page company website for "Khaka Group", a data engineering and business intelligence (BI) consultancy led by Kekeletso Khaka in South Africa.

BRAND
Theme: guinea fowl. Palette: charcoal #2B2F36, pearl white #F4F1EA, cobalt blue #2F6FB5, coral red #D6453D, ivory #E8D9A8. Subtle speckled pearl-spot background texture. Tone: confident, plain English, no jargon walls.

ANIMATION
- Hero: pearl spots drift slowly, gather into a flock of dots that flows across the screen, then settle into a pipeline diagram (source, transform, dashboard).
- Original SVG guinea fowl silhouette that walks across the footer on scroll.
- Section reveals: spots fade in and settle into place.
- Respect prefers-reduced-motion by turning all animation off for those users.
- CSS and SVG only, no heavy libraries.

SECTIONS
1. Hero: headline "Khaka Group", tagline "Clean data, moving together.", button "Book a discovery call".
2. What we do: data pipelines and migration, Power BI including paginated reports, Azure and Microsoft Fabric data platforms, SQL Server and SQL Server Integration Services, Python, SAP data extraction, Denodo data virtualisation, Power Apps and Power Automate.
3. How we work (the flock): Clean, Move, Report, one short line each.
4. Mission and values:
   Mission: "To turn messy, scattered data into clear information that organisations can trust and act on."
   Five value cards, each with a small original SVG guinea fowl icon, a one-word title and one line:
   - Clarity: Many small data points, one clear picture.
   - Teamwork: We work with your people and share what we know.
   - Vigilance: We watch your data and speak up early.
   - Clean data: Errors and duplicates removed so reports can be trusted.
   - Distinct quality: Careful, accurate work that stands out.
   Animate each card by letting pearl spots gather into its icon on scroll.
5. Tools: Azure Data Factory, Azure Databricks (medallion architecture, Unity Catalog), Microsoft Fabric, SQL Server, Power BI, Python.
6. About: Kekeletso Khaka, 7+ years in data engineering and BI. Certifications: Azure Data Engineer Associate, Power BI Data Analyst Associate, MCSA SQL 2016 Database Developer, AWS Data Analytics Fundamentals.
7. Contact: form with name, email, message, sending to [CONTACT EMAIL].
8. Footer: [COMPANY LEGAL NAME], registration number [CIPC REGISTRATION NUMBER], [BUSINESS ADDRESS OR "Gauteng, South Africa"], [PHONE], [VAT NUMBER IF APPLICABLE], B-BBEE (Broad-Based Black Economic Empowerment) status [LEVEL OR "EME affidavit available on request"], Central Supplier Database number [CSD NUMBER], privacy policy link.

PLACEHOLDERS
Keep every [SQUARE BRACKET] value exactly as written so it can be found and replaced. Collect all placeholders in one file (site-config.json) and have the page read from it, so updating a value there updates the whole site.

RULES
- Use only the facts above. Do not invent clients, case studies, awards, testimonials, statistics, guarantees, prices or past employers.
- Hide any footer line whose value is still a placeholder when the page is published.
- Include a privacy policy page that reflects POPIA (Protection of Personal Information Act) for the contact form.

TECH
Responsive, mobile first, accessible (AA contrast, alt text, keyboard focus), fast. One HTML file plus assets, site-config.json, and a short README listing what to replace and how to deploy.

# Brief 2: Privacy policy page

Create a privacy policy page for the Khaka Group website, linked from the footer. Use plain English, short paragraphs and clear headings. It must reflect the Protection of Personal Information Act (POPIA) of South Africa.

Use only the facts below. Keep every [SQUARE BRACKET] value as a placeholder in site-config.json.

RESPONSIBLE PARTY
[COMPANY LEGAL NAME], registration number [CIPC REGISTRATION NUMBER], [BUSINESS ADDRESS OR "Gauteng, South Africa"].
Information Officer: [INFORMATION OFFICER NAME], [CONTACT EMAIL].

SECTIONS
1. Who we are
2. What personal information we collect: name, email address and the message text submitted through the contact form. Nothing else is collected by us on purpose.
3. Why we collect it: to reply to your enquiry and, if you agree, to follow up about our services.
4. Legal basis: you submit the form voluntarily and consent to us using your details to respond.
5. Who we share it with: [FORM OR EMAIL SERVICE PROVIDER NAME] only, to deliver your message. We do not sell your information.
6. Where it is stored and how long we keep it: [HOSTING LOCATION], kept for [RETENTION PERIOD, e.g. 12 months] and then deleted.
7. How we protect it: access limited to Khaka Group, secure connection (HTTPS).
8. Cookies and analytics: [STATE "We do not use cookies or analytics" OR describe what is used].
9. Your rights: ask to see, correct or delete your information, or withdraw consent, by emailing [CONTACT EMAIL].
10. Complaints: you may complain to the Information Regulator (South Africa) at [INFORMATION REGULATOR CONTACT DETAILS, check current details on the regulator's website].
11. Changes to this policy and "Last updated: [DATE]".

RULES
- Do not claim certifications, audits or compliance guarantees.
- Do not invent providers, locations, retention periods or contact details.
- Hide the page link in the footer until all placeholders are filled, or show a clear "coming soon" note.
- Add a short line at the bottom: "This policy is a plain-language summary and does not replace legal advice."
