# Switching on accounts (about 15 minutes)

Until you do this, the site runs in **preview mode**: sign-in, projects and the admin panel work, but only inside your own browser.

## 1. Create the database
1. Create a free account at https://supabase.com and a new project. Keep the database password private.
2. Open **SQL Editor**, paste all of [`supabase/setup.sql`](../supabase/setup.sql) and press **Run**. Run it once.

## 2. Allow the sign-in link to return to the site
In **Authentication > URL Configuration**:
- Site URL: `https://npcme.onrender.com`
- Redirect URLs: add `https://npcme.onrender.com/account.html`

## 3. Connect the site
In the project's API settings copy the **Project URL** and the **publishable key** (`sb_publishable_...`) into `js/config.js`:

```js
SUPABASE_URL: "https://xxxxxxxx.supabase.co",
SUPABASE_ANON_KEY: "..."
```

Both are meant to be public. **Never** put the secret (`sb_secret_...` or `service_role`) key in this repository.
Then change `VERSION` in `sw.js`, commit and push.

## 4. Make yourself the admin
Sign in once on the site, then run this in the SQL Editor with your email:

```sql
insert into public.admins select id from auth.users where email = 'you@example.com';
```

The **Admin** button now appears in My Panel.

## 5. Before inviting people
- **Email sending is required.** Supabase's built-in sender only delivers to the email addresses of your own Supabase team, about 2 per hour. Nobody else can sign in until you set up your own SMTP provider ([guide](https://supabase.com/docs/guides/auth/auth-smtp)).
- **Spam.** Consider turning on CAPTCHA protection only after adding a CAPTCHA widget to the sign-in form (not included yet).
- **Your duties.** You now hold people's email addresses. Answer deletion requests (members can also delete themselves in My Panel), and check the moderation queue often.
- Free Supabase projects can be paused after a period of inactivity.
- Test with two different email addresses: post, approve, follow, comment.

## Sign in with Google or X (no emails needed)
Callback URL for both: `https://<project-ref>.supabase.co/auth/v1/callback`
- **Google:** [Supabase guide](https://supabase.com/docs/guides/auth/social-login/auth-google). The button appears by itself once the provider is enabled. Publish the app under *Audience*, or only test users can sign in.
- **X:** [Supabase guide](https://supabase.com/docs/guides/auth/social-login/auth-twitter), provider **X / Twitter (OAuth 2.0)**. Then set `SIGNIN_X: true` in `js/config.js`.

Client secrets go into Supabase only, never into this repository.

## Community features (run once)
Paste all of [`supabase/upgrade-1.sql`](../supabase/upgrade-1.sql) into the SQL Editor and press **Run**. This switches on the Living Crowd, Together Canvas, Weekly Challenge, Endless Story, member profiles, project crews and pictures.
Then run [`supabase/upgrade-2.sql`](../supabase/upgrade-2.sql) the same way to allow pictures on challenge entries.
Open a challenge from the Weekly Challenge page while signed in as admin.

## Members Chat (run once)
Paste all of [`supabase/upgrade-3.sql`](../supabase/upgrade-3.sql) into the SQL Editor and press **Run**. It also creates a private storage space for attachments (10 MB per file).
- Voice and video calls open on https://meet.jit.si. The person who starts a call has to sign in there.
- Check reports in the Admin panel often. Free Supabase storage is limited, so watch usage under **Storage**.

## Upload limit, badge and first steps (run once)
Run [`supabase/upgrade-4.sql`](../supabase/upgrade-4.sql) after upgrade-3.

## Talent badges and friends (run once)
Run [`supabase/upgrade-5.sql`](../supabase/upgrade-5.sql) after upgrade-4.

## Stars, Duo Arena, gifts and trades (run once)
Run [`supabase/upgrade-6.sql`](../supabase/upgrade-6.sql) after upgrade-5. If you have not run upgrade-5 yet, run [`supabase/upgrade-5-and-6.sql`](../supabase/upgrade-5-and-6.sql) instead of both. Card stats are copied into the database: rebuild them if you change `js/content-battle.js`.

## Open City (run once)
Run [`supabase/upgrade-7.sql`](../supabase/upgrade-7.sql) after upgrade-6. Players sync about once a second through the database, which uses free-plan bandwidth: watch **Usage** if many people play.

## Bigger city (run once)
Run [`supabase/upgrade-8.sql`](../supabase/upgrade-8.sql) after upgrade-7 so other players see you in the outer districts.

## Telegram announcements
1. In Telegram, message **@BotFather**, send `/newbot` and follow the steps. Keep the token private.
2. Create a channel or group and add the bot as an admin that can post.
3. In GitHub: repository **Settings > Secrets and variables > Actions > New repository secret**. Add `TELEGRAM_BOT_TOKEN` (from BotFather) and `TELEGRAM_CHAT_ID` (for a public channel, its `@name`).
4. Open the **Actions** tab, choose **Telegram daily post** and press **Run workflow** to test it. It then runs daily at 15:00 UTC.

## Your own domain
1. Buy a domain from any registrar.
2. In Render: your site > **Settings > Custom Domains > Add**, then create the DNS record Render shows at your registrar.
3. Update the **Site URL** and **Redirect URLs** in Supabase, the **Authorized JavaScript origins** in Google, and the site address in `tools/telegram-post.mjs` and the pages' sharing tags.

## What is public
Handle, bio, skills, approved projects and their updates, comments, milestones and help offers, approved wall posts and best scores, join date, canvas pixels (with your handle), challenge entries, story lines and crew memberships.
Private: email, cloud save, who you follow, notifications.
