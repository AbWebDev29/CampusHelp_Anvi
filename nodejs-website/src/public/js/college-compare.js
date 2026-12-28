(function () {
  'use strict';

  const nirfRanking = 'https://www.nirfindia.org/Rankings/2025/EngineeringRanking.html';
  const nirfPdf = (id) => `https://www.nirfindia.org/nirfpdfcdn/2025/pdf/Engineering/${id}.pdf`;
  const colleges = [
    { id:'vit', short:'VIT', name:'Vellore Institute of Technology (VIT)', location:'Vellore, Tamil Nadu · multiple campuses', students:35957, placements:4031, rank:'16', nirf:nirfPdf('IR-E-U-0490'), admissions:'https://viteee.vit.ac.in/' },
    { id:'bits', short:'BITS Pilani', name:'BITS Pilani', location:'Pilani, Rajasthan · Goa and Hyderabad campuses', students:10485, placements:2458, rank:'11', nirf:nirfPdf('IR-E-U-0391'), admissions:'https://www.bitsadmission.com/BITSAT_LP/index.html' },
    { id:'manipal', short:'Manipal', name:'Manipal Institute of Technology (MAHE)', location:'Manipal, Karnataka', students:8226, placements:1140, rank:'59', nirf:nirfPdf('IR-E-C-7252'), admissions:'https://www.manipal.edu/entrancetest.html' },
    { id:'srm', short:'SRM', name:'SRM Institute of Science and Technology', location:'Chennai, Tamil Nadu · multiple campuses', students:20642, placements:4210, rank:'14', nirf:nirfPdf('IR-E-U-0473'), admissions:'https://www.srmist.edu.in/admission-india/' },
    { id:'kiit', short:'KIIT', name:'Kalinga Institute of Industrial Technology (KIIT)', location:'Bhubaneswar, Odisha', students:13662, placements:1236, rank:'36', nirf:nirfPdf('IR-E-U-0356'), admissions:'https://kiitee.kiit.ac.in/' },
    { id:'amrita', short:'Amrita', name:'Amrita Vishwa Vidyapeetham', location:'Coimbatore, Tamil Nadu · multiple campuses', students:14045, placements:1879, rank:'23', nirf:nirfPdf('IR-E-U-0436'), admissions:'https://www.amrita.edu/admissions/engineering/' },
    { id:'cu', short:'Chandigarh Univ.', name:'Chandigarh University', location:'Mohali, Punjab', students:13509, placements:1087, rank:'31', nirf:nirfPdf('IR-E-U-0747'), admissions:'https://cucet.cuchd.in/index.aspx' },
    { id:'lpu', short:'LPU', name:'Lovely Professional University (LPU)', location:'Phagwara, Punjab', students:18640, placements:2754, rank:'48', nirf:nirfPdf('IR-E-U-0379'), admissions:'https://www.lpu.in/nest/btech/' },
    { id:'jain', short:'JAIN', name:'JAIN (Deemed-to-be University), FET', location:'Bengaluru, Karnataka', students:4735, placements:344, rank:'84', nirf:nirfPdf('IR-E-U-0223'), admissions:'https://set.jainuniversity.ac.in/btech-admissions-in-bangalore' },
    { id:'upes', short:'UPES', name:'UPES', location:'Dehradun, Uttarakhand', students:6453, placements:1158, rank:'43', nirf:nirfPdf('IR-E-U-0564'), admissions:'https://www.upes.ac.in/admissions/admission-alerts/upeseat' },
    { id:'rvce', short:'RVCE', name:'R.V. College of Engineering (RVCE)', location:'Bengaluru, Karnataka', students:null, placements:null, rank:'—', nirf:nirfRanking, admissions:'https://rvce.edu.in/' },
    { id:'ramaiah', short:'Ramaiah', name:'M. S. Ramaiah Institute of Technology', location:'Bengaluru, Karnataka', students:4814, placements:787, rank:'75', nirf:nirfPdf('IR-E-C-1331'), admissions:'https://www.msrit.edu/admissions.html' },
    { id:'bms', short:'BMSCE', name:'B.M.S. College of Engineering', location:'Bengaluru, Karnataka', students:null, placements:null, rank:'151–200 band', nirf:'https://www.nirfindia.org/Rankings/2025/EngineeringRanking200.html', admissions:'https://bmsce.ac.in/' },
    { id:'dsce', short:'Dayananda Sagar', name:'Dayananda Sagar College of Engineering', location:'Bengaluru, Karnataka', students:null, placements:null, rank:'201–300 band', nirf:'https://www.nirfindia.org/Rankings/2025/EngineeringRanking300.html', admissions:'https://admissions.dsce.edu.in/' }
  ];

  const directory = document.getElementById('collegeDirectory');
  const count = document.getElementById('selectionCount');
  const compareButton = document.getElementById('compareButton');
  const clearButton = document.getElementById('clearButton');
  const status = document.getElementById('selectionStatus');
  const results = document.getElementById('compareResults');
  const table = document.getElementById('comparisonTable');
  const pile = document.getElementById('collegePile');
  const bars = document.getElementById('comparisonBars');
  const selected = new Set();
  const format = (value) => (value == null ? 'Not reported' : new Intl.NumberFormat('en-IN').format(value));
  const external = (href, text) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>`;

  function renderDirectory() {
    const rows = colleges.map((college) => `<tr data-id="${college.id}">
        <td><input type="checkbox" id="college-${college.id}" value="${college.id}"></td>
        <td><label for="college-${college.id}">${escapeHtml(college.name)}<small>${escapeHtml(college.location)}</small></label></td>
        <td data-l="Students" class="num">${format(college.students)}</td>
        <td data-l="Placements" class="num">${format(college.placements)}</td>
        <td data-l="NIRF rank" class="num">${external(college.nirf, college.rank)}</td>
      </tr>`).join('');
    directory.innerHTML = `<table class="stack"><thead><tr>
        <th scope="col">Pick</th><th scope="col">College</th><th scope="col">Students</th>
        <th scope="col">Placements</th><th scope="col">NIRF rank</th>
      </tr></thead><tbody>${rows}</tbody></table>`;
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

    const columns = [
      ['College', (college) => escapeHtml(college.name)],
      ['Location', (college) => escapeHtml(college.location)],
      ['NIRF Engineering 2025 rank', (college) => external(college.nirf, college.rank)],
      ['Research papers and patents', () => 'Not published in a comparable field'],
      ['JEE Main and exam cutoffs', () => 'Varies by branch, year, category and round'],
      ['Admissions', (college) => external(college.admissions, 'Official admissions page')]
    ];
    const head = columns.map(([label]) => `<th scope="col">${label}</th>`).join('');
    const body = chosen.map((college) => `<tr>${columns.map(([label, cell]) => `<td data-l="${label}">${cell(college)}</td>`).join('')}</tr>`).join('');
    table.innerHTML = `<table class="stack"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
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
