# For Om to review before publishing

## Still open

1. **Loopi role** (`src/pages/work/loopi.astro`, "My part"). The site says you did all of the following yourself:
   - product design
   - the app
   - the curriculum, guides and challenges
   - the rating system
   - the mascot, illustrations and animation
   - the marketing site and legal pages

   Remove anything someone else made or that came from an asset pack.
2. **Loopi Elo wording.** The site says the rating "works like Elo in chess" and that challenges carry their own ratings.
3. **Drafted text in your voice.** Read these as you review the site:
   - the About section
   - "Decisions I'd defend" (Loopi)
   - "Decisions and lessons" (EightScope)
   - the "What I learned" lines for the TLS, Android and IDS projects
4. **Sydney Roof Painting.** It's listed as "Ongoing" with no start date. Add one in `src/data/site.ts` and the résumé if
   you want it shown.
5. **Missing years.** The IDS and Android projects have no year.

6. **Loopi screens.** When the updated preview is live, send the screens you want featured. The home page story and
   the case study both need the new captures.
7. **NSWEC section.** The AFR ranking line cites Inside State Government, and the election date comes from the NSW
   Electoral Commission's site. Confirm you're happy to name the NSW Government Graduate Program.

## Settled

- **Loopi:** "coming to the App Store and Google Play in January or February 2027". There are no store links until it
  launches.
- **EightScope:** "2026, founder and lead developer". Nothing says whether you're still developing it.
- **NSW Electoral Commission:** Digital Graduate, starting 1 February 2027. No work-rights line.
- **Contact:** contact@omshahinfo.com everywhere. Your phone number stays private.

## Privacy decisions

- **Withheld papers.** The SMS report, ethics report and capstone journal aren't published, because they contain your
  student ID or UTS email. They're marked "Available on request".
- **Cloud paper links.** The cloud paper's reference links end in `?utm_source=chatgpt.com`. Consider cleaning them
  before you publish.
- **Migrate Zone screenshot.** The internal dashboard screenshot (`toolkit.png`) is excluded.
- **DNS capture.** The PCAP isn't published. The chart uses only timing and entropy values derived from it.
- **`security.txt`.** It uses contact@omshahinfo.com. The `Policy:` line is removed, and it expires on 2027-06-10.

## Live dependencies

- **SMS demo.** It calls your Hugging Face Space. If the Space is asleep, the demo shows a retry message.

## Not done, on purpose

- **Deployment.** Nothing has been deployed or pushed.
