(() => {
  const clock = document.querySelector('.clock time');
  const shanghai = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai', timeStyle: 'medium', hour12: false,
  });
  const tick = () => { clock.textContent = shanghai.format(new Date()); };
  tick();
  setInterval(tick, 1000);

  for (const button of document.querySelectorAll('button.video')) {
    button.addEventListener('click', () => {
      const player = document.createElement('iframe');
      player.title = button.parentElement.querySelector('.talk-title').textContent;
      player.src = button.dataset.embed;
      player.allow = 'autoplay; encrypted-media; picture-in-picture';
      player.allowFullscreen = true;
      const frame = document.createElement('div');
      frame.className = 'video';
      frame.append(player);
      button.replaceWith(frame);
      player.focus({ preventScroll: true });
    });
  }

  function enableCopy(button, source) {
    let reset;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(source.textContent);
        button.textContent = 'Copied';
      } catch {
        // Leave the text selected for manual copying if access is denied.
        window.getSelection().selectAllChildren(source);
        button.textContent = 'Selected — copy manually';
      }
      clearTimeout(reset);
      reset = setTimeout(() => { button.textContent = 'Copy'; }, 2500);
    });
  }

  const emailToggle = document.querySelector('.email-toggle');
  if (emailToggle) {
    const details = document.getElementById(emailToggle.getAttribute('aria-controls'));
    const link = details.querySelector('.email-address');
    const copy = details.querySelector('button');
    enableCopy(copy, link);
    emailToggle.hidden = false;
    emailToggle.addEventListener('click', () => {
      const opening = details.hidden;
      if (opening) {
        const email = link.dataset.address.replace(' [at] ', '@').replaceAll(' dot ', '.');
        link.textContent = email;
        link.href = 'mailto:' + email;
        copy.textContent = 'Copy';
      } else {
        link.textContent = '';
        link.removeAttribute('href');
      }
      emailToggle.setAttribute('aria-expanded', String(opening));
      details.hidden = !opening;
      if (opening) details.scrollIntoView({ block: 'nearest' });
    });
  }

  for (const paper of document.querySelectorAll('.pub')) {
    const more = paper.querySelector('.more');
    more?.addEventListener('click', () => {
      const summary = more.parentElement;
      summary.nextElementSibling.hidden = false;
      summary.hidden = true;
    });

    const tabs = paper.querySelectorAll('.pub-links button');
    for (const tab of tabs) {
      tab.addEventListener('click', () => {
        for (const other of tabs) {
          const show = other === tab && other.getAttribute('aria-expanded') === 'false';
          other.setAttribute('aria-expanded', String(show));
          document.getElementById(other.getAttribute('aria-controls')).hidden = !show;
        }
      });
    }

    const copy = paper.querySelector('.pub-panel .btn');
    if (copy) enableCopy(copy, paper.querySelector('pre'));
  }
})();
