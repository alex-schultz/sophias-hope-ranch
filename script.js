// Old single-page links (sophiashoperanch.org/#donate and friends) may still be
// out there in emails, flyers and social posts. Send them to the page that
// now holds that section.
const LEGACY_ANCHORS = {
    '#donate': '/donate/',
    '#adopt-a-horse': '/adopt-a-horse/',
    '#contact': '/contact/',
    '#board': '/about/#board',
    '#programs': '/programs/',
    '#adoption-story': '/#stories'
};
if (window.location.pathname === '/' && LEGACY_ANCHORS[window.location.hash]) {
    window.location.replace(LEGACY_ANCHORS[window.location.hash]);
}

// Mobile Navigation Toggle
const navToggle = document.querySelector('.nav-toggle');
const navMenu = document.querySelector('.nav-menu');

let navInertTimer = null;

const closeNavMenu = () => {
    if (navMenu.classList.contains('active')) {
        // The menu stays visible for its 0.3s slide-out; inert keeps its links
        // unfocusable during that window. CSS visibility takes over afterwards.
        navMenu.inert = true;
        clearTimeout(navInertTimer);
        navInertTimer = setTimeout(() => {
            navMenu.inert = false;
        }, 350);
    }
    navMenu.classList.remove('active');
    navToggle.setAttribute('aria-expanded', 'false');
    closeSubmenus();
};

navToggle.addEventListener('click', () => {
    if (navMenu.classList.contains('active')) {
        closeNavMenu();
        return;
    }
    // Reopened before the slide-out finished: the menu must not stay inert
    clearTimeout(navInertTimer);
    navMenu.inert = false;
    navMenu.classList.add('active');
    navToggle.setAttribute('aria-expanded', 'true');
});

// Services submenu. One state for every way of opening it: the .open class and
// aria-expanded always change together, whether it was opened by hover
// (desktop), the arrow button (keyboard, touch) or as an accordion on mobile.
const isDesktopNav = () => window.matchMedia('(min-width: 769px)').matches;
const canHover = () => window.matchMedia('(hover: hover)').matches;

const setSubmenuOpen = (item, open) => {
    item.classList.toggle('open', open);
    item.querySelector('.submenu-toggle').setAttribute('aria-expanded', open.toString());
};

// Function declaration (hoisted): closeNavMenu above calls it
function closeSubmenus() {
    document.querySelectorAll('.has-submenu.open').forEach(item => setSubmenuOpen(item, false));
}

document.querySelectorAll('.has-submenu').forEach(item => {
    const toggle = item.querySelector('.submenu-toggle');

    toggle.addEventListener('click', () => setSubmenuOpen(item, !item.classList.contains('open')));

    item.addEventListener('mouseenter', () => {
        if (isDesktopNav() && canHover()) setSubmenuOpen(item, true);
    });
    // Leaving with the mouse closes it, unless the keyboard is working inside it
    item.addEventListener('mouseleave', () => {
        if (isDesktopNav() && !item.contains(document.activeElement)) setSubmenuOpen(item, false);
    });
    // Close when focus moves elsewhere
    item.addEventListener('focusout', (e) => {
        if (e.relatedTarget && !item.contains(e.relatedTarget)) setSubmenuOpen(item, false);
    });
});

// A click or tap anywhere outside closes an open desktop submenu
document.addEventListener('click', (e) => {
    if (!isDesktopNav()) return;
    document.querySelectorAll('.has-submenu.open').forEach(item => {
        if (!item.contains(e.target)) setSubmenuOpen(item, false);
    });
});

// Close mobile menu when clicking on a link
const navLinks = document.querySelectorAll('.nav-menu a');
navLinks.forEach(link => {
    link.addEventListener('click', closeNavMenu);
});

// Close the mobile menu when keyboard focus tabs out of the header, so focus
// never ends up on page content hidden behind the open menu
document.querySelector('.header').addEventListener('focusout', (e) => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) {
        closeNavMenu();
    }
});

