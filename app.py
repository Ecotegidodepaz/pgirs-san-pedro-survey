import os
import csv
import logging
from datetime import datetime

import requests
from flask import Flask, render_template, request, redirect, url_for, flash

# Config
GOOGLE_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbyYljJfTtObq3EsQZ7rmfGS0XwZqaBVgKg5xnjbWIEbLrVF99_ud6Us7OafjFb31WKf/exec"
DATA_DIR = os.path.join(os.path.dirname(__file__), 'data')
CSV_FILE = os.path.join(DATA_DIR, 'survey_responses.csv')

# Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("pgirs")

app = Flask(__name__, static_folder='static', template_folder='templates')
app.secret_key = os.environ.get('FLASK_SECRET', 'cambia_esto_en_produccion')

def ensure_data_dir():
    if not os.path.exists(DATA_DIR):
        os.makedirs(DATA_DIR, exist_ok=True)

def append_csv_row(flat_dict):
    ensure_data_dir()
    file_exists = os.path.isfile(CSV_FILE)
    # Order keys deterministically
    keys = sorted(flat_dict.keys())
    with open(CSV_FILE, 'a', newline='', encoding='utf-8') as f:
        writer = csv.writer(f)
        if not file_exists:
            header = ['timestamp'] + keys
            writer.writerow(header)
        row = [datetime.utcnow().isoformat()] + [flat_dict.get(k, '') for k in keys]
        writer.writerow(row)

@app.route('/')
def index():
    return redirect(url_for('survey'))

@app.route('/survey')
def survey():
    return render_template('survey.html')

@app.route('/funcionarios')
def funcionarios():
    return render_template('funcionarios.html')

@app.route('/thanks')
def thanks():
    return render_template('thanks.html')

@app.route('/submit_survey', methods=['POST'])
def submit_survey():
    # Validación mínima: consentimiento
    form = request.form.to_dict(flat=True)
    consent = form.get('consent', '')
    if consent.lower() not in ('acepto', 'si', 'sí', 'true', '1'):
        # Puedes personalizar comportamiento (flash -> redirigir)
        flash('Debe aceptar el consentimiento para enviar la encuesta.', 'error')
        return redirect(url_for('survey'))

    # Backup local inmediato (antes de enviar)
    try:
        append_csv_row(form)
    except Exception as e:
        logger.exception("Error al escribir backup CSV: %s", e)

    # Reenviar al Web App de Google (server-to-server)
    try:
        resp = requests.post(GOOGLE_WEBAPP_URL, data=form, timeout=15)
        logger.info("POST a Google WebApp -> status: %s", resp.status_code)
    except Exception as e:
        logger.exception("Error al enviar a Google WebApp: %s", e)
        # Mostrar error amigable y posibilidad de volver a intentar
        msg = "Error de red al reenviar la encuesta. Intenta nuevamente más tarde."
        return render_template('error.html', message=msg), 502

    # Si Google devuelve OK (200) redirigir a thanks
    if resp.status_code == 200:
        # Opcional: puedes comprobar el body si devuelves JSON desde Apps Script
        return redirect(url_for('thanks'))
    else:
        logger.error("Respuesta inesperada del WebApp: %s - %s", resp.status_code, resp.text[:400])
        msg = "La encuesta fue guardada localmente, pero el servicio remoto devolvió un error. Revisa la consola del servidor."
        return render_template('error.html', message=msg, remote_status=resp.status_code), 502

if __name__ == '__main__':
    # Ejecución en desarrollo
    app.run(debug=True, port=8000)