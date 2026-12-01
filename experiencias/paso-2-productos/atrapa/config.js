/* ==========================================================================
   ATRAPA EL PRODUCTO · CONFIGURACIÓN
   Este es el ÚNICO archivo que se edita para cada cliente.
   Cambia los textos que están entre comillas y los números, y guarda.
   No borres comas, llaves ni corchetes. Si algo deja de funcionar después de
   editar, casi siempre falta una coma o una comilla.
   ========================================================================== */
window.S360_CONFIG = {

  /* Identificador interno (sin espacios ni acentos). Usa uno distinto por
     cliente o evento: los registros de cada id se guardan por separado. */
  id: 'atrapa-demo',

  /* Súbele el número cada vez que cambies algo y la experiencia ya esté
     instalada con "offline: true"; así el equipo toma la versión nueva. */
  version: '1',

  /* ---------- MARCA ---------- */
  marca: {
    nombre: 'TU MARCA',          // Se usa como logotipo de texto si no hay imagen. También va rotulado en la caja
    logo: '',                    // Ruta del logo, p. ej. 'logo.svg' (fondo transparente). Vacío = usa el nombre
    simbolo: true,               // Rombo decorativo junto al nombre (false para quitarlo)
    colores: {
      primario: '#4f7dff',       // Botones y color de la caja
      acento: '#c9a45a',         // Dorado: bono, puntaje, detalles
      fondo: '#060b18'           // Fondo general
    }
  },

  /* ---------- TEXTOS ---------- */
  textos: {
    etiqueta: 'Reto de 45 segundos',
    titulo: 'Atrapa el producto',
    subtitulo: 'Mueve la caja con el dedo, atrapa los productos y esquiva las piezas defectuosas.',
    comenzar: 'Toca para jugar',
    ayudaBueno: 'Atrapa los productos',
    ayudaMalo: 'Evita las piezas defectuosas',
    ayudaDorado: 'El dorado vale más',
    listo: 'Mueve la caja con el dedo',
    pausa: 'Juego en pausa',
    continuar: 'Continuar',
    tiempo: 'Se acabó el tiempo',
    sinVidas: 'Te quedaste sin vidas',
    ganaste: 'Ganaste',
    comoRecoger: 'Muestra esta pantalla al equipo del stand para recibirlo.',
    sinPremio: 'Gracias por participar',
    sinPremioDetalle: 'Vuelve a intentarlo y supera tu marca.',
    mejoresTitulo: 'Mejores de hoy',
    qrTitulo: 'Conoce el catálogo',
    qrTexto: 'Escanea el código con tu celular.'
  },

  /* Dirección que abre el código QR de la pantalla final. Vacío = no se muestra. */
  url: 'https://www.tumarca.com',

  /* ---------- PRODUCTOS QUE CAEN (los buenos) ----------
     foto:   imagen con fondo transparente (PNG o WEBP cuadrado).
     puntos: lo que vale atraparlo (antes de multiplicar por el combo). */
  productos: [
    { nombre: 'Motor eléctrico',      foto: '../kit/img/prod-motor.webp',      puntos: 10 },
    { nombre: 'Bomba centrífuga',     foto: '../kit/img/prod-bomba.webp',      puntos: 10 },
    { nombre: 'Válvula de compuerta', foto: '../kit/img/prod-valvula.webp',    puntos: 15 },
    { nombre: 'Rodamiento',           foto: '../kit/img/prod-rodamiento.webp', puntos: 15 },
    { nombre: 'Compresor',            foto: '../kit/img/prod-compresor.webp',  puntos: 20 },
    { nombre: 'Tablero de control',   foto: '../kit/img/prod-tablero.webp',    puntos: 20 }
  ],

  /* ---------- JUEGO ---------- */
  juego: {
    duracion: 45,                // Segundos que dura la partida

    /* Vidas: cada pieza defectuosa atrapada quita una. Al llegar a cero termina la partida.
       Pon 0 para jugar SIN vidas: entonces cada pieza defectuosa resta "penalizacion" puntos. */
    vidas: 3,
    penalizacion: 50,

    /* Piezas defectuosas que caen (dibujadas por el juego): 'engrane' oxidado,
       'tuerca' fracturada y 'fuga' de aceite. Quita las que no quieras. */
    malos: ['engrane', 'tuerca', 'fuga'],

    /* Objeto dorado de bono: usa la foto que indiques, pintada en dorado. */
    dorado: { foto: '../kit/img/prod-rodamiento.webp', puntos: 100, veces: 3 },   // veces: cuántos caen por partida

    /* Combo: cada "cada" productos seguidos sin fallar sube el multiplicador (x2, x3…) hasta "maximo".
       Se pierde al atrapar una pieza defectuosa o al dejar caer un producto. */
    combo: { cada: 5, maximo: 5 },

    /* Dificultad: va de "inicio" a "final" conforme avanza el tiempo.
       ritmo:     segundos entre un objeto y el siguiente (menos = más objetos).
       velocidad: qué tan rápido caen (1 = cruza la pantalla en un segundo; 0.4 = tranquilo).
       malos:     proporción de piezas defectuosas (0.2 = 2 de cada 10). */
    dificultad: {
      ritmo:     { inicio: 0.8, final: 0.36 },
      velocidad: { inicio: 0.36, final: 0.74 },
      malos:     { inicio: 0.16, final: 0.36 }
    },

    dprMax: 2                    // Límite de nitidez del dibujo (2 es suficiente; 1 = más ligero para equipos modestos)
  },

  /* ---------- NIVELES Y PREMIOS ----------
     El nivel se decide por el puntaje final. Ordena de MAYOR a menor.
       desde:   puntos mínimos para alcanzar el nivel.
       premios: "id" de los premios (de la lista de abajo) que puede recibir ese nivel.
                Si se agotan, se entrega el del nivel inferior. [] = sin premio. */
  niveles: [
    { nombre: 'Experto',  desde: 1500, premios: ['termo'] },
    { nombre: 'Avanzado', desde: 800,  premios: ['libreta'] },
    { nombre: 'Aprendiz', desde: 250,  premios: ['pluma'] }
  ],

  /* existencias: piezas disponibles (null = sin límite).
     peso: probabilidad relativa cuando un nivel tiene varios premios. */
  premios: [
    { id: 'termo',   nombre: 'Termo de acero',    existencias: 20,  peso: 1 },
    { id: 'libreta', nombre: 'Libreta ejecutiva', existencias: 60,  peso: 1 },
    { id: 'pluma',   nombre: 'Pluma metálica',    existencias: 150, peso: 1 }
  ],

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
