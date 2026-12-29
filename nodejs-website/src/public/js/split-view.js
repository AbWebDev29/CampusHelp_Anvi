// Split view: official pages open on the right half, CampusHelp stays on the left.
(function () {
  'use strict';

  // Only these sites were seen to load inside another page (checked in Chrome, December 2026).
  // Most others, including NIRF, JoSAA and nearly every IIT and NIT, refuse and would show a blank
  // panel, so they open in a real window placed over the right half instead.
  const embeddable = new Set([
    'admission.thapar.edu', 'bmsce.ac.in', 'cucet.cuchd.in', 'jmi.ac.in', 'set.jainuniversity.ac.in',
    'www.bits-pilani.ac.in', 'www.bitsadmission.com', 'www.cuchd.in', 'www.iiti.ac.in', 'www.kalasalingam.ac.in',
    'www.msrit.edu', 'www.saveetha.com', 'www.siu.edu.in', 'www.soa.ac.in'
  ]);

  const panel = document.createElement('aside');
  panel.className = 'split-view-panel';
  panel.id = 'campusSplitView';
  panel.setAttribute('aria-label', 'Split view');
  panel.innerHTML = `<div class="split-view-toolbar">
      <button type="button" id="closeSplitView">Close split view</button>
      <span class="split-view-title"></span>
      <a target="_blank" rel="noopener noreferrer">Open in a tab ↗</a>
    </div>
    <iframe class="split-view-frame" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"></iframe>
    <div class="split-view-away"><h2>Opened beside this page</h2><p></p><button type="button" class="btn">Open it again</button></div>`;
  document.body.appendChild(panel);

  const closeButton = panel.querySelector('#closeSplitView');
  const title = panel.querySelector('.split-view-title');
  const tabLink = panel.querySelector('.split-view-toolbar a');
  const frame = panel.querySelector('iframe');
  const away = panel.querySelector('.split-view-away');
  let opener = null;

  function openWindow(url) {
    const width = Math.round(window.outerWidth / 2);
    const place = `popup,width=${width},height=${window.outerHeight},left=${window.screenX + width},top=${window.screenY}`;
    const side = window.open('', '_blank', place);
    if (side) {
      side.opener = null; // the outside site gets no handle on this page (so it cannot be closed from here either)
      side.location.href = url;
    }
    away.querySelector('h2').textContent = side ? 'Opened beside this page' : 'Your browser blocked the window';
    away.querySelector('p').textContent = side
      ? `${new URL(url).hostname} does not allow itself to be shown inside other sites, so it is in its own window on this side. Close that window when you are done.`
      : `${new URL(url).hostname} needs its own window. Allow pop-ups for CampusHelp, or use “Open in a tab”.`;
    away.querySelector('button').textContent = side ? 'Open it again' : 'Try again';
  }

  function open(link) {
    const inside = embeddable.has(new URL(link.href).hostname);
    opener = link;
    frame.title = link.textContent.trim();
    title.textContent = inside ? `Loading ${new URL(link.href).hostname}…` : frame.title;
    tabLink.href = link.href;
    frame.hidden = !inside;
    away.hidden = inside;
    frame.src = inside ? link.href : 'about:blank';
    document.body.classList.add('split-view-active');
    link.scrollIntoView({ block: 'center' }); // the narrower page reflows, so keep the reader's place
    closeButton.focus();
    if (!inside) openWindow(link.href);
  }

  function close() {
    document.body.classList.remove('split-view-active');
    frame.src = 'about:blank';
    if (opener) {
      opener.focus();
      opener.scrollIntoView({ block: 'center' });
    }
  }

  frame.addEventListener('load', () => { title.textContent = frame.title; });
  closeButton.addEventListener('click', close);
  away.querySelector('button').addEventListener('click', () => openWindow(tabLink.href));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('split-view-active')) close();
  });

  document.addEventListener('click', (event) => {
    const link = event.target.closest('main a[href]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!/^https?:$/.test(link.protocol) || link.origin === window.location.origin) return;
    // A small screen has no room for a second window, so blocked sites open in a new tab as usual.
    if (window.innerWidth <= 900 && !embeddable.has(link.hostname)) return;
    event.preventDefault();
    open(link);
  });
})();
