(function () {
  'use strict';

  const directory = document.getElementById('collegeDirectory');
  // The workspace lists private colleges only; the public compare page lists them all.
  const privateOnly = directory.dataset.only === 'private';
  const colleges = window.COLLEGES.filter((college) => !privateOnly || college.isPrivate);
  const count = document.getElementById('selectionCount');
  const compareButton = document.getElementById('compareButton');
  const clearButton = document.getElementById('clearButton');
  const status = document.getElementById('selectionStatus');
  const results = document.getElementById('compareResults');
  const table = document.getElementById('comparisonTable');
  const pile = document.getElementById('collegePile');
  const bars = document.getElementById('comparisonBars');
  const search = document.getElementById('collegeSearch');
  const searchStatus = document.getElementById('searchStatus');
  const applied = JSON.parse(directory.dataset.applied || '{}');
  const selected = new Set();
  // Present in the workspace only: dates and entrance route, by college id.
  const dates = JSON.parse(directory.dataset.admissions || 'null');
  const format = (value) => (value == null ? 'Not reported' : new Intl.NumberFormat('en-IN').format(value));
  const external = (href, text) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>`;

  const rupees = (value) => (value == null ? 'Not reported' : `₹${format(value)}`);
  const has = (college) => Object.prototype.hasOwnProperty.call(applied, college.id);
  const application = (college) => (has(college)
    ? `<div><span class="stamp">✓ Applied</span><small>ID ${escapeHtml(applied[college.id])}</small></div>`
    : `<div>${privateOnly ? '<small>Not applied</small>' : ''}<a href="/apply/${college.id}">Apply</a> · <a href="/applications?college=${college.id}">Mark as applied</a></div>`);

  const DATE_COLUMNS = [['Entrance route', 'route'], ['Application window', 'applicationWindow'], ['Exam window', 'examWindow'], ['Result / status', 'status']];
  const detail = (college, key) => (dates[college.id] ? escapeHtml(dates[college.id][key] || '') : 'Not listed');

  function official(college) {
    const row = dates[college.id];
    if (!row) return `<small>${external(college.site, 'Official website')}</small>`;
    const checked = row.checked ? ` · checked ${escapeHtml(row.checked)}` : '';
    return `<small>${external(row.url, row.linkText)} · ${escapeHtml(row.cycle)} cycle${checked}</small>`;
  }

  function renderDirectory() {
    const columns = dates
      ? [...DATE_COLUMNS.map(([label, key]) => [label, (college) => detail(college, key)]), ['NIRF rank', (college) => external(college.nirf, college.rank)]]
      : [['Students', (college) => format(college.students)], ['Placements', (college) => format(college.placements)], ['NIRF rank', (college) => external(college.nirf, college.rank)]];
    columns.push(['Application', application]);
    const rows = colleges.map((college) => `<tr data-id="${college.id}">
        <td><input type="checkbox" id="college-${college.id}" value="${college.id}"></td>
        <td><label for="college-${college.id}">${escapeHtml(college.name)}<small>${escapeHtml(college.location)}</small></label>${dates ? official(college) : ''}</td>
        ${columns.map(([label, cell]) => `<td data-l="${label}">${cell(college)}</td>`).join('')}
      </tr>`).join('');
    const heads = ['Pick', dates ? 'College / campus' : 'College', ...columns.map(([label]) => label)];
    directory.innerHTML = `<table class="stack"><thead><tr>${heads.map((head) => `<th scope="col">${head}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  }

  // Each selected college drops one of four books on the pile.
  function renderPile() {
    const hint = pile.querySelector('p');
    if (hint) hint.remove();
    Array.from(pile.children).forEach((book) => { if (!selected.has(book.dataset.id)) book.remove(); });
    selected.forEach((id) => {
      const books = Array.from(pile.children);
      if (books.some((book) => book.dataset.id === id)) return;
      const art = [4, 3, 2, 1].find((n) => !books.some((book) => Number(book.dataset.art) === n));
      const book = document.createElement('div');
      book.dataset.id = id;
      book.dataset.art = art;
      book.style.setProperty('--i', art % 2 ? 2 : 0);
      book.innerHTML = `<img src="/img/c${art}.webp" alt=""><b>${escapeHtml(colleges.find((college) => college.id === id).short)}</b>`;
      pile.prepend(book);
    });
    if (!selected.size) pile.innerHTML = '<p>Tick a college and its book lands here.</p>';
  }

  function update() {
    renderPile();
    count.textContent = `${selected.size} / 4 selected`;
    compareButton.disabled = selected.size < 2;
    directory.querySelectorAll('tr[data-id]').forEach((row) => {
      const checkbox = row.querySelector('input');
      const checked = selected.has(row.dataset.id);
      row.classList.toggle('sel', checked);
      checkbox.checked = checked;
      checkbox.disabled = !checked && selected.size >= 4;
    });
    filter();
    if (selected.size < 2) results.hidden = true;
    if (!results.hidden) renderComparison();
  }

  function renderComparison() {
    const chosen = colleges.filter((college) => selected.has(college.id));
    bars.innerHTML = [['students', 'Students'], ['placements', 'Placements']].map(([field, title]) => {
      const max = Math.max(1, ...chosen.map((college) => college[field] || 0));
      const rows = chosen.map((college, i) => {
        const bar = college[field] == null ? '' : `<i style="width:${college[field] / max * 100}%;animation-delay:${i * 0.08}s"></i>`;
        return `<div class="bar"><div><span>${escapeHtml(college.short)}</span><span class="num">${format(college[field])}</span></div>${bar}</div>`;
      }).join('');
      return `<div><h3>${title}</h3>${rows}</div>`;
    }).join('');

    // One column per college, one row per fact.
    const facts = [
      ['NIRF rank', (college) => `${external(college.nirf, college.rank)} (${college.rankYear || 2025})`],
      ['NIRF score', (college) => (college.score == null ? 'Not reported' : college.score.toFixed(2))],
      ['Location', (college) => escapeHtml(college.location)],
      ['Students', (college) => format(college.students)],
      ['Graduated 2023–24', (college) => format(college.graduates)],
      ['Placed', (college) => format(college.placements)],
      ['Median salary, per year', (college) => rupees(college.salary)],
      ['Website', (college) => external(college.site, 'Official website')],
      ['Admissions', (college) => (college.admissions ? external(...college.admissions) : 'See the official website')],
      ...(dates ? DATE_COLUMNS.map(([label, key]) => [label, (college) => detail(college, key)]) : []),
      ['Your application', application]
    ];
    const head = chosen.map((college) => `<th scope="col">${escapeHtml(college.name)}</th>`).join('');
    const body = facts.map(([label, cell]) => `<tr><th scope="row">${label}</th>${chosen.map((college) => `<td>${cell(college)}</td>`).join('')}</tr>`).join('');
    table.innerHTML = `<table class="versus" style="--n:${chosen.length}"><thead><tr><td></td>${head}</tr></thead><tbody>${body}</tbody></table>`;
  }

  // Picked colleges stay visible while searching, so they can still be unticked.
  function filter() {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    let found = 0;
    colleges.forEach((college) => {
      const text = `${college.name} ${college.short} ${college.location}`.toLowerCase();
      const match = words.every((word) => text.includes(word));
      if (match) found += 1;
      directory.querySelector(`tr[data-id="${college.id}"]`).hidden = !match && !selected.has(college.id);
    });
    searchStatus.textContent = words.length ? `${found} of ${colleges.length} colleges match` : `${colleges.length} colleges`;
  }

  function escapeHtml(value) {
    return value.replace(/[&<>"']/g, (character) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[character]);
  }

  directory.addEventListener('change', (event) => {
    if (event.target.checked) selected.add(event.target.value);
    else selected.delete(event.target.value);
    status.textContent = '';
    update();
  });
  search.addEventListener('input', filter);
  compareButton.addEventListener('click', () => {
    results.hidden = false;
    renderComparison();
    results.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
  clearButton.addEventListener('click', () => {
    selected.clear();
    status.textContent = 'Selection cleared.';
    update();
  });

  renderDirectory();
  update();
})();