// In-page (#) links are left to the browser on purpose: native fragment
// navigation moves keyboard focus to the target (the skip link depends on it),
// and smooth scrolling comes from CSS scroll-behavior, which honours
// prefers-reduced-motion. Do not preventDefault() them.

// Header gets a slightly stronger background and shadow once the page has
// scrolled (styles: .header.is-scrolled). One passive listener; the class only
// changes when the 100px threshold is crossed.
const header = document.querySelector('.header');
const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 100);
updateHeader();
window.addEventListener('scroll', updateHeader, {passive: true});

// Animated counters for statistics. The real value is in the HTML; when motion
// is allowed, a screen-reader-only copy keeps that value available while the
// visible (aria-hidden) number counts up from zero.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const animateCounter = (element) => {
    const target = parseInt(element.getAttribute('data-target'));
    const duration = 2000; // 2 seconds
    const increment = target / (duration / 16); // 60fps
    let current = 0;

    const updateCounter = () => {
        current += increment;
        if (current < target) {
            element.textContent = Math.floor(current);
            requestAnimationFrame(updateCounter);
        } else {
            element.textContent = target;
        }
    };

    updateCounter();
};

if (!reduceMotion && 'IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                counterObserver.unobserve(entry.target);
                animateCounter(entry.target);
            }
        });
    }, {
        threshold: 0.5,
        rootMargin: '0px 0px -100px 0px'
    });

    document.querySelectorAll('.stat-number').forEach(counter => {
        const srValue = document.createElement('span');
        srValue.className = 'sr-only';
        srValue.textContent = counter.getAttribute('data-target');
        counter.after(srValue);
        counter.setAttribute('aria-hidden', 'true');
        counter.textContent = '0';
        counterObserver.observe(counter);
    });
}

// Footer copyright year, kept current automatically
const copyrightYearEl = document.getElementById('copyright-year');
if (copyrightYearEl) copyrightYearEl.textContent = new Date().getFullYear();

// Board Bios: clicking a card opens the member's photo, name, role, and bio
// in a native <dialog>. The .board-bio markup inside each card is the data
// source and is never displayed directly.
document.addEventListener("DOMContentLoaded", () => {
    const dialog = document.getElementById('board-dialog');
    if (!dialog) return;

    const dialogImg = dialog.querySelector('.dialog-img');
    const dialogName = dialog.querySelector('#board-dialog-name');
    const dialogRole = dialog.querySelector('.dialog-role');
    const dialogBio = dialog.querySelector('.dialog-bio');

    const openBio = (card) => {
        const img = card.querySelector('.board-img');
        const role = card.querySelector('span.accent');
        dialogImg.src = img.src;
        dialogImg.alt = img.alt;
        dialogName.textContent = card.querySelector('h3').textContent;
        dialogRole.textContent = role ? role.textContent : '';
        dialogBio.innerHTML = card.querySelector('.board-bio').innerHTML;
        dialog.showModal();
        dialogBio.scrollTop = 0;
    };

    // Mouse users can click anywhere on the card; keyboard and screen-reader
    // users use the card's "Read Bio" <button>, whose click bubbles up to here
    document.querySelectorAll('.board-card').forEach(card => {
        card.addEventListener('click', () => openBio(card));
    });

    dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
    // The dialog has no padding of its own, so a click whose target is the
    // dialog element can only land on the ::backdrop
    dialog.addEventListener('click', (e) => {
        if (e.target === dialog) dialog.close();
    });
});

