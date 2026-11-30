import type { GameState } from '../core/GameState';
import type {
  ILeaderboardRepository,
  LeaderboardEntry,
} from '../core/ILeaderboardRepository';
import {
  LEADERBOARD_RULES,
  validateScoreSubmission,
} from '../core/leaderboardValidation';
import { formatSurvivalTime } from './HudRenderer';

export interface GameOverOverlayCallbacks {
  readonly onRequestRestart: () => void;
  readonly onInputFocus: () => void;
}

function queryEl<T extends HTMLElement>(root: HTMLElement, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) {
    throw new Error(`Missing overlay element: ${selector}`);
  }
  return el;
}

export class GameOverOverlay {
  private readonly root: HTMLElement;
  private readonly repository: ILeaderboardRepository;
  private readonly callbacks: GameOverOverlayCallbacks;

  private readonly newHighEl: HTMLElement;
  private readonly scoreEl: HTMLElement;
  private readonly timeEl: HTMLElement;
  private readonly killsEl: HTMLElement;
  private readonly formEl: HTMLFormElement;
  private readonly nicknameInput: HTMLInputElement;
  private readonly submitBtn: HTMLButtonElement;
  private readonly restartBtn: HTMLButtonElement;
  private readonly statusEl: HTMLElement;
  private readonly tableBodyEl: HTMLElement;

  private visible = false;
  private unlocked = false;
  private submitting = false;
  private submittedEntryId: number | null = null;
  private runStats = { score: 0, survivalTime: 0, kills: 0 };

  public constructor(
    root: HTMLElement,
    repository: ILeaderboardRepository,
    callbacks: GameOverOverlayCallbacks,
  ) {
    this.root = root;
    this.repository = repository;
    this.callbacks = callbacks;

    this.newHighEl = queryEl(root, '#go-new-high');
    this.scoreEl = queryEl(root, '#go-score');
    this.timeEl = queryEl(root, '#go-time');
    this.killsEl = queryEl(root, '#go-kills');
    this.formEl = queryEl(root, '#go-form');
    this.nicknameInput = queryEl(root, '#go-nickname');
    this.submitBtn = queryEl(root, '#go-submit');
    this.restartBtn = queryEl(root, '#go-restart');
    this.statusEl = queryEl(root, '#go-status');
    this.tableBodyEl = queryEl(root, '#go-leaderboard-body');

    this.formEl.addEventListener('submit', (event) => {
      event.preventDefault();
      void this.handleSubmit();
    });

    this.nicknameInput.addEventListener('focus', () => {
      this.callbacks.onInputFocus();
    });

    this.nicknameInput.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.nicknameInput.blur();
      }
    });

    this.restartBtn.addEventListener('click', () => {
      this.nicknameInput.blur();
      this.restartBtn.blur();
      this.callbacks.onRequestRestart();
    });
  }

  public sync(state: Readonly<GameState>): void {
    if (state.phase !== 'GAME_OVER') {
      if (this.visible) {
        this.hide();
      }
      return;
    }

    if (!this.visible) {
      this.show(state);
    }

    if (!this.unlocked && state.phaseTimer <= 0) {
      this.unlocked = true;
      this.nicknameInput.disabled = false;
      this.submitBtn.disabled = false;
      this.restartBtn.disabled = false;
      this.callbacks.onInputFocus();
      this.nicknameInput.focus();
    }
  }

  private show(state: Readonly<GameState>): void {
    this.visible = true;
    this.unlocked = false;
    this.submitting = false;
    this.submittedEntryId = null;
    this.runStats = {
      score: state.score,
      survivalTime: state.survivalTime,
      kills: state.kills,
    };

    this.scoreEl.textContent = String(state.score);
    this.timeEl.textContent = formatSurvivalTime(state.survivalTime);
    this.killsEl.textContent = String(state.kills);
    this.newHighEl.hidden = !state.isNewHighScore;

    this.nicknameInput.value = '';
    this.nicknameInput.disabled = true;
    this.submitBtn.disabled = true;
    this.restartBtn.disabled = true;
    this.formEl.hidden = false;
    this.setStatus('Enter a team nickname or press Esc then Space to restart.', 'neutral');

    this.root.hidden = false;
    void this.refreshLeaderboard();
  }

  private hide(): void {
    this.visible = false;
    this.unlocked = false;
    this.nicknameInput.blur();
    this.root.hidden = true;
  }

  private async handleSubmit(): Promise<void> {
    if (!this.unlocked || this.submitting || this.submittedEntryId !== null) {
      return;
    }

    const validation = validateScoreSubmission({
      nickname: this.nicknameInput.value,
      score: this.runStats.score,
      survivalTime: this.runStats.survivalTime,
      kills: this.runStats.kills,
    });

    if (!validation.ok) {
      this.setStatus(validation.error, 'error');
      this.nicknameInput.focus();
      return;
    }

    this.submitting = true;
    this.nicknameInput.disabled = true;
    this.submitBtn.disabled = true;
    this.setStatus('Submitting score...', 'neutral');

    try {
      const saved = await this.repository.submitScore(validation.value);
      this.submittedEntryId = saved.id;
      this.nicknameInput.blur();
      this.formEl.hidden = true;
      this.setStatus('Score recorded! Press [Space] or Play Again to restart.', 'success');
      await this.refreshLeaderboard();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to submit score.';
      this.nicknameInput.disabled = false;
      this.submitBtn.disabled = false;
      this.setStatus(message, 'error');
      this.nicknameInput.focus();
    } finally {
      this.submitting = false;
    }
  }

  private async refreshLeaderboard(): Promise<void> {
    this.renderPlaceholder('Loading Top 10...');
    const entries = await this.repository.getTopScores(LEADERBOARD_RULES.defaultLimit);
    this.renderEntries(entries);
  }

  private renderPlaceholder(message: string): void {
    this.tableBodyEl.replaceChildren();
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.textContent = message;
    td.style.textAlign = 'center';
    td.style.color = '#8ca5cc';
    tr.appendChild(td);
    this.tableBodyEl.appendChild(tr);
  }

  private renderEntries(entries: readonly LeaderboardEntry[]): void {
    if (entries.length === 0) {
      this.renderPlaceholder('No scores yet. Claim #1!');
      return;
    }

    const fragment = document.createDocumentFragment();
    entries.forEach((entry, index) => {
      const tr = document.createElement('tr');
      if (this.submittedEntryId !== null && entry.id === this.submittedEntryId) {
        tr.classList.add('is-highlight');
      }
      tr.append(
        this.makeCell(`#${index + 1}`, false),
        this.makeCell(entry.nickname, false),
        this.makeCell(String(entry.score), true),
        this.makeCell(formatSurvivalTime(entry.survivalTime), true),
        this.makeCell(String(entry.kills), true),
      );
      fragment.appendChild(tr);
    });
    this.tableBodyEl.replaceChildren(fragment);
  }

  private makeCell(text: string, numeric: boolean): HTMLTableCellElement {
    const td = document.createElement('td');
    td.textContent = text;
    if (numeric) {
      td.className = 'num';
    }
    return td;
  }

  private setStatus(message: string, tone: 'neutral' | 'error' | 'success'): void {
    this.statusEl.textContent = message;
    this.statusEl.className =
      tone === 'error'
        ? 'go-status is-error'
        : tone === 'success'
          ? 'go-status is-success'
          : 'go-status';
  }
}
