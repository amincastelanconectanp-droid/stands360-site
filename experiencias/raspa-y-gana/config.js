/* ==========================================================================
   RASPA Y GANA · CONFIGURACIÓN
   Este es el ÚNICO archivo que se edita para cada cliente.
   Cambia los textos que están entre comillas y guarda.
   No borres comas, llaves ni corchetes. Si algo deja de funcionar después de
   editar, casi siempre falta una coma o una comilla.
   ========================================================================== */
window.S360_CONFIG = {

  /* Identificador interno (sin espacios ni acentos). Usa uno distinto por
     cliente o evento: los registros de cada id se guardan por separado. */
  id: 'raspa-demo',

  /* Súbele el número cada vez que cambies algo y la experiencia ya esté
     instalada con "offline: true"; así el equipo toma la versión nueva. */
  version: '1',

  /* ---------- MARCA ---------- */
  marca: {
    nombre: 'TU MARCA',          // Se usa como logotipo de texto si no hay imagen
    logo: '',                    // Ruta del logo, p. ej. 'logo.svg' (fondo transparente). Vacío = usa el nombre
    simbolo: true,               // Rombo decorativo junto al nombre (false para quitarlo)
    colores: {
      primario: '#4f7dff',       // Botones y fondo de la tarjeta
      acento: '#c9a45a',         // Dorado: marcos, premio, folio
      fondo: '#060b18'           // Fondo general
    }
  },

  /* ---------- TEXTOS ---------- */
  textos: {
    etiqueta: 'Promoción de la expo',
    titulo: 'Raspa y gana',
    subtitulo: 'Regístrate, raspa tu tarjeta y descubre al instante si ganaste.',
    comenzar: 'Toca para participar',
    premiosTitulo: 'Premios de hoy',

    rasparEtiqueta: 'Tu tarjeta está lista',
    rasparTitulo: 'Raspa para descubrir tu premio',
    rasparTexto: 'Frota con el dedo la zona metálica.',
    pieTarjeta: 'Raspa la zona metálica con el dedo',

    ganasteEtiqueta: 'Felicidades',
    ganasteTitulo: 'Ganaste',
    ganasteTexto: 'Muestra este folio al equipo del stand para recibir tu premio.',
    sinPremioEtiqueta: 'Esta vez no hubo premio',
    sinPremioTitulo: 'Sigue participando',
    sinPremioTexto: 'Gracias por visitarnos. Pregunta a nuestro equipo por las promociones de la expo.',
    qrSinPremio: 'Conoce nuestro catálogo',

    yaParticipoTitulo: 'Este correo ya participó',
    yaParticipoTexto: 'Cada persona recibe una tarjeta por día. Te esperamos mañana con una nueva oportunidad.'
  },

  /* Dirección del código QR que se muestra cuando no hubo premio. Vacío = sin código. */
  url: 'https://www.tumarca.com',

  /* ---------- TARJETA ---------- */
  tarjeta: {
    metal: 'plata',              // Color de la capa que se raspa: 'plata' u 'oro'
    textoCapa: 'RASPA AQUÍ',     // Texto grabado sobre la capa metálica
    porcentaje: 55,              // Cuánto hay que raspar (%) para que el premio se revele solo
    grosor: 11,                  // Grosor del raspado, en % del ancho de la zona (8 = fino, 14 = grueso)
    mostrarPremios: true         // Muestra la lista de premios disponibles en la pantalla de inicio
  },

  /* ---------- LÍMITE DE PARTICIPACIÓN ----------
     tarjetasPorCorreo: cuántas tarjetas puede raspar un mismo correo.
     periodo: 'dia' = el límite se reinicia cada día; 'evento' = vale para todo el evento. */
  limite: { tarjetasPorCorreo: 1, periodo: 'dia' },

  /* ---------- PREMIOS ----------
     El premio se decide ANTES de raspar, según estas probabilidades y lo que quede en existencia.
       existencias: piezas disponibles (null = sin límite). Cuando un premio se agota deja de salir.
       peso:        probabilidad relativa. Con los valores de abajo (2 + 6 + 12 + 20 = 40):
                    termo 2/40 = 5 %, libreta 15 %, pluma 30 %, sin premio 50 %.
       esPremio:    false para la casilla de "Sigue participando" (déjala siempre con
                    existencias: null para que nunca falte un resultado).
       detalle:     línea pequeña opcional que aparece bajo el nombre del premio. */
  premios: [
    { id: 'termo',   nombre: 'Termo de acero',     detalle: 'Edición de la expo',   existencias: 20,   peso: 2 },
    { id: 'libreta', nombre: 'Libreta ejecutiva',  detalle: 'Pasta dura',           existencias: 60,   peso: 6 },
    { id: 'pluma',   nombre: 'Pluma metálica',     detalle: 'Con estuche',          existencias: 150,  peso: 12 },
    { id: 'sigue',   nombre: 'Sigue participando', existencias: null, peso: 20, esPremio: false }
  ],

  /* ---------- CANJE DEL PREMIO ---------- */
  canje: {
    prefijo: 'TM',               // Letras con las que empieza el folio (p. ej. TM-1125-0007-K4)
    url: '',                     // Si tienes una página para validar folios, escríbela aquí: el QR abrirá url + folio.
                                 // Vacío = el QR contiene el folio y el nombre del premio como texto.
    confirmar: 'mantener',       // Botón del personal "Premio entregado": 'mantener' (presionar 1.5 s) o 'toque'
    segundosPantalla: 60         // Segundos que se muestra la pantalla del premio antes de volver sola al inicio
  },

  /* ---------- REGISTRO DE VISITANTES ----------
     En este juego el registro siempre es obligatorio y va ANTES de raspar. */
  registro: {
    momento: 'antes',
    titulo: 'Regístrate para recibir tu tarjeta',
    subtitulo: 'Una tarjeta por persona al día. Usaremos tus datos para confirmar tu premio.',
    boton: 'Obtener mi tarjeta',
    omitir: 'Regresar',
    permitirOmitir: true,        // Muestra el botón "Regresar" (sin registro no hay tarjeta)
    campos: [
      { id: 'nombre',   etiqueta: 'Nombre completo',    tipo: 'texto',    requerido: true,  ejemplo: 'Tu nombre' },
      { id: 'correo',   etiqueta: 'Correo electrónico', tipo: 'correo',   requerido: true,  ejemplo: 'nombre@empresa.com' },
      { id: 'empresa',  etiqueta: 'Empresa',            tipo: 'texto',    requerido: true,  ejemplo: 'Dónde trabajas' },
      { id: 'telefono', etiqueta: 'Teléfono',           tipo: 'telefono', requerido: false, ejemplo: '10 dígitos' }
    ],
    aviso: {
      titulo: 'Aviso de privacidad',
      contacto: 'privacidad@tumarca.com'
      /* texto: 'Pega aquí el aviso de privacidad del cliente.'
         Si no pones texto, se usa uno genérico con el nombre de la marca. */
    }
  },

  /* ---------- OPCIONES DEL EQUIPO ---------- */
  inactividad: 45,               // Segundos sin tocar antes de preguntar "¿Sigues ahí?"
  avisoInactividad: 10,          // Segundos que dura ese aviso antes de reiniciar
  pin: '3600',                   // PIN del panel de administración (mantén presionada 3 s la esquina superior derecha)
  teclado: 'auto',               // 'auto' = teclado en pantalla solo en pantallas touch grandes; true = siempre; false = nunca
  sonido: { efectos: true, musica: true, volumen: 0.7 },
  offline: false,                // true = funciona sin internet (actívalo al entregar; ver LEEME)
  pie: 'Experiencia desarrollada por STANDS 360'   // false para ocultarlo
};
