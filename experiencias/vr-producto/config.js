/* ==========================================================================
   PRODUCTO POR DENTRO · Showroom virtual con vista explosionada
   --------------------------------------------------------------------------
   Este es el ÚNICO archivo que se edita para cada cliente.
   Cambia los textos entre comillas y guarda. No borres comas, llaves ni
   corchetes. Si algo deja de funcionar, casi siempre falta una coma o una
   comilla: compara con una copia de respaldo.
   ========================================================================== */
window.S360_CONFIG = {

  /* Identificador interno (sin espacios ni acentos). Usa uno distinto por
     cliente o evento: los registros de cada id se guardan por separado. */
  id: 'vr-producto',

  /* ---------- MARCA ---------- */
  marca: {
    nombre: 'TU MARCA',            // Se usa como logotipo de texto en el muro y en la pantalla de entrada
    logo: '',                      // Ruta del logo para las pantallas (p. ej. 'logo.svg', fondo transparente). Vacío = usa el nombre
    logoMuro: '',                  // Logo para el muro del showroom, en BLANCO sobre transparente (PNG o SVG). Vacío = nombre en letras
    lema: 'Ingeniería que se ve por dentro',   // Frase corta debajo del nombre en el muro. '' para quitarla
    colores: {
      primario: '#4f7dff',         // Botones, resaltado de componentes y luz de los pedestales
      acento: '#c9a45a',           // Detalles finos (aros de los pedestales, líneas)
      fondo: '#05070d'             // Fondo general (oscuro para que el producto luzca)
    },
    colorProducto: '#1f55cc'       // Color de la pintura de los equipos (se puede cambiar por producto más abajo)
  },

  /* ---------- PANTALLA DE ENTRADA ---------- */
  textos: {
    etiqueta: 'Showroom virtual',
    titulo: 'Conoce nuestros productos por dentro',
    subtitulo: 'Desarma cada equipo, míralo funcionar y descubre qué hace cada componente.',
    entrarVR: 'Entrar con lentes',
    verPantalla: 'Ver en esta pantalla',
    comenzar: 'Toca para comenzar',
    sinVR: 'Para usar los lentes, abre esta página en el navegador de tus Meta Quest.',
    higiene: 'Limpiamos los lentes después de cada visitante. Usa la correa de los controles y quédate dentro del área marcada.',
    pasos: [
      { icono: 'area',    titulo: 'Elige un producto',     texto: 'Pasa al pedestal central y lo puedes girar a tu gusto.' },
      { icono: 'control', titulo: 'Ábrelo y míralo funcionar', texto: 'Vista explosionada, rayos X y mecanismo en movimiento.' },
      { icono: 'lentes',  titulo: 'Descubre cada componente', texto: 'Tócalo para ver qué es, qué hace y qué beneficio te da.' }
    ],
    pasosPantalla: 'Arrastra para girar el producto · Pellizca o usa la rueda para acercar · Toca un componente',
    finTitulo: '¡Gracias por tu visita!',
    finSubtitulo: 'Si quieres más detalle de algún equipo, pregunta a nuestros asesores en el stand.',
    volver: 'Volver al inicio',
    avisoTiempo: 'Quedan {s} segundos',
    finTiempo: 'Se terminó el tiempo',
    sigues: '¿Sigues ahí?',
    siguesTexto: 'La experiencia se reiniciará en unos segundos.',
    continuar: 'Sí, continuar'
  },

  /* ---------- REGISTRO DE VISITANTES (opcional) ---------- */
  registro: {
    momento: 'antes',              // 'antes' de entrar, 'despues' de terminar o 'nunca'
    teclado: 'auto',             // Teclado en pantalla para kioscos sin teclado físico: 'auto' (solo pantallas táctiles grandes), true o false
    titulo: 'Regístrate para comenzar',
    subtitulo: 'Tus datos nos ayudan a darte seguimiento después del evento.',
    boton: 'Continuar',
    omitir: 'Ahora no',
    permitirOmitir: true,          // false = el registro es obligatorio
    aviso: {
      titulo: 'Aviso de privacidad',
      contacto: 'privacidad@tumarca.com'
      /* texto: 'Pega aquí el aviso de privacidad del cliente.' */
    }
  },

  /* ---------- SESIÓN ---------- */
  sesion: {
    duracion: 300,                 // Segundos por visitante (0 = sin límite)
    aviso: 30,                     // Avisa cuando faltan estos segundos
    mostrarFinal: true,            // Pantalla de agradecimiento al terminar
    segundosFinal: 15              // Cuánto dura esa pantalla antes de volver al inicio
  },
  inactividad: 45,                 // Segundos sin tocar antes de preguntar "¿Sigues ahí?"
  avisoInactividad: 10,
  pin: '3600',                     // PIN del menú del personal (mantén presionada 3 s la esquina superior derecha)

  /* ---------- SHOWROOM ---------- */
  showroom: {
    /* Qué productos se exhiben y en qué orden. El primero aparece en el pedestal central.
       Disponibles: 'motor', 'bomba', 'valvula', 'compresor', 'rodamiento', 'tablero'.
       Recomendado: de 3 a 5. */
    productos: ['motor', 'bomba', 'valvula'],
    tamanoInicial: 'ampliado',     // 'ampliado' (cómodo para ver detalles) o 'real' (escala 1:1)
    giroAutomatico: true,          // El producto gira despacio cuando nadie lo toca
    reflejoPiso: true,             // Reflejo del producto en el piso (se apaga solo con lentes para cuidar el rendimiento)
    calidadAutomatica: true,       // Si el equipo va lento, baja la nitidez y luego apaga el reflejo para mantener la fluidez
    textoInicio: 'Toca cualquier componente para descubrirlo.',
    textoCompleto: '¡Descubriste todos los componentes!',
    etiquetaContador: 'Componentes descubiertos'
  },

  /* ---------- MODO GUIADO ----------
     Recorrido automático por producto: se abre, señala los componentes clave
     con su explicación y se vuelve a armar. */
  guiado: {
    segundos: 60,                  // Duración aproximada del recorrido de cada producto
    voz: false,                    // true = además del subtítulo, lo lee en voz alta (usa la voz en español del equipo, si tiene)
    idiomaVoz: 'es-MX',
    enAtraccion: true              // La pantalla de espera muestra los recorridos en ciclo para atraer visitantes
  },

  /* ---------- PRODUCTOS ----------
     Cada producto tiene:
       nombre, resumen ........ textos de la ficha
       color .................. pintura del equipo ('' = usa marca.colorProducto)
       escalaAmpliada ......... cuántas veces más grande se ve en modo "Ampliado" (1 = tamaño real)
       apertura ............... qué tanto se separan las piezas al explotar (1 = separación completa del modelo)
       rayosX ................. piezas que se vuelven translúcidas con "Rayos X"
       especificaciones ....... tabla que aparece al descubrir todos los componentes
       componentes ............ por cada pieza: beneficio (y, si quieres, nombre y descripcion para reemplazar los del modelo)
       recorrido .............. pasos del modo guiado: pieza a señalar + lo que se dice
     Las claves de "componentes" son los nombres internos de las piezas del modelo: no las cambies. */
  productos: {

    motor: {
      nombre: 'Motor eléctrico trifásico',
      nombreCorto: 'Motor',               // Nombre de una palabra para pantallas angostas (celular)
      resumen: 'Motor de inducción de alta eficiencia para servicio continuo en bombas, ventiladores, bandas y compresores.',
      color: '',
      escalaAmpliada: 2.2,
      apertura: 0.62,
      rayosX: ['carcasa', 'tapaDelantera', 'tapaTrasera', 'cubiertaVentilador', 'cajaConexiones', 'tapaCaja', 'estator'],
      especificaciones: [
        ['Potencia', '7.5 kW (10 HP)'],
        ['Velocidad', '1,760 rpm'],
        ['Tensión', '220 / 440 V'],
        ['Eficiencia', 'IE3 Premium'],
        ['Protección', 'IP55'],
        ['Servicio', 'Continuo S1']
      ],
      componentes: {
        carcasa:             { beneficio: 'Trabaja más frío: mayor vida del aislamiento y menos paros.' },
        base:                { beneficio: 'Montaje firme y alineación rápida en la instalación.' },
        estator:             { beneficio: 'Menos pérdidas magnéticas: consume menos energía por cada HP.' },
        bobinado:            { beneficio: 'Aislamiento clase F que resiste arranques frecuentes y variador.' },
        rotor:               { beneficio: 'Sin escobillas ni contactos: prácticamente no requiere mantenimiento.' },
        eje:                 { beneficio: 'Transmite el par sin vibración y protege a la máquina acoplada.' },
        rodamientoDelantero: { beneficio: 'Giro silencioso y larga vida aun con carga de banda.' },
        rodamientoTrasero:   { beneficio: 'Mantiene el eje centrado y reduce el ruido.' },
        tapaDelantera:       { beneficio: 'Alineación precisa del eje: menos desgaste de rodamientos.' },
        tapaTrasera:         { beneficio: 'Cierre hermético contra polvo y humedad.' },
        tornillosDelanteros: { beneficio: 'Servicio sencillo: se desarma con herramienta estándar.' },
        tornillosTraseros:   { beneficio: 'Unión firme que no se afloja con la vibración.' },
        ventilador:          { beneficio: 'Enfriamiento propio: no necesita ventilación adicional.' },
        cubiertaVentilador:  { beneficio: 'Operación segura para el personal de planta.' },
        cajaConexiones:      { beneficio: 'Conexión protegida, apta para ambientes con polvo y salpicaduras.' },
        bornera:             { beneficio: 'Un mismo motor para 220 o 440 V: menos inventario.' },
        tapaCaja:            { beneficio: 'Acceso rápido para conectar o revisar sin desmontar el motor.' }
      },
      recorrido: {
        inicio: 'Este es nuestro motor eléctrico trifásico. Vamos a abrirlo para ver cómo trabaja.',
        pasos: [
          { pieza: 'estator',    texto: 'El estator crea el campo magnético giratorio. Sus láminas de bajas pérdidas hacen que el motor consuma menos energía.' },
          { pieza: 'bobinado',   texto: 'El bobinado de cobre lleva la corriente. Su aislamiento clase F soporta arranques frecuentes y el uso con variador.' },
          { pieza: 'rotor',      texto: 'El rotor de jaula de ardilla es la parte que gira. No tiene escobillas, por eso casi no requiere mantenimiento.' },
          { pieza: 'rodamientoDelantero', texto: 'Los rodamientos sostienen el eje. Giran en silencio y están pensados para muchos años de servicio continuo.' },
          { pieza: 'ventilador', texto: 'El ventilador enfría la carcasa con el propio giro del motor. Un motor más frío dura más.' }
        ],
        cierre: 'Eficiencia premium, poco mantenimiento y larga vida: así se arma un motor confiable.'
      }
    },

    bomba: {
      nombre: 'Bomba centrífuga',
      nombreCorto: 'Bomba',               // Nombre de una palabra para pantallas angostas (celular)
      resumen: 'Bomba de succión axial para agua y procesos industriales. Se le da servicio sin desconectar la tubería.',
      color: '',
      escalaAmpliada: 2.0,
      apertura: 0.7,
      rayosX: ['voluta', 'tapaTrasera', 'soporte', 'tapaRodamiento'],
      especificaciones: [
        ['Gasto', '45 m³/h'],
        ['Carga', '32 m'],
        ['Succión × descarga', '3" × 2"'],
        ['Velocidad', '1,750 rpm'],
        ['Sello', 'Mecánico'],
        ['Temperatura máx.', '90 °C']
      ],
      componentes: {
        voluta:              { beneficio: 'Más presión con menos energía gracias a su forma en espiral.' },
        impulsor:            { beneficio: 'Balanceado dinámicamente: trabaja sin vibración y con alta eficiencia.' },
        junta:               { beneficio: 'Cero fugas en la unión de la carcasa.' },
        selloMecanico:       { beneficio: 'Área de trabajo seca y limpia, sin goteo por el eje.' },
        tapaTrasera:         { beneficio: 'Desmontaje posterior: el servicio se hace sin mover la tubería.' },
        tornillosCarcasa:    { beneficio: 'Apriete uniforme que mantiene el sello aun con presión alta.' },
        soporte:             { beneficio: 'Eje siempre alineado: menos desgaste de sello y rodamientos.' },
        eje:                 { beneficio: 'Acero inoxidable que resiste la corrosión del líquido bombeado.' },
        rodamientoDelantero: { beneficio: 'Soporta el trabajo pesado cerca del impulsor.' },
        rodamientoTrasero:   { beneficio: 'Evita el juego axial y protege al sello mecánico.' },
        tapaRodamiento:      { beneficio: 'Conserva la grasa limpia por más tiempo.' },
        cople:               { beneficio: 'Absorbe pequeñas desalineaciones entre bomba y motor.' },
        base:                { beneficio: 'Instalación rápida con bomba y motor ya alineados.' }
      },
      recorrido: {
        inicio: 'Esta es nuestra bomba centrífuga. Mira lo que pasa dentro cuando mueve el líquido.',
        pasos: [
          { pieza: 'impulsor',      texto: 'El impulsor es el corazón de la bomba. Al girar lanza el líquido hacia afuera y le da velocidad.' },
          { pieza: 'voluta',        texto: 'La voluta en espiral convierte esa velocidad en presión y dirige el líquido hacia la descarga.' },
          { pieza: 'selloMecanico', texto: 'El sello mecánico evita fugas por el eje. El área de trabajo se mantiene seca y limpia.' },
          { pieza: 'soporte',       texto: 'El soporte de rodamientos mantiene el eje alineado. Así duran más el sello y los rodamientos.' },
          { pieza: 'tapaTrasera',   texto: 'Con el desmontaje posterior, el servicio se hace sin desconectar la tubería. Menos tiempo de paro.' }
        ],
        cierre: 'Alta eficiencia, cero fugas y servicio rápido: una bomba hecha para trabajar todos los días.'
      }
    },

    valvula: {
      nombre: 'Válvula de compuerta',
      nombreCorto: 'Válvula',             // Nombre de una palabra para pantallas angostas (celular)
      resumen: 'Válvula bridada de paso completo para abrir o cerrar el flujo. Vástago ascendente: de un vistazo se sabe si está abierta.',
      color: '',
      escalaAmpliada: 1.9,
      apertura: 0.75,
      rayosX: ['cuerpo', 'bonete'],
      especificaciones: [
        ['Tamaño', '3" (DN 80)'],
        ['Clase', '150'],
        ['Cuerpo', 'Acero al carbono'],
        ['Interiores', 'Acero inoxidable'],
        ['Extremos', 'Bridados RF'],
        ['Operación', 'Volante manual']
      ],
      componentes: {
        cuerpo:          { beneficio: 'Paso completo: casi no hay caída de presión con la válvula abierta.' },
        asientos:        { beneficio: 'Cierre hermético que se conserva después de muchos ciclos.' },
        compuerta:       { beneficio: 'Corte total del flujo para dar mantenimiento con seguridad.' },
        junta:           { beneficio: 'Sello confiable aun con cambios de temperatura.' },
        bonete:          { beneficio: 'Se desmonta para dar servicio sin retirar la válvula de la línea.' },
        tornillosBonete: { beneficio: 'Unión segura para la presión de trabajo.' },
        vastago:         { beneficio: 'Vástago ascendente: se ve a distancia si la válvula está abierta.' },
        empaquetadura:   { beneficio: 'Sin fugas al ambiente por el vástago.' },
        prensaestopas:   { beneficio: 'Se ajusta en línea, sin parar el proceso.' },
        volante:         { beneficio: 'Operación manual suave, sin herramientas.' },
        tuercaVolante:   { beneficio: 'El volante se cambia en minutos si se daña.' }
      },
      recorrido: {
        inicio: 'Esta es nuestra válvula de compuerta. Veamos cómo abre y cierra el paso del fluido.',
        pasos: [
          { pieza: 'compuerta', texto: 'La compuerta es una cuña que sube y baja. Abajo corta el flujo por completo; arriba deja el tubo libre.' },
          { pieza: 'asientos',  texto: 'Los asientos de acero inoxidable reciben a la compuerta. El cierre hermético se conserva durante muchos ciclos.' },
          { pieza: 'vastago',   texto: 'El vástago ascendente une el volante con la compuerta. A distancia se ve si la válvula está abierta.' },
          { pieza: 'empaquetadura', texto: 'La empaquetadura sella alrededor del vástago. Se reaprieta en línea, sin parar el proceso.' },
          { pieza: 'cuerpo',    texto: 'El cuerpo de paso completo casi no genera caída de presión cuando la válvula está abierta.' }
        ],
        cierre: 'Cierre seguro, operación sencilla y servicio en línea: una válvula para confiar.'
      }
    },

    compresor: {
      nombre: 'Compresor de aire',
      nombreCorto: 'Compresor',           // Nombre de una palabra para pantallas angostas (celular)
      resumen: 'Compresor de pistón de dos cilindros con tanque de 300 litros. Aire comprimido confiable para taller y línea de producción.',
      color: '',
      escalaAmpliada: 1,
      apertura: 0.55,
      rayosX: ['tanque', 'carter', 'guardaBanda', 'cilindros'],
      especificaciones: [
        ['Potencia', '7.5 kW (10 HP)'],
        ['Tanque', '300 L'],
        ['Presión máx.', '175 psi (12 bar)'],
        ['Entrega de aire', '990 L/min'],
        ['Transmisión', 'Banda en V']
      ],
      componentes: {
        tanque:           { beneficio: 'Reserva de aire que evita arranques continuos del motor.' },
        motor:            { beneficio: 'Potencia de sobra para trabajo continuo.' },
        carter:           { beneficio: 'Lubricación constante: menos desgaste y más horas de servicio.' },
        cilindros:        { beneficio: 'Compresión más fría y eficiente.' },
        cabezas:          { beneficio: 'Válvulas de fácil acceso para un servicio rápido.' },
        filtrosAire:      { beneficio: 'Aire limpio que alarga la vida del compresor.' },
        volante:          { beneficio: 'Marcha suave y enfriamiento sin costo adicional.' },
        poleaMotor:       { beneficio: 'Relación de giro pensada para el mejor rendimiento.' },
        banda:            { beneficio: 'Transmisión silenciosa y económica de reemplazar.' },
        guardaBanda:      { beneficio: 'Cumple con seguridad: nadie toca partes en movimiento.' },
        tuberiaDescarga:  { beneficio: 'Aire más frío al tanque: menos condensado en la línea.' },
        presostato:       { beneficio: 'Operación automática: solo trabaja cuando hace falta.' },
        manometro:        { beneficio: 'Lectura inmediata para el operador.' },
        valvulaSeguridad: { beneficio: 'Protección certificada para las personas y el equipo.' },
        valvulaSalida:    { beneficio: 'Corte rápido para conectar o dar servicio.' }
      },
      recorrido: {
        inicio: 'Este es nuestro compresor de aire. Vamos a separarlo para ver cada parte.',
        pasos: [
          { pieza: 'cilindros',  texto: 'En los cilindros los pistones comprimen el aire. Las aletas disipan el calor de la compresión.' },
          { pieza: 'volante',    texto: 'El volante suaviza el giro y sus rayos ventilan los cilindros mientras trabaja.' },
          { pieza: 'tanque',     texto: 'El tanque guarda el aire comprimido. Con buena reserva, el motor arranca menos veces.' },
          { pieza: 'presostato', texto: 'El presostato arranca y para el motor según la presión. El equipo solo trabaja cuando hace falta.' },
          { pieza: 'valvulaSeguridad', texto: 'La válvula de seguridad libera aire si la presión rebasa el límite. Protege al equipo y a las personas.' }
        ],
        cierre: 'Aire confiable, operación automática y seguridad en cada detalle.'
      }
    },

    rodamiento: {
      nombre: 'Rodamiento rígido de bolas',
      nombreCorto: 'Rodamiento',          // Nombre de una palabra para pantallas angostas (celular)
      resumen: 'Soporta cargas radiales y axiales con muy baja fricción. Sellado y lubricado de por vida.',
      color: '',
      escalaAmpliada: 12,
      apertura: 1,
      rayosX: ['selloDelantero', 'selloTrasero', 'aroExterior'],
      especificaciones: [
        ['Modelo', '6208-2RS'],
        ['Diámetro interior', '40 mm'],
        ['Diámetro exterior', '80 mm'],
        ['Ancho', '18 mm'],
        ['Sellos', 'Hule, ambos lados']
      ],
      componentes: {
        aroExterior:    { beneficio: 'Acero templado que resiste millones de vueltas.' },
        aroInterior:    { beneficio: 'Ajuste preciso al eje: sin juego ni vibración.' },
        bolas:          { beneficio: 'Fricción mínima: menos calor y menos consumo de energía.' },
        jaula:          { beneficio: 'Giro uniforme y silencioso a alta velocidad.' },
        selloDelantero: { beneficio: 'Lubricado de por vida: no necesita engrase.' },
        selloTrasero:   { beneficio: 'Protección total en ambientes con polvo.' }
      },
      recorrido: {
        inicio: 'Este es nuestro rodamiento de bolas, ampliado para que veas cada pieza.',
        pasos: [
          { pieza: 'bolas',          texto: 'Las bolas de acero al cromo ruedan entre las pistas con una fricción mínima.' },
          { pieza: 'jaula',          texto: 'La jaula mantiene las bolas separadas para que giren sin rozarse.' },
          { pieza: 'aroInterior',    texto: 'El aro interior se monta a presión sobre el eje y gira con él.' },
          { pieza: 'selloDelantero', texto: 'Los sellos retienen la grasa y dejan fuera el polvo. No necesita engrase en toda su vida.' }
        ],
        cierre: 'Precisión, baja fricción y cero mantenimiento.'
      }
    },

    tablero: {
      nombre: 'Tablero de control',
      nombreCorto: 'Tablero',             // Nombre de una palabra para pantallas angostas (celular)
      resumen: 'Gabinete de control y fuerza con pantalla táctil, variador de frecuencia y PLC. Listo para automatizar motores y bombas.',
      color: '',
      escalaAmpliada: 0.62,
      apertura: 0.6,
      rayosX: ['gabinete', 'puerta'],
      especificaciones: [
        ['Tensión', '440 V · 3F · 60 Hz'],
        ['Control', 'PLC + pantalla táctil 10"'],
        ['Variador', '7.5 kW (10 HP)'],
        ['Protección', 'NEMA 12 / IP54'],
        ['Medidas', '0.8 × 1.9 × 0.4 m']
      ],
      componentes: {
        gabinete:             { beneficio: 'El equipo trabaja protegido en ambiente industrial.' },
        zocalo:               { beneficio: 'Instalación limpia y cableado ordenado.' },
        puerta:               { beneficio: 'Acceso completo para servicio en segundos.' },
        hmi:                  { beneficio: 'Operación intuitiva: menos capacitación.' },
        pilotos:              { beneficio: 'Diagnóstico a simple vista desde lejos.' },
        botones:              { beneficio: 'Respaldo manual si la pantalla no está disponible.' },
        paroEmergencia:       { beneficio: 'Seguridad inmediata para el personal.' },
        manijaPrincipal:      { beneficio: 'Bloqueo y etiquetado seguro durante el mantenimiento.' },
        placaMontaje:         { beneficio: 'Cambios y ampliaciones sin soldar ni perforar.' },
        canaletas:            { beneficio: 'Fallas más fáciles de encontrar.' },
        interruptorPrincipal: { beneficio: 'Protección general del equipo y de la instalación.' },
        termomagneticos:      { beneficio: 'Una falla no detiene toda la línea.' },
        contactores:          { beneficio: 'Maniobras seguras y repetibles miles de veces.' },
        variador:             { beneficio: 'Ahorro de energía y arranques suaves.' },
        plc:                  { beneficio: 'Proceso automático, estable y repetible.' },
        fuente:               { beneficio: 'Control estable aunque varíe la tensión de línea.' },
        bornes:               { beneficio: 'Conexión en campo rápida y sin errores.' },
        cableado:             { beneficio: 'Mantenimiento más rápido gracias a la identificación.' }
      },
      recorrido: {
        inicio: 'Este es nuestro tablero de control. Vamos a ver lo que lleva dentro.',
        pasos: [
          { pieza: 'hmi',      texto: 'Desde la pantalla táctil el operador ve el proceso, cambia parámetros y consulta alarmas.' },
          { pieza: 'plc',      texto: 'El PLC es el cerebro: ejecuta la secuencia automática de la máquina de forma estable y repetible.' },
          { pieza: 'variador', texto: 'El variador regula la velocidad del motor. Ahorra energía y arranca suave.' },
          { pieza: 'termomagneticos', texto: 'Cada circuito tiene su protección. Si uno falla, los demás siguen trabajando.' },
          { pieza: 'paroEmergencia', texto: 'El paro de emergencia corta la energía de control de inmediato. La seguridad va primero.' }
        ],
        cierre: 'Control, protección y orden en un solo gabinete.'
      }
    }
  },

  /* ---------- OPCIONES DEL EQUIPO ---------- */
  vr: {
    altura: 1.6,                   // Altura de los ojos (con lentes se usa la real)
    giro: 30                       // Grados que gira cada empujón de la palanca
  },
  pantalla: {
    pixelRatioMax: 2,              // Nitidez máxima en pantallas de alta densidad (bájalo a 1.5 si un equipo va lento)
    atraccion: 25                  // Segundos sin tocar la entrada para pasar a pantalla de atracción (0 = nunca)
  },
  render: {
    exposicion: 1.0,               // Brillo general de la escena
    entorno: 0.55,                 // Intensidad de los reflejos de estudio en los metales
    sombras: true,
    niebla: [9, 24]                // Distancia a la que el fondo se funde con la oscuridad
  },
  sonido: { efectos: true, ambiente: false, volumen: 0.7 },
  pie: 'Experiencia desarrollada por STANDS 360'   // false para ocultarlo
};