// Adopt a Horse: symbolic adoptions.
// The animal cards and giving-level cards in _includes/adopt-body.html are the single source
// of truth; this builds the dialog's choices from them and sends the donor to
// Stripe with the chosen animal and level attached.
//
// ADOPT_TIER_LINKS: one Stripe Payment Link per giving level per animal (see
// README). The link itself tells Stripe who was adopted: its product is named
// after the animal and it asks for the name to print on the certificate.
const ADOPT_TIER_LINKS = {
    'carrot-club': {
        mimosa: 'https://donate.stripe.com/fZu4gyh0Y1Ss2mfcTA0Ny03',
        milo: 'https://donate.stripe.com/5kQ28q5igdBa4un5r80Ny04',
        zeus: 'https://donate.stripe.com/9B68wO7qogNm1ib8Dk0Ny05',
        peter: 'https://donate.stripe.com/4gM9ASbGEgNmaSLg5M0Ny06'
    },
    'barn-buddy': {
        mimosa: 'https://donate.stripe.com/7sY00i5igdBaf914n40Ny07',
        milo: 'https://donate.stripe.com/fZuaEW4eceFe3qjdXE0Ny08',
        zeus: 'https://donate.stripe.com/cNi5kCdOM54E6Cv4n40Ny09',
        peter: 'https://donate.stripe.com/3cI8wO4ec9kUbWP3j00Ny0a'
    },
    'trail-partner': {
        mimosa: 'https://buy.stripe.com/fZu14m6mk40Ad0T4n40Ny0b',
        milo: 'https://buy.stripe.com/14A00ibGE68IbWP5r80Ny0c',
        zeus: 'https://buy.stripe.com/dRm9AS3a8eFe5yr4n40Ny0d',
        peter: 'https://buy.stripe.com/28E00ibGE0Oo9OH4n40Ny0e'
    },
    'herd-hero': {
        mimosa: 'https://buy.stripe.com/28E6oGdOMfJi0e7g5M0Ny0f',
        milo: 'https://buy.stripe.com/6oU7sKaCA54E9OH7zg0Ny0g',
        zeus: 'https://buy.stripe.com/00w4gyfWUgNm8KDg5M0Ny0h',
        peter: 'https://buy.stripe.com/dRm28qcKIgNmgd58Dk0Ny0i'
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const dialog = document.getElementById('adopt-dialog');
    if (!dialog) return;

    const animals = [...document.querySelectorAll('.animal-card')].map(card => {
        const img = card.querySelector('.animal-img');
        return {
            id: card.dataset.animal,
            name: card.querySelector('h3').textContent.trim(),
            tagline: card.querySelector('.animal-tagline').textContent.trim(),
            // currentSrc is whichever srcset candidate the browser already downloaded
            imgSrc: () => img.currentSrc || img.src,
            card
        };
    });

    const tiers = [...document.querySelectorAll('.tier-card')].map(card => {
        const id = card.dataset.tier;
        const links = ADOPT_TIER_LINKS[id] || {};
        return {
            id,
            name: card.querySelector('h3').textContent.trim(),
            price: card.querySelector('.tier-price').textContent.replace(/\s+/g, ' ').trim(),
            summary: card.dataset.summary || '',
            recommended: card.hasAttribute('data-recommended'),
            linkFor: (animalId) => links[animalId] || '',
            card
        };
    });

    const dialogImg = dialog.querySelector('.dialog-img');
    const dialogTitle = dialog.querySelector('#adopt-dialog-title');
    const dialogTagline = dialog.querySelector('.dialog-role');
    const checkout = dialog.querySelector('.adopt-checkout');
    const checkoutLabel = dialog.querySelector('.adopt-checkout-label');
    const hint = dialog.querySelector('.adopt-hint');
    const placeholderSrc = dialogImg.getAttribute('src');

    // One radio + label pair per choice
    const buildOption = (group, value, labelNodes) => {
        const option = document.createElement('div');
        option.className = 'adopt-option';
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = group;
        input.value = value;
        input.id = `adopt-${group}-${value}`;
        const label = document.createElement('label');
        label.htmlFor = input.id;
        label.append(...labelNodes);
        option.append(input, label);
        return option;
    };

    const span = (className, text) => {
        const el = document.createElement('span');
        el.className = className;
        el.textContent = text;
        return el;
    };

    const animalOptions = dialog.querySelector('.adopt-animal-choices .adopt-options');
    animals.forEach(animal => {
        const thumb = document.createElement('img');
        thumb.alt = '';
        thumb.className = 'loaded';
        thumb.dataset.animal = animal.id;
        animalOptions.append(buildOption('animal', animal.id, [thumb, span('', animal.name)]));
    });

    const tierOptions = dialog.querySelector('.adopt-tier-choices .adopt-options');
    tiers.forEach(tier => {
        const text = span('adopt-tier-text', '');
        text.append(
            span('adopt-tier-name', tier.name),
            span('adopt-tier-summary', tier.summary)
        );
        tierOptions.append(buildOption('tier', tier.id, [text, span('adopt-tier-price', tier.price)]));
    });

    const form = dialog.querySelector('.adopt-form');
    const selected = (group) => {
        const input = form.querySelector(`input[name="${group}"]:checked`);
        return input ? input.value : '';
    };

    const checkoutUrl = (animal, tier) => {
        const link = tier.linkFor(animal.id);
        if (!link) return '';
        const url = new URL(link);
        // Backup record of who was adopted, kept by Stripe on the Checkout Session
        // (letters, digits, dashes and underscores only)
        url.searchParams.set('client_reference_id', `adopt_${animal.id}_${tier.id}`);
        return url.toString();
    };

    const render = () => {
        const animal = animals.find(a => a.id === selected('animal'));
        const tier = tiers.find(t => t.id === selected('tier'));

        dialogImg.src = animal ? animal.imgSrc() : placeholderSrc;
        dialogImg.classList.toggle('is-placeholder', !animal);
        dialogTitle.textContent = animal ? `Adopt ${animal.name}` : 'Adopt a Horse';
        dialogTagline.textContent = animal ? animal.tagline : 'Pick a friend from the herd';

        const url = animal && tier ? checkoutUrl(animal, tier) : '';
        const ready = Boolean(url);
        checkout.hidden = !ready;
        hint.hidden = ready;
        if (ready) {
            checkout.href = url;
            checkoutLabel.textContent = `Adopt ${animal.name} for ${tier.price}`;
        } else {
            checkout.removeAttribute('href');
            hint.textContent = !animal ? 'Choose an animal to continue.'
                : !tier ? 'Choose a giving level to continue.'
                : `${tier.name} is not available for ${animal.name} yet. Please choose another level.`;
        }
    };

    form.addEventListener('change', render);
    form.addEventListener('submit', (e) => e.preventDefault());

    const openDialog = (animalId, tierId) => {
        const tierToCheck = tierId || (tiers.find(t => t.recommended) || tiers[0]).id;

        form.querySelectorAll('input').forEach(input => {
            input.checked = input.value === (input.name === 'animal' ? animalId : tierToCheck);
        });
        // Thumbnails are only fetched once the dialog is actually opened
        animalOptions.querySelectorAll('img').forEach(thumb => {
            if (!thumb.src) thumb.src = `/assets/images/herd-${thumb.dataset.animal}-400.webp`;
        });

        render();
        dialog.showModal();
        dialog.scrollTop = 0;
        // Start keyboard users on the choice that is still open
        const focusTarget = form.querySelector(`input[name="${animalId ? 'tier' : 'animal'}"]:checked`)
            || form.querySelector('input[name="animal"]');
        if (focusTarget) focusTarget.focus();
    };

    // Mouse users can click anywhere on an animal card; keyboard and
    // screen-reader users use its "Adopt" button, whose click bubbles up here
    animals.forEach(animal => {
        animal.card.addEventListener('click', () => openDialog(animal.id, ''));
    });
    tiers.forEach(tier => {
        tier.card.querySelector('.tier-btn').addEventListener('click', () => openDialog('', tier.id));
    });

    dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => {
        if (e.target === dialog) dialog.close();
    });
});

