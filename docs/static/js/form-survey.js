// form-survey.js
// Maneja el envío del formulario surveyForm por fetch, consolida checkboxes en hidden fields
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('surveyForm');
  const submitBtn = document.getElementById('surveySubmitBtn');

  if (!form) return console.warn('No se encontró #surveyForm');

  // Los grupos deben coincidir con los nombres de inputs en el HTML
  const groups = [
    { names: ['sep_papel','sep_plastico','sep_vidrio','sep_metales','sep_organicos'], hidden: 'sep_materiales' },
    { names: ['bar_informacion','bar_espacio','bar_ruta_selectiva','bar_interes','bar_otros'], hidden: 'barreras', max: 3 },
    { names: ['cond_horario','cond_bolsa','cond_incentivo','cond_certificado'], hidden: 'condiciones' },
    { names: ['comp_kit','comp_punto','comp_taller'], hidden: 'comp_interes' },
    { names: ['esp_guardar','esp_bota','esp_no_genero','esp_no_se'], hidden: 'esp_accion' }
  ];

  // Asegurar hidden inputs (si no existen crearlos)
  groups.forEach(g => {
    if (!form.querySelector(`input[name="${g.hidden}"]`)) {
      const h = document.createElement('input');
      h.type = 'hidden';
      h.name = g.hidden;
      h.id = g.hidden;
      form.appendChild(h);
    }
  });

  // Rellenar _redirect dinámico a /thanks si existe el campo
  const redirectInput = document.getElementById('_redirect');
  if (redirectInput) {
    try {
      redirectInput.value = window.location.origin + '/thanks';
    } catch (e) { /* ignore */ }
  }

  function textForInput(el) {
    if (!el) return '';
    if (el.parentElement) return el.parentElement.textContent.trim();
    return el.value || el.name;
  }

  function collectGroupValues(names) {
    const out = [];
    names.forEach(name => {
      const els = Array.from(form.querySelectorAll(`input[name="${name}"]`));
      els.forEach(el => {
        if ((el.type === 'checkbox' || el.type === 'radio') && el.checked) {
          out.push(textForInput(el));
        }
      });
    });
    return out;
  }

  // Enforce max selections
  groups.forEach(g => {
    if (g.max) {
      g.names.forEach(name => {
        form.querySelectorAll(`input[name="${name}"]`).forEach(chk => {
          chk.addEventListener('change', function (e) {
            const checkedCount = g.names.reduce((acc, nm) => {
              const els = Array.from(form.querySelectorAll(`input[name="${nm}"]`));
              return acc + els.filter(x => x.checked).length;
            }, 0);
            if (checkedCount > g.max) {
              e.target.checked = false;
              alert(`Selecciona máximo ${g.max} opciones en este grupo.`);
            }
          });
        });
      });
    }
  });

  function fillHiddenFields() {
    groups.forEach(g => {
      const vals = collectGroupValues(g.names);
      const hidden = form.querySelector(`input[name="${g.hidden}"]`);
      if (hidden) hidden.value = vals.join('; ');
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    // Consentimiento obligatorio
    const consent = form.querySelector('input[name="consent"]');
    if (consent && !consent.checked) {
      alert('Debes aceptar el consentimiento para continuar.');
      consent.focus();
      return;
    }

    fillHiddenFields();

    // Disable submit to avoid duplicates
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Enviando...';
    }

    const actionURL = form.action;
    if (!actionURL) {
      alert('Error: la URL de destino del formulario (action) no está configurada.');
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Enviar respuestas'; }
      return;
    }

    // FormData -> urlencoded body
    const fd = new FormData(form);
    const params = new URLSearchParams();
    for (const pair of fd.entries()) {
      params.append(pair[0], pair[1]);
    }

    fetch(actionURL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString()
    })
      .then(async res => {
        const text = await res.text();
        if (!res.ok) {
          console.error('Error response', res.status, text);
          alert('Error al enviar la encuesta. Revisa la consola (Network) y la configuración del Web App.');
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Enviar respuestas'; }
          return;
        }

        // Si Apps Script devuelve JSON {result:'success'} lo respetamos
        try {
          const json = JSON.parse(text);
          if (json && (json.result === 'success' || json.result === 'ok')) {
            window.location.href = window.location.origin + '/thanks';
            return;
          }
        } catch (e) { /* no JSON */ }

        // Si res.ok, redirigimos a thanks (fallback)
        window.location.href = window.location.origin + '/thanks';
      })
      .catch(err => {
        console.error('Fetch error', err);
        alert('Error de red al enviar. Revisa la consola (Network).');
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Enviar respuestas'; }
      });
  });

  // Mantener target para fallback (cuando JS esté deshabilitado)
  form.target = 'hidden_iframe';
});