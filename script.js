// Mobile Navigation Toggle
const navToggle = document.querySelector('.nav-toggle');
const navMenu = document.querySelector('.nav-menu');

const closeNavMenu = () => {
    if (navMenu.classList.contains('active')) {
        // The menu stays visible for its 0.3s slide-out; inert keeps its links
        // unfocusable during that window. CSS visibility takes over afterwards.
        navMenu.inert = true;
        setTimeout(() => {
            navMenu.inert = false;
        }, 350);
    }
    navMenu.classList.remove('active');
    navToggle.setAttribute('aria-expanded', 'false');
};

navToggle.addEventListener('click', () => {
    navMenu.classList.toggle('active');

    // Update ARIA attribute
    const isExpanded = navMenu.classList.contains('active');
    navToggle.setAttribute('aria-expanded', isExpanded.toString());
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

// Header background on scroll
const header = document.querySelector('.header');
let lastScrollY = window.scrollY;

window.addEventListener('scroll', () => {
    const currentScrollY = window.scrollY;

    if (currentScrollY > 100) {
        header.style.background = 'rgba(255, 255, 255, 0.98)';
        header.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.15)';
    } else {
        header.style.background = 'rgba(255, 255, 255, 0.95)';
        header.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
    }

    lastScrollY = currentScrollY;
});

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
        dialog.scrollTop = 0;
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
// The animal cards and giving-level cards in index.html are the single source
// of truth; this builds the dialog's choices from them and sends the donor to
// Stripe with the chosen animal and level attached.
//
// ADOPT_TIER_LINKS: Stripe Payment Links per giving level (see README). Each
// entry is either
//   - an object with one link per animal: { mimosa: 'https://…', milo: 'https://…' }
//     (preferred: the link itself tells Stripe who was adopted), or
//   - a single link shared by every animal: 'https://…'
// Until a level has a link:
//   - one-time levels fall back to the general donation link with the amount
//     prefilled (the donor can still change it);
//   - recurring levels are shown as "Coming soon", because the general link
//     can only charge once and must never stand in for a monthly/yearly gift.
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
const ADOPT_FALLBACK_LINK = 'https://donate.stripe.com/5kQfZg120eFe8KDg5M0Ny00';

document.addEventListener('DOMContentLoaded', () => {
    const dialog = document.getElementById('adopt-dialog');
    if (!dialog) return;

    const animals = [...document.querySelectorAll('.animal-card')].map(card => {
        const img = card.querySelector('.animal-img');
        return {
            id: card.dataset.animal,
            name: card.querySelector('h4').textContent.trim(),
            tagline: card.querySelector('.animal-tagline').textContent.trim(),
            // currentSrc is whichever srcset candidate the browser already downloaded
            imgSrc: () => img.currentSrc || img.src,
            card
        };
    });

    const tiers = [...document.querySelectorAll('.tier-card')].map(card => {
        const id = card.dataset.tier;
        const recurring = card.dataset.recurring === 'true';
        const links = ADOPT_TIER_LINKS[id] || '';
        return {
            id,
            name: card.querySelector('h4').textContent.trim(),
            price: card.querySelector('.tier-price').textContent.replace(/\s+/g, ' ').trim(),
            amount: Number(card.dataset.amount),
            summary: card.dataset.summary || '',
            recommended: card.hasAttribute('data-recommended'),
            recurring,
            // The level's own Stripe link for this animal, or '' if there is none
            linkFor: (animalId) => (typeof links === 'string' ? links : links[animalId] || ''),
            available: !recurring || (typeof links === 'string' ? Boolean(links) : Object.keys(links).length > 0),
            card
        };
    });

    const dialogImg = dialog.querySelector('.dialog-img');
    const dialogTitle = dialog.querySelector('#adopt-dialog-title');
    const dialogTagline = dialog.querySelector('.dialog-role');
    const checkout = dialog.querySelector('.adopt-checkout');
    const checkoutLabel = dialog.querySelector('.adopt-checkout-label');
    const hint = dialog.querySelector('.adopt-hint');
    const giftNote = dialog.querySelector('.adopt-gift-note');
    const placeholderSrc = dialogImg.getAttribute('src');

    // One radio + label pair per choice
    const buildOption = (group, value, labelNodes, disabled) => {
        const option = document.createElement('div');
        option.className = 'adopt-option';
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = group;
        input.value = value;
        input.id = `adopt-${group}-${value}`;
        input.disabled = disabled;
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
        animalOptions.append(buildOption('animal', animal.id, [thumb, span('', animal.name)], false));
    });

    const tierOptions = dialog.querySelector('.adopt-tier-choices .adopt-options');
    tiers.forEach(tier => {
        const text = span('adopt-tier-text', '');
        text.append(
            span('adopt-tier-name', tier.name),
            span('adopt-tier-summary', tier.available ? tier.summary : 'Coming soon')
        );
        tierOptions.append(buildOption('tier', tier.id, [text, span('adopt-tier-price', tier.price)], !tier.available));

        if (!tier.available) {
            const btn = tier.card.querySelector('.tier-btn');
            btn.disabled = true;
            btn.textContent = 'Coming soon';
        }
    });

    const form = dialog.querySelector('.adopt-form');
    const selected = (group) => {
        const input = form.querySelector(`input[name="${group}"]:checked`);
        return input ? input.value : '';
    };

    const checkoutUrl = (animal, tier) => {
        const ownLink = tier.linkFor(animal.id);
        // A recurring level must never fall back to the one-time donation link
        if (!ownLink && tier.recurring) return '';
        const url = new URL(ownLink || ADOPT_FALLBACK_LINK);
        if (!ownLink) {
            url.searchParams.set('prefilled_amount', String(tier.amount * 100)); // cents
        }
        // Backup record of who was adopted (letters, digits, dashes and underscores
        // only). Stripe keeps it on the Checkout Session, which the Dashboard's
        // payment page does not show, so per-animal links are the primary record.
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

        // Dedicated links ask for the certificate name at checkout; the fallback link cannot
        if (tier && animal && tier.linkFor(animal.id)) {
            giftNote.textContent = 'Giving this as a gift? Put the recipient\u2019s name on the certificate and add a gift message at checkout. ';
        } else {
            const mail = document.createElement('a');
            mail.href = 'mailto:theresa@sophiashoperanch.org?subject=' + encodeURIComponent('Adopt a Horse certificate name');
            mail.textContent = 'email us the recipient\u2019s name';
            giftNote.replaceChildren('Giving this as a gift? After checkout, ', mail, ' for the certificate. ');
        }
    };

    form.addEventListener('change', render);
    form.addEventListener('submit', (e) => e.preventDefault());

    const openDialog = (animalId, tierId) => {
        const defaultTier = tiers.find(t => t.recommended && t.available) || tiers.find(t => t.available);
        const tierToCheck = tierId || (defaultTier && defaultTier.id);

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
const prefersReducedMotion = reduceMotion;
const fadeObserver = new IntersectionObserver((entries) => {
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

// Phone validation
document.getElementById("phone").addEventListener("input", function (e) {
    let input = e.target;
    let numbers = input.value.replace(/\D/g, ""); // strip non-digits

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
                const res = await fetch('https://api.web3forms.com/submit', {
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
                statusEl.textContent = 'Sorry, something went wrong sending your message. ';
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
            const res = await fetch(`https://assets.mailerlite.com/jsonp/${ML_ACCOUNT_ID}/forms/${ML_FORM_ID}/subscribe`, {
                method: 'POST',
                body: body
            });
            const data = await res.json();
            if (!data.success) {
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

// Keyboard navigation improvements
document.addEventListener('keydown', function (e) {
    // Escape key closes mobile menu
    if (e.key === 'Escape' && navMenu.classList.contains('active')) {
        closeNavMenu();
        navToggle.focus();
    }
});

// Focus management for mobile menu
navToggle.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.click();
    }
});

// Lazy loading for images
const imageObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const img = entry.target;
            if (img.dataset.src) {
                img.src = img.dataset.src;
                img.removeAttribute('data-src');
            }
            img.classList.add('loaded');
            imageObserver.unobserve(img);
        }
    });
}, {
    rootMargin: '50px 0px'
});

// Observe all images for lazy loading
document.querySelectorAll('img[data-src]').forEach(img => {
    imageObserver.observe(img);
});

// Add loading animation
const style = document.createElement('style');
style.textContent = `
  img {
    transition: opacity 0.3s ease;
  }
  img:not(.loaded) {
    opacity: 0.5;
  }
  img.loaded {
    opacity: 1;
  }
`;
document.head.appendChild(style);

// Performance optimization: Debounce scroll events
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Apply debouncing to scroll handler
const debouncedScrollHandler = debounce(() => {
    const currentScrollY = window.scrollY;

    if (currentScrollY > 100) {
        header.style.background = 'rgba(255, 255, 255, 0.98)';
        header.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.15)';
    } else {
        header.style.background = 'rgba(255, 255, 255, 0.95)';
        header.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
    }
}, 10);

window.addEventListener('scroll', debouncedScrollHandler);

// Consolidated DOMContentLoaded handler for donate buttons and flyer viewer
document.addEventListener('DOMContentLoaded', () => {
    // The donate buttons are ordinary links (URLs live in index.html) that open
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

