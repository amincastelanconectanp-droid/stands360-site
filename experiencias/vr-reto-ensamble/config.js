/* ==========================================================================
   RETO DE ENSAMBLE · CONFIGURACIÓN
   --------------------------------------------------------------------------
   Este es el ÚNICO archivo que se edita para cada cliente o evento.
   · Cambia los textos que están entre comillas y guarda el archivo.
   · No borres comas, llaves ni corchetes.
   · Los colores se escriben en formato #RRGGBB.
   · Después de guardar, recarga la página del juego para ver el cambio.
   ========================================================================== */
window.S360_CONFIG = {

  /* Identificador interno (sin espacios ni acentos).
     Los registros y la tabla de mejores se guardan con este nombre en el equipo.
     Para que el puntaje salga en la pantalla de ganadores del stand, este mismo
     id debe estar dado de alta en  pantalla-ganadores/config.js  (ver LEEME.md). */
  id: 'vr-reto-ensamble',

  /* ---------- MARCA ---------- */
  marca: {
    nombre: 'TU MARCA',            // Se usa como logotipo de texto en la pantalla, en el muro del taller y en la placa del motor
    logo: '',                      // Ruta de una imagen (PNG o SVG con fondo transparente). Vacío = usa el nombre
    colores: {
      primario: '#4f7dff',         // Botones, luces del soporte y silueta de la siguiente pieza
      acento: '#c9a45a',           // Detalles y primer lugar de la tabla
      fondo: '#060b18'             // Fondo de las pantallas
    },
    colorProducto: '#2563d8',      // Color de la pintura del motor
    colorCubierta: '#20242b',      // Color de la cubierta del ventilador
    lema: 'Ingeniería que mueve a la industria'   // Frase bajo el logotipo en el muro del taller ('' para quitarla)
  },

  /* ---------- PRODUCTO QUE SE ARMA ---------- */
  producto: {
    nombre: 'Motor eléctrico trifásico',
    potencia: '7.5 kW (10 HP)',    // Aparece en la placa de datos del motor
    remate: 'Así de sencillo es por dentro un motor hecho para durar.'   // Frase de la pantalla final
  },

  /* ---------- PIEZAS, EN EL ORDEN EN QUE SE ARMAN ----------
     nombre  : como se le dice a la pieza (se muestra al encajarla).
     paraQue : una frase corta que explica para qué sirve. ESTE ES EL MENSAJE
               QUE SE LLEVA EL VISITANTE: escríbelo como lo diría un vendedor.
     Lo demás (id, partes, entrada, reposo) lo ajusta STANDS 360 cuando se cambia
     el modelo 3D; no hace falta tocarlo para cambiar textos.
       partes  : sub-piezas del modelo 3D que forman esta pieza.
       entrada : desde dónde entra al armarse  [x, y, z] en metros
                 (y = desde arriba · z positivo = lado del eje · z negativo = lado del ventilador).
       reposo  : cómo descansa en la mesa: 'plano' (acostada) o 'lado' (parada). */
  piezas: [
    { id: 'base', nombre: 'Base de montaje',
      paraQue: 'Fija el motor a su cimentación y absorbe la vibración.',
      partes: ['base'], entrada: [0, 0.16, 0], reposo: 'lado' },
    { id: 'carcasa', nombre: 'Carcasa con estator',
      paraQue: 'Sus aletas disipan el calor; el estator crea el campo magnético que hace girar al motor.',
      partes: ['carcasa', 'estator', 'bobinado'], entrada: [0, 0.22, 0], reposo: 'lado' },
    { id: 'rotor', nombre: 'Rotor con eje',
      paraQue: 'Es la parte que gira y entrega la fuerza a la máquina.',
      partes: ['rotor', 'eje'], entrada: [0, 0, 0.42], reposo: 'lado' },
    { id: 'rodamientoTrasero', nombre: 'Rodamiento trasero',
      paraQue: 'Sostiene el eje del lado del ventilador para que gire sin fricción.',
      partes: ['rodamientoTrasero'], entrada: [0, 0, -0.2], reposo: 'plano' },
    { id: 'tapaTrasera', nombre: 'Tapa trasera',
      paraQue: 'Cierra el motor y aloja el rodamiento trasero.',
      partes: ['tapaTrasera', 'tornillosTraseros'], entrada: [0, 0, -0.24], reposo: 'plano' },
    { id: 'rodamientoDelantero', nombre: 'Rodamiento delantero',
      paraQue: 'Soporta la carga de la transmisión y mantiene centrado el eje.',
      partes: ['rodamientoDelantero'], entrada: [0, 0, 0.26], reposo: 'plano' },
    { id: 'tapaDelantera', nombre: 'Tapa delantera',
      paraQue: 'Centra el eje del lado de la carga y protege el interior.',
      partes: ['tapaDelantera', 'tornillosDelanteros'], entrada: [0, 0, 0.3], reposo: 'plano' },
    { id: 'ventilador', nombre: 'Ventilador',
      paraQue: 'Impulsa aire sobre las aletas para enfriar el motor mientras trabaja.',
      partes: ['ventilador'], entrada: [0, 0, -0.22], reposo: 'plano' },
    { id: 'cubierta', nombre: 'Cubierta del ventilador',
      paraQue: 'Protege al operador y dirige el aire hacia la carcasa.',
      partes: ['cubiertaVentilador'], entrada: [0, 0, -0.26], reposo: 'plano' },
    { id: 'caja', nombre: 'Caja de conexiones',
      paraQue: 'Aquí se conecta la alimentación eléctrica, protegida contra polvo y agua.',
      partes: ['cajaConexiones', 'bornera', 'tapaCaja'], entrada: [0, 0.2, 0], reposo: 'lado' }
  ],

  /* ---------- REGLAS DEL JUEGO ---------- */
  juego: {
    nivel: 'normal',               // Nivel con el que arranca: 'facil', 'normal' o 'experto'
    elegirNivel: true,             // true = el visitante elige nivel · false = siempre se juega el de arriba

    /* tiempo        : segundos para armar el motor.
       piezas        : 'todas' o la lista de ids que arma el jugador; las demás se colocan solas en su turno.
       silueta       : true = se ve la silueta de la siguiente pieza en el soporte.
       resaltar      : true = además se marca en la mesa cuál es la siguiente pieza.
       multiplicador : multiplica el puntaje (los niveles difíciles valen más). */
    niveles: {
      facil: {
        nombre: 'Fácil', descripcion: '6 piezas, con pistas', tiempo: 120,
        piezas: ['carcasa', 'rotor', 'tapaTrasera', 'tapaDelantera', 'ventilador', 'cubierta'],
        silueta: true, resaltar: true, multiplicador: 1
      },
      normal: {
        nombre: 'Normal', descripcion: '10 piezas, con silueta', tiempo: 120,
        piezas: 'todas', silueta: true, resaltar: false, multiplicador: 1.5
      },
      experto: {
        nombre: 'Experto', descripcion: '10 piezas, sin pistas', tiempo: 90,
        piezas: 'todas', silueta: false, resaltar: false, multiplicador: 2
      }
    },

    penalizacion: 5,               // Segundos que se suman al reloj por cada pieza equivocada
    puntosPorPieza: 100,           // Puntos por cada pieza colocada
    puntosPorSegundo: 10,          // Puntos por cada segundo que sobra al terminar
    puntosPorError: 50,            // Puntos que se restan por cada pieza equivocada
    iman: 0.24,                    // Qué tan cerca (en metros) hay que llevar la pieza para que se imante. Más grande = más fácil
    tutorial: 15,                  // Segundos del tutorial inicial (0 = sin tutorial)
    segundosFicha: 2,              // Segundos que se muestra el nombre y la función de cada pieza al encajar
    segundosFinal: 25              // Segundos de la pantalla final antes de volver sola al inicio
  },

  /* ---------- TEXTOS DE LA PANTALLA DE ENTRADA ---------- */
  textos: {
    etiqueta: 'Reto de ensamble',
    titulo: 'Arma el motor contra reloj',
    subtitulo: 'Lleva cada pieza a su lugar en el orden correcto. El mejor tiempo del día se queda en la tabla.',
    entrarVR: 'Jugar con lentes',
    verPantalla: 'Jugar en esta pantalla',
    comenzar: 'Toca para jugar',
    sinVR: 'Para jugar con lentes, abre esta página en el navegador de los Meta Quest.',
    higiene: 'Si juegas con lentes: los limpiamos después de cada jugador. Usa la correa de los controles.',
    pasos: [
      { icono: 'control', titulo: 'Toma la pieza', texto: 'Arrástrala con el dedo o con el ratón. Con lentes: apunta y presiona el gatillo.' },
      { icono: 'area', titulo: 'Llévala al soporte', texto: 'Cuando está cerca de su lugar se imanta y encaja sola.' },
      { icono: 'lentes', titulo: 'Gana al reloj', texto: 'Cada pieza equivocada suma segundos. Menos tiempo, más puntos.' }
    ],
    mejores: 'Mejores del día',
    espectador: 'Pide tu turno al personal del stand y pon tu nombre en la tabla.',   // Texto de la pantalla de espectador (?espectador=1)
    /* Pantalla final */
    finTitulo: '¡Motor armado!',
    finTiempoTitulo: 'Se acabó el tiempo',
    siguiente: 'Siguiente jugador',
    /* Avisos */
    sigues: '¿Sigues ahí?',
    siguesTexto: 'El juego se reiniciará en unos segundos.',
    continuar: 'Sí, seguir jugando'
  },

  /* ---------- REGISTRO DE VISITANTES ----------
     El nombre que escriba el jugador es el que aparece en la tabla de mejores. */
  registro: {
    momento: 'antes',              // 'antes' de jugar o 'nunca'
    teclado: 'auto',             // Teclado en pantalla para kioscos sin teclado físico: 'auto' (solo pantallas táctiles grandes), true o false
    titulo: 'Regístrate para jugar',
    subtitulo: 'Tu nombre aparecerá en la tabla de mejores del día.',
    boton: 'Continuar',
    omitir: 'Jugar sin registrarme',
    permitirOmitir: true,          // false = el registro es obligatorio
    aviso: {
      titulo: 'Aviso de privacidad',
      contacto: 'privacidad@tumarca.com'
      /* texto: 'Pega aquí el aviso de privacidad del cliente.' */
    }
  },

  /* ---------- OPCIONES DEL EQUIPO ---------- */
  inactividad: 45,                 // Segundos sin tocar la pantalla antes de preguntar "¿Sigues ahí?"
  avisoInactividad: 10,            // Segundos de la cuenta regresiva de ese aviso
  pin: '3600',                     // PIN del menú del personal (mantén presionada 3 s la esquina superior derecha)
  pantalla: { atraccion: 20, pixelRatioMax: 2 },   // atraccion: segundos sin tocar la entrada para pasar a la pantalla de atracción
  vr: { altura: 1.6, giro: 30 },
  render: { exposicion: 1.05, entorno: 0.75, sombras: true, fondo: '#0b0f18' },
  sonido: { efectos: true, ambiente: true, volumen: 0.7 },
  mejores: { sufijo: 'pts', orden: 'desc', nombreCorto: true },
  pie: 'Experiencia desarrollada por STANDS 360'   // false para ocultarlo
};
