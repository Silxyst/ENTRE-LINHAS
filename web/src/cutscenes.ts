import type { SceneAtmosphere } from './audio';
import type { Gender } from './types';
import type { NpcId, WorldEnvironment, WorldNpcSpec } from './world2d';

export type CutsceneId =
  | 'cs_opening_westbridge'
  | 'cs_mother_morning'
  | 'cs_sister_arrival'
  | 'cs_father_arrival'
  | 'cs_family_dinner'
  | 'cs_leaving_home'
  | 'cs_walk_to_college'
  | 'cs_offscreen_home'
  | 'cs_evening_reflection'
  | 'cs_a2_week2_morning'
  | 'cs_a2_maya_arrival'
  | 'cs_a2_college_ethan'
  | 'cs_a2_offscreen_college'
  | 'cs_a2_evening_edge'
  | 'cs_a3_corridor_arrival'
  | 'cs_a3_riverside_walk'
  | 'cs_a3_offscreen_corridor'
  | 'cs_a3_late_night_bedroom'
  | 'cs_dream_fall_asleep'
  | 'cs_dream_morph_corridor'
  | 'cs_a4_notebook_morning'
  | 'cs_a4_street_echo'
  | 'cs_a4_crooked_frame'
  | 'cs_a5_nail_in_wall'
  | 'cs_a5_corridor_and_yard'
  | 'cs_a5_mirror_dread'
  | 'cs_a6_parents_hush'
  | 'cs_a6_corridor_whispers'
  | 'cs_a6_locked_door_steps'
  | 'cs_a7_sister_morning'
  | 'cs_a7_park_dusk_walk'
  | 'cs_a7_dusk_dinner'
  | 'cs_a7_midnight_knock'
  | 'cs_a8_midnight_door'
  | 'cs_a8_rain_reunion'
  | 'cs_a11_dusk_temptation'
  | 'cs_a14_betrayal_rain'
  | 'cs_a16_clock_loop'
  | 'cs_a17_grandma_call'
  | 'cs_a20_corridor_return'
  | 'cs_a20_arthur_closed_door'
  | 'cs_a24_final_confrontation'
  | 'cs_a25_ending_dawn';

export interface CutsceneActorMove {
  id: 'protagonist' | NpcId;
  startX?: number;
  startFacing?: 1 | -1;
  moveToX?: number;
  speedScale?: number;
}

export interface CutsceneBeat {
  durationMs: number;
  env?: WorldEnvironment;
  atmosphere?: SceneAtmosphere;
  cameraZoom?: number;
  cameraFocusX?: number | null;
  npcs?: WorldNpcSpec[];
  actors?: CutsceneActorMove[];
  audioCue?: 'dread' | 'glitch' | 'warmth' | 'knock' | 'swell';
  subtitle: (gender: Gender) => string;
}

export interface CutsceneDefinition {
  id: CutsceneId;
  beats: CutsceneBeat[];
}

