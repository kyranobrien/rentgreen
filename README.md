# Rent Green – website

Static website for Rent Green (student project, Digital Marketing Strategy, Inalco 2026).
Plain HTML, CSS and JavaScript: no build step, no backend. Works on GitHub Pages.

## Pages
- `index.html` – homepage
- `baking-equipment-rental-paris.html` – SEO / campaign landing page "Bake it, don't buy it" (persona Koraniella)
- `diy-tools-rental-paris.html` – SEO / campaign landing page for DIY tools (persona Théo)
- `browse.html` – all 44 items with search, category and library filters
- `items/*.html` – one page per item, with reservation
- `libraries.html` – the network of 10 partner libraries
- `plans.html` – pay per borrow (€2 / €4 / €6 / €10) or membership (€3 students, €6 adults)
- `account.html` – demo account: borrows, loyalty points, referral link, impact, email preferences
- `privacy.html`, `404.html`

## Demo account
There is no login. The account (Koraniella, pay per borrow, 8 points) is saved only in the
visitor's browser. "Reset demo" on the account page restores it.

## Publish on GitHub Pages
1. Create a public repository named `rent-green`.
2. Upload all the files in this folder (not the folder itself) to the repository.
3. Settings → Pages → Source: "Deploy from a branch", Branch: `main`, folder `/ (root)` → Save.
4. The site appears at `https://YOUR-USERNAME.github.io/rent-green/` after 1–2 minutes.

Optional: replace `YOUR-USERNAME` in `sitemap.xml` and `robots.txt` with your GitHub username.
If the repository has another name than `rent-green`, also change `/rent-green/` in `404.html`.
