/* ==========================================================================
   MEMORAMA DE PRODUCTOS · CONFIGURACIÓN
   Este es el ÚNICO archivo que se edita para cada cliente.
   Cambia los textos que están entre comillas y guarda.
   No borres comas, llaves ni corchetes. Si algo deja de funcionar después de
   editar, casi siempre falta una coma o una comilla.
   ========================================================================== */
window.S360_CONFIG = {

  /* Identificador interno (sin espacios ni acentos). Usa uno distinto por
     cliente o evento: los registros de cada id se guardan por separado. */
  id: 'memorama-demo',

  /* Súbele el número cada vez que cambies algo y la experiencia ya esté
     instalada con "offline: true"; así el equipo toma la versión nueva. */
  version: '1',

  /* ---------- MARCA ---------- */
  marca: {
    nombre: 'TU MARCA',          // Se usa como logotipo de texto si no hay imagen
    logo: '',                    // Ruta del logo, p. ej. 'logo.svg' (fondo transparente). Vacío = usa el nombre
    simbolo: true,               // Rombo decorativo junto al nombre (false para quitarlo)
    colores: {
      primario: '#4f7dff',       // Botones, reverso de las cartas
      acento: '#c9a45a',         // Detalles dorados (marcos, estrellas)
      fondo: '#060b18'           // Fondo general
    }
  },

  /* ---------- TEXTOS ---------- */
  textos: {
    etiqueta: 'Reto de memoria',
    titulo: 'Memorama de productos',
    subtitulo: 'Encuentra los pares, conoce cada producto y llévate un premio.',
    comenzar: 'Toca para jugar',
    nivelTitulo: 'Elige tu nivel',
    nivelSubtitulo: 'Entre más pares, más puntos puedes ganar.',
    previa: 'Memoriza las cartas',
    parEncontrado: 'Par encontrado',
    resultadoCompleto: 'Reto completado',
    resultadoTiempo: 'Se acabó el tiempo',
    ganaste: 'Ganaste',
    comoRecoger: 'Muestra esta pantalla al equipo del stand para recibirlo.',
    sinPremio: 'Gracias por participar',
    sinPremioDetalle: 'Vuelve a intentarlo y consigue más estrellas.',
    mejoresTitulo: 'Mejores de hoy',
    qrTitulo: 'Conoce el catálogo',
    qrTexto: 'Escanea el código con tu celular.'
  },

  /* Dirección que abre el código QR de la pantalla final. Vacío = no se muestra. */
  url: 'https://www.tumarca.com',

  /* ---------- PRODUCTOS (las cartas) ----------
     Cada renglón es una carta. Se usan en orden: el nivel de 6 pares toma los
     primeros 6, el de 8 los primeros 8 y el de 10 los primeros 10.
     Necesitas tantos renglones como pares tenga tu nivel más grande.
       nombre:    lo que se lee en la carta (corto, 2 o 3 palabras).
       foto:      imagen del producto con fondo transparente (PNG o WEBP cuadrado).
       icono:     si no hay foto, un dibujo: 'garantia', 'soporte', 'envio',
                  'refacciones', 'energia' o 'calidad'.
       beneficio: la frase que aparece 2 segundos al encontrar el par
                  (el beneficio clave; máximo unas 12 palabras).
       dato:      línea pequeña opcional debajo del beneficio. */
  productos: [
    { nombre: 'Motor eléctrico',   foto: '../kit/img/prod-motor.webp',      beneficio: 'Hasta 15 % menos consumo de energía.',        dato: 'Eficiencia premium para trabajo continuo' },
    { nombre: 'Bomba centrífuga',  foto: '../kit/img/prod-bomba.webp',      beneficio: 'Caudal constante, incluso a máxima demanda.',  dato: 'Diseñada para operar las 24 horas' },
    { nombre: 'Válvula de compuerta', foto: '../kit/img/prod-valvula.webp', beneficio: 'Cierre hermético garantizado, cero fugas.',    dato: 'Cuerpo de hierro dúctil' },
    { nombre: 'Rodamiento',        foto: '../kit/img/prod-rodamiento.webp', beneficio: 'El doble de vida útil con menos fricción.',    dato: 'Acero de alta pureza' },
    { nombre: 'Compresor',         foto: '../kit/img/prod-compresor.webp',  beneficio: 'Aire limpio y presión estable todo el turno.', dato: 'Bajo nivel de ruido' },
    { nombre: 'Tablero de control', foto: '../kit/img/prod-tablero.webp',   beneficio: 'Toda tu planta bajo control desde una pantalla.', dato: 'Monitoreo en tiempo real' },
    { nombre: 'Garantía extendida', icono: 'garantia',    beneficio: 'Respaldo total durante 5 años.',             dato: 'En toda la línea de productos' },
    { nombre: 'Soporte técnico',    icono: 'soporte',     beneficio: 'Especialistas disponibles 24 horas, 7 días.', dato: 'Atención en sitio y remota' },
    { nombre: 'Entrega nacional',   icono: 'envio',       beneficio: 'Entrega en 48 horas en todo México.',         dato: 'Inventario listo para embarque' },
    { nombre: 'Refacciones',        icono: 'refacciones', beneficio: 'Refacciones originales siempre disponibles.', dato: 'Catálogo completo en línea' }
  ],

  /* ---------- JUEGO ---------- */
  juego: {
    /* true  = el visitante elige el nivel en pantalla.
       false = siempre se juega el nivel indicado en "nivel". */
    elegirNivel: true,
    nivel: 'medio',              // 'facil', 'medio' o 'dificil'

    /* Niveles. Puedes cambiar nombres, tiempos y pares (6, 8 o 10).
       tiempoLimite: segundos máximos de la partida (0 = sin límite).
       tiempoMeta:   segundos de referencia para el bono de tiempo: quien
                     termina más rápido que esto gana puntos extra. */
    niveles: {
      facil:   { nombre: 'Rápido',  descripcion: 'Ideal para empezar', pares: 6,  tiempoLimite: 90,  tiempoMeta: 60 },
      medio:   { nombre: 'Clásico', descripcion: 'El reto estándar',   pares: 8,  tiempoLimite: 120, tiempoMeta: 90 },
      dificil: { nombre: 'Experto', descripcion: 'Para memorias de acero', pares: 10, tiempoLimite: 150, tiempoMeta: 120 }
    },

    vistaPrevia: 3,              // Segundos que se muestran todas las cartas al inicio (0 = sin vista previa)
    fichaBeneficio: 2,           // Segundos que se muestra el beneficio al encontrar un par
    esperaError: 0.9,            // Segundos que quedan visibles dos cartas que no son par
    limpiarFotos: true,          // Quita la sombra tenue de fondo de las fotos. Ponlo en false si tus fotos pierden detalle en las orillas

    /* Puntaje */
    puntos: {
      par: 100,                  // Por cada par encontrado
      combo: 50,                 // Extra por cada par seguido sin fallar (2.º par +50, 3.º +100…)
      comboMax: 200,             // Tope del extra por combo
      error: 20,                 // Se restan al voltear una carta que ya habías visto y fallar
      bonoTiempo: 600            // Bono máximo por terminar rápido (se reduce conforme pasa el tiempo)
    },

    /* Estrellas: porcentaje del puntaje máximo posible que se necesita.
       Quien no termina el memorama a tiempo no recibe estrellas. */
    estrellas: { tres: 60, dos: 35 }
  },

  /* ---------- PREMIOS ----------
     existencias: piezas disponibles (null = sin límite).
     peso: probabilidad relativa cuando hay varios premios para las mismas estrellas. */
  premios: [
    { id: 'termo',   nombre: 'Termo de acero',    existencias: 20,  peso: 1 },
    { id: 'libreta', nombre: 'Libreta ejecutiva', existencias: 60,  peso: 1 },
    { id: 'pluma',   nombre: 'Pluma metálica',    existencias: 150, peso: 1 }
  ],

  /* Qué premio corresponde a cada resultado (usa los "id" de la lista de arriba).
     Si el premio de 3 estrellas se agota, se entrega el de 2, y así sucesivamente.
     Deja la lista vacía [] para no dar premio en ese resultado. */
  premiosPorEstrellas: {
    3: ['termo'],
    2: ['libreta'],
    1: ['pluma']
  },

  /* ---------- REGISTRO DE VISITANTES ---------- */
  registro: {
    momento: 'despues',          // 'antes' de jugar, 'despues' de jugar o 'nunca'
    titulo: 'Guarda tu puntaje',
    subtitulo: 'Déjanos tus datos para aparecer en la tabla y recibir información.',
    boton: 'Guardar',
    omitir: 'Ahora no',
    permitirOmitir: true,        // false = el registro es obligatorio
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
  regresoAutomatico: 25,         // Segundos que se muestra la tabla final antes de volver sola al inicio
  pin: '3600',                   // PIN del panel de administración (mantén presionada 3 s la esquina superior derecha)
  teclado: 'auto',               // 'auto' = teclado en pantalla solo en pantallas touch grandes; true = siempre; false = nunca
  sonido: { efectos: true, musica: true, volumen: 0.7 },
  mejores: { sufijo: 'pts' },
  offline: false,                // true = funciona sin internet (actívalo al entregar; ver LEEME)
  pie: 'Experiencia desarrollada por STANDS 360'   // false para ocultarlo
};
