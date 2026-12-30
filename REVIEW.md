# For Om to review before publishing

## Still open

0. **Loopi case study redesign** (branch `loopi-case-study`, not deployed). Please check:
   - **Counts are a snapshot** of the app's working tree on 30 Dec 2026, which has about 436 uncommitted
     changes: 33 levels, 567 challenges, 315 guide chapters, 41 picture stories (33 level guides plus 8 in
     How AI works), 62 placement questions, about 14,000 and 5,000 interpreter lines, about 4,100 tests in 90
     files. The page doesn't say the tests pass: 13 failed in that run (9 timeouts, 2 in uncommitted
     content).
   - **Wardrobe:** the page says 24 hats and 18 backpacks, which is what the live preview shows. The working
     tree has 30 and 22.
   - **Mode names:** the page leads with the website's names and gives the app's names alongside (Plan & Build,
     Code Assembly, Predict the Output, Find the Bug, Write the Code). The modes are shown in the app's order
     of help, which differs from the order in the brief.
   - **Accessibility gaps** are stated openly: reduce motion doesn't follow the phone's setting yet, and white
     on pink is 3.0:1. Remove them if you'd rather fix them first.
   - **"How AI works"** is described as in the preview, while learnloopi.com lists it as coming next.
   - **Films:** captured from the preview with developer options (god mode) for the Path, Practice and
     Assessment Centre clips. Captions never present those unlocks as earned. The island clip is cropped
     because god mode labels the card "In your collection".
   - **Media size:** about 31 MB in `public/showcases/loopi/media/`, loaded lazily.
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
7. **NSWEC role.** It's listed first under work experience with "NSW Government Graduate Program" underneath.
   Confirm you're happy to name the program.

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
