/* ==========================================================================
   RECORRIDO DE SEGURIDAD · ENCUENTRA LOS RIESGOS
   Este es el ÚNICO archivo que se edita para cada cliente.
   Cambia los textos entre comillas y guarda. No borres comas ni llaves.

   Cómo funciona el juego:
   - El visitante recorre un área de trabajo (almacén, producción y pasillo).
   - En cada partida se "activan" al azar algunos riesgos del banco de abajo.
     Los demás se muestran en su estado correcto, para que nadie los memorice.
   - El visitante señala lo que ve mal. Cada acierto abre una ficha con
     qué es, qué puede pasar, cómo se corrige y qué producto lo resuelve.
   ========================================================================== */
window.S360_CONFIG = {

  /* Identificador interno (sin espacios). Úsalo distinto por cliente o evento:
     los registros y la tabla de cada id se guardan por separado en el equipo. */
  id: 'vr-seguridad',

  /* ---------- MARCA ---------- */
  marca: {
    nombre: 'TU MARCA',          // Se usa como logotipo de texto si no hay imagen
    logo: '',                    // Ruta del logo, p. ej. 'logo.svg' (fondo transparente). Vacío = usa el nombre
    colores: {
      primario: '#4f7dff',       // Botones, anillos de movimiento y detalles de la interfaz
      acento: '#c9a45a',         // Detalles
      fondo: '#060b18'           // Fondo de las pantallas de entrada y resultado
    },
    colorEquipos: '#2563d8',     // Color de la pintura de las máquinas dentro del área
    lema: 'Seguridad primero'    // Texto del tablero de seguridad y del letrero de la nave
  },

  /* ---------- REGLAS DEL JUEGO ---------- */
  juego: {
    tiempo: 120,                 // Segundos para encontrar los riesgos
    riesgosPorPartida: 8,        // Cuántos riesgos del banco se activan en cada partida (máximo: los que haya en el banco)
    avisoTiempo: 20,             // Avisa cuando faltan estos segundos
    pausarEnFicha: true,         // true = el reloj se detiene mientras se lee la ficha de un riesgo
    segundosFicha: 9,            // La ficha se cierra sola después de estos segundos (0 = solo al tocar "Continuar")

    /* Puntaje */
    puntosAcierto: 100,          // Por cada riesgo encontrado
    penalizacion: 25,            // Se resta al señalar algo que no es un riesgo
    puntosPorSegundo: 5,         // Bono por cada segundo sobrante, solo si se encuentran todos
    costoPista: 20,              // Se resta al pedir una pista (0 = pista sin costo)

    /* Pista: aparece si pasa este tiempo sin encontrar nada */
    pistaSegundos: 22,           // Segundos sin aciertos para ofrecer la pista (0 = sin pistas)
    pistaDuracion: 9,            // Segundos que se queda encendida la zona marcada

    /* Repaso al terminar: la cámara muestra uno por uno los riesgos que faltaron */
    repaso: true,
    segundosRepaso: 7,           // Segundos por cada riesgo del repaso
    segundosResultado: 40        // Si nadie toca nada en la pantalla de resultado, continúa sola
  },

  /* ---------- NIVELES DEL RESULTADO ----------
     "minimo" = aciertos necesarios. Se usa el primero que se cumpla, de arriba hacia abajo. */
  niveles: [
    { minimo: 8, nombre: 'Inspector experto', texto: 'No se te escapó nada. Así se ve un recorrido de seguridad bien hecho.' },
    { minimo: 5, nombre: 'Buen ojo',          texto: 'Detectas la mayoría de los riesgos. Con práctica no se te va uno.' },
    { minimo: 0, nombre: 'A repasar',         texto: 'Los riesgos se esconden a simple vista. Repasa los que faltaron y vuelve a intentarlo.' }
  ],

  /* ---------- BANCO DE RIESGOS ----------
     Cada riesgo ya está modelado dentro del área; aquí se editan sus textos.
     - activo:   false lo saca del juego (se mostrará siempre en su estado correcto).
     - titulo:   nombre corto del riesgo.
     - riesgo:   qué puede pasar.
     - correccion: cómo se corrige.
     - producto: (opcional) la solución de la marca. Borra el bloque o deja nombre: '' para no mostrarlo.
     - zona:     texto que se usa en la pista ("Revisa…").
     Claves disponibles (no las cambies): derrame, extintor, estiba, cable, guarda, salida,
     tambo, barandal, montacargas, senal, tablero, pasillo. */
  riesgos: [
    {
      clave: 'derrame', activo: true,
      titulo: 'Derrame de aceite en el pasillo',
      riesgo: 'Un piso con aceite provoca resbalones y caídas, y puede hacer que un montacargas pierda el control.',
      correccion: 'Delimita la zona, contén y limpia el derrame con material absorbente y repara la fuga de origen.',
      producto: { nombre: 'Kit antiderrames', texto: 'Absorbentes, barreras y bolsas de desecho listos junto al área de riesgo.' },
      zona: 'el pasillo peatonal, cerca de la máquina'
    },
    {
      clave: 'extintor', activo: true,
      titulo: 'Extintor obstruido',
      riesgo: 'En un conato de incendio cada segundo cuenta. Si hay que mover cajas para alcanzar el extintor, se pierde tiempo valioso.',
      correccion: 'Mantén libre el acceso al extintor, respeta la zona marcada en el piso y revísalo cada mes.',
      producto: { nombre: 'Estación para extintor con señal', texto: 'Soporte, señal visible a distancia y delimitación de piso.' },
      zona: 'el muro del almacén'
    },
    {
      clave: 'estiba', activo: true,
      titulo: 'Tarima mal estibada en altura',
      riesgo: 'Una carga inclinada o que sobresale del rack puede caer sobre quien pasa o trabaja abajo.',
      correccion: 'Baja la tarima, reacomoda la carga dentro de sus límites, asegúrala con película o fleje y respeta la capacidad del rack.',
      producto: { nombre: 'Película estirable y fleje', texto: 'Carga unificada y estable en cada tarima.' },
      zona: 'las estanterías del almacén'
    },
    {
      clave: 'cable', activo: true,
      titulo: 'Cable eléctrico cruzando el paso',
      riesgo: 'Una extensión tendida en el piso causa tropiezos y, si se daña el aislante, un choque eléctrico.',
      correccion: 'Retira la extensión del paso. Si es indispensable cruzar, usa una canaleta pasacables o lleva el cable por arriba.',
      producto: { nombre: 'Canaleta pasacables', texto: 'Protege el cable y elimina el riesgo de tropiezo.' },
      zona: 'el pasillo peatonal, cerca de la entrada'
    },
    {
      clave: 'guarda', activo: true,
      titulo: 'Guarda abierta con la máquina en movimiento',
      riesgo: 'Las poleas y bandas en movimiento pueden atrapar manos, guantes o ropa suelta.',
      correccion: 'Detén la máquina, coloca la guarda y verifica que el equipo no pueda arrancar si la guarda está abierta.',
      producto: { nombre: 'Guardas con interruptor de seguridad', texto: 'La máquina se detiene al abrir la protección.' },
      zona: 'la máquina junto al pasillo'
    },
    {
      clave: 'salida', activo: true,
      titulo: 'Salida de emergencia bloqueada',
      riesgo: 'En una evacuación, una salida obstruida retrasa a todos y puede dejar personas atrapadas.',
      correccion: 'Despeja la salida de inmediato y marca en el piso la zona que debe permanecer libre.',
      producto: { nombre: 'Señalización de evacuación', texto: 'Señales fotoluminiscentes y cinta para delimitar piso.' },
      zona: 'el fondo del pasillo'
    },
    {
      clave: 'tambo', activo: true,
      titulo: 'Tambo de químico abierto y sin etiqueta',
      riesgo: 'Sin etiqueta nadie sabe qué contiene ni cómo protegerse; abierto, libera vapores y puede derramarse.',
      correccion: 'Cierra el envase, identifícalo con su etiqueta de peligros y guárdalo sobre una tarima de contención.',
      producto: { nombre: 'Etiquetas de identificación de químicos', texto: 'Rótulos resistentes para comunicar los peligros de cada sustancia.' },
      zona: 'el área de químicos'
    },
    {
      clave: 'barandal', activo: true,
      titulo: 'Barandal faltante en un desnivel',
      riesgo: 'Un borde sin protección expone a una caída a distinto nivel.',
      correccion: 'Restringe el acceso y reinstala el barandal antes de volver a usar la plataforma.',
      producto: { nombre: 'Barandal modular', texto: 'Protección perimetral que se instala y se repone por tramos.' },
      zona: 'la plataforma del fondo'
    },
    {
      clave: 'montacargas', activo: true,
      titulo: 'Montacargas estacionado con las horquillas elevadas',
      riesgo: 'Las horquillas en alto pueden golpear a quien pasa, y una carga suspendida puede caer.',
      correccion: 'Al estacionar: horquillas hasta el piso, freno puesto, equipo apagado y sin llave.',
      producto: { nombre: 'Capacitación para operadores de montacargas', texto: 'Rutina de estacionamiento seguro y revisión diaria.' },
      zona: 'el estacionamiento del montacargas'
    },
    {
      clave: 'senal', activo: true,
      titulo: 'Señal de seguridad caída',
      riesgo: 'Sin la señal, quien entra al área no sabe qué equipo de protección debe usar.',
      correccion: 'Vuelve a fijar la señal en su lugar y revisa la señalización en cada recorrido.',
      producto: { nombre: 'Señales de seguridad', texto: 'Señales de uso obligatorio, precaución y evacuación con fijación firme.' },
      zona: 'el tablero de seguridad de la entrada'
    },
    {
      clave: 'tablero', activo: true,
      titulo: 'Tablero eléctrico abierto',
      riesgo: 'Con la puerta abierta quedan expuestas partes con energía: riesgo de choque eléctrico y arco.',
      correccion: 'Cierra y asegura el tablero. Solo personal autorizado lo abre, con el equipo desenergizado y bloqueado.',
      producto: { nombre: 'Candados y tarjetas de bloqueo', texto: 'Para que nadie energice el equipo durante una intervención.' },
      zona: 'el muro de producción'
    },
    {
      clave: 'pasillo', activo: true,
      titulo: 'Pasillo peatonal obstruido',
      riesgo: 'Una tarima en el paso obliga a caminar por la zona de montacargas y estorba una evacuación.',
      correccion: 'Lleva la tarima a su lugar de almacenamiento y mantén el pasillo libre en todo momento.',
      producto: { nombre: 'Cinta para delimitar pisos', texto: 'Pasillos y zonas de almacenamiento claramente marcados.' },
      zona: 'el pasillo peatonal, a la altura del almacén'
    }
  ],

  /* ---------- TEXTOS DE LA PANTALLA DE ENTRADA ---------- */
  textos: {
    etiqueta: 'Recorrido de seguridad',
    titulo: 'Encuentra los riesgos antes de que causen un accidente',
    subtitulo: 'Tienes dos minutos para recorrer el área y señalar todo lo que veas mal.',
    entrarVR: 'Jugar con lentes',
    verPantalla: 'Jugar en esta pantalla',
    comenzar: 'Toca para comenzar',
    sinVR: 'Para jugar con lentes, abre esta página en el navegador de tus Meta Quest.',
    higiene: 'Es una capacitación: aquí no hay accidentes, solo condiciones que se pueden corregir a tiempo.',
    pasos: [
      { icono: 'area',    titulo: 'Recorre el área',        texto: 'Arrastra para mirar y toca el piso para caminar.' },
      { icono: 'control', titulo: 'Señala lo que esté mal', texto: 'Toca el objeto que representa un riesgo.' },
      { icono: 'lentes',  titulo: 'Aprende cómo se corrige', texto: 'Cada acierto te explica el riesgo y su solución.' }
    ],
    pasosPantalla: 'Arrastra para mirar · Toca el piso para moverte · Toca lo que veas mal',
    finTitulo: '¡Gracias por participar!',
    finSubtitulo: 'Pregunta al personal del stand cómo llevar este recorrido a tu planta.',
    puntaje: 'Tu puntaje',
    mejores: 'Mejores de hoy',
    volver: 'Volver al inicio',

    /* Mensajes durante el juego */
    contador: 'Riesgos {n} de {total}',
    bienvenida: 'Encuentra {total} riesgos. Toca lo que veas mal.',
    acierto: '¡Riesgo encontrado!',
    yaEncontrado: 'Este riesgo ya lo encontraste.',
    error: 'Aquí todo está en orden.',
    pistaBoton: 'Pista',
    pista: 'Revisa {zona}.',
    etiquetaRiesgo: 'Qué puede pasar',
    etiquetaCorreccion: 'Cómo se corrige',
    etiquetaProducto: 'La solución de {marca}',
    continuar: 'Continuar',
    terminar: 'Terminar',
    todos: '¡Encontraste todos los riesgos!',
    resultadoEtiqueta: 'Resultado',
    aciertos: 'Riesgos encontrados',
    tiempoUsado: 'Tiempo',
    errores: 'Señalamientos equivocados',
    verFaltantes: 'Ver los que faltaron',
    verTabla: 'Ver mi puntaje',
    repasoEtiqueta: 'Te faltó',
    siguiente: 'Siguiente',
    atraccion: 'Ejemplo de riesgo'
  },

  /* ---------- REGISTRO DE VISITANTES ----------
     Se pide en la pantalla normal, ANTES de jugar. */
  registro: {
    momento: 'antes',            // 'antes' de jugar, 'despues' de terminar o 'nunca'
    teclado: 'auto',             // Teclado en pantalla para kioscos sin teclado físico: 'auto' (solo pantallas táctiles grandes), true o false
    titulo: 'Regístrate para jugar',
    subtitulo: 'Tu nombre aparecerá en la tabla de mejores del día.',
    boton: 'Continuar',
    omitir: 'Ahora no',
    permitirOmitir: true,        // false = el registro es obligatorio
    aviso: {
      titulo: 'Aviso de privacidad',
      contacto: 'privacidad@tumarca.com'
      /* texto: 'Pega aquí el aviso de privacidad del cliente.' */
    }
  },

  /* ---------- PANTALLA FINAL ---------- */
  sesion: {
    mostrarFinal: true,          // Pantalla final con puntaje y mejores del día
    segundosFinal: 20            // Tiempo que dura la pantalla final antes de volver al inicio
  },

  /* ---------- OPCIONES DEL EQUIPO ---------- */
  inactividad: 45,               // En pantalla: segundos sin tocar antes de preguntar "¿Sigues ahí?"
  avisoInactividad: 10,
  pin: '3600',                   // PIN del menú del personal (mantén presionada 3 s la esquina superior derecha)
  vr: {
    altura: 1.62,                // Altura de los ojos en modo pantalla (con lentes se usa la real)
    giro: 30                     // Grados que gira cada empujón de la palanca
  },
  pantalla: {
    atraccion: 25                // Segundos sin tocar la entrada para pasar al recorrido de atracción (0 = nunca)
  },
  sonido: { efectos: true, ambiente: true, volumen: 0.7 },
  mejores: { sufijo: 'pts' },
  pie: 'Experiencia desarrollada por STANDS 360'   // false para ocultarlo
};
