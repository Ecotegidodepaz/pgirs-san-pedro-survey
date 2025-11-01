// form-funcionarios.js
// Maneja la consolidación de campos y el envío por fetch al Web App.
// Usar la misma URL del action del form (ya incluida en el HTML).

document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('funcForm');
  const submitBtn = document.getElementById('submitBtn');

  if (!form) return console.warn('No se encontró #funcForm');

  // Configuración de grupos (nombres de inputs de checkbox)
  const groups = [
    { names: ['aprov_papel','aprov_plastico','aprov_vidrio','aprov_metal','aprov_organicos','aprov_textil'], hiddenId: 'aprov_materiales' },
    { names: ['prob_vehiculos','prob_personal','prob_vias','prob_acceso','prob_horarios','prob_separacion','prob_puntos','prob_financiero'], hiddenId: 'prob_dificultades' },
    { names: ['nec_vehiculos','nec_personal','nec_capacitacion','nec_epp','nec_infraestructura','nec_tecnologia','nec_aprovechamiento','nec_educacion'], hiddenId: 'nec_prioritarias', max: 3 }
  ];

  const multiSelects = [
    { id: 'tipo_vehiculos', hiddenId: 'tipo_vehiculos_multi' }
  ];

  // Helper: texto legible para un checkbox (usa texto del label o value)
  function textForInput(el) {
    if (!el) return '';
    let txt = '';
    if (el.parentElement) txt = el.parentElement.textContent.trim();
    if (!txt) txt = el.value || el.name;
    return txt;
  }

  function collectGroupValues(names) {
    const out = [];
    names.forEach(n => {
      const els = Array.from(form.querySelectorAll(`input[name="${n}"]`));
      els.forEach(el => {
        if ((el.type === 'checkbox' || el.type === 'radio') && el.checked) {
          out.push(textForInput(el));
        }
      });
    });
    return out;
  }

  function collectMultiSelect(id) {
    const sel = document.getElementById(id);
    if (!sel) return [];
    return Array.from(sel.selectedOptions).map(o => o.text.trim());
  }

  // Enforce max selections for certain groups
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

  // Antes de enviar: consolidar valores en hidden inputs
  function fillHiddenFields() {
    groups.forEach(g => {
      const vals = collectGroupValues(g.names);
      const hidden = document.getElementById(g.hiddenId);
      if (hidden) hidden.value = vals.join('; ');
    });
    multiSelects.forEach(m => {
      const vals = collectMultiSelect(m.id);
      const hidden = document.getElementById(m.hiddenId);
      if (hidden) hidden.value = vals.join('; ');
    });
  }

  // Envío por fetch (evita navegación y problemas de redirección)
  form.addEventListener('submit', function (e) {
    e.preventDefault();

    fillHiddenFields();

    // Disable submit to avoid duplicates
    submitBtn.disabled = true;
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Enviando...';

    const actionURL = form.action;
    const formData = new FormData(form);

    // Convert FormData to urlencoded body (Apps Script expects form-encoded)
    const params = new URLSearchParams();
    for (const pair of formData.entries()) {
      // skip empty string-only values? (we keep them)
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
          console.error('Error response:', res.status, text);
          alert('Error al enviar la encuesta. Intenta de nuevo. (' + res.status + ')');
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
          return;
        }

        // Intentamos parsear JSON si devuelve JSON, si no asumimos OK
        try {
          const json = JSON.parse(text);
          if (json && (json.result === 'success' || json.result === 'ok')) {
            // redirigir a página de gracias
            window.location.href = 'thanks.html';
            return;
          }
        } catch (e) {
          // no JSON: puede ser 'OK' u otro texto
        }

        // Si llegó aquí, consideramos exitoso y redirigimos
        window.location.href = 'thanks.html';
      })
      .catch(err => {
        console.error('Fetch error', err);
        alert('Error de red (no se pudo conectar). Intenta otra vez.');
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      });
  });

  // Small enhancement: if JS is enabled ensure form submits to action + target (fallback)
  form.target = 'hidden_iframe';
});