const destination = new URL('./index.html', location.href);
destination.search = location.search;
destination.hash = 'reserva';
location.replace(destination.href);
