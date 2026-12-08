// Certificate page: mirrors the form fields into the certificate preview.
// Nothing is stored or transmitted; the page exists only to be printed.
document.addEventListener('DOMContentLoaded', () => {
    const $ = (id) => document.getElementById(id);
    const dateInput = $('cert-date');

    // Default to today, in the volunteer's own time zone
    const now = new Date();
    dateInput.value = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0')
    ].join('-');

    const render = () => {
        const animal = $('cert-animal').selectedOptions[0];
        $('cert-out-name').textContent = $('cert-name').value.trim() || 'Your Name Here';
        $('cert-out-animal').textContent = animal.textContent;
        $('cert-out-kind').textContent = `a ${animal.dataset.kind}`;
        $('cert-out-photo').src = `assets/images/herd-${animal.value}.webp`;
        $('cert-out-tier').textContent = $('cert-tier').value;

        const from = $('cert-from').value.trim();
        $('cert-out-from').textContent = from ? `A gift from ${from}` : '';
        $('cert-out-from').hidden = !from;

        // Parse as a local date: new Date('YYYY-MM-DD') would be UTC and can show the day before
        const [y, m, d] = dateInput.value.split('-').map(Number);
        $('cert-out-date').textContent = y
            ? new Date(y, m - 1, d).toLocaleDateString('en-US', {year: 'numeric', month: 'long', day: 'numeric'})
            : '';
    };

    document.querySelector('.cert-controls').addEventListener('input', render);
    $('cert-print').addEventListener('click', () => window.print());
    render();
});
