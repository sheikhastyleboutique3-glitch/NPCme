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
In the project's API settings copy the **Project URL** and the **anon (publishable) key** into `js/config.js`:

```js
SUPABASE_URL: "https://xxxxxxxx.supabase.co",
SUPABASE_ANON_KEY: "..."
```

Both are meant to be public. **Never** put the `service_role` / secret key in this repository.
Then change `VERSION` in `sw.js`, commit and push.

## 4. Make yourself the admin
Sign in once on the site, then run this in the SQL Editor with your email:

```sql
insert into public.admins select id from auth.users where email = 'you@example.com';
```

The **Admin** button now appears in My Panel.

## 5. Before inviting people
- **Email sending.** Supabase's built-in sender allows only a few emails per hour and is meant for testing. Set up your own SMTP provider under Authentication settings.
- **Spam.** Consider turning on CAPTCHA protection only after adding a CAPTCHA widget to the sign-in form (not included yet).
- **Your duties.** You now hold people's email addresses. Answer deletion requests (members can also delete themselves in My Panel), and check the moderation queue often.
- Free Supabase projects can be paused after a period of inactivity.
- Test with two different email addresses: post, approve, follow, comment.

## What is public
Handle, bio, skills, approved projects and their updates, comments, milestones and help offers, approved wall posts and best scores.
Private: email, cloud save, who you follow, notifications.
