# Sophia's Hope Ranch

Website for non-profit Sophia's Hope Ranch.

# Contributing

If you would like to improve this site, please open an issue.

# Site structure

The site is built by Jekyll, which GitHub Pages runs automatically on every push to `main`. There is no build step
to run by hand and nothing generated is committed.

| What | Where |
|---|---|
| Home page | `index.html` |
| About, Contact, Services, Programs, Adopt a Horse, Events, Donate | `pages/` |
| One page per service (`/services/NAME/`) | `_services/NAME.md` |
| Header, footer, page head, FAQ, call to action, structured data | `_includes/` |
| Page shells | `_layouts/` |
| Phone, email, address, hours, booking link, asset versions | `_config.yml` |

- **Add a service**: copy a file in `_services/`, change its front matter and text. It appears in the services grid,
  the footer, the sitemap and `llms.txt` automatically.
- **SEO fields** live at the top of each page: `seo_title` (browser/search title), `description`, `h1`, and `faqs`.
  The `faqs` list renders on the page and also produces the FAQ structured data, so edit it in one place.
- **After editing `styles.css` or `script.js`**, bump `css_version` / `js_version` in `_config.yml`.
- **Sitemap**: pages in `pages/` and `_services/` are listed automatically. Add `sitemap: false` to leave one out,
  or `noindex: true` to also tell search engines not to index it. `last_modified` is optional.
- **Old links** such as `/#donate` are redirected to the new pages by `LEGACY_ANCHORS` at the top of `script.js`.

# Running locally

One-time setup (macOS with Homebrew). The Ruby that ships with macOS is too old, so use Homebrew's:

```sh
brew install ruby
echo 'export PATH="/opt/homebrew/opt/ruby/bin:$(/opt/homebrew/opt/ruby/bin/gem env gemdir)/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
gem install jekyll:3.10.0 kramdown-parser-gfm base64 bigdecimal logger
```

Then, from this folder:

```sh
jekyll serve
```

Open http://localhost:4000. Edits rebuild automatically; press Ctrl+C to stop. After changing `_config.yml`,
stop and start the server again, because it is only read at startup.

# Form & Mailing List Setup

The site uses two free services for its forms. Both are configured; if a key is ever removed or breaks, the forms
fail gracefully (the contact form offers a mailto fallback).

## Contact form — Web3Forms

The "Send Us a Message" form delivers submissions to `theresa@sophiashoperanch.org` via [Web3Forms](https://web3forms.com)
(free tier: 250 submissions/month). The reply-to is set to the visitor's email.

The access key lives in a hidden input in `_includes/contact-grid.html` and is public-safe to commit. The key was created under
`alex@sophiashoperanch.org`, with delivery routed to Theresa via the account's **Linked Email** setting — to change
where submissions go, update that setting in the Web3Forms dashboard rather than the code. Sending to multiple
recipients (`ccemail`) requires the Pro plan.

## Mailing list — MailerLite

The "Join Our Mailing List" form subscribes visitors via [MailerLite](https://www.mailerlite.com)
(free tier: up to 1,000 subscribers / 12,000 emails per month), which also lets you send newsletters later.

The account ID and form ID live at the top of the newsletter handler in `script.js`. They come from the embedded
form's action URL (`https://assets.mailerlite.com/jsonp/ACCOUNT_ID/forms/FORM_ID/subscribe`), and the form's email
field must stay named `fields[email]`. Double opt-in is enabled: subscribers get a confirmation email and only
appear as active after clicking it — the site's success message already tells them to check their inbox.

# Adopt a Horse campaign

The "Adopt a Horse" page (`/adopt-a-horse/`) is a symbolic adoption program. Everything a volunteer is likely to
change is plain HTML in `_includes/adopt-body.html`:

- **Animals**: one `<article class="animal-card">` each. Photos live in `assets/images/herd-NAME.webp` (800x1000)
  and `herd-NAME-400.webp` (400x500).
- **Giving levels**: one `<div class="tier-card">` each. `data-recommended` marks the level preselected in the
  dialog. The price shown is text only; the amount charged comes from the Stripe link.
- **Campaign banner**: the `campaign-banner` link at the top of the hero in `index.html`. Delete it (and the "Adopt a Horse" menu
  and footer links) when no campaign is running.

## Stripe links

Every animal has its own Stripe product and Payment Link at every level (for example "Adopt Milo: Stable Sponsor"),
so the payment in the Stripe Dashboard and the donor's receipt both name the animal. The links are listed in
`ADOPT_TIER_LINKS` at the top of the "Adopt a Horse" block in `script.js`, as `level -> animal -> link`.

Each link:

- asks for "Name to print on the certificate" (required) and "Gift message" (optional); the answers appear on the
  payment's page in the Dashboard;
- carries `campaign`, `animal` and `tier` metadata (copied to the payment for one-time levels and to the
  subscription for recurring ones);
- redirects to `https://sophiashoperanch.org/thank-you` (`?gift=monthly` on Stable Sponsor).

To add an animal, create four products and Payment Links the same way (one per level) and add them to
`ADOPT_TIER_LINKS`. To change a price, add a new price to each of that level's products and update its links.

The site also appends `?client_reference_id=adopt_ANIMAL_LEVEL` to every link as a backup record on the Checkout
Session. If an animal has no link for a level, the dialog says that level is not available for that animal.

## Events

The Events page (`pages/events.html`, at `/events/`) is built from `_data/events.yml`: one block per event with
its date, time, place, description and tickets. The comments at the top of that file explain each field.

- **Tickets** are Stripe Payment Links. The price in the data file is text only; the amount charged comes from
  the link. Each link carries `campaign` and `ticket` metadata, asks for a phone number and attendee (or player)
  names, and redirects to `https://sophiashoperanch.org/thank-you?gift=EVENT-ID`, which adds that event's details
  to the thank-you letter.
- **Pictures** are hand-drawn SVGs in `_includes/event-art-NAME.html`; the `art` field picks one. The button on
  each picture, the countdowns and the "Next up" tag are in the "Events page" block of `script.js`.
- **Add to calendar**: every event needs a three-line stub `events/ID.ics` (copy an existing one and change
  `event_id`). `_layouts/ics.html` fills in the rest from the data file.
- **After an event**: the page greys it out and hides its tickets on its own once the date has passed. Delete
  its block from `_data/events.yml` (and its `.ics` stub) when you want it gone, and turn its Payment Links off
  in the Stripe Dashboard.
- **Changing a date or place**: also update the description of the event's products in Stripe, which is what
  buyers see at checkout.

The mahjong flyer's QR code points at `/donate/`, so `_includes/mahjong-event.html` repeats that event's tickets
at the top of the Donate page, reading the same data. Remove its `{% include %}` line from `pages/donate.html`
after the event.

## Certificates

Certificates are not sent automatically. When an adoption comes in, a volunteer opens the payment in the Stripe
Dashboard (it shows the animal, the level and the name to print), fills in the Word certificate template, and
emails it to the donor. The template is kept outside this repository.

# Standards

This site has been tested by the Google Chrome Lighthouse plugin regarding Performance, Accessibility, Best practices,
and SEO.

All future changes will be held to the same standards.
