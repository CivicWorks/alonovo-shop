# Shopping for a Better World

The shopping site. Design to click through: https://demos.linkedtrust.us/i/alonovo-shop/

## Mission

To make it easy and a pleasure to shop for what you want in a way that respects your values, including your budget and your health.

## Vision

- The best possible shopping experience.
- People who come feel powerful and hopeful. They feel they did good.
- Hot products from good brands. As soon as we have a clue what the person is shopping for, we show them things they can buy, or brand info.
- They can upload a list, a recipe, anything, and get a way to do good while getting things they want.
- Customized for each person and their location. Indie brands and local shops when possible, not only big brands.
- Easy from intention to action, and feel the story and dig into the grades.
- Easy, no barriers. We don't force people to stay on our site. We send them right to the other shopping sites, or help them make a list for shopping local.
- Free information, and deals.
- Anything they want, we can find it. If we don't have the info we can try to get it live.
- Much more than the original concept, the 1988 book. Be ambitious.

## Two sites, same data

| | Shopping for a Better World | Alonovo |
|---|---|---|
| View | Shopping: products and brands to buy | Company view, brand view, data deep dives, full depth |
| Code | this repo | https://github.com/CivicWorks/alonovo |

The database and API stay in the Alonovo repo. One set of data, two views: both sites read it, and neither keeps a copy or works out its own grades. The page reads everything from the Alonovo API: `/api/shop/` (companies, grades, brands, products, deals, ICE), `/api/companies/<id>/claims/` (sources) and `/api/scan/` (barcodes). Grades are worked out once, in Alonovo's `backend/core/grading.py`.

## Sections

| Section | What it holds |
|---|---|
| Shop | Search, products, brands, "X better than Y", paste a list or recipe, barcode scan |
| Learn | What each grade covers and who does best and worst |
| News + Community | Includes policy asks |
| Gift Guides | |
| My | Your values. Shopping lists, wish lists and registries for events, shared so people can buy you things that fit your values. Only here. |

Menu and footer: about us, team, data deep dive, get involved, media, media kit.

## Rules

- Only use data we are allowed to have. Each source is recorded with its terms or permission, and every fact keeps its source, so any source can be shown alone or taken out.
- Every photo carries its credit and license.
- Affiliate links earn money and never change the order.
- The grades summarize what other organizations found. Every finding names its source and links to it.
- Never show a price unless we know it is current: read from the store within the last day.
- Too few issues checked: no overall grade. Show the finding itself (B Corp, cruelty-free) or "?".
- A swap is offered only to a brand with a better grade or a named finding.
- A web page that works on a phone first, an app later.

## Grades

- **Curve by category.** A company is graded only against others in its own category: Costco against Walmart, not against Nike.
- **An A in every category.** The best one always gets an A, except in tobacco and private prisons.
- **The curve can be turned off.** A filter icon opens a popup to pick values and turn the curve on or off. It starts on. It is always clear which it is, on Alonovo too.
- **Running detention or deportation for ICE is an automatic F:** prisons, flights, tracking people down for removal. Nothing else is automatic.
- **Other ICE contracts are averaged in.** How much they weigh is not settled.
- **Every company with ICE contracts carries a label.** It opens what each contract is for, in the government's own words, with a link to the record. We want people to learn about it.
- **Where there is no contract, news reports are quoted word for word,** with date, source and the company's own answer.
- **Tobacco and private prisons run from D to F,** so the better and worse ones can be told apart. Being a prison company is not an automatic F; running detention for ICE is.
- **2 issues checked** are enough for an overall grade.
- **Average inside a group of measures, then average the groups.** Low-Wage 100 belongs inside Worker Rights. Low-wage jobs are not bad in themselves.
- **No information is a "?",** never an F, and is not averaged.

Draft categories, one per company:

| Shopping | Other |
|---|---|
| Big stores and groceries | Technology |
| Specialty stores | Banks and finance |
| Clothes and shoes | Health care |
| Food and drink | Phone, TV and media |
| Household and beauty | Real estate |
| Restaurants | Industrials |
| Toys and games | Materials |
| Cars | Oil and gas |
| Travel | Utilities |
| | Tobacco |
| | Private prisons |

These rules live in Alonovo's `backend/core/grading.py`; both sites and the scanner show its grades. Each company's category is `Company.category` in the Alonovo database, edited in its admin.

## Look

Watercolors. The logo is the favicon and sits left of the name (`design/img/logo.png`). A strip of the sunset painting is behind the header (`design/img/header-band.jpg`). Colors come from the logo: blue `#2a5d8c`, green `#5b8641`, gold `#e2a447`. Buttons carry a light patch of the painting's sky (`design/img/wash.jpg`, `design/img/wash-buy.jpg`). Grade colors A to F are separate and stay as they are.

## Working on it: dev and main

| | Checkout | Serves | Data |
|---|---|---|---|
| main | https://github.com/CivicWorks/alonovo-shop | | |
| Live | VM 406 `/opt/alonovo-shop` | https://shoppingforabetter.world | Alonovo backend on VM 406 |
| Dev | VM 200 `/opt/shared/repos/alonovo-shop`, symlinked at `/var/www/demos/i/alonovo-shop` | https://demos.linkedtrust.us/i/alonovo-shop/ | Alonovo backend on VM 200, `tmp-alonovo-backend` |

Live reads `alonovo_prod` on VM 100; dev reads `alonovo_dev`, a copy. New data is imported into prod; dev is refreshed from prod with Alonovo's `deploy/sync-dev-from-prod.sh`, which replaces anything written to dev since.

The page calls `api/` relative to its own folder, so the same files work at both addresses.

- **COMMIT TO MAIN AND PUSH IMMEDIATELY.** The moment a coherent change is done: commit, push. Small commits, directly to main. Pull before starting and before every push; resolve conflicts on the spot. No long-lived branches.
- **NEVER `git stash`.**
- **LIVE DATA ONLY. A scratch or empty instance is useless.** Build and run against the live shared data, backed up first.
- **Experiments on the data itself run on a copy.** Restore the latest dump into its own database on VM 100 (named for the experiment) and point the VM 200 backend's `backend/.env` `DB_NAME` at it, then restart `tmp-alonovo-backend`. Set `DB_NAME` back to `alonovo_dev` when done. What should stay gets made in `alonovo_prod` (the import commands on VM 406, or the live admin), never copied across; dev then gets it from the next sync.
- **Never keep a private copy of a fact the database already holds.** No data files in this repo.
- **DO NOT drop, reset, or truncate the database.** Back up before a data change; restore from backup to undo (Alonovo `CLAUDE.md`, "Production VM").

## design/

The live site, served as plain files (no build step) at https://shoppingforabetter.world from a checkout of this repo on the Alonovo VM (`/opt/alonovo-shop`, nginx site `shoppingforabetter.world`, `/api/` proxied to the Alonovo backend). To deploy, `git pull` there. ICE contracts are imported weekly from usaspending.gov by Alonovo's `import_ice_awards`. Best sellers from brands' own stores are left out until their store terms are checked.

| Works | Not yet |
|---|---|
| Search by product, brand or company | News + Community |
| Grades open in place with live source links | Reading a photo of a list or recipe |
| Barcode number lookup, live | Camera scanning on iPhone, or tested on any phone |
| Paste a list or recipe, best pick per line | Live search beyond our own data |
| Lists, share link, print | Accounts: lists stay in the browser |
| What each list did, counted by item | Prices: none shown until they come live from the stores |
