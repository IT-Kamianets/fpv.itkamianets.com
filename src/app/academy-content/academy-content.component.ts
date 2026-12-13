import {RouterLink} from '@angular/router';
import {AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import { AervyxLessonProgressComponent } from '../aervyx-profile/lesson-progress.component';
import { ActivatedRoute } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, OnInit, PLATFORM_ID, inject, signal, computed } from '@angular/core';
import { AcademyPhotoGalleryComponent } from '../academy-photo-gallery.component';
import { photosForLesson } from '../academy-photos';
import { AcademyContentService } from './academy-content.service';
import type { AcademyCourse, AcademyIndexItem } from './academy-content.models';

@Component({
  selector: 'app-academy-content',
  standalone: true,
  imports: [RouterLink,AervyxTranslatePipe,CommonModule, AcademyPhotoGalleryComponent, AervyxLessonProgressComponent],
  templateUrl: './academy-content.component.html',
  styleUrls: ['./academy-content.component.scss']
})
export class AcademyContentComponent implements OnInit {
  private readonly platform = inject(PLATFORM_ID);
  private readonly content = inject(AcademyContentService);
  private readonly profileRoute = inject(ActivatedRoute);
  private request = 0;

  readonly index = signal<AcademyIndexItem[]>([]);
  readonly course = signal<AcademyCourse | null>(null);
  readonly selectedCourseId = signal<string | null>(null);
  readonly expandedCourseId = signal<string | null>(null);
  readonly lessonIndex = signal(0);
  readonly expandedLessonIndex = signal<number | null>(null);
  readonly selectedSection = signal<number | 'quiz' | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly mobileMenuOpen = signal(false);
  readonly steamDevice = signal<'checking' | 'desktop' | 'unsupported'>('checking');
  readonly steamRequested = signal(false);


  readonly totalLessons = computed(() =>
    this.index().reduce((sum, item) => sum + item.lessonCount, 0)
  );
  readonly lesson = computed(() =>
    this.course()?.lessons[this.lessonIndex()] ?? null
  );
  readonly sections = computed(() =>
    this.lesson()?.sections.filter(s =>
      s.kind !== 'quiz' || !this.lesson()?.quiz?.length
    ) ?? []
  );

  readonly lessonPhotos = computed(() =>
    photosForLesson(this.course()?.id ?? '', this.lesson()?.id ?? '')
  );

  ngOnInit(): void {
    if (isPlatformBrowser(this.platform)) {
      this.steamDevice.set(this.detectDesktop(navigator) ? 'desktop' : 'unsupported');
      void this.start();
    }
  }

  private detectDesktop(nav: Navigator): boolean {
    const ua = nav.userAgent;
    const hint = (nav as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData;
    const appleTablet = /Macintosh/i.test(ua) && nav.maxTouchPoints > 1;
    const mobile = hint?.mobile === true ||
      /Android|iPhone|iPad|iPod|Windows Phone|Mobile|Tablet|Kindle|Silk|Opera Mini/i.test(ua) ||
      appleTablet;
    return !mobile && !/CrOS/i.test(ua) &&
      /Windows NT|Macintosh|Linux|X11/i.test(ua);
  }

  openSteam(): void {
    if (!isPlatformBrowser(this.platform) || this.steamDevice() !== 'desktop') return;
    this.steamRequested.set(true);
    // The browser can ask the Steam client to launch, but cannot verify ownership or installation.
    try {
      window.location.href = 'steam://run/410340';
    } catch {
      // The visible installation and store links remain available.
    }
  }

  private async start(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const index = await this.content.loadIndex();
      if (!Array.isArray(index)) throw new Error('Некоректний каталог');
      this.index.set(index);
      if (index.length) {
        const params = this.profileRoute.snapshot.queryParamMap;
        const wanted = params.get('course');
        const courseId = index.find(item => item.id === wanted)?.id ?? index[0].id;
        await this.loadCourse(courseId);
        const lessonId = params.get('lesson');
        const i = this.course()?.lessons.findIndex(l => l.id === lessonId) ?? -1;
        if (i >= 0) this.selectLesson(i);
      }
      else {
        this.loading.set(false);
        this.error.set('Каталог курсів порожній.');
      }
    } catch (error) {
      console.error(error);
      this.error.set('Не вдалося завантажити каталог. Перевір шлях до JSON та angular.json.');
      this.loading.set(false);
    }
  }

  async toggleCourse(id: string): Promise<void> {
    if (this.expandedCourseId() === id) {
      this.expandedCourseId.set(null);
      return;
    }
    this.expandedCourseId.set(id);
    if (this.course()?.id === id) return;
    if (this.selectedCourseId() === id && this.loading()) return;
    await this.loadCourse(id);
  }

  private async loadCourse(id: string): Promise<void> {
    if (!this.index().some(item => item.id === id)) return;
    const current = ++this.request;
    this.selectedCourseId.set(id);
    this.expandedCourseId.set(id);
    this.course.set(null);
    this.lessonIndex.set(0);
    this.expandedLessonIndex.set(null);
    this.selectedSection.set(null);
    this.loading.set(true);
    this.error.set('');
    try {
      const selected = await this.content.loadCourse(id);
      if (current !== this.request) return;
      if (!Array.isArray(selected.lessons) || selected.id !== id || !selected.lessons.length) {
        throw new Error('Некоректні дані курсу');
      }
      this.course.set(selected);
      this.expandedLessonIndex.set(0);
    } catch (error) {
      if (current !== this.request) return;
      console.error(error);
      this.error.set('Не вдалося відкрити курс. Перевір JSON-файл.');
    } finally {
      if (current === this.request) this.loading.set(false);
    }
  }

  retry(): void {
    const id = this.selectedCourseId();
    if (id && this.index().length) void this.loadCourse(id);
    else void this.start();
  }

  toggleLesson(i: number): void {
    if (this.lessonIndex() === i && this.expandedLessonIndex() === i) {
      this.expandedLessonIndex.set(null);
      return;
    }
    this.selectLesson(i);
  }

  selectLesson(i: number): void {
    if (i < 0 || i >= (this.course()?.lessons.length ?? 0)) return;
    this.lessonIndex.set(i);
    this.expandedLessonIndex.set(i);
    this.selectedSection.set(null);
  }

  openSection(section: number | 'quiz'): void {
    this.selectedSection.set(section);
    this.mobileMenuOpen.set(false);
    if (!isPlatformBrowser(this.platform)) return;
    const id = section === 'quiz' ? 'academy-quiz' : 'academy-section-' + section;
    requestAnimationFrame(() => {
      const element = document.getElementById(id);
      element?.scrollIntoView({ behavior: 'auto', block: 'start' });
      element?.focus({ preventScroll: true });
    });
  }

  sectionLabel(kind?: string): string {
    const labels: Record<string, string> = {
      theory: 'ТЕОРІЯ',
      summary: 'КОНСПЕКТ',
      homework: 'ДОМАШНЄ ЗАВДАННЯ',
      practice: 'ПРАКТИКА',
      formula: 'ФОРМУЛА',
      source: 'ДЖЕРЕЛО',
      quiz: 'САМОПЕРЕВІРКА'
    };
    return labels[kind ?? ''] ?? 'НАВЧАЛЬНИЙ МАТЕРІАЛ';
  }
}
