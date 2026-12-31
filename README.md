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

The database and API stay in the Alonovo repo. This site reads them and keeps no copy of its own.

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

The curve is by category. A company is graded only against others in its own category: Costco against Walmart, not against Nike.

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
| Travel | Tobacco |
| | Private prisons |

- The best in every category gets an A. Someone should always have an A. A disqualifying issue is still an F.
- The person can turn the curve off and see the plain grade. It is always clear whether the curve is on or off, on Alonovo too. A filter icon opens a popup to pick values and turn the curve on or off. It starts on.
- An overall grade needs only 2 or 3 issues checked. Which of the two is not settled.
- Average inside a group of measures, then average the groups.
- No information is a "?", never an F, and is not averaged.
- Low-wage jobs are not bad in themselves.

Not live yet. The live site still curves all companies together, and `design/build.py` copies that. Grades are calculated in one place, the Alonovo side; this site shows them.

## Look, for now

Turquoise, sea grass, bright warm hopeful green and blue, with gold. The logo and header are with an artist.

## design/

A working design with real products, not the production site. `python3 build.py bestsellers.jsonl` rebuilds `data.json` from the live API.

| Works | Not yet |
|---|---|
| Search by product, brand or company | News + Community |
| Grades open in place with live source links | Reading a photo of a list or recipe |
| Barcode number lookup, live | Camera scanning on iPhone, or tested on any phone |
| Paste a list or recipe, best pick per line | Live search beyond our own data |
| Lists, share link, print | Accounts: lists stay in the browser |
| What each list did, counted by item | Prices: none shown until they come live from the stores |
