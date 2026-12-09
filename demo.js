const $ = id => document.getElementById(id);
const form = $('reservation');
const login = $('admin-login');
const localAdmin = { username: 'admin', password: 'DWash-Local-26' };
const packages = { exterior: 'Lavado exterior', interior: 'Aspirado interior', cera: 'Encerado', profunda: 'Limpieza profunda' };
const day = 86400000;
const key = 'dwash-cotizaciones-v1';
const session = 'dwash-agenda-demo';
const dateInput = date => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const ago = days => dateInput(new Date(Date.now() - days * day));
const seeds = [
  { id: 'seed1', name: 'Lucía Demo', plate: 'DEMO030', phone: '00000003', package: 'interior', date: ago(42), time: '10:00', consent: true, state: 'completed' },
  { id: 'seed2', name: 'Nicolás Demo', plate: 'DEMO040', phone: '', package: 'exterior', date: ago(37), time: '09:00', consent: true, state: 'completed' },
  { id: 'seed3', name: 'Sofía Demo', plate: 'DEMO010', phone: '', package: 'exterior', date: ago(10), time: '11:00', consent: true, state: 'completed' },
  { id: 'seed4', name: 'Mario Demo', plate: 'DEMO060', phone: '', package: 'interior', date: ago(60), time: '14:00', consent: false, state: 'completed' },
];
const read = () => JSON.parse(localStorage.getItem(key) ?? JSON.stringify(seeds));
const write = records => localStorage.setItem(key, JSON.stringify(records));
const active = () => sessionStorage.getItem(session) === '1';
const plateKey = value => value.toUpperCase().replace(/[^A-Z0-9]/g, '');
const digits = value => value.replace(/\D/g, '');
const phoneKey = value => digits(value).replace(/^505(?=\d{8}$)/, '');
const when = record => !record.date ? 'Por coordinar' : !record.time ? record.date : new Date(record.date + 'T' + record.time).toLocaleString('es-NI', { dateStyle: 'medium', timeStyle: 'short' });
const stateNames = { pending: 'Consulta recibida', quoted: 'Cotización preparada', confirmed: 'Visita acordada', completed: 'Visita completada' };
const packageParam = new URLSearchParams(location.search).get('paquete');
const selectedPackage = Object.hasOwn(packages, packageParam) ? packageParam : '';
if (form) {
  form.elements.package.value = selectedPackage;
  form.elements.date.min = ago(0);
  document.querySelectorAll('[data-quote-service]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const service = link.dataset.quoteService;
      if (Object.hasOwn(packages, service)) form.elements.package.value = service;
    });
  });
}

function item(title, detail) {
  const row = document.createElement('li');
  const heading = document.createElement('strong');
  heading.textContent = title;
  const description = document.createElement('p');
  description.textContent = detail;
  row.append(heading, description);
  return row;
}

function action(row, label, handler, primary = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = primary ? 'button' : 'outline';
  button.textContent = label;
  button.addEventListener('click', handler);
  row.append(button);
}

function preview(record, returning) {
  const url = new URL('./index.html', location.href);
  url.searchParams.set('paquete', record.package);
  url.hash = 'reserva';
  const liveLink = $('local-return');
  liveLink.href = url.href;
  liveLink.hidden = !returning;
  const messageUrl = url.protocol === 'file:' ? 'https://autolavado.example/demo.html' + url.search + url.hash : url.href;
  const greeting = 'Hola, ' + record.name + '. Te saludamos de ' + modernBusiness.name + '.';
  const appointment = packages[record.package] + '. Fecha: ' + when(record) + '.';
  const estimate = record.amount ? ' Estimación: C$ ' + record.amount + '. ' + record.scope : '';
  const texts = {
    pending: 'Recibimos tu consulta de ' + packages[record.package] + '. Revisaremos el alcance y la cobertura.',
    quoted: 'Preparamos esta cotización inicial para ' + packages[record.package] + '.' + estimate + ' Podemos coordinar una visita si te interesa.',
    confirmed: 'Quedó acordada la visita para ' + appointment + estimate,
  };
  const message = returning
    ? greeting + ' ¿Querés volver a reservar ' + packages[record.package].toLowerCase() + '? Elegí tu próxima cita aquí: ' + messageUrl
    : greeting + ' ' + texts[record.state];
  const phone = phoneKey(record.phone);
  const recipient = /^\d{8}$/.test(phone) ? '505' + phone : '';
  $('preview-title').textContent = returning ? 'Mensaje de retorno' : 'Respuesta a la consulta';
  $('preview-recipient').textContent = recipient ? 'Destinatario: +' + recipient : 'Destinatario sin número. WhatsApp permite elegir un contacto.';
  $('message').textContent = message;
  $('open-whatsapp').href = 'https://wa.me/' + recipient + '?text=' + encodeURIComponent(message);
  $('preview').showModal();
}

