import { Component, Input } from '@angular/core';
import { type AcademyPhoto, PHOTO_BASE } from './academy-photos';

@Component({
  selector: 'app-academy-photo-gallery',
  standalone: true,
  template: `
    @if (photos.length) {
      <div class="gallery" [class.single]="photos.length === 1">
        @for (photo of photos; track photo.file) {
          <figure>
            @if (!missing.has(photo.file)) {<img [src]="photoBase + photo.file" [alt]="photo.alt"
                 loading="lazy" decoding="async" (error)="markMissing(photo.file)">}
            @if (missing.has(photo.file)) {
              <p class="missing" role="status">Фото не завантажилося. Перевір підключення або локальні файли.</p>
            }
            <figcaption>
              {{ photo.alt }}
              <small>
                @if (photo.kind === 'diagram') {
                  Умовна ілюстрація · {{ photo.credit }}
                } @else {
                  Фото: {{ photo.credit }} · {{ photo.originalTitle }} · {{photo.changes}}
                }
                @if (photo.source) {
                  · <a [href]="photo.source" target="_blank" rel="noopener noreferrer">Джерело</a>
                }
                @if (photo.licenseUrl) {
                  <a [href]="photo.licenseUrl" target="_blank" rel="noopener noreferrer">{{ photo.license }}</a>
                } @else if (photo.license) { · {{ photo.license }} }
              </small>
            </figcaption>
          </figure>
        }
      </div>
    }
  `,
  styles: [`
    :host { display:block; }
    .gallery { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr)); gap:12px; margin:16px 0; }
    .gallery.single { grid-template-columns:minmax(0,1fr); }
    figure { margin:0; border:1px solid var(--aer-line, #263644); border-radius:8px; overflow:hidden; background:var(--aer-card, #0b1117); }
    img { display:block; width:100%; height:220px; object-fit:contain; background:var(--aer-card, #0b1117); }
    .single img { height:auto; max-height:440px; }
    figcaption { padding:12px; line-height:1.55; color:var(--aer-text, #d3e0ec); font-size:14px; overflow-wrap:anywhere; }
    small { display:block; font-size:11px; color:var(--aer-muted, #a2b4c5); margin-top:7px; }
    a { color:var(--aer-link, #7dd3fc); }
    .missing { color:var(--aer-warning, #fbbf24); margin:10px; font-size:13px; }
    @media(max-width:600px) { .gallery { grid-template-columns:1fr; } .gallery img {height:auto;max-height:250px;} }
  `],
})
export class AcademyPhotoGalleryComponent {
  @Input() photos: readonly AcademyPhoto[] = [];
  readonly photoBase = PHOTO_BASE;
  missing = new Set<string>();
  markMissing(file: string): void { this.missing.add(file); }
}
