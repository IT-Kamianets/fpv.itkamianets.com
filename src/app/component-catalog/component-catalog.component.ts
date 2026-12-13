import {AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, inject, signal, computed, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AcademyPhotoGalleryComponent } from '../academy-photo-gallery.component';
import { photosForCard } from '../academy-photos';

type Topic = { title: string; text: string };
type Photo = { originalTitle: string; file: string; alt: string; credit: string; license: string; licenseUrl: string; source: string };
type Card = {
  id: string; title: string; term: string; image: string; imageAlt: string;
  photo?: Photo;
  intro: string; sections: Topic[]; task: string; question: string; answer: string;
};
type Group = { id: string; title: string; cards: Card[] };
type Content = { title: string; description: string; groups: Group[]; sources: { title: string; url: string }[] };
type View = 'catalog' | 'electronics' | 'interfaces';

@Component({
  selector: 'app-component-catalog',
  standalone: true,
  imports: [AervyxTranslatePipe,AcademyPhotoGalleryComponent],
  templateUrl: './component-catalog.component.html',
  styleUrls: ['./component-catalog.component.scss'],
})
export class ComponentCatalogComponent implements OnInit {
  private readonly platform = inject(PLATFORM_ID);
  private readonly route = inject(ActivatedRoute);
  readonly view = (this.route.snapshot.data['view'] ?? 'catalog') as View;
  readonly data = signal<Content | null>(null);
  readonly query = signal('');
  readonly expanded = signal<string[]>([]);
  readonly selectedId = signal('');
  readonly error = signal('');
  readonly mobileMenuOpen = signal(false);
  readonly loading = signal(true);
  readonly filtered = computed(() => {
    const q = this.query().trim().toLocaleLowerCase('uk');
    return (this.data()?.groups ?? []).map(g => ({
      ...g,
      cards: g.cards.filter(c => !q || [g.title, c.title, c.term, c.intro, ...c.sections.flatMap(s => [s.title, s.text])].join(' ').toLocaleLowerCase('uk').includes(q))
    })).filter(g => g.cards.length);
  });
  readonly selected = computed(() =>
    this.data()?.groups.flatMap(g => g.cards).find(c => c.id === this.selectedId()) ?? null
  );
  readonly count = computed(() => this.data()?.groups.reduce((n, g) => n + g.cards.length, 0) ?? 0);

  ngOnInit(): void {
    if (isPlatformBrowser(this.platform)) void this.load();
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const path = new URL('data/academy/catalog/' + this.view + '.json', document.baseURI);
      const response = await fetch(path);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data: Content = await response.json();
      if (!Array.isArray(data.groups) || !data.groups[0]?.cards[0]) throw new Error('Invalid data');
      this.data.set(data);
      this.expanded.set([data.groups[0].id]);
      this.selectedId.set(data.groups[0].cards[0].id);
    } catch (e) {
      console.error(e);
      this.error.set('Не вдалося завантажити матеріал. Перевір наявність JSON та налаштування assets.');
    } finally {
      this.loading.set(false);
    }
  }
  search(value: string): void {
    this.query.set(value);
    if (value.trim()) this.expanded.set(this.filtered().map(g => g.id));
  }
  toggle(group: string): void {
    this.expanded.update(ids => ids.includes(group) ? ids.filter(id => id !== group) : [...ids, group]);
  }
  choose(group: string, card: string): void {
    this.selectedId.set(card);
    this.mobileMenuOpen.set(false);
    if (!this.expanded().includes(group)) this.expanded.update(ids => [...ids, group]);
  }
  readonly cardPhotos = computed(() => photosForCard(this.selectedId()));
  imageUrl(file: string): string { return 'data/academy/catalog/media/' + file; }
}
