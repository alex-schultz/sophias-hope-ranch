# Sophia's Hope Ranch

Website for non-profit Sophia's Hope Ranch.

# Contributing

If you would like to improve this site, please open an issue.

# Form & Mailing List Setup

The site uses two free services for its forms. Both are configured; if a key is ever removed or breaks, the forms
fail gracefully (the contact form offers a mailto fallback).

## Contact form — Web3Forms

The "Send Us a Message" form delivers submissions to `theresa@sophiashoperanch.org` via [Web3Forms](https://web3forms.com)
(free tier: 250 submissions/month). The reply-to is set to the visitor's email.

The access key lives in a hidden input in `index.html` and is public-safe to commit. The key was created under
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

The "Adopt a Horse" section on the home page is a symbolic adoption program. Everything a volunteer is likely to
change is plain HTML in `index.html`:

- **Animals**: one `<article class="animal-card">` each. Photos live in `assets/images/herd-NAME.webp` (800x1000)
  and `herd-NAME-400.webp` (400x500). Add the animal to the `<select>` in `certificate.html` too.
- **Giving levels**: one `<div class="tier-card">` each. `data-amount` is the price in whole dollars,
  `data-recurring` says whether it repeats, and `data-recommended` marks the level preselected in the dialog.
- **Campaign banner**: the `campaign-banner` link at the top of the hero. Delete it (and the "Adopt a Horse" menu
  and footer links) when no campaign is running.

## Stripe links

Every animal has its own Stripe product and Payment Link at every level (for example "Adopt Milo: Trail Partner"),
so the payment in the Stripe Dashboard and the donor's receipt both name the animal. The links are listed in
`ADOPT_TIER_LINKS` at the top of the "Adopt a Horse" block in `script.js`, as `level -> animal -> link`.

Each link:

- asks for "Name to print on the certificate" (required) and "Gift message" (optional); the answers appear on the
  payment's page in the Dashboard;
- carries `campaign`, `animal` and `tier` metadata (copied to the payment for one-time levels and to the
  subscription for recurring ones);
- redirects to `https://sophiashoperanch.org/thank-you` (`?gift=monthly` on Trail Partner).

To add an animal, create four products and Payment Links the same way (one per level) and add them to
`ADOPT_TIER_LINKS`. To change a price, add a new price to each of that level's products and update its links.

A level with no link falls back to the general donation link with the amount prefilled if it is one-time, and
shows "Coming soon" if it is recurring (the general link cannot take a recurring gift). The site also appends
`?client_reference_id=adopt_ANIMAL_LEVEL` to every link as a backup record on the Checkout Session.

## Certificates

`certificate.html` is an unlisted page for volunteers: type the name, pick the animal and level, then print or save
as PDF (landscape, with background graphics on). Nothing typed there is saved or sent anywhere.

# Standards

This site has been tested by the Google Chrome Lighthouse plugin regarding Performance, Accessibility, Best practices,
and SEO.

All future changes will be held to the same standards.
