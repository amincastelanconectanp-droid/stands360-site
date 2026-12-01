/* ==========================================================================
   TRIVIA DE MARCA · CONFIGURACIÓN
   Este es el ÚNICO archivo que se edita para cada cliente.

   Cómo editarlo sin romper nada:
   - Cambia solo lo que está entre comillas '...' o los números.
   - No borres comas, llaves { } ni corchetes [ ].
   - Si un texto lleva apóstrofo, escríbelo así:  \'
   - Guarda el archivo y recarga la pantalla.
   ========================================================================== */
window.S360_CONFIG = {

  /* Nombre interno, sin espacios. Usa uno distinto por cliente o por evento:
     los registros de cada nombre se guardan por separado en el equipo. */
  id: 'trivia-demo',

  /* Súbele el número cada vez que cambies algo cuando la experiencia ya está
     instalada con "offline: true"; así el equipo toma la versión nueva. */
  version: '1',

  /* ---------- 1. MARCA ---------- */
  marca: {
    nombre: 'TU MARCA',          // Se usa como logotipo de texto si no hay imagen
    logo: '',                    // Archivo del logo, p. ej. 'logo.svg' (fondo transparente). Vacío = usa el nombre
    simbolo: true,               // Rombo decorativo junto al nombre (false para quitarlo)
    colores: {
      primario: '#4f7dff',       // Botones y detalles principales
      acento: '#c9a45a',         // Detalles finos (líneas, primer lugar, premios)
      fondo: '#060b18'           // Fondo general; el resto de tonos se calcula solo
    }
  },

  /* ---------- 2. TEXTOS DE LAS PANTALLAS ---------- */
  textos: {
    etiqueta: 'Trivia de marca',
    titulo: '¿Cuánto sabes de TU MARCA?',
    subtitulo: 'Responde, suma puntos y llévate un premio.',
    comenzar: 'Toca para jugar',
    productosTitulo: 'Conoce nuestra línea',
    mejoresTitulo: 'Mejores de hoy',
    mejoresVacio: 'Todavía no hay puntajes hoy. Sé la primera persona en aparecer aquí.',
    premiosTitulo: 'Premios de hoy',
    reglasTitulo: 'Así se juega',
    reglasBoton: 'Empezar',
    resultadoEtiqueta: 'Tu resultado',
    canjeTitulo: 'Tu premio te espera',
    canjeTexto: 'Muestra este folio en el mostrador para recoger tu premio.',
    sinPremioTitulo: 'Gracias por participar',
    sinPremioTexto: 'Acércate con nuestro equipo y conoce todo lo que podemos hacer por tu operación.',
    premioSinRegistro: 'Regístrate para recibir tu folio de canje.'
  },

  /* ---------- 3. REGLAS DEL JUEGO ---------- */
  juego: {
    preguntas: 5,                // Cuántas preguntas tiene cada partida (se toman al azar del banco, sin repetir)
    tiempo: 20,                  // Segundos para responder cada pregunta
    puntosAcierto: 100,          // Puntos por respuesta correcta
    bonoVelocidad: 50,           // Puntos extra máximos por responder rápido (se reducen conforme pasa el tiempo)
    bonoRacha: 10,               // Puntos extra por cada acierto seguido (2 seguidos = 10, 3 seguidos = 20…)
    comodin: true,               // true = cada jugador puede usar una vez el comodín 50/50 (quita dos respuestas incorrectas)
    segundosDato: 8,             // Segundos que se muestra la respuesta y el dato antes de avanzar sola
    mostrarReglas: true,         // true = muestra la pantalla "Así se juega" antes de la primera pregunta
    jugarDeNuevo: true           // true = muestra el botón "Jugar de nuevo" al final
  },

  /* ---------- 4. PRODUCTOS ----------
     Aparecen en la pantalla de atracción y se usan en las preguntas de tipo
     "fotos". "imagen" es la foto con fondo transparente; "foto" es la versión
     con fondo, que se usa como opción de respuesta. */
  productos: [
    { id: 'motor',      nombre: 'Motor eléctrico',     descripcion: 'Eficiencia premium para operación continua.',      imagen: '../kit/img/prod-motor.webp',      foto: '../kit/img/prod-motor-bg.webp' },
    { id: 'bomba',      nombre: 'Bomba centrífuga',    descripcion: 'Caudal estable para agua y fluidos de proceso.',   imagen: '../kit/img/prod-bomba.webp',      foto: '../kit/img/prod-bomba-bg.webp' },
    { id: 'valvula',    nombre: 'Válvula de compuerta', descripcion: 'Cierre hermético en líneas de alta presión.',     imagen: '../kit/img/prod-valvula.webp',    foto: '../kit/img/prod-valvula-bg.webp' },
    { id: 'rodamiento', nombre: 'Rodamiento de bolas', descripcion: 'Precisión y larga vida útil en cada giro.',        imagen: '../kit/img/prod-rodamiento.webp', foto: '../kit/img/prod-rodamiento-bg.webp' },
    { id: 'compresor',  nombre: 'Compresor de aire',   descripcion: 'Aire comprimido confiable para toda la planta.',   imagen: '../kit/img/prod-compresor.webp',  foto: '../kit/img/prod-compresor-bg.webp' },
    { id: 'tablero',    nombre: 'Tablero de control',  descripcion: 'Automatización y protección en un solo gabinete.', imagen: '../kit/img/prod-tablero.webp',    foto: '../kit/img/prod-tablero-bg.webp' }
  ],

  /* ---------- 5. BANCO DE PREGUNTAS ----------
     Hay tres tipos. En todos, "dato" es opcional: es la frase que se muestra
     después de responder y que le enseña algo de la marca al visitante.

     tipo: 'opciones'  → Pregunta con cuatro respuestas de texto.
                         IMPORTANTE: la PRIMERA respuesta de la lista es la correcta;
                         el juego las revuelve solo en cada partida.
                         "imagen" es opcional (foto que acompaña a la pregunta).

     tipo: 'vf'        → Verdadero o falso. respuesta: true (verdadero) o false (falso).

     tipo: 'fotos'     → "¿Cuál producto es?": las respuestas son cuatro fotos.
                         En "opciones" van los id de la lista de productos de arriba;
                         el PRIMERO es el correcto.

     Recomendación: de 15 a 30 preguntas para que casi nunca se repitan. */
  preguntas: [
    {
      tipo: 'opciones',
      pregunta: '¿Qué indica la clasificación IE3 en la placa de un motor eléctrico?',
      opciones: ['Eficiencia premium', 'Protección contra agua', 'Alimentación en tres fases', 'Tercera generación del modelo'],
      imagen: '../kit/img/prod-motor-bg.webp',
      dato: 'Los motores IE3 de TU MARCA convierten más energía en movimiento y menos en calor: gastan menos durante toda su vida útil.'
    },
    {
      tipo: 'vf',
      pregunta: 'Una bomba centrífuga debe arrancar con la carcasa llena de líquido.',
      respuesta: true,
      dato: 'A eso se le llama cebar la bomba. Trabajar en seco daña el sello mecánico en muy poco tiempo.'
    },
    {
      tipo: 'fotos',
      pregunta: '¿Cuál de estos equipos es una válvula de compuerta?',
      opciones: ['valvula', 'bomba', 'motor', 'compresor'],
      dato: 'El volante sube o baja una compuerta que abre o cierra por completo el paso del fluido.'
    },
    {
      tipo: 'opciones',
      pregunta: '¿Qué significa que un tablero de control tenga protección IP65?',
      opciones: ['Es hermético al polvo y resiste chorros de agua', 'Soporta 65 amperes de corriente', 'Trabaja hasta a 65 °C', 'Tiene 65 puntos de conexión'],
      imagen: '../kit/img/prod-tablero-bg.webp',
      dato: 'El primer dígito habla del polvo y el segundo del agua. Los tableros de TU MARCA se fabrican para ambientes industriales exigentes.'
    },
    {
      tipo: 'opciones',
      pregunta: '¿Cuál es la causa más frecuente de falla prematura en un rodamiento?',
      opciones: ['Lubricación inadecuada', 'Exceso de velocidad', 'Pintura deteriorada', 'Vibración del piso'],
      imagen: '../kit/img/prod-rodamiento-bg.webp',
      dato: 'Con la grasa correcta y en la cantidad correcta, un rodamiento puede durar varias veces más.'
    },
    {
      tipo: 'vf',
      pregunta: 'Un variador de frecuencia permite ajustar la velocidad de un motor y reducir su consumo de energía.',
      respuesta: true,
      dato: 'En bombas y ventiladores, bajar un poco la velocidad reduce mucho la energía que se consume.'
    },
    {
      tipo: 'fotos',
      pregunta: '¿Cuál de estos equipos produce aire comprimido?',
      opciones: ['compresor', 'tablero', 'valvula', 'rodamiento'],
      dato: 'El aire comprimido mueve herramientas, actuadores y líneas de empaque en casi cualquier planta.'
    },
    {
      tipo: 'opciones',
      pregunta: 'En un compresor de aire, ¿para qué sirve el tanque?',
      opciones: ['Almacena aire y estabiliza la presión', 'Enfría el motor eléctrico', 'Filtra el aceite usado', 'Reduce el ruido del equipo'],
      imagen: '../kit/img/prod-compresor-bg.webp',
      dato: 'Gracias al tanque, el compresor no tiene que arrancar cada vez que alguien usa una herramienta.'
    },
    {
      tipo: 'opciones',
      pregunta: '¿Qué fenómeno daña el impulsor de una bomba cuando la presión de succión es muy baja?',
      opciones: ['Cavitación', 'Resonancia', 'Condensación', 'Sobretensión'],
      imagen: '../kit/img/prod-bomba-bg.webp',
      dato: 'Se forman burbujas de vapor que colapsan contra el metal. Suena como si la bomba moviera grava.'
    },
    {
      tipo: 'vf',
      pregunta: 'Una válvula de compuerta es la mejor opción para regular el caudal a media apertura.',
      respuesta: false,
      dato: 'Está hecha para trabajar totalmente abierta o totalmente cerrada. Para regular se usa una válvula de globo.'
    },
    {
      tipo: 'opciones',
      pregunta: '¿En qué unidad se expresa normalmente el caudal de una bomba?',
      opciones: ['Litros por minuto', 'Newton metro', 'Kilowatts hora', 'Revoluciones por minuto'],
      dato: 'El caudal dice cuánto líquido mueve la bomba; la carga, hasta qué altura puede llevarlo.'
    },
    {
      tipo: 'fotos',
      pregunta: '¿Cuál de estos componentes reduce la fricción entre piezas que giran?',
      opciones: ['rodamiento', 'valvula', 'tablero', 'compresor'],
      dato: 'Sus bolas de acero ruedan entre dos pistas: por eso un eje puede girar miles de horas casi sin desgaste.'
    },
    {
      tipo: 'opciones',
      pregunta: '¿Cuántas familias de producto forman la línea industrial de TU MARCA?',
      opciones: ['Seis', 'Dos', 'Cuatro', 'Diez'],
      dato: 'Motores, bombas, válvulas, rodamientos, compresores y tableros de control: todo con un solo proveedor.'
    },
    {
      tipo: 'opciones',
      pregunta: '¿Cuál es la principal ventaja del mantenimiento predictivo?',
      opciones: ['Detectar fallas antes de que detengan la producción', 'Eliminar por completo el mantenimiento', 'Usar refacciones más económicas', 'Trabajar sin personal técnico'],
      dato: 'Medir vibración y temperatura permite programar el paro cuando conviene, no cuando el equipo falla.'
    },
    {
      tipo: 'vf',
      pregunta: 'En un motor trifásico, intercambiar dos de sus tres fases invierte el sentido de giro.',
      respuesta: true,
      dato: 'Por eso siempre se verifica el giro antes de acoplar el motor a una bomba o a un compresor.'
    },
    {
      tipo: 'opciones',
      pregunta: '¿Qué función tiene el botón rojo tipo hongo en un tablero de control?',
      opciones: ['Detener el equipo de inmediato ante un riesgo', 'Encender la iluminación del gabinete', 'Reiniciar la pantalla', 'Cambiar de modo manual a automático'],
      imagen: '../kit/img/prod-tablero-bg.webp',
      dato: 'Es el paro de emergencia: debe estar siempre visible y al alcance del operador.'
    },
    {
      tipo: 'fotos',
      pregunta: '¿Cuál de estos equipos se usa para impulsar líquidos?',
      opciones: ['bomba', 'motor', 'rodamiento', 'tablero'],
      dato: 'La bomba centrífuga usa un impulsor que gira para dar velocidad y presión al líquido.'
    },
    {
      tipo: 'opciones',
      pregunta: '¿Qué respalda a cada equipo de TU MARCA después de la compra?',
      opciones: ['Garantía y soporte técnico especializado', 'Solo el manual impreso', 'Un curso en línea opcional', 'Nada: la venta es final'],
      dato: 'Nuestro equipo de servicio te acompaña desde la puesta en marcha y durante toda la vida del equipo.'
    }
  ],

  /* ---------- 6. NIVELES Y PREMIOS ----------
     Niveles: de mayor a menor. "desde" es el porcentaje del puntaje máximo
     posible que se necesita para alcanzar el nivel (70 = 70 %). Así no hay que
     recalcular nada si cambias el número de preguntas.
     "premio" es el id de un premio de la lista de abajo ('' = nivel sin premio). */
  niveles: [
    { id: 'experto',      nombre: 'Experto',      desde: 70, premio: 'termo',   mensaje: 'Conoces la marca como pocos.' },
    { id: 'conocedor',    nombre: 'Conocedor',    desde: 40, premio: 'libreta', mensaje: 'Sabes de lo que hablamos.' },
    { id: 'participante', nombre: 'Participante', desde: 0,  premio: 'pluma',   mensaje: 'Buen intento. Vuelve a jugar y sube de nivel.' }
  ],

  /* existencias: piezas disponibles en el stand (null = sin límite).
     Cuando un premio se agota, el juego entrega el del nivel siguiente. */
  premios: [
    { id: 'termo',   nombre: 'Termo de acero',    existencias: 20 },
    { id: 'libreta', nombre: 'Libreta ejecutiva', existencias: 60 },
    { id: 'pluma',   nombre: 'Pluma metálica',    existencias: 150 }
  ],

  /* ---------- 7. CANJE DEL PREMIO ---------- */
  canje: {
    prefijo: 'TM',               // Letras con las que empieza el folio (p. ej. TM-4K7Q9)
    requiereRegistro: true,      // true = solo recibe premio quien deja sus datos
    /* Dirección que abre el código QR. Escribe {folio} donde deba ir el folio,
       p. ej. 'https://www.tumarca.com/canje?folio={folio}'.
       Si lo dejas vacío, el QR contiene el folio, el premio y el nivel como texto. */
    url: ''
  },

  /* ---------- 8. REGISTRO DE VISITANTES ---------- */
  registro: {
    momento: 'despues',          // 'antes' de jugar, 'despues' de jugar o 'nunca'
    titulo: 'Guarda tu puntaje',
    subtitulo: 'Déjanos tus datos para aparecer en la tabla y recibir tu premio.',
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

  /* ---------- 9. OPCIONES DEL EQUIPO ---------- */
  inactividad: 45,               // Segundos sin tocar antes de preguntar "¿Sigues ahí?"
  avisoInactividad: 10,          // Segundos que dura ese aviso antes de reiniciar
  pin: '3600',                   // PIN del panel de administración (mantén presionada 3 s la esquina superior derecha)
  teclado: 'auto',               // 'auto' = teclado en pantalla solo en pantallas touch grandes; true = siempre; false = nunca
  sonido: { efectos: true, musica: true, volumen: 0.7 },
  mejores: { sufijo: 'pts' },
  offline: true,                 // true = guarda la experiencia para funcionar sin internet (para hacer cambios, abre la página con ?sw=off)
  pie: 'Experiencia desarrollada por STANDS 360'   // false para ocultarlo
};