// Fade in animation for elements (starts before entering the viewport so
// fast scrollers never see blank sections; skipped under reduced motion)
const prefersReducedMotion = reduceMotion || !('IntersectionObserver' in window);
const fadeObserver = prefersReducedMotion ? null : new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
            fadeObserver.unobserve(entry.target);
        }
    });
}, {
    threshold: 0,
    rootMargin: '0px 0px 100px 0px'
});

// Apply fade animation to cards and sections
if (!prefersReducedMotion) {
    const fadeElements = document.querySelectorAll('.service-card, .program-card, .testimonial-card, .about-text, .about-image, .board-card, .animal-card, .tier-card');
    fadeElements.forEach(element => {
        element.style.opacity = '0';
        element.style.transform = 'translateY(16px)';
        element.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
        fadeObserver.observe(element);
    });
}

// Click-to-load YouTube facades: swap the thumbnail button for the real
// iframe only when the visitor asks for it (keeps initial page load light)
document.querySelectorAll('.video-facade').forEach(facade => {
    facade.addEventListener('click', function () {
        const iframe = document.createElement('iframe');
        iframe.src = `https://www.youtube-nocookie.com/embed/${this.dataset.videoId}?autoplay=1`;
        iframe.title = (this.getAttribute('aria-label') || 'Video').replace('Play video: ', '');
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.allowFullscreen = true;
        this.replaceWith(iframe);
        iframe.focus(); // the button that had focus is gone; keep keyboard users on the video
    });
});

