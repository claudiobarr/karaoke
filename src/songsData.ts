import { Song } from './types';

export const SONGS_CATALOG: Song[] = [
  {
    id: 'chasing-echoes',
    title: 'Chasing the Echoes',
    artist: 'Future Neon',
    genre: 'Synthwave / Pop',
    difficulty: 'Medium',
    duration: 60,
    bpm: 120,
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&auto=format&fit=crop&q=80',
    youtubeId: '8GW6sLrK40k',
    timedLyrics: [
      { time: 2, text: 'Lost in the city of neon lights', textPt: 'Perdido na cidade de luzes de neon', duration: 4 },
      { time: 7, text: 'CHASING THE ECHOES OF TONIGHT', textPt: 'PERSEGUINDO OS ECOS DE HOJE À NOITE', duration: 5 },
      { time: 13, text: 'The stage is calling out my name', textPt: 'O palco está chamando pelo meu nome', duration: 4 },
      { time: 18, text: 'Nothing will ever be the same', textPt: 'Nada mais será como antes', duration: 5 },
      { time: 24, text: 'Feel the vibration in your soul', textPt: 'Sinta a vibração em sua alma', duration: 4 },
      { time: 29, text: 'Lose all your sense of control', textPt: 'Perca todo o seu senso de controle', duration: 5 },
      { time: 35, text: 'We rise above the starry skies', textPt: 'Nós subimos acima dos céus estrelados', duration: 4 },
      { time: 40, text: 'Truth shining clear behind your eyes', textPt: 'A verdade brilha clara por trás dos seus olhos', duration: 5 },
      { time: 46, text: 'Chasing the echoes of tonight!', textPt: 'Perseguindo os ecos de hoje à noite!', duration: 6 },
      { time: 53, text: 'Yes, nothing will be the same!', textPt: 'Sim, nada mais será o mesmo!', duration: 5 }
    ],
    pitchGuide: [
      { time: 2, pitch: 60 }, { time: 3, pitch: 62 }, { time: 4, pitch: 64 }, { time: 5, pitch: 62 },
      { time: 7, pitch: 65 }, { time: 9, pitch: 67 }, { time: 10, pitch: 69 }, { time: 11, pitch: 67 },
      { time: 13, pitch: 60 }, { time: 14, pitch: 62 }, { time: 15, pitch: 64 }, { time: 16, pitch: 62 },
      { time: 18, pitch: 65 }, { time: 20, pitch: 67 }, { time: 21, pitch: 69 }, { time: 22, pitch: 71 },
      { time: 24, pitch: 62 }, { time: 26, pitch: 64 }, { time: 27, pitch: 65 }, { time: 28, pitch: 64 },
      { time: 29, pitch: 67 }, { time: 31, pitch: 69 }, { time: 32, pitch: 71 }, { time: 33, pitch: 69 },
      { time: 35, pitch: 64 }, { time: 37, pitch: 65 }, { time: 38, pitch: 67 }, { time: 39, pitch: 65 },
      { time: 40, pitch: 69 }, { time: 42, pitch: 71 }, { time: 43, pitch: 72 }, { time: 44, pitch: 71 },
      { time: 46, pitch: 72 }, { time: 48, pitch: 74 }, { time: 50, pitch: 72 }, { time: 51, pitch: 69 },
      { time: 53, pitch: 67 }, { time: 55, pitch: 65 }, { time: 57, pitch: 64 }, { time: 58, pitch: 60 }
    ]
  },
  {
    id: 'neon-lights',
    title: 'Neon Lights',
    artist: 'Glitch Cyber',
    genre: 'EDM / Dance',
    difficulty: 'Easy',
    duration: 60,
    bpm: 128,
    coverUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=400&auto=format&fit=crop&q=80',
    youtubeId: 'ALZHF5Uuv_Y',
    timedLyrics: [
      { time: 2, text: 'Electric sparks inside my head', textPt: 'Faíscas elétricas dentro da minha cabeça', duration: 4 },
      { time: 7, text: 'Believe in every word you said', textPt: 'Acredite em cada palavra que você disse', duration: 4 },
      { time: 12, text: 'We run the night we break the rules', textPt: 'Nós comandamos a noite, quebramos as regras', duration: 4 },
      { time: 17, text: 'No longer playing by their tools', textPt: 'Não jogamos mais com as ferramentas deles', duration: 4 },
      { time: 22, text: 'Ignite the fire we feel within', textPt: 'Acenda o fogo que sentimos por dentro', duration: 4 },
      { time: 27, text: 'Now let the tournament begin', textPt: 'Agora deixe o torneio começar', duration: 4 },
      { time: 32, text: 'Electric sparks are on the stage', textPt: 'Faíscas elétricas estão no palco', duration: 4 },
      { time: 37, text: 'Our voices turning up the page', textPt: 'Nossas vozes virando a página', duration: 4 },
      { time: 42, text: 'WE RUN THE NIGHT!', textPt: 'NÓS COMANDAMOS A NOITE!', duration: 4 },
      { time: 47, text: 'WE BREAK THE RULES!', textPt: 'NÓS QUEBRAMOS AS REGRAS!', duration: 4 },
      { time: 52, text: 'Neon lights will guide us home', textPt: 'Luzes de neon nos guiarão até em casa', duration: 6 }
    ],
    pitchGuide: [
      { time: 2, pitch: 57 }, { time: 3, pitch: 57 }, { time: 4, pitch: 59 }, { time: 5, pitch: 60 },
      { time: 7, pitch: 59 }, { time: 8, pitch: 59 }, { time: 9, pitch: 60 }, { time: 10, pitch: 62 },
      { time: 12, pitch: 60 }, { time: 13, pitch: 60 }, { time: 14, pitch: 62 }, { time: 15, pitch: 64 },
      { time: 17, pitch: 62 }, { time: 18, pitch: 62 }, { time: 19, pitch: 64 }, { time: 20, pitch: 60 },
      { time: 22, pitch: 64 }, { time: 23, pitch: 64 }, { time: 24, pitch: 65 }, { time: 25, pitch: 67 },
      { time: 27, pitch: 65 }, { time: 28, pitch: 65 }, { time: 29, pitch: 67 }, { time: 30, pitch: 69 },
      { time: 32, pitch: 67 }, { time: 33, pitch: 67 }, { time: 34, pitch: 69 }, { time: 35, pitch: 71 },
      { time: 37, pitch: 69 }, { time: 38, pitch: 69 }, { time: 39, pitch: 71 }, { time: 40, pitch: 72 },
      { time: 42, pitch: 72 }, { time: 44, pitch: 72 }, { time: 45, pitch: 71 }, { time: 46, pitch: 69 },
      { time: 47, pitch: 71 }, { time: 49, pitch: 71 }, { time: 50, pitch: 69 }, { time: 51, pitch: 67 },
      { time: 52, pitch: 67 }, { time: 54, pitch: 65 }, { time: 56, pitch: 64 }, { time: 58, pitch: 60 }
    ]
  },
  {
    id: 'midnight-symphony',
    title: 'Midnight Symphony',
    artist: 'Luna Eclipse',
    genre: 'Smooth Ballad',
    difficulty: 'Hard',
    duration: 60,
    bpm: 85,
    coverUrl: 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=400&auto=format&fit=crop&q=80',
    youtubeId: '450p7gOxZqI',
    timedLyrics: [
      { time: 2, text: 'The quiet rain begins to fall', textPt: 'A chuva mansa começa a cair', duration: 5 },
      { time: 8, text: 'Our shadows dancing on the wall', textPt: 'Nossas sombras dançando na parede', duration: 5 },
      { time: 14, text: 'A symphony in shades of blue', textPt: 'Uma sinfonia em tons de azul', duration: 5 },
      { time: 20, text: 'I\'m singing every note for you', textPt: 'Estou cantando cada nota para você', duration: 5 },
      { time: 26, text: 'Our souls collide in quiet space', textPt: 'Nossas almas colidem no espaço silencioso', duration: 5 },
      { time: 32, text: 'No shadow can replace your face', textPt: 'Nenhuma sombra pode substituir seu rosto', duration: 5 },
      { time: 38, text: 'Hear the echo in the deep', textPt: 'Ouça o eco nas profundezas', duration: 5 },
      { time: 44, text: 'The promises we chose to keep', textPt: 'As promessas que escolhemos manter', duration: 5 },
      { time: 50, text: 'Singing every note...', textPt: 'Cantando cada nota...', duration: 4 },
      { time: 55, text: 'For you, only you', textPt: 'Para você, apenas você', duration: 4 }
    ],
    pitchGuide: [
      { time: 2, pitch: 58 }, { time: 4, pitch: 61 }, { time: 5, pitch: 63 }, { time: 6, pitch: 65 },
      { time: 8, pitch: 61 }, { time: 10, pitch: 63 }, { time: 11, pitch: 65 }, { time: 12, pitch: 68 },
      { time: 14, pitch: 65 }, { time: 16, pitch: 68 }, { time: 17, pitch: 70 }, { time: 18, pitch: 72 },
      { time: 20, pitch: 68 }, { time: 22, pitch: 70 }, { time: 23, pitch: 72 }, { time: 24, pitch: 75 },
      { time: 26, pitch: 63 }, { time: 28, pitch: 65 }, { time: 29, pitch: 68 }, { time: 30, pitch: 65 },
      { time: 32, pitch: 65 }, { time: 34, pitch: 68 }, { time: 35, pitch: 70 }, { time: 36, pitch: 68 },
      { time: 38, pitch: 68 }, { time: 40, pitch: 70 }, { time: 41, pitch: 72 }, { time: 42, pitch: 70 },
      { time: 44, pitch: 70 }, { time: 46, pitch: 72 }, { time: 47, pitch: 75 }, { time: 48, pitch: 72 },
      { time: 50, pitch: 75 }, { time: 52, pitch: 77 }, { time: 53, pitch: 75 }, { time: 54, pitch: 72 },
      { time: 55, pitch: 72 }, { time: 57, pitch: 70 }, { time: 58, pitch: 68 }, { time: 59, pitch: 65 }
    ]
  }
];
