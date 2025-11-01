// static/js/form-survey.js
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('surveyForm');
  const submitBtn = document.getElementById('surveySubmitBtn');

  if (!form) return;

  const groups = [
    { names: ['sep_papel','sep_plastico','sep_vidrio','sep_metales','sep_organicos'], hidden: 'sep_materiales' },
    { names: ['bar_informacion','bar_espacio','bar_ruta_selectiva','bar_interes','bar_otros'], hidden: 'barreras', max: 3 },
    { names: ['cond_horario','cond_bolsa','cond_incentivo','cond_certificado'], hidden: 'condiciones' },
    { names: ['comp_kit','comp_punto','comp_taller'], hidden: 'comp_interes' },
    { names: ['esp_guardar','esp_bota','esp_no_genero','esp_no_se'], hidden: 'esp_accion' }
  ];

  groups.forEach(g => {
    if (!form.querySelector(`input[name="${g.hidden}"]`)) {
      const h = document.createElement('input');
      h.type = 'hidden';
      h.name = g.hidden;
      h.id = g.hidden;
      form.appendChild(h);
    }
  });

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

  form.addEventListener('submit', function (e) {
    // Validación mínima: consentimiento
    const consent = form.querySelector('input[name="consent"]');
    if (consent && !consent.checked) {
      e.preventDefault();
      alert('Debes aceptar el consentimiento para continuar.');
      consent.focus();
      return false;
    }

    // Rellenar hidden con valores
    groups.forEach(g => {
      const vals = collectGroupValues(g.names);
      const hidden = form.querySelector(`input[name="${g.hidden}"]`);
      if (hidden) hidden.value = vals.join('; ');
    });

    // Desactivar botón para evitar envíos duplicados
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Enviando...';
    }

    // Envío normal (sin fetch) — el servidor Flask procesará el POST y reenviará a Google
  });
});