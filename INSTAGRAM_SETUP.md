# Instagram setup

Free. You create your own Meta app and use it only for your own account, so it does not need App Review. Meta renames these menus often.

## You need

- An Instagram **Professional** account (Creator or Business)
- A Facebook Page linked to it (Instagram app: Edit profile > Page)
- Full control of that Page from your Facebook account

A Page is required because Meta allows direct uploads from a computer only with Facebook Login, not Instagram Login.

## Create the app

1. Open https://developers.facebook.com/apps and create an app for managing Instagram content (type **Business**, if asked).
2. Add **Facebook Login for Business** and **Instagram** (the option with Facebook login).
3. Make sure these permissions are available: `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`.
4. In the Facebook Login settings, add this under **Valid OAuth Redirect URIs**:

   ```
   http://localhost:8000/api/instagram/callback
   ```
   If Meta refuses the address, leave it out. Localhost is normally accepted by itself while the app is in development mode.
5. Under **App settings > Basic**, copy the App ID and App secret into `.env`:

   ```
   JOO_META_APP_ID=...
   JOO_META_APP_SECRET=...
   ```
   If you made a Login **Configuration**, put its ID in `JOO_META_CONFIG_ID`.
6. Restart JOO, then **Settings > Connect Instagram**. Select both the Page and the Instagram account when Meta asks.
7. Click **Test connection**.

If the login page does not work, open the [Graph API Explorer](https://developers.facebook.com/tools/explorer), choose your app, create a user token with the four permissions, and use **Settings > Connect with a token instead**. Paste it there only, never in a chat.

JOO swaps the login for a Page token, which Meta documents as having no expiry date. It stops working if you change your Facebook password or remove the app.

## Turn publishing on

Publishing is off by default. When you are ready, set this in `.env` and restart:

```
JOO_PUBLISHING_ENABLED=true
```

**There is no test mode on Meta's side: a published Reel is public.** For the first try, use a video you are happy to have on your profile, schedule it a few minutes ahead and watch it.

## Hosting

Meta's general rule is that media must be on a public URL. The exception is [resumable upload](https://developers.facebook.com/docs/instagram-platform/content-publishing/resumable-uploads), which takes a file directly from your computer. JOO uses it, so your videos go only to Meta and no hosting is involved.

## Limits

- **Trial Reels:** Meta's API has them (`trial_params`), but documents them only for videos on a public URL. The upload from a computer says "Other parameters are not supported". So JOO does not publish them. Choose **Trial Reel, I will post it myself**, approve, and it gives you the file and caption, then records the link.
- **Video:** MP4 or MOV, H.264 or HEVC, 23 to 60 fps, up to 1920 px wide, 3 seconds to 15 minutes, 300 MB. JOO checks this and can make a compatible copy.
- **Text:** 2,200 characters and 30 hashtags, counting the CTA.
- **Posts per day:** Meta's pages give 50 in one place and 100 in another. JOO asks Meta for your real limit before each post.
- **Music:** Instagram's licensed music cannot be added through this route. Use audio that is already in the video.

## If the connection drops while posting

JOO asks Meta what happened before doing anything else. If Meta can't confirm, JOO stops and asks you to check your profile. It never re-posts on a guess.

Sources: [publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing), [media specs](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media), [access levels](https://developers.facebook.com/docs/graph-api/overview/access-levels), [tokens](https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived)
