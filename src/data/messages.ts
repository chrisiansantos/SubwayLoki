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

/**
 * Cartas y Vales de Cumpleaños para Valentina.
 * Textos diseñados para ser muy bonitos y fáciles de personalizar en un solo archivo.
 */
export const BIRTHDAY_LETTERS: BirthdayLetter[] = [
  {
    id: 'letter_cumple_1',
    numberLabel: 'SOBRE #1',
    title: '¡Feliz Cumpleaños, Valentina!',
    voucherTag: 'CARTA ESPECIAL',
    unlockHint: 'Reclama al llegar a 60 copas en el Camino de Copas',
    unlockMethod: 'trophy',
    requiredTrophies: 60,
    body:
      'Quise regalarte un pedacito de Bucaramanga, de Loki y de ti en 16 bits. Gracias por llenar cada día de risas, energía bonita y momentos que siempre quiero volver a jugar. Que este nuevo año de vida esté lleno de metas cumplidas, paz y aventuras increíbles.',
    signature: 'Con todo mi cariño, para ti.',
  },
  {
    id: 'letter_cafe_2',
    numberLabel: 'SOBRE #2',
    title: 'Vale por Café y Postre en Cabecera',
    voucherTag: 'VALE CANJEABLE',
    unlockHint: 'Reclama al llegar a Sprinter de Cabecera (250 copas)',
    unlockMethod: 'trophy',
    requiredTrophies: 250,
    body:
      'Después de correr tanto escapando de Loki, te ganaste una pausa dulce. Este vale es oficial por un café espectacular y el postre que tú elijas en tu lugar favorito de Bucaramanga. Solo muestra este pantallazo y listo.',
    signature: 'Válido cualquier día que quieras consentirte.',
  },
  {
    id: 'letter_pelis_3',
    numberLabel: 'SOBRE #3',
    title: 'Vale por Tarde de Pelis y Snacks',
    voucherTag: 'VALE CANJEABLE',
    unlockHint: 'Reclama al llegar a 575 copas en el Camino de Copas',
    unlockMethod: 'trophy',
    requiredTrophies: 575,
    body:
      'Tú escoges la película o serie, tú escoges todos los snacks y no se vale quejarse de la elección. Plan cero estrés, manta cómoda y risas aseguradas.',
    signature: 'Aprobado por el Comité Oficial de Loki.',
  },
  {
    id: 'letter_paseo_4',
    numberLabel: 'SOBRE #4',
    title: 'Vale por Paseo VIP con Loki',
    voucherTag: 'VALE ESPECIAL',
    unlockHint: 'Reclama al llegar a 850 copas en el Camino de Copas',
    unlockMethod: 'trophy',
    requiredTrophies: 850,
    body:
      'Un paseo de atardecer sin afanes, con fotos bonitas, helado y galletas premio para el perro más rápido de Bucaramanga. Prometemos que Loki no te tumbará en el parque esta vez.',
    signature: '¡Guau guau! (Loki aprueba este mensaje).',
  },
  {
    id: 'letter_secreta_5',
    numberLabel: 'SOBRE #5',
    title: 'Carta de la Psicóloga Favorita',
    voucherTag: 'CARTA SECRETA',
    unlockHint: 'Completa el logro Trotamundos Bonita (5,000m totales)',
    unlockMethod: 'achievement',
    requiredAchievementId: 'ach_total_dist_5000',
    body:
      'Admiro muchísimo tu vocación, tu disciplina y la forma tan bonita en la que escuchas y cuidas a los demás. Nunca olvides lo valiosa que eres y lo lejos que vas a llegar, dentro y fuera de este juego.',
    signature: 'Siempre orgulloso de ti.',
  },
  {
    id: 'letter_comodin_6',
    numberLabel: 'SOBRE #6',
    title: 'Vale Comodín Dorado de Cumpleaños',
    voucherTag: 'VALE DORADO',
    unlockHint: 'Reclama al superar 1,250 copas',
    unlockMethod: 'trophy',
    requiredTrophies: 1250,
    body:
      '¡Llegaste hasta lo más alto del Camino de Copas! Este es tu Vale Comodín Dorado: puedes canjearlo por un plan sorpresa, una cena especial o un antojo de cumpleaños a tu elección. ¡Tú mandas, Reina de Loki!',
    signature: '¡Feliz cumpleaños, campeona!',
  },
];

export const GAME_MESSAGES = {
  appSubtitle: 'Bucaramanga 16-bit',
  gameOverTaglines: [
    '¡Loki te atrapó a punta de lametazos!',
    'Misión fallida... ¡pero Loki está feliz!',
    '¡Casi te escapas por Cabecera!',
    'Loki encontró su premio favorito: ¡tú!',
    '¡Ese cono era trampa de Loki!',
  ],
  nearMissWords: ['¡CASI!', '¡ROZANDO!', '¡CRACK!', '¡VELOZ!'],
} as const;
