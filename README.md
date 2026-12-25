# Necroporra

La porra de la muerte de la pandilla, con la misma piel que la quiniela (campo, boleto y tarjeta amarilla).

Cada jugador elige 10 nombres (del catálogo o escritos a mano). Cuando alguien de la lista la palma,
se apunta en el cementerio y quien lo tuviera suma **una baja acertada**. Gana quien acierte más: no hay puntos.

- Sin servidor: todo vive en el `localStorage` del navegador.
- El botón **Compartir** genera un enlace que lleva dentro la porra entera (jugadores, boletos y bajas).
- `sprite.jpg` son las caras del catálogo (rejilla de 12 columnas); `datos.js` guarda nombre, categoría,
  fecha de nacimiento e índice dentro del sprite de cada uno. Las fechas vienen de Wikidata.
- Modo claro/oscuro con el botón ◐ y los focos del estadio tocando la marca.

Ficheros: `index.html`, `estilos.css`, `app.js`, `datos.js`, `sprite.jpg`.
