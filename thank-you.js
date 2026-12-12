// Thank-you page: tailor the message for monthly donors and event ticket buyers
// (?gift=monthly or ?gift=EVENT-ID, set by the Stripe redirect)
document.addEventListener('DOMContentLoaded', () => {
    const gift = new URLSearchParams(window.location.search).get('gift');
    const isMonthly = gift === 'monthly';

    // Event ticket buyers (?gift=EVENT-ID, e.g. ?gift=mahjong) also get that event's details
    document.querySelectorAll('[data-gift]').forEach(el => {
        el.hidden = el.dataset.gift !== gift;
    });

    document.querySelectorAll('.ty-monthly-only').forEach(el => {
        el.hidden = !isMonthly;
    });
    document.querySelectorAll('.ty-once-only').forEach(el => {
        el.hidden = isMonthly;
    });

    const year = document.getElementById('copyright-year');
    if (year) {
        year.textContent = new Date().getFullYear();
    }
});
