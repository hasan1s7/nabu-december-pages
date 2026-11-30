const evidence = {
  recognize: ['Recognition','8 of 10','Correct on independent meaning checks. Both assisted checks were also correct.'],
  recall: ['Recall','1 of 4','Correct when asked to retrieve the word without seeing the answer. The suggested next check is unaided recall.'],
  produce: ['Production','With help','The learner used the word with assistance. Unaided production is not assessed.']
};
document.querySelector('.skills').addEventListener('click', event => {
  const button = event.target.closest('[data-skill]');
  if (!button) return;
  for (const other of document.querySelectorAll('[data-skill]')) other.setAttribute('aria-pressed', String(other === button));
  const [title,count,note] = evidence[button.dataset.skill];
  const detail = document.querySelector('#detail');
  detail.querySelector('h2').textContent = title;
  detail.querySelector('.stat').textContent = count;
  detail.querySelector('p:last-child').textContent = note;
});
