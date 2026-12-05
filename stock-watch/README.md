# stock-watch

Checks product pages in a real browser (Playwright) and pings Telegram the moment an item goes from sold out to orderable.

Why a browser: some retailers (Coach US among them) do not put stock status in the page HTML — it is filled in by JavaScript. A plain HTTP fetch always looks in stock, which produces false alerts.

## Setup

1. Copy `workflow-to-paste.yml` to `.github/workflows/stock-watch.yml`.
2. Repo should be **public** for unlimited Actions minutes. On a private repo the free 2000 min/month runs out in about a day at a 5-minute interval.
3. Add two repository secrets (Settings -> Secrets and variables -> Actions):
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
4. Actions tab -> `stock-watch` -> Run workflow, to test once.

## Adding items

Edit `targets.json`. Any number of products; each needs a `name` and the exact variant `url`.

## Notes

- Alerts fire only on OUT -> IN, so no repeat spam while it stays in stock.
- Network or page errors are skipped silently rather than reported as a stock change.
- GitHub cron is best effort: 5 minutes is the floor, real gaps can stretch under load.
- GitHub disables scheduled workflows after 60 days with no repo activity.
