/* ==========================================================================
   PANTALLA DE GANADORES Y TABLERO DEL EVENTO · CONFIGURACIÓN
   Este es el ÚNICO archivo que se edita para cada cliente.
   Cambia los textos entre comillas y guarda. No borres comas ni llaves.

   Este producto tiene dos páginas:
   - index.html    → pantalla grande (TV o LED) para el público. No se toca.
   - tablero.html  → tablero privado del expositor (pide el PIN).
   Ambas leen los datos de los juegos instalados en ESTE MISMO equipo y navegador.
   ========================================================================== */
window.S360_CONFIG = {

  /* Identificador interno de esta pantalla (sin espacios). */
  id: 'pantalla-ganadores',
  version: '1',

  /* ---------- MARCA ---------- */
  marca: {
    nombre: 'TU MARCA',          // Logotipo de texto si no hay imagen
    logo: '',                    // Ruta del logo, p. ej. 'logo.svg'. Vacío = usa el nombre
    simbolo: true,
    colores: {
      primario: '#4f7dff',
      acento: '#c9a45a',
      fondo: '#060b18'
    }
  },

  /* ---------- JUEGOS QUE ALIMENTAN LA PANTALLA ----------
     id: debe ser IGUAL al "id" del config.js de cada juego instalado.
     nombre: como quieres que se llame en pantalla.
     tabla: true = tiene puntaje y sale en "Mejores del día"; false = solo cuenta registros y premios.
     sufijo: unidad del puntaje ('pts', 's', 'pares'…).
     orden: 'desc' gana el puntaje más alto · 'asc' gana el más bajo (tiempos).
     Los juegos que no estén instalados (o todavía sin datos) simplemente salen vacíos; puedes borrar su renglón. */
  juegos: [
    { id: 'trivia-demo',   nombre: 'Trivia',        tabla: true,  sufijo: 'pts', orden: 'desc' },
    { id: 'memorama-demo', nombre: 'Memorama',      tabla: true,  sufijo: 'pts', orden: 'desc' },
    { id: 'atrapa-demo',   nombre: 'Atrapa',        tabla: true,  sufijo: 'pts', orden: 'desc' },
    { id: 'ruleta-demo',   nombre: 'Ruleta',        tabla: false, espera: 14 },   // espera: segundos antes de anunciar al ganador (lo que tarda en detenerse la ruleta)
    { id: 'raspa-demo',    nombre: 'Raspa y gana',  tabla: false },
    { id: 'presentacion',  nombre: 'Presentación',  tabla: false },
    { id: 'vr-reto-ensamble', nombre: 'Reto de ensamble', tabla: true, sufijo: 'pts', orden: 'desc' },
    { id: 'vr-seguridad',  nombre: 'Seguridad',     tabla: true,  sufijo: 'pts', orden: 'desc' }
  ],

  /* ---------- PANTALLA GRANDE ---------- */
  pantalla: {
    etiqueta: 'En vivo desde el stand',
    titulo: 'Ganadores de hoy',
    filas: 5,                              // Lugares por juego en "Mejores del día"
    sinPuntajes: 'Sé el primero en aparecer aquí',
    sinGanador: 'El próximo premio puede ser tuyo',
    invitacion: 'Juega en el stand y aparece en esta pantalla',
    segundosCelebracion: 9                 // Cuánto dura la celebración de un ganador nuevo
  },

  /* ---------- RIFA ---------- */
  rifa: {
    activa: true,
    hora: '17:00',                         // Hora de la rifa de hoy (formato 24 h)
    titulo: 'Gran rifa del día',
    premio: 'Kit de herramienta profesional',
    tecla: 's',                            // Tecla que lanza el sorteo en la pantalla grande (también Enter)
    segundosGiro: 7,                       // Cuánto giran los nombres antes de detenerse
    unaVezPorPersona: true                 // true = quien ya ganó una rifa no vuelve a participar
  },

  /* ---------- TABLERO DEL EXPOSITOR ---------- */
  tablero: {
    titulo: 'Tablero del evento',
    evento: 'Expo Industrial 2026',        // Nombre del evento (sale en el reporte impreso)
    horaInicio: 9,                         // Primera hora de la gráfica (formato 24 h)
    horaFin: 20                            // Última hora de la gráfica
  },

  /* ---------- OPCIONES DEL EQUIPO ---------- */
  pin: '3600',                   // PIN del tablero y del panel de administración
  inactividad: 0,                // Estas pantallas no se reinician solas
  teclado: 'auto',
  sonido: { efectos: true, musica: false, volumen: 0.7 },
  offline: false,                // true = funciona sin internet (actívalo al entregar)
  pie: 'Experiencia desarrollada por STANDS 360'   // false para ocultarlo
};
