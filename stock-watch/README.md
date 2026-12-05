# stock-watch

Checks product pages in a real browser (Playwright) and alerts the moment an item goes from sold out to orderable.

Why a browser: some retailers (Coach US among them) do not put stock status in the page HTML — it is filled in by JavaScript. A plain HTTP fetch always looks in stock, which produces false alerts.

## Setup (2 steps, no secrets required)

1. Copy `workflow-to-paste.yml` into a new file at `.github/workflows/stock-watch.yml`.
2. Make the repo **public** (Settings -> General -> Danger Zone). Public repos get unlimited Actions minutes; a private repo burns the free 2000 min/month in about a day at a 5-minute interval.

Then: Actions tab -> stock-watch -> Run workflow, to test once. The log should print `OUT -> OUT`.

## How alerts arrive

When an item flips to in stock the run opens a GitHub issue titled "IN STOCK alert". Install the GitHub mobile app and keep notifications on, and that arrives as a phone push within seconds.

Telegram is optional: add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` as repository secrets and messages go there too.

## Adding items

Edit `targets.json`. Any number of products; each needs a `name` and the exact variant `url`.

## Notes

- Alerts fire only on OUT -> IN, so no repeat spam while it stays in stock.
- Network or page errors are skipped silently rather than reported as a stock change.
- GitHub cron is best effort: 5 minutes is the floor, real gaps can stretch under load.
- GitHub disables scheduled workflows after 60 days with no repo activity.