function transition(id, from, to) {
  if (!active()) return;
  try {
    const records = read();
    const record = records.find(entry => entry.id === id);
    if (record?.state !== from) return render();
    if (to === 'confirmed' && record.date && record.time && records.some(entry => entry.id !== id && entry.state === 'confirmed' && entry.date === record.date && entry.time === record.time)) {
      $('agenda-status').textContent = 'Ya hay una cita confirmada para esa fecha y hora.';
      return;
    }
    record.state = to;
    if (to === 'completed') record.completedDate = ago(0);
    write(records);
    render();
    $('agenda-status').textContent = (record.plate || record.name) + ' · ' + stateNames[to] + '.';
  } catch {
    $('agenda-status').textContent = 'El navegador no pudo actualizar la agenda.';
  }
}

function lastVisits(records) {
  const latest = new Map();
  const sorted = records.filter(record => record.state === 'completed')
    .sort((a, b) => ((b.completedDate || b.date) + b.time).localeCompare((a.completedDate || a.date) + a.time));
  for (const record of sorted) {
    const vehicleKey = record.plate || record.phone;
    if (vehicleKey && !latest.has(vehicleKey)) latest.set(vehicleKey, record);
  }
  return [...latest.values()];
}

function render() {
  const signedIn = active();
  if (!login) return;
  login.hidden = signedIn;
  $('admin').hidden = !signedIn;
  $('follow-up').hidden = !signedIn;
  if (!signedIn) return;
  const records = read();
  const agenda = records.filter(record => !record.id.startsWith('seed')).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  $('appointments').replaceChildren(...agenda.map(record => {
    const row = item(packages[record.package] + ' · ' + stateNames[record.state], [when(record), record.name, record.vehicle, record.zone, record.plate, record.details, record.amount ? 'Estimación: C$ ' + record.amount + ' · ' + record.scope : ''].filter(Boolean).join(' · '));
    if (['pending', 'quoted'].includes(record.state)) action(row, record.amount ? 'Editar cotización' : 'Preparar cotización', () => openQuote(record), true);
    if (record.state === 'quoted') action(row, 'Marcar visita acordada', () => transition(record.id, 'quoted', 'confirmed'));
    if (record.state === 'confirmed') action(row, 'Completar visita', () => transition(record.id, 'confirmed', 'completed'), true);
    if (record.state !== 'completed') action(row, 'Preparar WhatsApp', () => preview(record, false));
    return row;
  }));
  if (!agenda.length) $('appointments').append(item('Aún no hay consultas', 'Creá una solicitud desde el formulario.'));
  const candidates = lastVisits(records).filter(record => record.consent && (record.completedDate || record.date) <= ago(30) &&
    !records.some(other => (record.plate ? other.plate === record.plate : other.phone === record.phone) && other.state !== 'completed'));
  $('campaign').replaceChildren(...candidates.map(record => {
    const lastDate = record.completedDate || record.date;
    const days = Math.round((Date.parse(ago(0)) - Date.parse(lastDate)) / day);
    const row = item(record.name + ' · ' + record.plate, packages[record.package] + ' · Última visita hace ' + days + ' días');
    action(row, 'Preparar mensaje de retorno', () => preview(record, true));
    return row;
  }));
  if (!candidates.length) $('campaign').append(item('Sin clientes elegibles', 'No hay visitas que cumplan las condiciones de la campaña.'));
  if ($('search').elements.query.value.trim()) showHistory(records);
}

function showHistory(records) {
  const query = $('search').elements.query.value.trim();
  const normalizedPhone = /^[+\d ()-]+$/.test(query) ? phoneKey(query) : '';
  const matches = records.filter(record => ((record.plate && record.plate === plateKey(query)) ||
    (normalizedPhone && phoneKey(record.phone) === normalizedPhone)));
  $('search-status').textContent = matches.length ? 'Registros encontrados: ' + matches.length : 'No hay registros para esta búsqueda.';
  $('history-results').replaceChildren(...matches.reverse().map(record => item(packages[record.package] + ' · ' + stateNames[record.state],
    record.name + ' · ' + record.plate + ' · ' + (record.completedDate || record.date || 'Fecha por acordar'))));
}

