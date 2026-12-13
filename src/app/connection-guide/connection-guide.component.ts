import {AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import { Component, afterNextRender, computed, signal } from '@angular/core';
import { CONNECTION_LESSONS } from './connection-guide.data';

@Component({
  selector: 'app-connection-guide',
  standalone: true, imports:[AervyxTranslatePipe],
  templateUrl: './connection-guide.component.html',
  styleUrl: './connection-guide.component.scss',
})
export class ConnectionGuideComponent {
  readonly lessons = CONNECTION_LESSONS;
  readonly current = signal(0);
  readonly menuOpen = signal(false);
  readonly completed = signal<number[]>([]);
  readonly answers = signal<Record<number, number>>({});
  readonly lesson = computed(() => this.lessons[this.current()]);
  readonly answer = computed(() => this.answers()[this.current()]);
  readonly passed = computed(() => this.completed().includes(this.current()));
  readonly progress = computed(() => Math.round(this.completed().length / this.lessons.length * 100));
  constructor() {
    afterNextRender(() => {
      try {
        const raw: unknown = JSON.parse(localStorage.getItem('aeronix-connections-v1') ?? '[]');
        if (Array.isArray(raw)) {
          this.completed.set([...new Set(raw.filter((value): value is number =>
            typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < this.lessons.length))]);
        }
      } catch {}
    });
  }
  select(index: number): void {
    if (index < 0 || index >= this.lessons.length) return;
    this.current.set(index);
    this.menuOpen.set(false);
  }
  choose(answer: number): void {
    if (answer < 0 || answer >= this.lesson().quiz.answers.length) return;
    this.answers.update(prev => ({ ...prev, [this.current()]: answer }));
  }
  finish(): void {
    if (this.passed() || this.answer() !== this.lesson().quiz.correct) return;
    this.completed.update(prev => [...prev, this.current()]);
    try { localStorage.setItem('aeronix-connections-v1', JSON.stringify(this.completed())); } catch {}
  }
}
