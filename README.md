# RPP Infra Projects Limited: Material Management

A web app for recording the material that arrives at each site, the quantity issued from it and the
stock that is left. It works without internet and can be installed like an app.

Built with TypeScript, React, Vite and Tailwind CSS. There is no server: each device keeps its own
data in the browser, and backup files carry it between devices.

> **College project demo.** Not an official product of RPP Infra Projects Limited.

> **The sign-in is a screen lock, not security.** Everything is stored on the device, so someone
> with the device and enough skill can read it. Real security needs a server.

## Run it

You need Node.js 22.12 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open the address it prints. The first visit asks you to create an administrator login. Then add a
site and a login for it, sign out, and sign in with the site login to enter slips.

## Preview it with sample data

```bash
npm run demo
```

Open the address it prints. It shows four sample sites with 72 slips and a new user, Ravi, whose site has none, and a bar at the bottom
switches between the administrator and the site logins. The demo has its own database, so it never
touches real slips, and it is not part of the published site.

## Commands

| Command              | What it does                                      |
| -------------------- | ------------------------------------------------- |
| `npm run dev`        | Runs the app while you work on it                 |
| `npm run demo`       | Runs the app with sample data                     |
| `npm run build`      | Checks the types and builds the site into `dist/` |
| `npm run preview`    | Serves the built site, with offline support       |
| `npm test`           | Runs the tests once                               |
| `npm run test:watch` | Runs the tests again on every change              |
| `npm run lint`       | Looks for mistakes with ESLint                    |
| `npm run format`     | Formats the code with Prettier                    |
| `npm run check`      | Format check, lint, tests and build, as in CI     |

## Where things are

| Folder           | Contents                                                                       |
| ---------------- | ------------------------------------------------------------------------------ |
| `src/lib`        | Business rules: MRL numbers, material names, GST, money, reports               |
| `src/data`       | Everything that reads or writes data. Pages never use the database directly    |
| `src/pages`      | One file for each screen. The administrator's screens are in `src/pages/admin` |
| `src/components` | Parts used by several screens                                                  |
| `src/demo`       | Sample data for `npm run demo`                                                 |
| `src/routes.tsx` | Addresses, and which login can open them                                       |

## Deploy to GitHub Pages

1. Push the project to the `main` branch of its own public repository.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open **Actions**, choose the last run and select **Re-run all jobs**. After this, every push to
   `main` deploys by itself once the checks pass.

The site opens at `https://<owner>.github.io/<repository>/`. The workflow asks GitHub for that path
and passes it to the build as `BASE_PATH`. To build for a path yourself:

```bash
BASE_PATH=/my-repo npm run build
```

### Devices that have the first version installed

If this is published under the same `github.io` address as the first version of the app, a device
that has the first version sees its "Page not found" screen instead of this app. The old version's
offline worker answers for the whole address. On a computer, one hard reload (Ctrl+Shift+R) fixes
it for good. For phones, change the first version's `sw.js` to leave this path alone, or publish
this app under another address. **Do not clear the site data**, because that deletes the slips.

## Move to Cloudflare later

The code in `src/` does not change. This configuration was tested with Cloudflare's local runtime.

1. On every device, save a backup file. Browser data belongs to one web address and does not move.
2. Add `wrangler.jsonc`:

   ```jsonc
   {
     "name": "material-received-list",
     "compatibility_date": "2026-12-01",
     "assets": {
       "directory": "./dist",
       "not_found_handling": "single-page-application",
     },
   }
   ```

3. Connect the repository in the Cloudflare dashboard, with `npm run build` as the build command and
   `npx wrangler deploy` as the deploy command. Leave `BASE_PATH` unset.
4. Remove the `deploy-to-github-pages` job from `.github/workflows/ci.yml`.
5. Open the new address on every device and add its backup file.
6. Make the repository private. On a free GitHub plan this also takes the GitHub Pages site offline,
   so do it last.

Choose the final domain before step 5, so that the data moves only once.

A shared database with real sign-in would be a separate project. `src/data` is the part to change.

## Decisions

- **Same product as the first version, rebuilt.** The numbering, material name, GST and rounding
  rules give the same results.
- **No built-in logins.** The first version published its password hashes. Now each device creates
  its own administrator.
- **Backups are added, not swapped in.** The first version deleted the device's slips on restore.
  Now several files can be combined, and the latest change to an issued quantity wins. This relies
  on the clocks of the devices being right.
- **Files from the first version work.** It had only one built-in site, so sites are created from
  the site name typed on each slip.
- **MRL numbers are unique within a site**, not across all sites. Two devices entering slips for one
  site can still choose the same number, so use one device per site for entry. A clash is reported
  when the backup is added.
- **A slip can have several materials.** The next MRL number is filled in but can be changed, for
  example for a new financial year.
- **Slips are corrected, never overwritten silently.** A site login can correct or cancel its own
  slips. Each change is stored on the slip with the old value, the name, the time and the reason. A
  slip cannot go below the quantity already issued. When backups are added, the latest correction
  wins and both histories are kept.
- **A bill entered twice needs a confirmation.** The same supplier and bill number can be right when
  one bill arrives in two deliveries, so the app asks instead of refusing.
- **Low stock** means less than a quarter is left, or less than the limit set for the material on
  the Stock page. The limit counts the stock of all sites together.
- **Backup files are now format 3**, because of the corrections. Older files can still be added.
  Devices with an older version of the app must update before they can read the new files.
- **A subsite is part of the site's name**, such as `BHEL (Varanasi)`. Sites with the same name before
  the brackets are shown and filtered as one, and each keeps its own login and MRL numbers.
- **Amounts include GST** everywhere except where material and GST are listed apart, so that the
  Overview, the Stock page and the Excel report agree.
- **Automatic backups** use the browser's folder access, which Chrome and Edge offer on computers.
  They run while an administrator has the app open, and only when something has changed. Other
  browsers can save a backup by hand.
- **The tour** opens by itself the first time an added site login signs in on a device, because these
  are the people who enter slips. An administrator can open their own tour from the profile menu. It
  uses its own sample figures and never writes to the slips.
- **The dates in the filters are the dates material was received**, on every report. The monthly chart
  counts issued quantities in the month they were entered.
- **TypeScript 6, not 7**, because `typescript-eslint` does not support 7 yet.
- **Interface.** Built with components from OpenSourceUI, adapted to slips and stock. It
  follows the device's light or dark mode, and the user menu can change it. Fonts are bundled, so it works offline. Moving parts stand still for people
  who ask their device for less motion.
- **Logo.** The three rolling rings were drawn for this app. To use another logo, change
  `src/components/Brand.tsx` and the files in `public/icons`.
- **Old database name.** The first version uses `mrl-local` on its address, so this app uses
  `material-received-list`.
- **Zod runs without generated code**, because the security policy of the page forbids it.
- **Dexie** handles browser storage, and **Zod** checks backup files.

## Credits

The interface uses components from **OpenSourceUI**, <https://opensourceui.in>, by Bidyut Kundu,
under its Personal & Non-Commercial License. A copy is in `src/components/opensource-ui/LICENSE`.
That licence covers learning and non-commercial projects. Use by a company or in paid work needs
written permission from the author.