form?.addEventListener('submit', event => {
  event.preventDefault();
  const entry = Object.fromEntries(new FormData(form));
  entry.name = entry.name.trim();
  entry.plate = plateKey(entry.plate);
  entry.phone = phoneKey(entry.phone);
  const status = $('reservation-status');
  entry.zone = entry.zone.trim();
  entry.details = entry.details.trim();
  if (!entry.name || !entry.zone || !entry.vehicle || !Object.hasOwn(packages, entry.package) ||
      (entry.date && entry.date < ago(0)) || (entry.time && !entry.date) || (entry.date && entry.time && new Date(entry.date + 'T' + entry.time) <= new Date())) {
    status.textContent = 'Revisá nombre, sector, vehículo y servicio. Si indicás hora, elegí una fecha futura.';
    return;
  }
  if (entry.phone && !/^\d{8}$/.test(entry.phone)) {
    status.textContent = 'Ingresá un número de ocho dígitos.';
    return;
  }
  try {
    const records = read();
    if (records.some(record => record.state !== 'completed' && record.name === entry.name && record.zone === entry.zone && record.plate === entry.plate &&
        record.package === entry.package && record.date === entry.date && record.time === entry.time)) {
      status.textContent = 'Ya existe esa solicitud en la agenda.';
      return;
    }
    write([...records, { ...entry, id: crypto.randomUUID(), consent: Boolean(entry.consent), state: 'pending' }]);
    status.textContent = 'Consulta registrada para ' + entry.name + '.';
    form.reset();
    form.elements.package.value = entry.package;
    render();
  } catch {
    status.textContent = 'El navegador no pudo guardar la solicitud.';
  }
});

const quoteForm = $('quote-form');
let quoteId;

function openQuote(record) {
  quoteId = record.id;
  quoteForm.elements.amount.value = record.amount || '';
  quoteForm.elements.scope.value = record.scope || '';
  $('quote').showModal();
}

$('cancel-quote')?.addEventListener('click', () => $('quote').close());
quoteForm?.addEventListener('submit', event => {
  event.preventDefault();
  const records = read();
  const record = records.find(entry => entry.id === quoteId);
  if (!active() || !record || !['pending', 'quoted'].includes(record.state)) {
    $('quote').close();
    render();
    return;
  }
  const scope = quoteForm.elements.scope.value.trim();
  if (!scope) {
    $('agenda-status').textContent = 'Agregá el alcance de la cotización.';
    quoteForm.elements.scope.focus();
    return;
  }
  record.amount = Number(quoteForm.elements.amount.value).toFixed(2);
  record.scope = scope;
  record.state = 'quoted';
  try {
    write(records);
    $('quote').close();
    render();
    $('agenda-status').textContent = 'Cotización guardada.';
  } catch {
    $('quote').close();
    $('agenda-status').textContent = 'El navegador no pudo guardar la cotización.';
  }
});

$('fill-admin')?.addEventListener('click', () => {
  const { username, password } = login.elements;
  username.value = localAdmin.username;
  password.value = localAdmin.password;
  $('login-status').textContent = '';
  login.querySelector('button[type="submit"], button:not([type])').focus();
});

login?.addEventListener('submit', event => {
  event.preventDefault();
  const { username, password } = login.elements;
  if (username.value.trim() !== localAdmin.username || password.value !== localAdmin.password) {
    $('login-status').textContent = 'Revisá el usuario y la contraseña.';
    password.value = '';
    password.focus();
    return;
  }
  sessionStorage.setItem(session, '1');
  login.reset();
  $('login-status').textContent = '';
  render();
  $('exit').focus();
});
$('exit')?.addEventListener('click', () => {
  sessionStorage.removeItem(session);
  $('search').reset();
  $('history-results').replaceChildren();
  $('search-status').textContent = '';
  $('agenda-status').textContent = '';
  render();
  login.elements.username.focus();
});
$('search')?.addEventListener('submit', event => {
  event.preventDefault();
  if (active()) showHistory(read());
});
window.addEventListener('storage', event => {
  if (event.key === key) render();
});
render();


