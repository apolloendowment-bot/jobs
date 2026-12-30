# Alumni website, agent and admin page

Upload this folder to GitHub once. You then run everything from the admin page. No paid server is needed.

## Set up

1. On GitHub, create a **public** repository with a README, so that it has a `main` branch. Name it, for example, `alumni-site`.
2. In the repository, open **Settings > Pages** and set Source to **GitHub Actions**.
3. Open **Code > Add file > Upload files**. Drag in **everything inside this folder** and commit.
4. Check that `.github/workflows/agent.yml` was uploaded. Mac and some browsers hide folders that start with a dot. If it is missing, choose **Add file > Create new file**, name it `.github/workflows/agent.yml`, and paste in everything from `workflow-copy.txt`.
5. Open **Actions** and wait for a green tick. Your site is at `https://YOURNAME.github.io/alumni-site/`.

Never put private alumni or donor data in the repository. Anyone can read it.

## Admin page

Open `https://YOURNAME.github.io/alumni-site/admin.html`. Sign in with your repository name and an access key; the page explains how to make the key. Nobody can change anything without a key. If a key leaks, delete it on GitHub.

| Section | What you do there |
|---|---|
| News to approve | Write your own headline and story, choose a topic, then approve or skip |
| SEO | See the score, whether the agent is working, each problem, and automatic fixes you can undo |
| Stories | Edit posts with a live score, suggested topics and questions |
| Keywords | Paste keywords or upload a CSV from Search Console or Keyword Planner |
| Practice tests | Make tests by exam and subject |
| Funds, Events, Authors | Add, edit or delete |
| Settings | Names, emails, timings, other websites to compare |
| Go live | See what is still missing, then turn off demo mode |

Press **Publish changes** to save. The site updates in a few minutes.

An approved item that is under 100 words is saved as a draft until you add detail. A missing photo never stops a post: each page gets its own preview picture.

## Emails

Enter the admin's and superadmin's GitHub usernames in Settings. Each needs email notifications turned on at GitHub, and access to the repository. The agent opens a GitHub issue, and GitHub emails it. The two names decide who is emailed. They do not limit what each person can change.

## Optional extras

- **Contact form:** put the address from a form service in Settings. Until then, messages are not sent.
- **Social posts:** put your Buffer channel ids in Settings. Then, on GitHub, open **Settings > Secrets and variables > Actions** and add a secret called `BUFFER_API_KEY`. Posts are text with a link. Instagram and YouTube need pictures or video, so post those by hand.
- **Google:** add the site to Search Console, put its code in Settings, and submit `sitemap.xml` after going live. Google decides when to list pages.
- **Your own domain:** set it up in **Settings > Pages** on GitHub first, then enter the address in the admin page.

- **Live-on-Google emails and real search keywords:** in Google Cloud, turn on the Search Console API and create a service account with a JSON key. In Search Console, add the service account's email as an owner of the site. Then add the whole JSON key as a GitHub secret called `GOOGLE_SERVICE_KEY`. Never paste it into the admin page.
- **AdSense:** after Google approves your own domain, put the id in Settings. Ads load only on full stories.

## Changing the design later

The content, agent and SEO rules do not depend on the look. A new layout needs changes only in these files:

- `src/style.css`: colours, type and spacing
- `src/hero.mjs`: the home page picture
- `build.mjs`: the HTML of each page
- `src/og.mjs`: the preview pictures

Keep the text inside `<main>`. Run `node build.mjs` and `node agent/audit.mjs` after a change; the audit finds missing tags and broken links.

## Good to know

- The agent runs every 4 hours. GitHub can start a run late, or skip one at busy times.
- GitHub can pause scheduled runs after 60 days without activity. Turn them back on in Actions.
- Demo mode cannot be turned off while sample items remain, or before you confirm that the institution approved the site.
