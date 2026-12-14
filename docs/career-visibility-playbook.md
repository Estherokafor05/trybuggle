# Career Visibility Playbook

Set `NEXT_PUBLIC_CAREER_PLAYBOOK=open` at build time. The signed-in pages use the existing LMS learner and migration 029. The first step accepts a pasted search result. Claude is optional and limited to Steps 1 and 2. Later drafts use the learner’s data in their browser.

## Review the learner journey

- Start at `/career-visibility-playbook`. Sign in, paste search evidence and analyse it or continue manually. Write a positioning statement, three results and three topics.
- Pick a result in Step 3, add a project title and approach, and check that a private project cannot be downloaded. Sharing requires a public or anonymised selection and explicit inclusion. Anonymisation is manual. Check the preview for confidential details before sharing.
- Edit or accept the LinkedIn drafts, select a home base and log a search result. Flag a gap and look for the task on the dashboard.
- Choose a channel, make three ideas, set a posting date and time, then plan and mark a post published. This records a plan. It never publishes externally.
- Add a person and next action, review the introduction, plan a talk and shortlist five outlets. The speaker kit uses an optional local image which is discarded on navigation.
- Record one baseline signal and a reflection. Return at each checkpoint to fill in more. Starting a new cycle reopens Step 9 and retains past records. The new start date can be adjusted in Step 6.
- On a private device enable offline reading on the dashboard. Open steps can save edits locally. The installed offline view shows saved drafts and planned posts read-only. Sign-out clears the local copy. The service worker only caches static files.

## Reminder delivery

The existing daily `/api/cron/emails` job checks opt-in preferences once per day. The posting time is a planning aid. Delivery runs on the chosen days at the job time. The scheduler uses the saved device time zone and a unique send record per learner, reminder and day.

- Push requires `NEXT_PUBLIC_VAPID_PUBLIC_KEY` at build time and `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` on the server. Use a valid contact URI for the subject. Never expose the private key. The device must grant notification permission.
- Email fallback uses the existing verified account, email preference, unsubscribe flow and Resend configuration. No reminder is sent without an opted-in category and start date.
- The deployment needs a running scheduler with `CRON_SECRET`. Check actual delivery with a designated test account before rollout. Do not run the shared daily job manually against learner data to test one account.

## Local checks

Use an isolated local database with the migrations applied and auth rate limiting disabled for Playwright. See `tests/browser/local-only.ts`. Run `npm run typecheck`, `node --import tsx --test tests/db/playbook*.test.ts tests/playbook-content.test.mjs` and `NEXT_PUBLIC_CAREER_PLAYBOOK=open PLAYWRIGHT_BASE_URL=http://localhost:3000 npm run test:browser -- tests/browser/playbook.spec.ts` with the local app running. Model responses in the browser suite are fixtures.
