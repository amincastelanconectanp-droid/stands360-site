/* ==========================================================================
   RULETA DE PREMIOS · CONFIGURACIÓN
   Este es el ÚNICO archivo que se edita para cada cliente.

   Cómo editarlo sin romper nada:
   - Cambia solo lo que está entre comillas '...' o los números.
   - No borres comas, llaves { } ni corchetes [ ].
   - Guarda el archivo y recarga la pantalla.
   ========================================================================== */
window.S360_CONFIG = {

  /* Nombre interno, sin espacios. Usa uno distinto por cliente o por evento:
     los registros de cada nombre se guardan por separado en el equipo. */
  id: 'ruleta-demo',

  /* Súbele el número cada vez que cambies algo cuando la experiencia ya está
     instalada con "offline: true"; así el equipo toma la versión nueva. */
  version: '1',

  /* ---------- 1. MARCA ---------- */
  marca: {
    nombre: 'TU MARCA',          // Se usa como logotipo de texto si no hay imagen
    logo: '',                    // Archivo del logo, p. ej. 'logo.svg' (fondo transparente). Vacío = usa el nombre
    simbolo: true,               // Rombo decorativo junto al nombre (false para quitarlo)
    colores: {
      primario: '#4f7dff',       // Botones y gajos principales de la ruleta
      acento: '#c9a45a',         // Aro metálico, puntero y gajo del premio mayor
      fondo: '#060b18'           // Fondo general; el resto de tonos se calcula solo
    }
  },

  /* ---------- 2. TEXTOS DE LAS PANTALLAS ---------- */
  textos: {
    etiqueta: 'Ruleta de premios',
    titulo: 'Gira y gana',
    subtitulo: 'Todos los visitantes tienen un giro. ¿Qué te vas a llevar hoy?',
    comenzar: 'Toca para participar',
    juegoTitulo: 'Es tu turno',
    juegoTexto: 'Presiona el botón o lanza la ruleta con el dedo.',
    girar: 'Girar',
    girando: 'Girando…',
    lanzaMasFuerte: 'Lánzala con más fuerza para que gire.',
    premioEtiqueta: 'Ganaste',
    premioMayorEtiqueta: 'Premio mayor',
    premioInstruccion: 'Muestra esta pantalla en el mostrador',
    premioFolio: 'Folio de canje',
    entregado: 'Premio entregado',
    entregadoNota: 'Botón para el personal del stand',
    entregadoNotaMantener: 'Personal del stand: mantén presionado para confirmar la entrega',
    otraTitulo: '¡Gira otra vez!',
    otraTexto: 'La ruleta te regaló un giro más.',
    graciasTitulo: 'Gracias por participar',
    graciasTexto: 'Esta vez no hubo premio, pero nuestro equipo tiene mucho que mostrarte. Acércate al mostrador.',
    yaParticipoTitulo: 'Ya participaste hoy',
    yaParticipoTexto: 'Cada persona tiene un giro por día. ¡Gracias por visitarnos! Te esperamos mañana.',
    yaParticipoConPremio: 'Tu premio de hoy: {premio}. Folio {folio}. Si aún no lo recoges, muéstralo en el mostrador.',
    agotadoTitulo: 'Premios agotados por hoy',
    agotadoTexto: 'Se terminaron los premios de este día. Acércate con nuestro equipo: con gusto te atendemos.'
  },

  /* ---------- 3. PREMIOS = GAJOS DE LA RULETA ----------
     Cada renglón es un gajo, en el orden en que aparecen (de 6 a 12).
     Si pones menos de 6, la lista se repite sola hasta llenar la ruleta.

     nombre       Como aparece en la pantalla de premio.
     corto        Texto que va dentro del gajo (una o dos palabras; opcional).
     tipo         'premio'  = se entrega algo y se descuenta del inventario
                  'otra'    = "Gira otra vez" (no gasta el turno)
                  'gracias' = "Gracias por participar" (sin premio)
     existencias  Piezas disponibles en el stand (null = sin límite).
     peso         Probabilidad relativa: un peso 8 sale el doble que un peso 4.
                  La ruleta SIEMPRE cae donde decide el sorteo, no al azar del giro.
     mayor        true = premio mayor (gajo dorado y celebración grande).
     icono        Dibujo del gajo: 'termo', 'libreta', 'pluma', 'gorra', 'usb',
                  'bolsa', 'playera', 'audifonos', 'regalo', 'estrella', 'giro', 'gracias'.
     imagen       Opcional: foto o logo del premio (PNG con fondo transparente),
                  p. ej. 'premios/termo.png'. Si la pones, sustituye al icono.
     color        Opcional: color del gajo, p. ej. '#123456'. */
  premios: [
    { id: 'termo',   nombre: 'Termo de acero',         corto: 'Termo',          tipo: 'premio',  existencias: 10,   peso: 1, icono: 'termo', mayor: true },
    { id: 'pluma',   nombre: 'Pluma metálica',         corto: 'Pluma',          tipo: 'premio',  existencias: 150,  peso: 8, icono: 'pluma' },
    { id: 'gracias', nombre: 'Gracias por participar', corto: 'Gracias',        tipo: 'gracias', existencias: null, peso: 4, icono: 'gracias' },
    { id: 'libreta', nombre: 'Libreta ejecutiva',      corto: 'Libreta',        tipo: 'premio',  existencias: 60,   peso: 4, icono: 'libreta' },
    { id: 'usb',     nombre: 'Memoria USB',            corto: 'Memoria USB',    tipo: 'premio',  existencias: 30,   peso: 3, icono: 'usb' },
    { id: 'otra',    nombre: 'Gira otra vez',          corto: 'Gira otra vez',  tipo: 'otra',    existencias: null, peso: 2, icono: 'giro' },
    { id: 'gorra',   nombre: 'Gorra bordada',          corto: 'Gorra',          tipo: 'premio',  existencias: 40,   peso: 3, icono: 'gorra' },
    { id: 'bolsa',   nombre: 'Bolsa ecológica',        corto: 'Bolsa',          tipo: 'premio',  existencias: 80,   peso: 5, icono: 'bolsa' }
  ],

  /* ---------- 4. REGLAS ---------- */
  ruleta: {
    /* Qué pasa con el gajo de un premio que se agotó:
       'marcar'     = el gajo se ve apagado con la leyenda AGOTADO y la ruleta nunca cae ahí.
       'reemplazar' = el gajo se convierte en "Sigue participando" (sin premio). */
    agotado: 'marcar',
    textoReemplazo: 'Sigue participando',
    unGiroPorCorreo: true,       // true = cada correo puede girar una sola vez por día
    girosExtraMaximos: 2,        // Cuántas veces seguidas puede salir "Gira otra vez" a la misma persona
    duracion: 8,                 // Segundos aproximados que tarda en detenerse (entre 5 y 12)
    lanzarConDedo: true          // true = también se puede girar arrastrándola con el dedo
  },

  /* Pregunta para ganarse el giro (opcional). Se elige una al azar.
     IMPORTANTE: la PRIMERA respuesta de cada lista es la correcta; el juego las revuelve. */
  pregunta: {
    activa: false,               // true = hay que responder bien una pregunta antes de girar
    intentos: 2,                 // Oportunidades (cada una con una pregunta distinta)
    titulo: 'Responde y gana tu giro',
    banco: [
      { pregunta: '¿Qué indica la clasificación IE3 en un motor eléctrico?', opciones: ['Eficiencia premium', 'Protección contra agua', 'Tercera generación'] },
      { pregunta: '¿Qué equipo se usa para impulsar líquidos?', opciones: ['La bomba centrífuga', 'El rodamiento', 'El tablero de control'] },
      { pregunta: '¿Qué produce un compresor?', opciones: ['Aire comprimido', 'Agua caliente', 'Corriente eléctrica'] },
      { pregunta: '¿Qué componente reduce la fricción entre piezas que giran?', opciones: ['El rodamiento', 'La válvula', 'El fusible'] },
      { pregunta: '¿Para qué sirve una válvula de compuerta?', opciones: ['Para abrir o cerrar el paso de un fluido', 'Para medir la temperatura', 'Para generar presión'] }
    ]
  },

  /* ---------- 5. PANTALLA DE PREMIO ---------- */
  canje: {
    prefijo: 'RP',               // Letras con las que empieza el folio (p. ej. RP-4K7Q9)
    /* Dirección que abre el código QR. Escribe {folio} donde deba ir el folio.
       Si lo dejas vacío, el QR contiene el folio y el premio como texto. */
    url: '',
    confirmar: 'mantener',       // Botón del personal "Premio entregado": 'mantener' (presionar 1.5 s) o 'toque'
    segundosPantalla: 180        // Tiempo que la pantalla de premio espera al personal antes de reiniciar sola
  },

  /* ---------- 6. REGISTRO DE VISITANTES ---------- */
  registro: {
    momento: 'antes',            // 'antes' de girar (recomendado), 'despues' (para reclamar el premio) o 'nunca'
    titulo: 'Regístrate para girar',
    subtitulo: 'Déjanos tus datos y la ruleta es tuya. Un giro por persona al día.',
    boton: 'Quiero girar',
    omitir: 'Ahora no',
    permitirOmitir: false,       // false = el registro es obligatorio para girar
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

  /* ---------- 7. OPCIONES DEL EQUIPO ---------- */
  inactividad: 45,               // Segundos sin tocar antes de preguntar "¿Sigues ahí?"
  avisoInactividad: 10,          // Segundos que dura ese aviso antes de reiniciar
  pin: '3600',                   // PIN del panel de administración (mantén presionada 3 s la esquina superior derecha)
  teclado: 'auto',               // 'auto' = teclado en pantalla solo en pantallas touch grandes; true = siempre; false = nunca
  sonido: { efectos: true, musica: true, volumen: 0.7 },
  offline: true,                 // true = guarda la experiencia para funcionar sin internet (para hacer cambios, abre la página con ?sw=off)
  pie: 'Experiencia desarrollada por STANDS 360'   // false para ocultarlo
};