export const CUTSCENES: Record<CutsceneId, CutsceneDefinition> = {
  cs_opening_westbridge: {
    id: 'cs_opening_westbridge',
    beats: [
      {
        durationMs: 5000,
        env: 'living_room',
        atmosphere: 'warm-morning',
        cameraFocusX: -2.4,
        cameraZoom: 1.07,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: 3.8,
            startFacing: -1,
            moveToX: -0.8,
            speedScale: 0.4,
          },
        ],
        subtitle: () =>
          'Westbridge, outono. Primeiro dia numa casa com cheiro de papelão e tinta fria.',
      },
      {
        durationMs: 5000,
        cameraFocusX: null,
        cameraZoom: 1.03,
        subtitle: (_gender: Gender) =>
          'Três malas no quarto, duas canecas na mesa e uma cidade inteira lá fora.',
      },
      {
        durationMs: 4400,
        cameraFocusX: null,
        cameraZoom: 1.0,
        subtitle: () => '',
      },
    ],
  },

  cs_mother_morning: {
    id: 'cs_mother_morning',
    beats: [
      {
        durationMs: 4500,
        env: 'living_room',
        atmosphere: 'warm-morning',
        cameraFocusX: 2.0,
        cameraZoom: 1.06,
        npcs: [{ id: 'mother', x: 4.8, z: -0.25, active: false }],
        actors: [
          {
            id: 'protagonist',
            startX: -1.1,
            startFacing: 1,
          },
          {
            id: 'mother',
            startX: 4.8,
            startFacing: -1,
            moveToX: 1.65,
            speedScale: 0.38,
          },
        ],
        subtitle: () =>
          'Passos rápidos na escada quebram o silêncio da sala.',
      },
      {
        durationMs: 4400,
        cameraFocusX: 0.25,
        cameraZoom: 1.02,
        subtitle: () =>
          'Ela já está no ritmo de sempre antes mesmo das nove.',
      },
    ],
  },

  cs_sister_arrival: {
    id: 'cs_sister_arrival',
    beats: [
      {
        durationMs: 4600,
        env: 'living_room',
        atmosphere: 'warm-morning',
        cameraFocusX: -2.2,
        cameraZoom: 1.06,
        npcs: [{ id: 'sister', x: -4.8, z: -0.25, active: false }],
        actors: [
          {
            id: 'protagonist',
            startX: 0.5,
            startFacing: -1,
          },
          {
            id: 'sister',
            startX: -4.8,
            startFacing: 1,
            moveToX: -2.1,
            speedScale: 0.34,
          },
        ],
        subtitle: () =>
          'Fones no pescoço, passo arrastado e a cara de quem não queria estar ali.',
      },
    ],
  },

  cs_leaving_home: {
    id: 'cs_leaving_home',
    beats: [
      {
        durationMs: 4400,
        env: 'living_room',
        atmosphere: 'warm-morning',
        cameraFocusX: null,
        cameraZoom: 1.05,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: 0.2,
            startFacing: 1,
            moveToX: 4.4,
            speedScale: 0.48,
          },
        ],
        subtitle: () =>
          'Casaco fechado, mochila no ombro e a porta da frente.',
      },
      {
        durationMs: 4400,
        env: 'westbridge_street',
        atmosphere: 'overcast-street',
        cameraFocusX: null,
        cameraZoom: 1.03,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -4.2,
            startFacing: 1,
            moveToX: -1.6,
            speedScale: 0.42,
          },
        ],
        subtitle: () =>
          'Lá fora, o ar frio cheira a asfalto molhado e folhas de outono.',
      },
    ],
  },

  cs_walk_to_college: {
    id: 'cs_walk_to_college',
    beats: [
      {
        durationMs: 5400,
        env: 'westbridge_street',
        atmosphere: 'overcast-street',
        cameraZoom: 1.05,
        cameraFocusX: null,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -3.8,
            startFacing: 1,
            moveToX: 3.8,
            speedScale: 0.66,
          },
        ],
        subtitle: () =>
          'A High Street vai direto até o College entre vitrines acesas e gente apressada.',
      },
      {
        durationMs: 5000,
        env: 'college',
        atmosphere: 'autumn-college',
        cameraZoom: 1.02,
        cameraFocusX: null,
        npcs: [{ id: 'olivia', x: 2.1, z: -0.25, active: false }],
        actors: [
          {
            id: 'protagonist',
            startX: -3.8,
            startFacing: 1,
            moveToX: -1.2,
            speedScale: 0.46,
          },
        ],
        subtitle: () =>
          'O portão do Westbridge Sixth Form College já está aberto.',
      },
    ],
  },

  cs_offscreen_home: {
    id: 'cs_offscreen_home',
    beats: [
      {
        durationMs: 4800,
        env: 'living_room',
        atmosphere: 'quiet-offscreen',
        cameraFocusX: 0.0,
        cameraZoom: 1.06,
        npcs: [
          { id: 'mother', x: 2.6, z: -0.25, active: false },
          { id: 'sister', x: -2.6, z: -0.25, active: false },
        ],
        actors: [
          {
            id: 'mother',
            startX: 2.6,
            startFacing: -1,
            moveToX: 0.9,
            speedScale: 0.27,
          },
          {
            id: 'sister',
            startX: -2.6,
            startFacing: 1,
            moveToX: -1.1,
            speedScale: 0.26,
          },
        ],
        subtitle: () =>
          'De volta à casa em Westbridge, a sala fica quieta depois das nove.',
      },
    ],
  },

  cs_evening_reflection: {
    id: 'cs_evening_reflection',
    beats: [
      {
        durationMs: 5200,
        env: 'living_room_night',
        atmosphere: 'subtle-aura',
        cameraZoom: 1.08,
        cameraFocusX: -1.4,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: 1.5,
            startFacing: -1,
            moveToX: -1.6,
            speedScale: 0.3,
          },
        ],
        subtitle: () =>
          'Anoiteceu cedo, e a casa inteira já parece mais quieta.',
      },
      {
        durationMs: 5600,
        cameraZoom: 1.11,
        cameraFocusX: -1.6,
        subtitle: () =>
          'A chuva parou de fazer barulho por um segundo. Só o vidro escuro na frente.',
      },
      {
        durationMs: 4400,
        cameraZoom: 1.03,
        cameraFocusX: null,
        subtitle: () => '',
      },
    ],
  },

  cs_a2_week2_morning: {
    id: 'cs_a2_week2_morning',
    beats: [
      {
        durationMs: 5200,
        env: 'living_room',
        atmosphere: 'warm-morning',
        cameraFocusX: -0.2,
        cameraZoom: 1.05,
        npcs: [{ id: 'sister', x: 1.8, z: -0.25, active: false }],
        actors: [
          {
            id: 'protagonist',
            startX: -2.2,
            startFacing: 1,
            moveToX: -0.4,
            speedScale: 0.38,
          },
          {
            id: 'sister',
            startX: 1.8,
            startFacing: -1,
          },
        ],
        subtitle: () =>
          'Segunda semana em Westbridge. Metade das caixas sumiu do corredor, mas a casa ainda ecoa um pouco vazia.',
      },
    ],
  },

  cs_a2_college_ethan: {
    id: 'cs_a2_college_ethan',
    beats: [
      {
        durationMs: 5600,
        env: 'college',
        atmosphere: 'autumn-college',
        cameraFocusX: 0.35,
        cameraZoom: 1.04,
        npcs: [
          { id: 'olivia', x: 1.2, z: -0.25, active: false },
          { id: 'ethan', x: 3.8, z: -0.25, active: false },
        ],
        actors: [
          {
            id: 'protagonist',
            startX: -3.8,
            startFacing: 1,
            moveToX: -1.4,
            speedScale: 0.42,
          },
          {
            id: 'olivia',
            startX: 1.2,
            startFacing: 1,
          },
          {
            id: 'ethan',
            startX: 3.8,
            startFacing: -1,
            moveToX: 2.3,
            speedScale: 0.38,
          },
        ],
        subtitle: () =>
          'Terça de manhã no pátio do College. Os mesmos grupos de sempre, e duas caras que já não parecem totalmente estranhas.',
      },
    ],
  },

  cs_a2_offscreen_college: {
    id: 'cs_a2_offscreen_college',
    beats: [
      {
        durationMs: 5200,
        env: 'college',
        atmosphere: 'quiet-offscreen',
        cameraFocusX: 0.1,
        cameraZoom: 1.06,
        npcs: [
          { id: 'olivia', x: -0.8, z: -0.25, active: false },
          { id: 'ethan', x: 2.4, z: -0.25, active: false },
        ],
        actors: [
          {
            id: 'protagonist',
            startX: 8.5,
            startFacing: -1,
          },
          {
            id: 'olivia',
            startX: -0.8,
            startFacing: 1,
          },
          {
            id: 'ethan',
            startX: 2.4,
            startFacing: -1,
            moveToX: 0.9,
            speedScale: 0.3,
          },
        ],
        subtitle: () =>
          'Mais tarde, no pátio quase vazio do College, antes do portão fechar.',
      },
    ],
  },

  cs_a2_evening_edge: {
    id: 'cs_a2_evening_edge',
    beats: [
      {
        durationMs: 4800,
        env: 'living_room_night',
        atmosphere: 'subtle-aura',
        cameraZoom: 1.07,
        cameraFocusX: -1.1,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: 1.1,
            startFacing: -1,
            moveToX: -1.6,
            speedScale: 0.3,
          },
        ],
        subtitle: () =>
          'Terça à noite. O barulho da rua some cedo por aqui.',
      },
      {
        durationMs: 4400,
        cameraZoom: 1.11,
        cameraFocusX: -1.6,
        subtitle: () => '',
      },
    ],
  },

  cs_a3_corridor_arrival: {
    id: 'cs_a3_corridor_arrival',
    beats: [
      {
        durationMs: 5200,
        env: 'college_corridor',
        atmosphere: 'autumn-college',
        cameraFocusX: -0.2,
        cameraZoom: 1.04,
        npcs: [{ id: 'chloe', x: 2.0, z: -0.25, active: false }],
        actors: [
          {
            id: 'protagonist',
            startX: -2.4,
            startFacing: 1,
            moveToX: -1.2,
            speedScale: 0.36,
          },
          {
            id: 'chloe',
            startX: 2.0,
            startFacing: -1,
          },
        ],
        subtitle: () =>
          'Segunda de manhã no corredor dos armários. O barulho das aulas parece mais alto depois de um domingo inteiro no quarto.',
      },
    ],
  },

  cs_a3_riverside_walk: {
    id: 'cs_a3_riverside_walk',
    beats: [
      {
        durationMs: 5400,
        env: 'riverside_park',
        atmosphere: 'overcast-street',
        cameraFocusX: null,
        cameraZoom: 1.04,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -3.8,
            startFacing: 1,
            moveToX: -1.0,
            speedScale: 0.38,
          },
        ],
        subtitle: () =>
          'Quarta à tarde no Riverside Park. A trilha de cascalho molhado margeia o rio até a ponte de pedra.',
      },
    ],
  },

  cs_a3_offscreen_corridor: {
    id: 'cs_a3_offscreen_corridor',
    beats: [
      {
        durationMs: 5200,
        env: 'college_corridor',
        atmosphere: 'quiet-offscreen',
        cameraFocusX: 0.05,
        cameraZoom: 1.06,
        npcs: [
          { id: 'noah', x: -2.2, z: -0.25, active: false },
          { id: 'olivia', x: 0.95, z: -0.25, active: false },
        ],
        actors: [
          {
            id: 'protagonist',
            startX: 8.5,
            startFacing: -1,
          },
          {
            id: 'noah',
            startX: -2.2,
            startFacing: 1,
            moveToX: -0.9,
            speedScale: 0.28,
          },
          {
            id: 'olivia',
            startX: 0.95,
            startFacing: -1,
          },
        ],
        subtitle: () =>
          'Mais tarde, no corredor quase vazio do College, depois da última aula.',
      },
    ],
  },

  cs_a3_late_night_bedroom: {
    id: 'cs_a3_late_night_bedroom',
    beats: [
      {
        durationMs: 5400,
        env: 'bedroom_night',
        atmosphere: 'subtle-aura',
        cameraZoom: 1.06,
        cameraFocusX: 0.2,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: 1.6,
            startFacing: -1,
            moveToX: -0.9,
            speedScale: 0.3,
          },
        ],
        subtitle: () =>
          'Sexta à noite. A chuva volta no telhado antes mesmo de apagar o abajur.',
      },
      {
        durationMs: 4600,
        cameraZoom: 1.11,
        cameraFocusX: -0.9,
        subtitle: () => '',
      },
    ],
  },

  cs_dream_fall_asleep: {
    id: 'cs_dream_fall_asleep',
    beats: [
      {
        durationMs: 4800,
        env: 'bedroom_night',
        atmosphere: 'subtle-aura',
        cameraZoom: 1.07,
        cameraFocusX: -0.9,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -0.9,
            startFacing: -1,
          },
        ],
        subtitle: () =>
          'O quarto escurece devagar enquanto a chuva lá fora continua no mesmo ritmo.',
      },
      {
        durationMs: 4800,
        env: 'westbridge_street_night',
        atmosphere: 'dream-night' as SceneAtmosphere,
        cameraZoom: 1.03,
        cameraFocusX: null,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -2.6,
            startFacing: 1,
            moveToX: -1.4,
            speedScale: 0.28,
          },
        ],
        subtitle: () =>
          'Sem corte entre o sono e o passo, o chão sob os pés já é o asfalto molhado de Westbridge.',
      },
    ],
  },

  cs_dream_morph_corridor: {
    id: 'cs_dream_morph_corridor',
    beats: [
      {
        durationMs: 4800,
        env: 'westbridge_street_night',
        atmosphere: 'dream-night' as SceneAtmosphere,
        cameraZoom: 1.05,
        cameraFocusX: null,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: 1.0,
            startFacing: 1,
            moveToX: 3.4,
            speedScale: 0.3,
          },
        ],
        subtitle: () =>
          'A rua vazia vai perdendo a esquina sob os postes frios, sem nenhuma porta aberta.',
      },
      {
        durationMs: 4800,
        env: 'college_corridor',
        atmosphere: 'dream-night' as SceneAtmosphere,
        cameraZoom: 1.06,
        cameraFocusX: 0.2,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -2.4,
            startFacing: 1,
            moveToX: -1.4,
            speedScale: 0.28,
          },
        ],
        subtitle: () =>
          'As vitrines se fecham num corredor comprido demais, de portas travadas e relógio parado.',
      },
    ],
  },

  cs_father_arrival: {
    id: 'cs_father_arrival',
    beats: [
      {
        durationMs: 4400,
        env: 'living_room',
        atmosphere: 'warm-morning',
        cameraFocusX: 1.0,
        cameraZoom: 1.06,
        npcs: [{ id: 'father', x: 3.6, z: -0.25, active: false }],
        actors: [
          {
            id: 'protagonist',
            startX: -1.0,
            startFacing: 1,
          },
          {
            id: 'father',
            startX: 3.6,
            startFacing: -1,
            moveToX: 1.75,
            speedScale: 0.36,
          },
        ],
        audioCue: 'warmth',
        subtitle: () =>
          'A porta da frente bate devagar. Ele entra trazendo pão morno da padaria e dois adaptadores na sacola.',
      },
      {
        durationMs: 3800,
        cameraFocusX: 0.35,
        cameraZoom: 1.03,
        subtitle: () =>
          'Cheiro de chuva no casaco dele e de casa nova ainda tentando parecer nossa.',
      },
    ],
  },

  cs_family_dinner: {
    id: 'cs_family_dinner',
    beats: [
      {
        durationMs: 4500,
        env: 'living_room_night',
        atmosphere: 'warm-morning',
        cameraFocusX: -0.35,
        cameraZoom: 1.05,
        npcs: [
          { id: 'mother', x: -1.85, z: -0.25, active: false },
          { id: 'father', x: 1.95, z: -0.25, active: false },
        ],
        actors: [
          {
            id: 'mother',
            startX: -1.85,
            startFacing: 1,
          },
          {
            id: 'father',
            startX: 1.95,
            startFacing: -1,
          },
          {
            id: 'protagonist',
            startX: -3.1,
            startFacing: 1,
            moveToX: -0.15,
            speedScale: 0.34,
          },
        ],
        audioCue: 'swell',
        subtitle: () =>
          'Sete e meia da noite. Só a luz baixa do abajur ilumina a mesa posta pela primeira vez.',
      },
      {
        durationMs: 3900,
        cameraFocusX: 0.0,
        cameraZoom: 1.02,
        subtitle: () =>
          'Pratos quentes, vozes baixas e a sensação rara de que o dia inteiro cabe na sala.',
      },
    ],
  },

  cs_a2_maya_arrival: {
    id: 'cs_a2_maya_arrival',
    beats: [
      {
        durationMs: 4400,
        env: 'westbridge_street',
        atmosphere: 'overcast-street',
        cameraFocusX: -0.25,
        cameraZoom: 1.06,
        npcs: [{ id: 'maya', x: 0.65, z: -0.25, active: false }],
        actors: [
          {
            id: 'protagonist',
            startX: -3.2,
            startFacing: 1,
            moveToX: -0.95,
            speedScale: 0.38,
          },
          {
            id: 'maya',
            startX: 0.65,
            startFacing: -1,
          },
        ],
        audioCue: 'warmth',
        subtitle: () =>
          'Debaixo da chuva fina da High Street, Maya espera quieta sob o toldo com o caderno contra o casaco.',
      },
      {
        durationMs: 3800,
        cameraFocusX: -0.15,
        cameraZoom: 1.09,
        subtitle: () =>
          'Ela ergue os olhos antes mesmo de o passo chegar perto da calçada.',
      },
    ],
  },

  cs_a4_notebook_morning: {
    id: 'cs_a4_notebook_morning',
    beats: [
      {
        durationMs: 4300,
        env: 'bedroom',
        atmosphere: 'subtle-aura',
        cameraFocusX: 0.6,
        cameraZoom: 1.04,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -1.4,
            startFacing: 1,
            moveToX: 2.4,
            speedScale: 0.36,
          },
        ],
        subtitle: () =>
          'Manhã parada no quarto. Da cama até a escrivaninha, o piso frio não range como ontem.',
      },
      {
        durationMs: 4100,
        cameraFocusX: 2.4,
        cameraZoom: 1.1,
        audioCue: 'glitch',
        subtitle: () =>
          'O caderno aberto tem uma linha inteira escrita com uma letra que não lembra a própria mão.',
      },
    ],
  },

  cs_a4_street_echo: {
    id: 'cs_a4_street_echo',
    beats: [
      {
        durationMs: 4400,
        env: 'westbridge_street',
        atmosphere: 'overcast-street',
        cameraFocusX: -1.4,
        cameraZoom: 1.06,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -3.4,
            startFacing: 1,
            moveToX: -1.2,
            speedScale: 0.36,
          },
        ],
        audioCue: 'swell',
        subtitle: () =>
          'Pela High Street molhada, o vidro da vitrine devolve um reflexo meio atrasado no passo.',
      },
      {
        durationMs: 3800,
        cameraFocusX: -1.2,
        cameraZoom: 1.09,
        subtitle: () =>
          'Por meio segundo, parece que a rua inteira repetiu um gesto antes mesmo de acontecer.',
      },
    ],
  },

  cs_a4_crooked_frame: {
    id: 'cs_a4_crooked_frame',
    beats: [
      {
        durationMs: 4200,
        env: 'westbridge_street_night',
        atmosphere: 'overcast-street',
        cameraFocusX: 0.1,
        cameraZoom: 1.04,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -2.8,
            startFacing: 1,
            moveToX: 1.8,
            speedScale: 0.42,
          },
        ],
        subtitle: () =>
          'A volta para casa corta a chuva noturna de Westbridge sob postes úmidos e calçadas vazias.',
      },
      {
        durationMs: 4600,
        env: 'living_room_settled',
        atmosphere: 'subtle-aura',
        cameraFocusX: 1.5,
        cameraZoom: 1.12,
        npcs: [{ id: 'mother', x: 3.5, z: -0.25, active: false }],
        actors: [
          {
            id: 'protagonist',
            startX: -2.8,
            startFacing: 1,
            moveToX: -0.6,
            speedScale: 0.36,
          },
          {
            id: 'mother',
            startX: 3.5,
            startFacing: -1,
            moveToX: 2.0,
            speedScale: 0.34,
          },
        ],
        audioCue: 'dread',
        subtitle: () =>
          'Na sala, o quadro na parede está pendurado torto — exatamente do jeito que ninguém tocou.',
      },
    ],
  },

  cs_a5_nail_in_wall: {
    id: 'cs_a5_nail_in_wall',
    beats: [
      {
        durationMs: 4200,
        env: 'living_room',
        atmosphere: 'subtle-aura',
        cameraFocusX: -0.8,
        cameraZoom: 1.04,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -2.6,
            startFacing: 1,
            moveToX: -0.5,
            speedScale: 0.34,
          },
        ],
        subtitle: () =>
          'De manhã, a sala está clara demais e silenciosa demais antes de qualquer outra pessoa descer.',
      },
      {
        durationMs: 4100,
        cameraFocusX: 0.5,
        cameraZoom: 1.09,
        audioCue: 'glitch',
        subtitle: () =>
          'Na parede clara, não há mais moldura nenhuma — só o prego nu espetado no gesso.',
      },
    ],
  },

  cs_a5_corridor_and_yard: {
    id: 'cs_a5_corridor_and_yard',
    beats: [
      {
        durationMs: 4600,
        env: 'college_corridor',
        atmosphere: 'autumn-college',
        cameraFocusX: -0.35,
        cameraZoom: 1.08,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -2.3,
            startFacing: 1,
            moveToX: 1.4,
            speedScale: 0.34,
          },
        ],
        audioCue: 'swell',
        subtitle: () =>
          'O corredor do College parece mais comprido que ontem, e cada passo acorda o mesmo eco do sonho.',
      },
      {
        durationMs: 3800,
        cameraFocusX: 1.4,
        cameraZoom: 1.11,
        subtitle: () =>
          'Lá fora, o pátio cinzento espera por trás das portas duplas como se nada tivesse mudado.',
      },
    ],
  },

  cs_a5_mirror_dread: {
    id: 'cs_a5_mirror_dread',
    beats: [
      {
        durationMs: 4200,
        env: 'westbridge_street_night',
        atmosphere: 'overcast-street',
        cameraFocusX: -0.4,
        cameraZoom: 1.04,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -3.0,
            startFacing: 1,
            moveToX: 1.6,
            speedScale: 0.4,
          },
        ],
        subtitle: () =>
          'Na rua escura, os postes refletem poças paradas até a esquina de casa.',
      },
      {
        durationMs: 4600,
        env: 'bedroom_night',
        atmosphere: 'subtle-aura',
        cameraFocusX: 0.1,
        cameraZoom: 1.14,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -1.8,
            startFacing: 1,
            moveToX: 0.1,
            speedScale: 0.32,
          },
        ],
        audioCue: 'dread',
        subtitle: () =>
          'Diante do espelho do quarto, a respiração para antes que o vidro devolva o movimento.',
      },
    ],
  },

  cs_a6_parents_hush: {
    id: 'cs_a6_parents_hush',
    beats: [
      {
        durationMs: 4400,
        env: 'living_room',
        atmosphere: 'subtle-aura',
        cameraFocusX: -0.35,
        cameraZoom: 1.05,
        npcs: [
          { id: 'mother', x: -1.85, z: -0.25, active: false },
          { id: 'father', x: 1.95, z: -0.25, active: false },
        ],
        actors: [
          {
            id: 'mother',
            startX: -1.85,
            startFacing: 1,
          },
          {
            id: 'father',
            startX: 1.95,
            startFacing: -1,
          },
          {
            id: 'protagonist',
            startX: -3.2,
            startFacing: 1,
            moveToX: -0.15,
            speedScale: 0.36,
          },
        ],
        audioCue: 'glitch',
        subtitle: () =>
          'Vozes baixas cruzam a sala até o segundo em que os pés aparecem no vão da porta.',
      },
      {
        durationMs: 3900,
        cameraFocusX: 0.0,
        cameraZoom: 1.09,
        subtitle: () =>
          'Os dois cortam a frase no meio ao mesmo tempo, deixando o silêncio pesado demais.',
      },
    ],
  },

  cs_a6_corridor_whispers: {
    id: 'cs_a6_corridor_whispers',
    beats: [
      {
        durationMs: 4500,
        env: 'college_corridor',
        atmosphere: 'autumn-college',
        cameraFocusX: -0.3,
        cameraZoom: 1.08,
        npcs: [
          { id: 'chloe', x: -1.85, z: -0.25, active: false },
          { id: 'noah', x: 1.85, z: -0.25, active: false },
        ],
        actors: [
          {
            id: 'chloe',
            startX: -1.85,
            startFacing: 1,
          },
          {
            id: 'noah',
            startX: 1.85,
            startFacing: -1,
          },
          {
            id: 'protagonist',
            startX: -2.3,
            startFacing: 1,
            moveToX: 0.05,
            speedScale: 0.32,
          },
        ],
        audioCue: 'dread',
        subtitle: () =>
          'Perto dos armários do College, Chloe e Noah baixam o tom assim que o corredor estreita.',
      },
      {
        durationMs: 3800,
        cameraFocusX: 0.05,
        cameraZoom: 1.1,
        subtitle: () =>
          'Os olhares acompanham de lado sem ninguém dizer uma palavra inteira em voz alta.',
      },
    ],
  },

  cs_a6_locked_door_steps: {
    id: 'cs_a6_locked_door_steps',
    beats: [
      {
        durationMs: 4400,
        env: 'bedroom_night',
        atmosphere: 'subtle-aura',
        cameraFocusX: -1.4,
        cameraZoom: 1.06,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: 1.2,
            startFacing: -1,
            moveToX: -2.1,
            speedScale: 0.34,
          },
        ],
        subtitle: () =>
          'Passos curtos até a porta branca à esquerda. A chave gira por dentro com um estalo seco.',
      },
      {
        durationMs: 4200,
        cameraFocusX: 1.2,
        cameraZoom: 1.13,
        actors: [
          {
            id: 'protagonist',
            startX: -2.1,
            startFacing: 1,
          },
        ],
        audioCue: 'dread',
        subtitle: () =>
          'Do outro lado do quarto, a janela molhada devolve só a escuridão do quintal.',
      },
    ],
  },

  cs_a7_sister_morning: {
    id: 'cs_a7_sister_morning',
    beats: [
      {
        durationMs: 4400,
        env: 'living_room',
        atmosphere: 'quiet-offscreen',
        cameraFocusX: 0.3,
        cameraZoom: 1.06,
        npcs: [{ id: 'sister', x: 1.8, z: -0.25, active: false }],
        actors: [
          {
            id: 'sister',
            startX: 1.8,
            startFacing: -1,
          },
          {
            id: 'protagonist',
            startX: -2.6,
            startFacing: 1,
            moveToX: -0.4,
            speedScale: 0.32,
          },
        ],
        audioCue: 'swell',
        subtitle: () =>
          'Ela já está parada perto da mesa — sem fones, sem celular, quieta demais para aquela hora.',
      },
      {
        durationMs: 3800,
        cameraFocusX: 0.8,
        cameraZoom: 1.09,
        subtitle: () =>
          'Quando olha na direção da escada, parece ter esperado a manhã inteira por isso.',
      },
    ],
  },

  cs_a7_park_dusk_walk: {
    id: 'cs_a7_park_dusk_walk',
    beats: [
      {
        durationMs: 4600,
        env: 'riverside_park_dusk',
        atmosphere: 'overcast-street',
        cameraFocusX: -0.5,
        cameraZoom: 1.07,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -3.2,
            startFacing: 1,
            moveToX: -0.8,
            speedScale: 0.32,
          },
        ],
        audioCue: 'swell',
        subtitle: () =>
          'No cascalho do Riverside Park, a neblina do entardecer apaga a outra margem do rio.',
      },
      {
        durationMs: 3900,
        cameraFocusX: -0.35,
        cameraZoom: 1.1,
        subtitle: () =>
          'O ar frio pesa nos ombros antes mesmo de a primeira luz da rua acender ao longe.',
      },
    ],
  },

  cs_a7_dusk_dinner: {
    id: 'cs_a7_dusk_dinner',
    beats: [
      {
        durationMs: 4200,
        env: 'westbridge_street_night',
        atmosphere: 'overcast-street',
        cameraFocusX: -0.4,
        cameraZoom: 1.05,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -3.0,
            startFacing: 1,
            moveToX: 1.4,
            speedScale: 0.4,
          },
        ],
        subtitle: () =>
          'Os postes acendem um por um pela calçada molhada enquanto a noite fecha Westbridge.',
      },
      {
        durationMs: 4600,
        env: 'living_room_night',
        atmosphere: 'subtle-aura',
        cameraFocusX: 0.0,
        cameraZoom: 1.06,
        npcs: [
          { id: 'mother', x: -1.85, z: -0.25, active: false },
          { id: 'father', x: 1.95, z: -0.25, active: false },
        ],
        actors: [
          {
            id: 'mother',
            startX: -1.85,
            startFacing: 1,
          },
          {
            id: 'father',
            startX: 1.95,
            startFacing: -1,
          },
          {
            id: 'protagonist',
            startX: -3.0,
            startFacing: 1,
            moveToX: -0.15,
            speedScale: 0.34,
          },
        ],
        audioCue: 'dread',
        subtitle: () =>
          'Na sala à meia-luz, os dois já estão sentados — e ninguém encostou nos talheres ainda.',
      },
    ],
  },

  cs_a7_midnight_knock: {
    id: 'cs_a7_midnight_knock',
    beats: [
      {
        durationMs: 4200,
        env: 'bedroom_night',
        atmosphere: 'subtle-aura',
        cameraFocusX: 0.8,
        cameraZoom: 1.06,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: 1.6,
            startFacing: -1,
            moveToX: 0.2,
            speedScale: 0.34,
          },
        ],
        audioCue: 'knock',
        subtitle: () =>
          'Passos inquietos perto da escrivaninha congelam no ar quando duas batidas secas soam na madeira.',
      },
      {
        durationMs: 4400,
        cameraFocusX: -1.8,
        cameraZoom: 1.15,
        actors: [
          {
            id: 'protagonist',
            startX: 0.2,
            startFacing: -1,
          },
        ],
        audioCue: 'dread',
        subtitle: () =>
          'Do outro lado da porta fechada à esquerda, a casa inteira prende o fôlego.',
      },
    ],
  },

  cs_a8_midnight_door: {
    id: 'cs_a8_midnight_door',
    beats: [
      {
        durationMs: 4200,
        env: 'bedroom_night',
        atmosphere: 'subtle-aura',
        cameraFocusX: -1.4,
        cameraZoom: 1.07,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: 0.2,
            startFacing: -1,
            moveToX: -2.1,
            speedScale: 0.32,
          },
        ],
        audioCue: 'knock',
        subtitle: () =>
          '00:01 no visor. A mão encontra a maçaneta gelada antes que a segunda batida se repita.',
      },
      {
        durationMs: 4500,
        env: 'living_room_night',
        atmosphere: 'subtle-aura',
        cameraFocusX: -0.6,
        cameraZoom: 1.12,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -2.8,
            startFacing: 1,
            moveToX: -0.8,
            speedScale: 0.3,
          },
        ],
        audioCue: 'dread',
        subtitle: () =>
          'Do lado de fora, o corredor às escuras cheira a chuva recente e silêncio acordado.',
      },
    ],
  },

  cs_a8_rain_reunion: {
    id: 'cs_a8_rain_reunion',
    beats: [
      {
        durationMs: 4400,
        env: 'westbridge_street_night',
        atmosphere: 'overcast-street',
        cameraFocusX: -0.5,
        cameraZoom: 1.05,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -3.2,
            startFacing: 1,
            moveToX: -0.3,
            speedScale: 0.38,
          },
        ],
        audioCue: 'warmth',
        subtitle: () =>
          'Sob os postes molhados da madrugada, os halos de luz abrem caminho no asfalto vazio.',
      },
      {
        durationMs: 4100,
        cameraFocusX: 0.8,
        cameraZoom: 1.09,
        actors: [
          {
            id: 'protagonist',
            startX: -0.3,
            startFacing: 1,
            moveToX: 1.3,
            speedScale: 0.34,
          },
        ],
        subtitle: () =>
          'A chuva fina diminui o ritmo dos passos quando uma silhueta conhecida aparece no fim da calçada.',
      },
    ],
  },

  cs_a11_dusk_temptation: {
    id: 'cs_a11_dusk_temptation',
    beats: [
      {
        durationMs: 4400,
        env: 'riverside_park_dusk',
        atmosphere: 'overcast-street',
        cameraFocusX: -0.4,
        cameraZoom: 1.06,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -3.0,
            startFacing: 1,
            moveToX: -0.5,
            speedScale: 0.32,
          },
        ],
        audioCue: 'glitch',
        subtitle: () =>
          'Crepúsculo baixo junto ao parapeito de pedra. A água escura carrega o último brilho cinzento da tarde.',
      },
      {
        durationMs: 4000,
        cameraFocusX: 0.1,
        cameraZoom: 1.11,
        actors: [
          {
            id: 'protagonist',
            startX: -0.5,
            startFacing: 1,
          },
        ],
        subtitle: () =>
          'Perto demais da linha em que uma frase mal dita muda tudo, o ar parece estático antes do primeiro gesto.',
      },
    ],
  },

  cs_a14_betrayal_rain: {
    id: 'cs_a14_betrayal_rain',
    beats: [
      {
        durationMs: 4300,
        env: 'westbridge_street',
        atmosphere: 'overcast-street',
        cameraFocusX: -0.3,
        cameraZoom: 1.06,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -3.2,
            startFacing: 1,
            moveToX: -0.4,
            speedScale: 0.4,
          },
        ],
        audioCue: 'dread',
        subtitle: () =>
          'Chuva pesada de fim de tarde castiga a High Street e transforma cada poça em vidro estilhaçado.',
      },
      {
        durationMs: 4200,
        cameraFocusX: 0.2,
        cameraZoom: 1.12,
        actors: [
          {
            id: 'protagonist',
            startX: -0.4,
            startFacing: 1,
            moveToX: 0.4,
            speedScale: 0.28,
          },
        ],
        subtitle: () =>
          'Diante da esquina do Corner Coffee, não sobra cobertura nem desculpa para evitar o confronto.',
      },
    ],
  },

  cs_a16_clock_loop: {
    id: 'cs_a16_clock_loop',
    beats: [
      {
        durationMs: 4400,
        env: 'college_corridor',
        atmosphere: 'quiet-offscreen',
        cameraFocusX: -0.2,
        cameraZoom: 1.06,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -2.4,
            startFacing: 1,
            moveToX: -0.1,
            speedScale: 0.3,
          },
        ],
        audioCue: 'glitch',
        subtitle: () =>
          'O corredor dos armários está imóvel demais para uma manhã de aula, sem passos nem portas batendo.',
      },
      {
        durationMs: 4200,
        cameraFocusX: 0.3,
        cameraZoom: 1.13,
        actors: [
          {
            id: 'protagonist',
            startX: -0.1,
            startFacing: 1,
          },
        ],
        subtitle: () =>
          'No alto da parede, o mostrador branco do relógio não treme um milímetro: 04:02 outra vez.',
      },
    ],
  },

  cs_a17_grandma_call: {
    id: 'cs_a17_grandma_call',
    beats: [
      {
        durationMs: 4400,
        env: 'kitchen_grief_night',
        atmosphere: 'quiet-offscreen',
        cameraFocusX: 0.2,
        cameraZoom: 1.05,
        npcs: [
          { id: 'mother', x: 1.45, z: -0.25, active: true },
          { id: 'father', x: -1.65, z: -0.25, active: false },
          { id: 'sister', x: -0.75, z: -0.25, active: false },
        ],
        actors: [
          {
            id: 'protagonist',
            startX: -3.2,
            startFacing: 1,
            moveToX: -1.9,
            speedScale: 0.26,
          },
        ],
        audioCue: 'dread',
        subtitle: () =>
          'A cozinha escura responde antes de qualquer palavra quando o telefone da antiga cidade toca tarde demais.',
      },
      {
        durationMs: 4100,
        cameraFocusX: 0.9,
        cameraZoom: 1.12,
        actors: [
          {
            id: 'protagonist',
            startX: -1.9,
            startFacing: 1,
          },
        ],
        subtitle: () =>
          'Debaixo da luz fraca do exaustor, a mão da sua mãe cai devagar sobre o balcão depois de ouvir a notícia.',
      },
    ],
  },

  cs_a20_corridor_return: {
    id: 'cs_a20_corridor_return',
    beats: [
      {
        durationMs: 4700,
        env: 'college_corridor',
        atmosphere: 'dream-night',
        cameraFocusX: -0.3,
        cameraZoom: 1.06,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -2.6,
            startFacing: 1,
            moveToX: 0.0,
            speedScale: 0.25,
          },
        ],
        audioCue: 'dread',
        subtitle: () =>
          'De volta ao mesmo corredor sem começo nem saída, cada passo afunda devagar como se o piso cedesse.',
      },
      {
        durationMs: 4300,
        cameraFocusX: 0.8,
        cameraZoom: 1.12,
        actors: [
          {
            id: 'protagonist',
            startX: 0.0,
            startFacing: 1,
            moveToX: 1.5,
            speedScale: 0.24,
          },
        ],
        subtitle: () =>
          'As fileiras de armários se alongam na penumbra azulada até onde a memória ainda tenta recuar.',
      },
    ],
  },

  cs_a20_arthur_closed_door: {
    id: 'cs_a20_arthur_closed_door',
    beats: [
      {
        durationMs: 4300,
        env: 'corner_coffee_mourning',
        atmosphere: 'overcast-street',
        cameraFocusX: -0.2,
        cameraZoom: 1.05,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -3.1,
            startFacing: 1,
            moveToX: -0.45,
            speedScale: 0.3,
          },
        ],
        audioCue: 'dread',
        subtitle: () =>
          'A esquina do Corner Coffee não acendeu nenhuma lâmpada hoje — só a vitrine apagada diante da primavera fria.',
      },
      {
        durationMs: 4000,
        cameraFocusX: 0.2,
        cameraZoom: 1.12,
        actors: [
          {
            id: 'protagonist',
            startX: -0.45,
            startFacing: 1,
          },
        ],
        subtitle: () =>
          'No degrau fechado, flores brancas e uma folha colada no vidro guardam a última notícia de Arthur.',
      },
    ],
  },

  cs_a24_final_confrontation: {
    id: 'cs_a24_final_confrontation',
    beats: [
      {
        durationMs: 4400,
        env: 'bedroom_night',
        atmosphere: 'subtle-aura',
        cameraFocusX: 0.1,
        cameraZoom: 1.08,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: 1.5,
            startFacing: -1,
            moveToX: -0.3,
            speedScale: 0.32,
          },
        ],
        audioCue: 'dread',
        subtitle: () =>
          'No quarto escuro, a última madrugada de Westbridge cobra tudo o que ficou sem resposta.',
      },
      {
        durationMs: 4600,
        env: 'riverside_park_dusk',
        atmosphere: 'dream-night',
        cameraFocusX: 0.0,
        cameraZoom: 1.13,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -2.2,
            startFacing: 1,
            moveToX: 0.2,
            speedScale: 0.3,
          },
        ],
        audioCue: 'swell',
        subtitle: () =>
          'Diante da própria voz à beira do rio, não resta mais nenhum atalho para fugir do que precisa ser dito.',
      },
    ],
  },

  cs_a25_ending_dawn: {
    id: 'cs_a25_ending_dawn',
    beats: [
      {
        durationMs: 4400,
        env: 'bedroom',
        atmosphere: 'warm-morning',
        cameraFocusX: -0.4,
        cameraZoom: 1.05,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: 1.2,
            startFacing: -1,
            moveToX: -1.4,
            speedScale: 0.34,
          },
        ],
        audioCue: 'warmth',
        subtitle: () =>
          'Luz limpa de manhã atravessa a janela lavada pela chuva e pousa no assoalho sem sombras atrasadas.',
      },
      {
        durationMs: 4600,
        env: 'living_room_settled',
        atmosphere: 'warm-morning',
        cameraFocusX: 0.0,
        cameraZoom: 1.02,
        npcs: [],
        actors: [
          {
            id: 'protagonist',
            startX: -2.4,
            startFacing: 1,
            moveToX: -0.2,
            speedScale: 0.34,
          },
        ],
        subtitle: () =>
          'Na sala enfim assentada, o dia começa no próprio ritmo — inteiro, silencioso e sem eco.',
      },
    ],
  },
};
