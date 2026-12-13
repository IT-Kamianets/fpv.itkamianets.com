import {AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import { Component, computed, signal, afterNextRender } from '@angular/core';
import { SAFETY_LESSONS } from './flight-awareness.data';

@Component({
  selector: 'app-flight-awareness',
  standalone: true, imports:[AervyxTranslatePipe],
  templateUrl: './flight-awareness.component.html',
  styleUrl: './flight-awareness.component.scss',
})
export class FlightAwarenessComponent {
  readonly lessons = SAFETY_LESSONS;
  readonly current = signal(0);
  readonly completed = signal<number[]>([]);
  readonly answers = signal<Record<number, number>>({});
  readonly showMenu = signal(false);
  readonly lesson = computed(() => this.lessons[this.current()]);
  readonly answer = computed(() => this.answers()[this.current()]);
  readonly progress = computed(() => Math.round(this.completed().length / this.lessons.length * 100));
  readonly complete = computed(() => this.completed().includes(this.current()));
  constructor() {
    afterNextRender(() => {
      try {
        const stored: unknown = JSON.parse(localStorage.getItem('aeronix-flight-awareness-v1') ?? '[]');
        if (Array.isArray(stored)) {
          this.completed.set([...new Set(stored.filter((n): n is number =>
            typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < this.lessons.length))]);
        }
      } catch { /* Browser may block storage. */ }
    });
  }
  select(i: number): void {
    if (i < 0 || i >= this.lessons.length) return;
    this.current.set(i);
    this.showMenu.set(false);
  }
  check(i: number): void { this.answers.update(prev => ({ ...prev, [this.current()]: i })); }
  mark(): void {
    if (this.answer() !== this.lesson().correct || this.complete()) return;
    this.completed.update(prev => [...prev, this.current()]);
    try { localStorage.setItem('aeronix-flight-awareness-v1', JSON.stringify(this.completed())); } catch {}
  }
}
