/* ==========================================================================
   RECORRIDO VIRTUAL DE PLANTA · CONFIGURACIÓN
   --------------------------------------------------------------------------
   Este es el ÚNICO archivo que se edita para cada cliente o evento.

   Cómo editarlo sin romper nada:
   · Cambia solo lo que está entre comillas '…' o los números.
   · No borres comas, llaves { } ni corchetes [ ].
   · Si un texto lleva apóstrofo, escríbelo así:  \'
   · Guarda el archivo y recarga la página para ver el cambio.
   ========================================================================== */
window.S360_CONFIG = {

  /* Nombre interno de este evento (sin espacios ni acentos).
     Los registros y visitas se guardan por separado para cada nombre.
     Ejemplo: 'planta-acme-expo-2027' */
  id: 'vr-planta',

  /* ======================= 1. MARCA ======================= */
  marca: {
    nombre: 'TU MARCA',            // Aparece en letreros de la nave, cajas, pantallas y en la pantalla de entrada
    logo: '',                      // Ruta de la imagen del logo para la pantalla de entrada, p. ej. 'logo.svg'. Vacío = usa el nombre
    colores: {
      primario: '#4f7dff',         // Botones, puntos de información y ruta luminosa
      acento: '#c9a45a',           // Detalles
      fondo: '#060b18'             // Fondo de la pantalla de entrada
    },
    colorProducto: '#2563d8',      // Pintura de los equipos y productos que se ven en la planta
    colorPlanta: '#27406b'         // Color institucional de la nave: letreros, franjas de muros y estructura
  },

  /* ======================= 2. PANTALLA DE ENTRADA ======================= */
  textos: {
    etiqueta: 'Recorrido virtual',
    titulo: 'Conoce nuestra planta sin salir del stand',
    subtitulo: 'Recorre seis áreas de producción, de la materia prima al embarque, y descubre cómo fabricamos cada equipo.',
    entrarVR: 'Entrar con lentes',
    verPantalla: 'Ver en esta pantalla',
    comenzar: 'Toca para comenzar el recorrido',
    /* Los tres pasos de la pantalla de entrada. icono: 'area', 'control' o 'lentes' */
    pasos: [
      { icono: 'area', titulo: 'Recorre la planta', texto: 'Sigue la ruta luminosa o toca un punto numerado para llegar a cada estación.' },
      { icono: 'control', titulo: 'Descubre cada área', texto: 'Abre el punto de información: con un toque en pantalla o con el gatillo si usas lentes.' },
      { icono: 'lentes', titulo: 'Si usas lentes', texto: 'Ajusta la correa hasta ver nítido y quédate dentro del área marcada.' }
    ],
    higiene: 'Limpiamos los lentes después de cada visitante. Usa la correa de los controles y quédate dentro del área marcada.',
    pasosPantalla: 'Arrastra para mirar · Toca el piso o un punto numerado para moverte · Toca el punto de información de cada estación',
    finTitulo: '¡Gracias por tu visita!',
    finSubtitulo: 'Acércate a un asesor del stand: con gusto resolvemos tus dudas.',   // Se sustituye sola por el resumen de la visita
    volver: 'Volver al inicio'
  },

  /* ======================= 3. ESTACIONES DEL RECORRIDO =======================
     Cada bloque { … } es una estación. El orden de esta lista es el orden sugerido de la visita.
     · escena:    área de la nave que corresponde (NO lo cambies): 'recepcion', 'maquinado', 'linea',
                  'pruebas', 'calidad' o 'embarque'. Si no quieres mostrar un área, borra su bloque completo.
     · nombre:    título de la estación.
     · corto:     nombre breve para el letrero colgante y la barra superior (máx. ~22 letras).
     · lineas:    2 o 3 frases cortas que explican qué pasa ahí.
     · cifra:     el dato que quieres que el visitante recuerde, y debajo a qué se refiere.
     · narracion: lo que dice la voz y aparece como subtítulo (2 o 3 frases).
     IMPORTANTE: las cifras de ejemplo son de muestra; cámbialas por las reales del cliente. */
  estaciones: [
    {
      escena: 'recepcion',
      nombre: 'Recepción de materia prima',
      corto: 'Materia prima',
      lineas: [
        'Cada lote de acero, fundición y cobre llega con certificado de origen.',
        'Lo pesamos, lo inspeccionamos y lo etiquetamos antes de que entre al almacén.',
        'Así sabemos de qué lote salió cada pieza que fabricamos.'
      ],
      cifra: { valor: '100 %', nota: 'de los lotes con trazabilidad desde su llegada' },
      narracion: 'Aquí comienza todo. Cada lote de materia prima se pesa, se inspecciona y se etiqueta al llegar. Desde este momento sabemos el origen de cada pieza.'
    },
    {
      escena: 'maquinado',
      nombre: 'Maquinado y ensamble',
      corto: 'Maquinado y ensamble',
      lineas: [
        'Centros de maquinado de control numérico dan forma a carcasas, ejes y tapas.',
        'En las mesas de ensamble, cada equipo se arma pieza por pieza con torque controlado.',
        'Un mismo técnico responde por el equipo completo.'
      ],
      cifra: { valor: '± 0.01 mm', nota: 'de tolerancia en el maquinado de ejes' },
      narracion: 'En esta área las piezas toman forma. Los centros de maquinado trabajan con tolerancias de una centésima de milímetro, y cada equipo se arma a mano con torque controlado.'
    },
    {
      escena: 'linea',
      nombre: 'Línea de producción',
      corto: 'Línea de producción',
      lineas: [
        'La banda transportadora lleva cada equipo por las etapas finales de armado.',
        'Un brazo robótico coloca y aprieta los componentes siempre con la misma fuerza.',
        'Un arco de lectura registra el número de serie de cada unidad.'
      ],
      cifra: { valor: '1,200', nota: 'equipos terminados por turno' },
      narracion: 'Esta es nuestra línea de producción. La banda lleva cada equipo de una etapa a la siguiente, mientras el robot repite cada operación con la misma precisión, turno tras turno.'
    },
    {
      escena: 'pruebas',
      nombre: 'Banco de pruebas',
      corto: 'Banco de pruebas',
      lineas: [
        'Ningún equipo sale sin haber trabajado aquí en condiciones reales.',
        'Medimos presión, caudal, temperatura, vibración y consumo eléctrico.',
        'El reporte de prueba viaja con el equipo hasta tu planta.'
      ],
      cifra: { valor: '100 %', nota: 'de los equipos probados antes de embarcarse' },
      narracion: 'Antes de salir, cada equipo trabaja en este banco de pruebas en condiciones reales. Medimos presión, caudal, temperatura y vibración, y guardamos el reporte con su número de serie.'
    },
    {
      escena: 'calidad',
      nombre: 'Control de calidad',
      corto: 'Control de calidad',
      lineas: [
        'El laboratorio verifica dimensiones con una máquina de medición por coordenadas.',
        'El tablero muestra en tiempo real el desempeño de toda la planta.',
        'Trabajamos con un sistema de gestión de calidad certificado.'
      ],
      cifra: { valor: '99.7 %', nota: 'de piezas aprobadas a la primera' },
      narracion: 'En el laboratorio de calidad medimos cada dimensión crítica y seguimos en pantalla el desempeño de la planta. Si algo se sale de rango, lo sabemos al momento.'
    },
    {
      escena: 'embarque',
      nombre: 'Producto terminado y embarque',
      corto: 'Embarque',
      lineas: [
        'Cada equipo se empaca, se identifica con su código y espera aquí su salida.',
        'Embarcamos todos los días a clientes en todo el país.',
        'Tú recibes el número de guía y el reporte de pruebas desde que sale el pedido.'
      ],
      cifra: { valor: '48 h', nota: 'del pedido al embarque en productos de línea' },
      narracion: 'Y así termina el recorrido. Cada equipo sale empacado, identificado y con su reporte de pruebas, listo para llegar a tu planta.'
    }
  ],

  /* ======================= 4. TEXTOS DEL RECORRIDO ======================= */
  recorrido: {
    bienvenida: 'Bienvenido a la planta. Sigue la ruta luminosa hasta la primera estación.',
    bienvenidaNombre: 'Bienvenido, {nombre}. Sigue la ruta luminosa hasta la primera estación.',
    etiquetaEstacion: 'Estación {n} de {total}',          // {n} y {total} se llenan solos
    alLlegar: 'Toca el punto de información para conocer esta área',
    siguiente: 'Siguiente estación',
    cerrar: 'Cerrar',
    verInfo: 'Ver información',
    abrirAlLlegar: false,        // true = el panel de información se abre solo al llegar a cada estación
    /* Panel de cierre, cuando el visitante ya vio todas las estaciones */
    finalEtiqueta: 'Recorrido completo',
    finalTitulo: 'Ya conoces nuestra planta',
    finalTexto: 'Visitaste las {total} estaciones en {tiempo}. Ahora platiquemos de tu proyecto: un asesor te espera en el stand.',
    finalBoton: 'Hablar con un asesor',
    finalSeguir: 'Seguir explorando',
    /* Texto de la pantalla final (después de terminar) */
    resumenCompleto: 'Recorriste las {total} estaciones de la planta en {tiempo}. Acércate a un asesor del stand para platicar de tu proyecto.',
    resumenParcial: 'Visitaste {n} de {total} estaciones. Acércate a un asesor del stand y con gusto te contamos el resto.'
  },

  /* ======================= 5. NARRACIÓN ======================= */
  narracion: {
    subtitulos: true,            // Muestra la narración escrita en el panel de cada estación
    voz: true,                   // true = además la lee en voz alta (usa la voz en español del equipo, si tiene una)
    idioma: 'es-MX',             // Idioma de la voz
    velocidad: 1.0,              // 0.8 = más lenta · 1.2 = más rápida
    volumen: 1.0                 // 0 a 1
  },

  /* ======================= 6. REGISTRO DE VISITANTES ======================= */
  registro: {
    momento: 'antes',            // 'antes' de entrar, 'despues' de terminar o 'nunca'
    teclado: 'auto',             // Teclado en pantalla para kioscos sin teclado físico: 'auto' (solo pantallas táctiles grandes), true o false
    titulo: 'Regístrate para comenzar',
    subtitulo: 'Tus datos nos ayudan a darte seguimiento después del evento.',
    boton: 'Continuar',
    omitir: 'Ahora no',
    permitirOmitir: true,        // false = el registro es obligatorio
    aviso: {
      titulo: 'Aviso de privacidad',
      contacto: 'privacidad@tumarca.com'
      /* texto: 'Pega aquí el aviso de privacidad completo del cliente.' */
    }
  },

  /* ======================= 7. TIEMPOS ======================= */
  sesion: {
    duracion: 300,               // Segundos que dura la visita de cada persona (0 = sin límite)
    aviso: 30,                   // Avisa cuando faltan estos segundos
    mostrarFinal: true,          // Muestra la pantalla de despedida al terminar
    segundosFinal: 20            // Segundos que dura la despedida antes de volver sola al inicio
  },
  inactividad: 60,               // Segundos sin tocar la pantalla antes de preguntar "¿Sigues ahí?"
  avisoInactividad: 10,          // Segundos de cuenta regresiva de ese aviso
  pin: '3600',                   // PIN del menú del personal (mantén presionada 3 segundos la esquina superior derecha)

  /* ======================= 8. OPCIONES TÉCNICAS (normalmente no se tocan) ======================= */
  vr: { altura: 1.62, giro: 30, alcanceTeleport: 9 },          // altura = ojos del visitante en modo pantalla (metros)
  pantalla: { fov: 64, velocidad: 2.6, alcanceTeleport: 16, atraccion: 25 },   // atraccion = segundos sin tocar la entrada para pasar al recorrido automático
  espectador: { segundosPorTramo: 6.5 },                       // Velocidad de la cámara que recorre sola la planta
  render: { exposicion: 1.0, entorno: 0.42, sombras: true, fondo: '#aeb7c2', niebla: [16, 85] },
  sonido: { efectos: true, ambiente: true, volumen: 0.7 },
  pie: 'Experiencia desarrollada por STANDS 360'               // false para ocultarlo
};
