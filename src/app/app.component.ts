import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  FPV_LESSONS,
  FPV_GLOSSARY,
  FPV_QUIZ,
  VTX_BANDS,
  COURSE_ROADMAP,
  FpvLesson
} from './data/fpv-academy.data';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="app-shell">
      <header class="top-osd">
        <div class="brand">
          <span class="rec">● OSD LIVE</span>
          <h1>FPV <span>DRONE ACADEMY</span> UA</h1>
        </div>
        <div class="telemetry">
          <span>МОДУЛІ: {{ completedLessons.size }}/{{ lessons.length }}</span>
          <span class="xp-pill">XP: {{ xpScore }}</span>
        </div>
      </header>

      <nav class="nav-bar">
        <button class="hud-btn-outline" [class.active]="activeTab === 'theory'" (click)="activeTab = 'theory'">
          01 // КУРС (MOD 00–11)
        </button>
        <button class="hud-btn-outline" [class.active]="activeTab === 'glossary'" (click)="activeTab = 'glossary'">
          02 // СЛОВНИК ({{ glossary.length }})
        </button>
        <button class="hud-btn-outline" [class.active]="activeTab === 'tools'" (click)="activeTab = 'tools'">
          03 // КАЛЬКУЛЯТОРИ ТА ЕТАПИ
        </button>
        <button class="hud-btn-outline" [class.active]="activeTab === 'quiz'" (click)="activeTab = 'quiz'">
          04 // ЕКЗАМЕН ({{ quiz.length }})
        </button>
      </nav>

      <main class="content-area">
        <section *ngIf="activeTab === 'theory'" class="theory-grid">
          <aside class="lesson-list">
            <div
              *ngFor="let item of lessons"
              class="hud-card lesson-item"
              [class.selected]="selectedLesson.id === item.id"
              (click)="selectLesson(item)"
            >
              <div class="lesson-meta">
                <span class="hud-badge">{{ item.code }}</span>
                <span class="level">{{ item.level }}</span>
              </div>
              <h3>{{ item.title }}</h3>
              <span class="done-tag" *ngIf="completedLessons.has(item.id)">✓ ЗАСВОЄНО</span>
            </div>
          </aside>

          <article class="hud-card lesson-detail">
            <div class="detail-head">
              <span class="hud-badge">{{ selectedLesson.code }} // {{ selectedLesson.level }}</span>
              <button class="hud-btn" (click)="toggleLessonComplete(selectedLesson.id)">
                {{ completedLessons.has(selectedLesson.id) ? '✓ ПРОЙДЕНО' : 'ПОЗНАЧИТИ ЯК ПРОЙДЕНЕ (+50 XP)' }}
              </button>
            </div>

            <h2>{{ selectedLesson.title }}</h2>
            <p class="summary">{{ selectedLesson.summary }}</p>

            <ul class="points-list">
              <li *ngFor="let pt of selectedLesson.keyPoints">{{ pt }}</li>
            </ul>

            <div class="table-wrap" *ngIf="selectedLesson.table">
              <table class="hud-table">
                <thead>
                  <tr>
                    <th *ngFor="let h of selectedLesson.table.headers">{{ h }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let row of selectedLesson.table.rows">
                    <td *ngFor="let cell of row">{{ cell }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="safety-box" *ngIf="selectedLesson.safetyNote">
              <strong>⚠ ВАЖЛИВО:</strong> {{ selectedLesson.safetyNote }}
            </div>
          </article>
        </section>

        <section *ngIf="activeTab === 'glossary'">
          <input
            type="text"
            class="search-input"
            [(ngModel)]="searchQuery"
            placeholder="Пошук терміну (наприклад: FC, ESC, VTX, LiPo, OSD, Mode 2)..."
          />
          <div class="cards-grid">
            <div class="hud-card" *ngFor="let g of filteredGlossary">
              <span class="hud-badge">{{ g.category }}</span>
              <h3>{{ g.term }}</h3>
              <p>{{ g.definition }}</p>
            </div>
          </div>
        </section>

        <section *ngIf="activeTab === 'tools'" class="tools-stack">
          <div class="hud-card">
            <span class="hud-badge">ROADMAP // A0–A1 → B2</span>
            <h3>Етапи підготовки пілота та інженера</h3>
            <div class="table-wrap">
              <table class="hud-table">
                <thead>
                  <tr>
                    <th>Етап</th>
                    <th>Орієнтовний термін</th>
                    <th>Очікуваний результат</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let r of roadmap">
                    <td><strong>{{ r.stage }}</strong></td>
                    <td>{{ r.duration }}</td>
                    <td>{{ r.outcome }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="cards-grid">
            <div class="hud-card">
              <span class="hud-badge">VTX 5.8 ГГц</span>
              <h3>Сітка частот відеопередавача</h3>
              <div class="row-2">
                <select [(ngModel)]="selectedBand">
                  <option *ngFor="let b of bandKeys" [value]="b">{{ vtxBands[b].name }}</option>
                </select>
                <select [(ngModel)]="selectedChannelIndex">
                  <option *ngFor="let c of [0,1,2,3,4,5,6,7]" [ngValue]="c">Канал {{ c + 1 }}</option>
                </select>
              </div>
              <div class="big-readout">{{ currentVtxFreq }} МГц</div>
            </div>

            <div class="hud-card">
              <span class="hud-badge">POWER CALC</span>
              <h3>Розрахунок струму та часу польоту</h3>
              <label>Ємність АКБ (мАг):
                <input type="number" [(ngModel)]="batCapacityMah" step="100" />
              </label>
              <label>Струмовіддача (C):
                <input type="number" [(ngModel)]="batCRating" step="10" />
              </label>
              <label>Середній струм польоту (А):
                <input type="number" [(ngModel)]="avgCurrentAmp" step="1" />
              </label>
              <div class="calc-summary">
                Макс. струм: <strong>{{ maxSafeCurrent }} А</strong> | Час польоту: <strong>~{{ estimatedFlightMinutes }} хв</strong>
              </div>
            </div>
          </div>
        </section>

        <section *ngIf="activeTab === 'quiz'" class="hud-card quiz-box">
          <ng-container *ngIf="!quizFinished">
            <div class="quiz-top">
              <span class="hud-badge">КОНТРОЛЬНЕ ПИТАННЯ {{ currentQuestionIndex + 1 }} / {{ quiz.length }}</span>
            </div>
            <h3>{{ quiz[currentQuestionIndex].question }}</h3>

            <div class="options-stack">
              <button
                *ngFor="let opt of quiz[currentQuestionIndex].options; let i = index"
                class="option-item"
                [class.correct]="selectedOptionIndex !== null && i === quiz[currentQuestionIndex].correctIndex"
                [class.wrong]="selectedOptionIndex === i && i !== quiz[currentQuestionIndex].correctIndex"
                (click)="answerQuestion(i)"
              >
                {{ opt }}
              </button>
            </div>

            <div class="explanation" *ngIf="selectedOptionIndex !== null">
              {{ quiz[currentQuestionIndex].explanation }}
            </div>

            <button class="hud-btn" *ngIf="selectedOptionIndex !== null" (click)="nextQuestion()">
              ДАЛІ →
            </button>
          </ng-container>

          <div *ngIf="quizFinished" class="quiz-done">
            <h2>ЕКЗАМЕН ЗАВЕРШЕНО</h2>
            <p>Ваш поточний рейтинг пілота: <strong>{{ xpScore }} XP</strong></p>
            <button class="hud-btn" (click)="restartQuiz()">ПРОЙТИ ЩЕ РАЗ</button>
          </div>
        </section>
      </main>
    </div>
  `,
  styles: [`
    .app-shell { max-width: 1160px; margin: 0 auto; padding: 16px; position: relative; z-index: 1; }
    .top-osd { display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; background: #10161d; border: 1px solid #1e2c3a; border-radius: 8px; margin-bottom: 14px; flex-wrap: wrap; gap: 10px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .rec { color: #ff3b5c; font-family: monospace; font-weight: 700; font-size: 0.8rem; }
    .brand h1 { margin: 0; font-size: 1.15rem; font-family: monospace; color: #e6eef5; }
    .brand span { color: #00ff88; }
    .telemetry { display: flex; gap: 14px; align-items: center; font-family: monospace; font-size: 0.85rem; color: #e6eef5; }
    .xp-pill { color: #00ff88; font-weight: 700; }
    .nav-bar { display: flex; gap: 8px; margin-bottom: 18px; overflow-x: auto; padding-bottom: 4px; }
    .theory-grid { display: grid; grid-template-columns: 340px 1fr; gap: 16px; align-items: start; }
    .lesson-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      position: sticky;
      top: 16px;
      height: calc(100vh - 165px);
      overflow-y: auto;
      padding-right: 6px;
      overscroll-behavior: contain;
    }
    .lesson-list::-webkit-scrollbar { width: 6px; }
    .lesson-list::-webkit-scrollbar-track { background: #080b0e; border-radius: 4px; }
    .lesson-list::-webkit-scrollbar-thumb { background: #1e2c3a; border-radius: 4px; }
    .lesson-list::-webkit-scrollbar-thumb:hover { background: #00ff88; }
    .lesson-detail { min-height: calc(100vh - 165px); }
    @media (max-width: 860px) {
      .theory-grid { grid-template-columns: 1fr; }
      .lesson-list { position: static; height: auto; max-height: 300px; }
    }
    .lesson-item { cursor: pointer; padding: 12px 14px; flex-shrink: 0; }
    .lesson-item.selected { border-color: #00ff88; background: #161f29; }
    .lesson-item h3 { margin: 6px 0 4px; font-size: 0.95rem; color: #e6eef5; }
    .lesson-meta { display: flex; justify-content: space-between; font-size: 0.78rem; color: #8298ad; }
    .done-tag { font-family: monospace; font-size: 0.75rem; color: #00ff88; }
    .detail-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 14px; }
    .summary { color: #b8c7d9; font-size: 0.98rem; }
    .points-list { padding-left: 20px; display: flex; flex-direction: column; gap: 10px; }
    .table-wrap { overflow-x: auto; margin-top: 18px; }
    .hud-table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
    .hud-table th, .hud-table td { border: 1px solid #1e2c3a; padding: 10px 12px; text-align: left; }
    .hud-table th { background: #161f29; color: #00ff88; font-family: monospace; }
    .hud-table tr:nth-child(even) { background: rgba(255, 255, 255, 0.02); }
    .safety-box { margin-top: 18px; padding: 12px 14px; border-left: 3px solid #ffaa00; background: rgba(255, 170, 0, 0.1); color: #ffaa00; border-radius: 4px; font-size: 0.9rem; }
    .tools-stack { display: flex; flex-direction: column; gap: 16px; }
    .search-input, select, input[type='number'] { width: 100%; padding: 12px; background: #080b0e; border: 1px solid #1e2c3a; border-radius: 6px; color: #e6eef5; font-family: monospace; margin-bottom: 14px; }
    .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 16px; }
    .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
    .big-readout { font-family: monospace; font-size: 2rem; font-weight: 700; color: #00ff88; }
    .calc-summary { padding: 12px; background: rgba(0, 255, 136, 0.12); border-radius: 6px; font-family: monospace; color: #00ff88; }
    .options-stack { display: flex; flex-direction: column; gap: 10px; margin: 16px 0; }
    .option-item { text-align: left; padding: 12px 14px; background: #080b0e; border: 1px solid #1e2c3a; color: #e6eef5; border-radius: 6px; cursor: pointer; }
    .option-item.correct { border-color: #00ff88; background: rgba(0, 255, 136, 0.12); }
    .option-item.wrong { border-color: #ff3b5c; background: rgba(255, 59, 92, 0.15); }
    .explanation { margin-bottom: 14px; padding: 12px; background: #161f29; border-radius: 6px; font-size: 0.9rem; }
  `]
})
export class App {
  activeTab: 'theory' | 'glossary' | 'tools' | 'quiz' = 'theory';

  lessons = FPV_LESSONS;
  selectedLesson: FpvLesson = FPV_LESSONS[0];
  completedLessons = new Set<string>();

  roadmap = COURSE_ROADMAP;
  glossary = FPV_GLOSSARY;
  searchQuery = '';

  vtxBands = VTX_BANDS;
  bandKeys = Object.keys(VTX_BANDS);
  selectedBand = 'R';
  selectedChannelIndex = 0;

  batCapacityMah = 1300;
  batCRating = 100;
  avgCurrentAmp = 18;

  quiz = FPV_QUIZ;
  currentQuestionIndex = 0;
  selectedOptionIndex: number | null = null;
  xpScore = 0;
  quizFinished = false;

  selectLesson(lesson: FpvLesson): void {
    this.selectedLesson = lesson;
  }

  toggleLessonComplete(id: string): void {
    if (this.completedLessons.has(id)) {
      this.completedLessons.delete(id);
    } else {
      this.completedLessons.add(id);
      this.xpScore += 50;
    }
  }

  get filteredGlossary() {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return this.glossary;
    return this.glossary.filter(
      item =>
        item.term.toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }

  get currentVtxFreq(): number {
    return this.vtxBands[this.selectedBand].channels[this.selectedChannelIndex];
  }

  get maxSafeCurrent(): number {
    return Math.round((this.batCapacityMah / 1000) * this.batCRating);
  }

  get estimatedFlightMinutes(): string {
    if (this.avgCurrentAmp <= 0) return '0.0';
    const minutes = (((this.batCapacityMah / 1000) * 0.8) / this.avgCurrentAmp) * 60;
    return minutes.toFixed(1);
  }

  answerQuestion(index: number): void {
    if (this.selectedOptionIndex !== null) return;
    this.selectedOptionIndex = index;
    if (index === this.quiz[this.currentQuestionIndex].correctIndex) {
      this.xpScore += 100;
    }
  }

  nextQuestion(): void {
    if (this.currentQuestionIndex + 1 < this.quiz.length) {
      this.currentQuestionIndex++;
      this.selectedOptionIndex = null;
    } else {
      this.quizFinished = true;
    }
  }

  restartQuiz(): void {
    this.currentQuestionIndex = 0;
    this.selectedOptionIndex = null;
    this.quizFinished = false;
  }
}