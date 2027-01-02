// Shows the amount for the chosen category and income. Nothing is sent anywhere.
(function () {
  'use strict';
  const group = document.getElementById('costGroup');
  const income = document.getElementById('costIncome');
  function update() {
    income.disabled = group.value === 'reserved';
    document.querySelectorAll('[data-group]').forEach((row) => {
      const match = row.dataset.group === group.value && (!row.dataset.income || income.disabled || row.dataset.income === income.value);
      row.classList.toggle('sel', match);
    });
  }
  [group, income].forEach((select) => select.addEventListener('change', update));
  update();
})();