// Phone validation (the phone field only exists on the contact page)
const phoneInput = document.getElementById("phone");
if (phoneInput) phoneInput.addEventListener("input", function (e) {
    let input = e.target;
    let numbers = input.value.replace(/\D/g, ""); // strip non-digits

    // Pasted or autofilled US numbers often arrive as +1 (210) 123-1234
    if (numbers.length === 11 && numbers.startsWith("1")) numbers = numbers.slice(1);
    if (numbers.length > 10) numbers = numbers.slice(0, 10); // limit to 10 digits

    let formatted = numbers;

    if (numbers.length > 6) {
        formatted = `(${numbers.slice(0, 3)}) ${numbers.slice(3, 6)}-${numbers.slice(6)}`;
    } else if (numbers.length > 3) {
        formatted = `(${numbers.slice(0, 3)}) ${numbers.slice(3)}`;
    } else if (numbers.length > 0) {
        formatted = `(${numbers}`;
    }

    input.value = formatted;
});

// Form errors: every invalid field gets its own text message, linked to the
// field with aria-describedby and flagged with aria-invalid (never colour alone)
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const setFieldError = (input, message) => {
    const group = input.closest('.form-group');
    const hint = group.querySelector('.field-hint');
    let errorEl = group.querySelector('.field-error');

    if (message) {
        if (!errorEl) {
            errorEl = document.createElement('p');
            errorEl.className = 'field-error';
            errorEl.id = `${input.id}-error`;
            group.appendChild(errorEl);
        }
        errorEl.textContent = message;
        input.setAttribute('aria-invalid', 'true');
    } else {
        if (errorEl) errorEl.remove();
        input.removeAttribute('aria-invalid');
    }

    const describedBy = [hint && hint.id, message && errorEl.id].filter(Boolean).join(' ');
    if (describedBy) {
        input.setAttribute('aria-describedby', describedBy);
    } else {
        input.removeAttribute('aria-describedby');
    }
};

// Runs each field's check, shows the messages, and moves focus to the first
// invalid field. Returns true when everything is valid.
const validateFields = (form, checks) => {
    let firstInvalid = null;
    let errorCount = 0;

    Object.keys(checks).forEach(fieldName => {
        const input = form.querySelector(`[name="${fieldName}"]`);
        const message = checks[fieldName](input.value.trim());
        setFieldError(input, message);
        if (message) {
            errorCount++;
            if (!firstInvalid) firstInvalid = input;
        }
    });

    const statusEl = form.querySelector('.form-status');
    if (firstInvalid) {
        statusEl.textContent = errorCount === 1
            ? 'Please correct the error above and try again.'
            : `Please correct the ${errorCount} errors above and try again.`;
        firstInvalid.focus();
        return false;
    }
    statusEl.textContent = '';
    return true;
};

