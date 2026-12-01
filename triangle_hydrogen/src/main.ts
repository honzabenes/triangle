import { WebAudioService } from './audio/webAudioService';
import { DEFAULT_GAME_CONFIG } from './config/gameConfig';
import { MathRandom } from './domain/ports/random';
import { Simulation } from './domain/systems/simulation';
import { GameController } from './engine/gameController';
import { KeyboardInputProvider } from './input/keyboardInputProvider';
import { Canvas2DRenderer } from './rendering/canvas2DRenderer';
import { LocalScoreRepository } from './storage/localScoreRepository';

const canvas = document.getElementById('game-canvas');
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Missing #game-canvas element');
}

const simulation = new Simulation(DEFAULT_GAME_CONFIG, new MathRandom());
let controller: GameController | null = null;

const input = new KeyboardInputProvider(() => {
  controller?.handleFocusLost();
});
const renderer = new Canvas2DRenderer(canvas, DEFAULT_GAME_CONFIG);
const scores = new LocalScoreRepository();
const audio = new WebAudioService();

controller = new GameController(
  simulation,
  input,
  renderer,
  scores,
  audio,
  DEFAULT_GAME_CONFIG,
);

canvas.focus();
controller.start();
