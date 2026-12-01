/* ==========================================================================
   PRESENTACIÓN INTERACTIVA DE MARCA · CONFIGURACIÓN
   Este es el ÚNICO archivo que se edita para cada cliente.
   Cambia los textos entre comillas y guarda. No borres comas ni llaves.

   La presentación tiene dos modos:
   1) HISTORIA: corre sola en el pasillo (60 a 90 segundos) y se repite.
   2) EXPLORACIÓN: cuando alguien toca la pantalla, aparece el menú de capítulos.
   ========================================================================== */
window.S360_CONFIG = {

  /* Identificador interno (sin espacios). Distinto por cliente o evento:
     los registros de cada id se guardan por separado en el equipo. */
  id: 'presentacion',

  /* Súbele el número cuando cambies algo y la experiencia ya esté instalada
     con "offline: true"; así el equipo descarga la versión nueva. */
  version: '1',

  /* ---------- MARCA ---------- */
  marca: {
    nombre: 'TU MARCA',          // Logotipo de texto si no hay imagen
    logo: '',                    // Ruta del logo, p. ej. 'logo.svg' (fondo transparente). Vacío = usa el nombre
    simbolo: true,               // Rombo decorativo junto al nombre
    colores: {
      primario: '#4f7dff',       // Botones y luces principales
      acento: '#c9a45a',         // Detalles y cifras destacadas
      fondo: '#060b18'           // Fondo general. El kit calcula tarjetas, bordes y textos
    }
  },

  /* Dirección que abre el código QR (catálogo, ficha técnica o sitio del cliente). */
  url: 'https://www.tumarca.com/catalogo',
  /* true = el QR agrega los productos elegidos al final de la dirección
     (p. ej. ...?productos=motor,bomba) para que el sitio del cliente los muestre. */
  qrConProductos: true,

  /* ==========================================================================
     HISTORIA (modo automático de pasillo)
     Cada escena dura los segundos indicados en "duracion".
     "narracion" es lo que dice el narrador: aparece como subtítulo y, si el
     equipo tiene voz en español, también se escucha.
     Para quitar una escena, borra su bloque completo (de { a },).
     ========================================================================== */
  historia: {
    narrador: {
      subtitulos: true,          // Texto del narrador en pantalla
      voz: true,                 // Voz del equipo (si no hay voz en español instalada, solo se ven los subtítulos)
      idioma: 'es-MX',           // Idioma preferido de la voz
      velocidad: 1,              // 0.8 más lento · 1.2 más rápido
      tono: 0.95,                // 0.8 más grave · 1.2 más agudo
      esperarVoz: true           // Si la voz aún no termina la frase, la escena espera un poco (máx. 3 s)
    },
    sonido: true,                // Efectos de sonido de la historia (alarma, golpe, acorde…)
    colorAlarma: '#ff3d3d',      // Color de las escenas de problema
    invitacion: 'Toca para explorar',   // Texto fijo que invita a tocar durante toda la historia

    escenas: [
      { /* 1. GANCHO: el problema real del visitante */
        tipo: 'gancho',
        nombre: 'El paro',       // Nombre corto en la barra de progreso
        duracion: 9,
        hora: '3:17',
        periodo: 'a. m.',
        etiqueta: 'Turno nocturno · Línea 3',
        titulo: 'La línea se detuvo.',
        narracion: 'Tres diecisiete de la mañana. La línea se detuvo.'
      },
      { /* 2. TENSIÓN: lo que cuesta cada minuto detenido */
        tipo: 'tension',
        nombre: 'El costo',
        duracion: 10,
        etiqueta: 'Tiempo de paro',
        /* Contador principal. Puedes usar otra unidad con "prefijo" y "sufijo". */
        contador: { valor: 12480, prefijo: '', sufijo: '', etiqueta: 'piezas que hoy no se fabricaron' },
        estados: [
          { titulo: 'Línea 3', valor: 'Detenida' },
          { titulo: 'Pedidos en riesgo', valor: '14' },
          { titulo: 'Personas en espera', valor: '46' }
        ],
        titulo: 'Cada minuto cuenta.',
        narracion: 'Cada minuto detenido son piezas que no salen, pedidos en riesgo y un equipo entero esperando.'
      },
      { /* 3. GIRO: entra la marca */
        tipo: 'giro',
        nombre: 'El giro',
        duracion: 8,
        antetitulo: 'Hay otra forma de trabajar',
        titulo: 'Equipos hechos para no detenerse.',
        narracion: 'Hay otra forma de trabajar. Con {marca}, tu planta no se detiene.'
      },
      { /* 4. PROMESA: qué ofrece la marca */
        tipo: 'promesa',
        nombre: 'La promesa',
        duracion: 10,
        etiqueta: 'Nuestra promesa',
        titulo: 'Tu línea, siempre en marcha.',
        medidor: { valor: 99.6, decimales: 1, sufijo: ' %', etiqueta: 'Disponibilidad de línea' },
        puntos: [
          { icono: 'reloj',   titulo: 'Operación continua', texto: 'Diseño para trabajo 24/7' },
          { icono: 'caja',    titulo: 'Refacciones en 24 h', texto: 'Almacén en México' },
          { icono: 'soporte', titulo: 'Soporte en planta',   texto: 'Ingenieros certificados' }
        ],
        narracion: 'Diseñamos, fabricamos y damos servicio a los equipos que mantienen tu producción en marcha, las veinticuatro horas.'
      },
      { /* 5. PRODUCTOS: desfilan los productos marcados con enHistoria: true */
        tipo: 'productos',
        nombre: 'Los equipos',
        segundosPorProducto: 3.8,
        etiqueta: 'Línea de productos',
        narracion: 'Motores, bombas, válvulas, rodamientos, compresores y tableros. Todo lo que mueve tu planta, con un solo proveedor.'
      },
      { /* 6. PRUEBA: cifras que respaldan a la marca */
        tipo: 'prueba',
        nombre: 'El respaldo',
        duracion: 10,
        etiqueta: 'Nos respaldan los hechos',
        titulo: 'La industria ya confía en nosotros.',
        /* visual: 'linea' (años) · 'globo' (países) · 'puntos' (cantidad) · 'anillo' (porcentaje) */
        cifras: [
          { valor: 38,    sufijo: ' años',   etiqueta: 'fabricando equipo industrial', visual: 'linea' },
          { valor: 24,    sufijo: ' países', etiqueta: 'con equipos en operación',     visual: 'globo' },
          { valor: 12500, prefijo: '+',      etiqueta: 'plantas atendidas',            visual: 'puntos' },
          { valor: 98,    sufijo: ' %',      etiqueta: 'de clientes que repiten',      visual: 'anillo' }
        ],
        narracion: 'Treinta y ocho años, veinticuatro países y más de doce mil plantas que ya no se detienen.'
      },
      { /* 7. CIERRE: invitación a tocar */
        tipo: 'cierre',
        nombre: 'Explora',
        duracion: 9,
        titulo: 'Descubre qué equipo necesita tu planta.',
        boton: 'Toca para explorar',
        narracion: 'Toca la pantalla y descubre qué equipo necesita tu planta.'
      }
    ]
  },

  /* ==========================================================================
     PRODUCTOS
     imagen: foto o render con fondo transparente (cuadrada, mínimo 1200 px).
     cifra: el dato que más presume el producto (sale grande en la historia).
     specs: especificaciones. Usa los mismos nombres en todos los productos
            para que el comparador las ponga lado a lado.
     entrada: cómo entra en la historia →
              'derecha' · 'izquierda' · 'zoom' · 'caer' · 'rodar' · 'subir'
     enHistoria: false para que no desfile en la historia (sigue en el catálogo).
     ========================================================================== */
  productos: [
    {
      id: 'motor', nombre: 'Motor eléctrico IE4', categoria: 'Motores',
      imagen: '../kit/img/prod-motor.webp',
      resumen: 'Motor trifásico de eficiencia súper premium para servicio continuo en ambientes exigentes.',
      cifra: { valor: 96.2, decimales: 1, sufijo: ' %', etiqueta: 'de eficiencia energética' },
      specs: [
        ['Capacidad', '1 a 500 HP'],
        ['Eficiencia', 'IE4 · 96.2 %'],
        ['Protección', 'IP55 · IP66 opcional'],
        ['Mantenimiento', 'Cada 20,000 h'],
        ['Garantía', '3 años'],
        ['Entrega', '5 días hábiles']
      ],
      aplicaciones: ['Bandas transportadoras', 'Ventilación', 'Bombeo', 'Compresión'],
      entrada: 'derecha', enHistoria: true
    },
    {
      id: 'bomba', nombre: 'Bomba centrífuga serie C', categoria: 'Bombeo',
      imagen: '../kit/img/prod-bomba.webp',
      resumen: 'Bomba de succión axial con sello mecánico de cartucho y mantenimiento sin desmontar tubería.',
      cifra: { valor: 1200, sufijo: ' m³/h', etiqueta: 'de caudal máximo' },
      specs: [
        ['Capacidad', 'Hasta 1,200 m³/h'],
        ['Eficiencia', 'Hidráulica de 89 %'],
        ['Protección', 'Hierro dúctil · Inoxidable 316'],
        ['Mantenimiento', 'Cada 12,000 h'],
        ['Garantía', '2 años'],
        ['Entrega', '10 días hábiles']
      ],
      aplicaciones: ['Agua de proceso', 'Torres de enfriamiento', 'Riego', 'Contra incendio'],
      entrada: 'zoom', enHistoria: true
    },
    {
      id: 'valvula', nombre: 'Válvula de compuerta V-150', categoria: 'Control de flujo',
      imagen: '../kit/img/prod-valvula.webp',
      resumen: 'Válvula bridada de paso completo con vástago ascendente y cierre hermético bidireccional.',
      cifra: { valor: 150, sufijo: ' psi', etiqueta: 'de presión de trabajo' },
      specs: [
        ['Capacidad', '2 a 24 pulgadas'],
        ['Eficiencia', 'Paso completo · Cv alto'],
        ['Protección', 'Recubrimiento epóxico'],
        ['Mantenimiento', 'Empaque reemplazable en línea'],
        ['Garantía', '2 años'],
        ['Entrega', 'Inmediata'],
      ],
      aplicaciones: ['Redes de agua', 'Vapor', 'Aceite y gas', 'Tratamiento de agua'],
      entrada: 'caer', enHistoria: true
    },
    {
      id: 'rodamiento', nombre: 'Rodamiento de precisión RX', categoria: 'Transmisión',
      imagen: '../kit/img/prod-rodamiento.webp',
      resumen: 'Rodamiento rígido de bolas con jaula de latón y acero de alta pureza para alta velocidad.',
      cifra: { valor: 50000, sufijo: ' h', etiqueta: 'de vida útil nominal' },
      specs: [
        ['Capacidad', '10 a 400 mm de diámetro'],
        ['Eficiencia', 'Baja fricción · Clase P5'],
        ['Protección', 'Sellos de doble labio'],
        ['Mantenimiento', 'Lubricado de por vida'],
        ['Garantía', '1 año'],
        ['Entrega', 'Inmediata']
      ],
      aplicaciones: ['Motores', 'Reductores', 'Ventiladores', 'Maquinaria en general'],
      entrada: 'rodar', enHistoria: true
    },
    {
      id: 'compresor', nombre: 'Compresor de pistón CP-10', categoria: 'Aire comprimido',
      imagen: '../kit/img/prod-compresor.webp',
      resumen: 'Compresor de dos etapas con tanque horizontal, transmisión por banda y arranque sin carga.',
      cifra: { valor: 175, sufijo: ' psi', etiqueta: 'de presión máxima' },
      specs: [
        ['Capacidad', '5 a 30 HP · Tanque de 500 L'],
        ['Eficiencia', '38 pcm a 175 psi'],
        ['Protección', 'Guarda de banda · Válvula de alivio'],
        ['Mantenimiento', 'Cada 2,000 h'],
        ['Garantía', '2 años'],
        ['Entrega', '7 días hábiles']
      ],
      aplicaciones: ['Herramienta neumática', 'Pintura', 'Empaque', 'Talleres'],
      entrada: 'subir', enHistoria: true
    },
    {
      id: 'tablero', nombre: 'Tablero de control TC-Smart', categoria: 'Automatización',
      imagen: '../kit/img/prod-tablero.webp',
      resumen: 'Tablero con variador, pantalla táctil y monitoreo remoto para arrancar y proteger tus equipos.',
      cifra: { valor: 24, sufijo: '/7', etiqueta: 'monitoreo remoto' },
      specs: [
        ['Capacidad', 'Hasta 250 HP por tablero'],
        ['Eficiencia', 'Ahorro de energía de hasta 30 %'],
        ['Protección', 'NEMA 12 · NEMA 4X opcional'],
        ['Mantenimiento', 'Diagnóstico en pantalla'],
        ['Garantía', '2 años'],
        ['Entrega', '15 días hábiles']
      ],
      aplicaciones: ['Bombeo', 'Ventilación', 'Líneas de producción', 'Plantas de tratamiento'],
      entrada: 'izquierda', enHistoria: true
    }
  ],

  /* ==========================================================================
     EXPLORACIÓN (lo que ve el visitante al tocar la pantalla)
     ========================================================================== */
  menu: {
    saludo: 'Explora a tu ritmo',
    titulo: '¿Qué quieres conocer?',
    /* Los cuatro capítulos. Puedes cambiar los textos; el orden es fijo. */
    capitulos: {
      catalogo:  { titulo: 'Productos',              texto: 'Seis familias de equipos. Gíralos, revísalos y compáralos.' },
      porque:    { titulo: '¿Por qué TU MARCA?',     texto: 'Las cifras que nos respaldan.' },
      casos:     { titulo: 'Casos por industria',    texto: 'Lo que logramos con plantas como la tuya.' },
      solicitar: { titulo: 'Solicitar información',  texto: 'Elige tus productos y llévate la ficha.' }
    },
    verHistoria: 'Ver la historia'
  },

  catalogo: {
    etiqueta: 'Catálogo',
    titulo: 'Línea de productos',
    comparar: 'Comparar dos productos',
    ayudaComparar: 'Toca dos productos para compararlos'
  },

  /* ¿Por qué la marca? */
  porque: {
    etiqueta: '¿Por qué TU MARCA?',
    titulo: 'Menos paros. Más producción.',
    texto: 'Fabricamos, instalamos y damos servicio. Un solo responsable de que tu equipo trabaje.',
    cifras: [
      { valor: 38,    sufijo: ' años',   etiqueta: 'fabricando equipo industrial', visual: 'linea' },
      { valor: 24,    sufijo: ' países', etiqueta: 'con equipos en operación',     visual: 'globo' },
      { valor: 12500, prefijo: '+',      etiqueta: 'plantas atendidas',            visual: 'puntos' },
      { valor: 98,    sufijo: ' %',      etiqueta: 'de clientes que repiten',      visual: 'anillo' }
    ],
    /* icono: reloj · caja · soporte · escudo · hoja · rayo */
    pilares: [
      { icono: 'escudo',  titulo: 'Garantía real',        texto: 'Hasta 3 años, con reemplazo en sitio.' },
      { icono: 'caja',    titulo: 'Refacciones en 24 h',  texto: 'Inventario permanente en México.' },
      { icono: 'soporte', titulo: 'Ingeniería en planta', texto: 'Arranque, capacitación y servicio.' },
      { icono: 'hoja',    titulo: 'Menos energía',        texto: 'Equipos de alta eficiencia certificada.' }
    ]
  },

  /* Casos por industria.
     icono: auto · alimentos · mineria · agua · energia · fabrica
     productos: ids de los productos que se usaron (salen como accesos directos). */
  casos: {
    etiqueta: 'Casos por industria',
    titulo: 'Resultados en plantas como la tuya',
    lista: [
      {
        industria: 'Automotriz', icono: 'auto',
        titulo: 'Planta de estampado en el Bajío',
        reto: 'Paros no programados en la línea de prensas por fallas de motor.',
        solucion: 'Sustitución por motores IE4 con tablero de monitoreo remoto.',
        resultado: { valor: 72, sufijo: ' %', etiqueta: 'menos paros no programados' },
        productos: ['motor', 'tablero', 'rodamiento']
      },
      {
        industria: 'Alimentos y bebidas', icono: 'alimentos',
        titulo: 'Embotelladora en el occidente del país',
        reto: 'Alto consumo de energía y presión inestable en el sistema de bombeo.',
        solucion: 'Bombas serie C con variador de velocidad y válvulas de paso completo.',
        resultado: { valor: 28, sufijo: ' %', etiqueta: 'de ahorro de energía' },
        productos: ['bomba', 'valvula', 'tablero']
      },
      {
        industria: 'Minería', icono: 'mineria',
        titulo: 'Operación a cielo abierto en el norte',
        reto: 'Rodamientos con vida útil corta por polvo y carga extrema.',
        solucion: 'Rodamientos RX sellados y programa de lubricación en sitio.',
        resultado: { valor: 3, sufijo: ' veces', etiqueta: 'más vida útil por pieza' },
        productos: ['rodamiento', 'motor']
      },
      {
        industria: 'Agua y energía', icono: 'agua',
        titulo: 'Organismo operador de agua',
        reto: 'Estaciones de bombeo sin supervisión durante la noche.',
        solucion: 'Tableros TC-Smart con alarmas al celular y arranque suave.',
        resultado: { valor: 24, sufijo: '/7', etiqueta: 'supervisión sin personal en sitio' },
        productos: ['tablero', 'bomba', 'valvula', 'compresor']
      }
    ]
  },

  /* Solicitar información */
  solicitar: {
    etiqueta: 'Solicitar información',
    titulo: '¿Qué productos te interesan?',
    texto: 'Elige uno o varios. Un asesor te enviará la ficha técnica.',
    boton: 'Continuar',
    soloQr: 'Solo quiero la ficha',
    graciasTitulo: 'Listo. Te contactaremos pronto.',
    graciasTexto: 'Un asesor te enviará la información de:',
    qrTitulo: 'Llévate la ficha',
    qrTexto: 'Escanea el código con la cámara de tu celular.',
    segundosGracias: 30          // Segundos antes de volver sola a la historia
  },

  /* ---------- REGISTRO DE VISITANTES ---------- */
  registro: {
    titulo: 'Déjanos tus datos',
    subtitulo: 'Te enviaremos la ficha técnica de los productos que elegiste.',
    boton: 'Enviar solicitud',
    omitir: 'Cancelar',
    permitirOmitir: true,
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
  inactividad: 45,               // Segundos sin tocar antes de preguntar "¿Sigues ahí?" y volver a la historia
  avisoInactividad: 10,          // Segundos que dura ese aviso
  pin: '3600',                   // PIN del panel de administración (mantén presionada 3 s la esquina superior derecha)
  teclado: 'auto',               // 'auto' = teclado en pantalla solo en pantallas touch grandes; true = siempre; false = nunca
  sonido: { efectos: true, musica: false, volumen: 0.7 },
  offline: false,                // true = funciona sin internet (actívalo al entregar)
  pie: 'Experiencia desarrollada por STANDS 360'   // false para ocultarlo
};