// Clear a field's error as soon as the visitor starts correcting it
const clearErrorsOnInput = (form) => {
    form.addEventListener('input', (e) => {
        if (e.target.getAttribute('aria-invalid') === 'true') {
            setFieldError(e.target, '');
        }
    });
};

const emailCheck = (value) => {
    if (!value) return 'Enter your email address.';
    if (!EMAIL_REGEX.test(value)) return 'Enter an email address in the format name@example.com.';
    return '';
};

// A stalled connection must not leave a submit button disabled forever:
// give up after 15 seconds and let the visitor try again
const fetchWithTimeout = (url, options) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    return fetch(url, {...options, signal: controller.signal}).finally(() => clearTimeout(timer));
};

// Form submission handling (Web3Forms)
const contactForm = document.getElementById('contact-form');
if (contactForm) {
    // Validation below replaces the browser's own bubbles (which accept
    // whitespace-only answers); without JS the native checks still apply
    contactForm.noValidate = true;
    clearErrorsOnInput(contactForm);

    contactForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        // Get form data
        const formData = new FormData(this);
        const formObject = {};
        formData.forEach((value, key) => {
            formObject[key] = value;
        });

        const isValid = validateFields(this, {
            name: value => value ? '' : 'Enter your full name.',
            email: emailCheck,
            phone: value => /^\(\d{3}\) \d{3}-\d{4}$/.test(value)
                ? '' : 'Enter a 10-digit phone number, for example (210) 123-1234.',
            subject: value => value ? '' : 'Select a subject.',
            message: value => value ? '' : 'Enter your message.'
        });

        if (isValid) {
            const name = formObject.name.trim();
            const email = formObject.email.trim();
            const phone = formObject.phone.trim();
            const subject = `Sophia's Hope Form - ${formObject.subject.trim()}`;
            const message = formObject.message.trim();

            // Mailto fallback in case the submission service is unreachable
            const body = encodeURIComponent(`Name: ${name}\nPhone: ${phone}\nEmail: ${email}\n\nMessage:\n${message}`);
            const mailtoLink = `mailto:theresa@sophiashoperanch.org?subject=${encodeURIComponent(subject)}&body=${body}`;

            const submitBtn = this.querySelector('button[type="submit"]');
            const statusEl = this.querySelector('.form-status');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Sending…';
            statusEl.textContent = '';

            try {
                const res = await fetchWithTimeout('https://api.web3forms.com/submit', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({
                        access_key: this.access_key.value,
                        from_name: this.from_name.value,
                        subject: subject,
                        name: name,
                        email: email, // Web3Forms sets the Reply-To from this
                        phone: phone,
                        message: message,
                        botcheck: this.botcheck.checked
                    })
                });
                const data = await res.json();
                if (!res.ok || !data.success) {
                    throw new Error(data.message || 'Submission failed');
                }

                // Show success message
                submitBtn.textContent = 'Message Sent!';
                submitBtn.classList.add('btn-success');
                statusEl.textContent = "Thank you! Your message has been sent. We'll be in touch soon.";

                // Reset form after 4 seconds
                setTimeout(() => {
                    this.reset();
                    submitBtn.textContent = originalText;
                    submitBtn.classList.remove('btn-success');
                    submitBtn.disabled = false;
                }, 4000);
            } catch (err) {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
                // After a timeout the message may still have arrived, so don't claim it failed
                statusEl.textContent = err.name === 'AbortError'
                    ? "This is taking longer than expected, and we can't confirm your message was sent. "
                    : 'Sorry, something went wrong sending your message. ';
                const fallback = document.createElement('a');
                fallback.href = mailtoLink;
                fallback.textContent = 'Click here to email us directly instead.';
                statusEl.appendChild(fallback);
            }
        }
    });
}

