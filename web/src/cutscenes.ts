import type { SceneAtmosphere } from './audio';
import type { Gender } from './types';
import type { NpcId, WorldEnvironment, WorldNpcSpec } from './world2d';

export type CutsceneId =
  | 'cs_opening_westbridge'
  | 'cs_mother_morning'
  | 'cs_sister_arrival'
  | 'cs_leaving_home'
  | 'cs_walk_to_college'
  | 'cs_offscreen_home'
  | 'cs_evening_reflection'
  | 'cs_a2_week2_morning'
  | 'cs_a2_college_ethan'
  | 'cs_a2_offscreen_college'
  | 'cs_a2_evening_edge'
  | 'cs_a3_corridor_arrival'
  | 'cs_a3_riverside_walk'
  | 'cs_a3_offscreen_corridor'
  | 'cs_a3_late_night_bedroom'
  | 'cs_dream_fall_asleep'
  | 'cs_dream_morph_corridor';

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
          'A High Street vai direto até o college entre vitrines acesas e gente apressada.',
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
        env: 'living_room',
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
          'Terça de manhã no pátio do college. Os mesmos grupos de sempre, e duas caras que já não parecem totalmente estranhas.',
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
          'Mais tarde, no pátio quase vazio do college, antes do portão fechar.',
      },
    ],
  },

  cs_a2_evening_edge: {
    id: 'cs_a2_evening_edge',
    beats: [
      {
        durationMs: 4800,
        env: 'living_room',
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
            startX: -3.6,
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
          'Mais tarde, no corredor quase vazio do college, depois da última aula.',
      },
    ],
  },

  cs_a3_late_night_bedroom: {
    id: 'cs_a3_late_night_bedroom',
    beats: [
      {
        durationMs: 5400,
        env: 'bedroom',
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
        env: 'bedroom',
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
        env: 'westbridge_street',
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
        env: 'westbridge_street',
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
            startX: -3.2,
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
};
