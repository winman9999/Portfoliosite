(() => {
  'use strict';
  const section = document.getElementById('wf-contact');
  const address = document.getElementById('wf-public-email');
  const button = section?.querySelector('.wf-copy-email');
  const status = section?.querySelector('.wf-copy-status');
  if (!address || !button || !status) return;

  let resetStatus;
  button.hidden = false;
  button.addEventListener('click', async () => {
    const email = address.textContent.trim();
    clearTimeout(resetStatus);
    status.textContent = '';
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(email);
      status.textContent = 'Email copied.';
    } catch {
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(address);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      status.textContent = 'Couldn’t copy automatically. Copy the email above.';
    }
    resetStatus = setTimeout(() => { status.textContent = ''; }, 8000);
  });
})();