// Mailing list signup (MailerLite embedded-form endpoint)
// IDs come from the form's embed snippet action URL:
//   https://assets.mailerlite.com/jsonp/ACCOUNT_ID/forms/FORM_ID/subscribe
// The snippet's email field must stay named "fields[email]". If CORS ever blocks reading
// the response, switch the fetch to { mode: 'no-cors' } and treat submission as success.
const ML_ACCOUNT_ID = '2524205';
const ML_FORM_ID = '193638968839898489';
const newsletterForm = document.querySelector('.newsletter-form');
if (newsletterForm) {
    newsletterForm.noValidate = true; // same text-based validation as the contact form
    clearErrorsOnInput(newsletterForm);

    newsletterForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        const emailInput = this.querySelector('input[name="email"]');
        const statusEl = this.querySelector('.form-status');
        const submitBtn = this.querySelector('button[type="submit"]');

        if (!validateFields(this, {email: emailCheck})) {
            return;
        }

        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Subscribing…';
        statusEl.textContent = '';

        const body = new URLSearchParams();
        body.set('fields[email]', emailInput.value.trim());
        body.set('ml-submit', '1');
        body.set('anticsrf', 'true');

        try {
            const res = await fetchWithTimeout(`https://assets.mailerlite.com/jsonp/${ML_ACCOUNT_ID}/forms/${ML_FORM_ID}/subscribe`, {
                method: 'POST',
                body: body
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error('Subscribe failed');
            }

            submitBtn.textContent = 'Subscribed!';
            submitBtn.classList.add('btn-success');
            statusEl.textContent = 'Thanks for subscribing! Please check your inbox to confirm.';
            this.reset();

            setTimeout(() => {
                submitBtn.textContent = originalText;
                submitBtn.classList.remove('btn-success');
                submitBtn.disabled = false;
            }, 4000);
        } catch (err) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
            statusEl.textContent = 'Sorry, something went wrong. Please try again later.';
        }
    });
}

// Escape closes an open Services submenu first (however it was opened), and
// otherwise the mobile menu
document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;

    const openSubmenu = document.querySelector('.has-submenu.open');
    if (openSubmenu) {
        const hadFocus = openSubmenu.contains(document.activeElement);
        setSubmenuOpen(openSubmenu, false);
        if (hadFocus) openSubmenu.querySelector('.submenu-toggle').focus();
        return;
    }
    if (navMenu.classList.contains('active')) {
        closeNavMenu();
        navToggle.focus();
    }
});

// Consolidated DOMContentLoaded handler for donate buttons and flyer viewer
document.addEventListener('DOMContentLoaded', () => {
    // The donate buttons are ordinary links (URLs live in _includes/donate-body.html) that open
    // in a new tab. The one exception: on phones, try the Venmo app first.
    const venmoButton = document.querySelector('.donate-btn[data-payment="venmo"]');

    if (venmoButton) {
        venmoButton.addEventListener('click', (e) => {
            const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
            if (!isMobile) return;

            e.preventDefault();
            const webUrl = venmoButton.href;
            window.location.href = 'venmo://paycharge?txn=pay&recipients=sophiashoperanch';
            // Fall back to the web profile if the app doesn't open
            setTimeout(() => {
                window.location.href = webUrl;
            }, 1500);
        });
    }

    // Flyer view handler - prevents auto-download on Windows
    const flyerLink = document.querySelector('.view-flyer-link');

    if (flyerLink) {
        flyerLink.addEventListener('click', (e) => {
            // Detect Windows OS
            const isWindows = /Windows/i.test(navigator.userAgent);

            if (isWindows) {
                // Prevent default download behavior on Windows
                e.preventDefault();

                // Open PDF in a new window with specific dimensions
                // This forces the browser to display it rather than download it
                const pdfUrl = flyerLink.getAttribute('href');
                const width = Math.min(1200, window.screen.width * 0.9);
                const height = Math.min(800, window.screen.height * 0.9);
                const left = (window.screen.width - width) / 2;
                const top = (window.screen.height - height) / 2;

                window.open(
                    pdfUrl,
                    'FlyerViewer',
                    `width=${width},height=${height},left=${left},top=${top},toolbar=yes,location=yes,menubar=yes,scrollbars=yes,resizable=yes`
                );
            }
            // For non-Windows systems, let the default behavior work (opens in new tab)
        });
    }
});

