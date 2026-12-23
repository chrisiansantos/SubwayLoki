export interface BirthdayLetter {
  id: string;
  numberLabel: string;
  title: string;
  voucherTag: string;
  unlockHint: string;
  unlockMethod: 'trophy' | 'achievement' | 'starter';
  requiredTrophies?: number;
  requiredAchievementId?: string;
  body: string;
  signature: string;
}

export const BIRTHDAY_LETTERS_TITLE = 'Feliz cumpleaños mi amor';

/**
 * Cartas y Vales de Cumpleaños.
 * Textos diseñados para ser muy bonitos y fáciles de personalizar en un solo archivo.
 */
export const BIRTHDAY_LETTERS: BirthdayLetter[] = [
  {
    id: 'letter_cumple_1',
    numberLabel: 'SOBRE #1',
    title: 'Un juego para siempre',
    voucherTag: 'CARTA ESPECIAL',
    unlockHint: 'Reclama al llegar a 60 copas en el Camino de Copas',
    unlockMethod: 'trophy',
    requiredTrophies: 60,
    body:
      'Quise regalarte un jueguito donde puedas jugar, divertirte y acordarte siempre de mí y de Loki. Un pedacito de nosotros que puedas guardar para siempre, mi vida. TE AMOOO.',
    signature: 'Feliz cumpleaños mi amor.',
  },
  {
    id: 'letter_cafe_2',
    numberLabel: 'SOBRE #2',
    title: 'Cupón para tu postre favorito',
    voucherTag: 'CUPÓN CANJEABLE',
    unlockHint: 'Reclama al llegar a Sprinter de Cabecera (250 copas)',
    unlockMethod: 'trophy',
    requiredTrophies: 250,
    body:
      'Puedes pedirme el postre que más se te antoje, mi amorrr. Si quieres salimos a comerlo juntitos o yo te lo llevo cuando te vea. ¡Tú eliges! 💗',
    signature: 'Válido cuando se te antoje.',
  },
  {
    id: 'letter_pelis_3',
    numberLabel: 'SOBRE #3',
    title: '¡Nos vamos al cine!',
    voucherTag: 'VALE CANJEABLE',
    unlockHint: 'Reclama al llegar a 575 copas en el Camino de Copas',
    unlockMethod: 'trophy',
    requiredTrophies: 575,
    body:
      'Una salida al cine con todo incluido: entradas, crispetas, bebidas y tu combo favorito. Tú eliges la película y yo me encargo del resto, mi vida. 🍿',
    signature: 'Todo listo para nuestra función.',
  },
  {
    id: 'letter_paseo_4',
    numberLabel: 'SOBRE #4',
    title: 'Un regalito para tu pelito',
    voucherTag: 'VALE ESPECIAL',
    unlockHint: 'Reclama al llegar a 850 copas en el Camino de Copas',
    unlockMethod: 'trophy',
    requiredTrophies: 850,
    body:
      'Un regalito especial para consentir ese pelito hermoso que tienes. Porque también me encanta verte feliz y sentirte bonita. 🎀',
    signature: 'Para consentirte siempre.',
  },
  {
    id: 'letter_secreta_5',
    numberLabel: 'SOBRE #5',
    title: 'Un dibujo hecho por mí',
    voucherTag: 'REGALO ESPECIAL',
    unlockHint: 'Completa el logro Trotamundos Bonita (5,000m totales)',
    unlockMethod: 'achievement',
    requiredAchievementId: 'ach_total_dist_5000',
    body:
      '¡Te ganaste un dibujito hecho a mano por mí! Algo que voy a hacer con mucho amor para que tengas un recuerdito mío.',
    signature: 'Hecho con todo mi amor.',
  },
  {
    id: 'letter_comodin_6',
    numberLabel: 'SOBRE #6',
    title: 'Una cita sorpresa',
    voucherTag: 'VALE DORADO',
    unlockHint: 'Reclama al superar 1,250 copas',
    unlockMethod: 'trophy',
    requiredTrophies: 1250,
    body:
      'Una cita planeada por mí, solo para nosotros dos. Tú no tienes que organizar nada, mi amor, solo venir conmigo y disfrutar. Te voy a consentir muchoooo. 🥰',
    signature: '¡Feliz cumpleaños mi amor!',
  },
];

export const GAME_MESSAGES = {
  appSubtitle: '16-bit',
  gameOverTaglines: [
    '¡Loki te atrapó a punta de lametazos!',
    'Misión fallida... ¡pero Loki está feliz!',
    '¡Casi te escapas por Cabecera!',
    'Loki encontró su premio favorito: ¡tú!',
    '¡Ese cono era trampa de Loki!',
  ],
  nearMissWords: ['¡CASI!', '¡ROZANDO!', '¡CRACK!', '¡VELOZ!'],
} as const;
