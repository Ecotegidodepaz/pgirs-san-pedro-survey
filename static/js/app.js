document.addEventListener('DOMContentLoaded', () => {
  // Campos condicionales
  const controls = document.querySelectorAll('[data-show-if]');
  const evalRule = (rule) => {
    const [sel, val] = rule.split(':');
    const el = document.querySelector(sel.trim());
    if (!el) return false;
    const current = (el.value || '').trim();
    return current === val.trim();
  };
  const refreshVisibility = () => {
    controls.forEach(card => {
      const rule = card.getAttribute('data-show-if');
      if (evalRule(rule)) {
        card.style.display = '';
        card.classList.remove('hidden-if-no');
      } else {
        card.style.display = 'none';
        card.classList.add('hidden-if-no');
      }
    });
  };
  document.addEventListener('change', refreshVisibility);
  refreshVisibility();

  // Validación suave
  const form = document.querySelector('.pgirs-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      const firstInvalid = form.querySelector(':invalid');
      if (firstInvalid) {
        e.preventDefault();
        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstInvalid.classList.add('shake');
        setTimeout(() => firstInvalid.classList.remove('shake'), 400);
      }
    });
  }

  // Progreso y TOC
  const sections = document.querySelectorAll('.form-section');
  const progressBar = document.getElementById('progressBar');
  const progressText = document.getElementById('progressText');
  const toc = document.getElementById('toc');

  if (toc) {
    const title = document.createElement('h4');
    title.textContent = 'Secciones';
    toc.appendChild(title);
  }

  sections.forEach((sec, idx) => {
    // chip numérico
    const chip = `${idx + 1}/${sections.length}`;
    const h3 = sec.querySelector('.section-title');
    if (h3) h3.setAttribute('data-chip', chip);

    // id + link en TOC
    const id = sec.id || `sec-${idx + 1}`;
    sec.id = id;
    if (toc) {
      const a = document.createElement('a');
      a.href = `#${id}`;
      a.textContent = h3 ? h3.textContent : `Sección ${idx + 1}`;
      toc.appendChild(a);
    }
  });

  const updateProgress = () => {
    let currentSection = 0;
    const midway = window.scrollY + window.innerHeight * 0.35;

    sections.forEach((section, index) => {
      const top = section.getBoundingClientRect().top + window.scrollY;
      if (midway >= top) currentSection = index + 1;
    });

    const progress = (currentSection / sections.length) * 100;
    if (progressBar) progressBar.style.width = progress + '%';
    if (progressText) progressText.textContent = sections.length ? `Sección ${currentSection} de ${sections.length}` : 'Inicio';

    if (toc) {
      const links = toc.querySelectorAll('a');
      links.forEach((a, i) => a.classList.toggle('active', i === currentSection - 1));
    }
  };

  if (sections.length) {
    window.addEventListener('scroll', updateProgress);
    updateProgress();
  }

  if (toc) {
    toc.addEventListener('click', (e) => {
      if (e.target.tagName === 'A') {
        const id = e.target.getAttribute('href');
        const el = document.querySelector(id);
        if (el) {
          e.preventDefault();
          window.scrollTo({ top: el.offsetTop - 90, behavior: 'smooth' });
        }
      }
    });
  }
});