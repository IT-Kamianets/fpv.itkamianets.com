import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav class="main-nav" aria-label="Розділи академії">
      <a routerLink="/" routerLinkActive="current" [routerLinkActiveOptions]="{exact:true}">АКАДЕМІЯ</a>
      <a routerLink="/catalog" routerLinkActive="current">КОМПОНЕНТИ</a>
      <a routerLink="/electronics" routerLinkActive="current">ЕЛЕКТРОНІКА</a>
      <a routerLink="/interfaces" routerLinkActive="current">ІНТЕРФЕЙСИ</a>
    </nav>
    <router-outlet></router-outlet>

    <footer class="author-contact" aria-label="Автор та контакти">
      <div class="author-info">
        <span class="author-label">РОЗРОБНИК / АВТОР ПРОЄКТУ</span>
        <strong class="author-name">{{ authorNickname }}</strong>
        <span class="author-project">FPV DRONE ACADEMY UA</span>
      </div>

      <div class="contact-actions">
        <a *ngIf="telegramUrl; else telegramPending"
           class="telegram-link"
           [href]="telegramUrl"
           target="_blank"
           rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
            <path d="M22 3.5 18.7 21l-6-4.9-3 2.9.6-5.1L20 5.1 7.4 12.8 2 10.9 22 3.5Z"/>
          </svg>
          TELEGRAM: @niikovv_1 ↗
        </a>
        <ng-template #telegramPending>
          <span class="telegram-pending">TELEGRAM — КОНТАКТ НЕ ВКАЗАНО</span>
        </ng-template>
      </div>
    </footer>
  `,
  styles: [`
    :host { display: block; min-height: 100%; }
    .main-nav { max-width:1128px; margin:16px auto 0; display:flex; flex-wrap:wrap; gap:8px; padding:10px; box-sizing:border-box; border:1px solid #1e2c3a; background:#10161d; border-radius:8px; }
    .main-nav a { color:#c5d6e5; text-decoration:none; font:700 12px monospace; padding:12px; border:1px solid #293946; border-radius:5px; }
    .main-nav a.current { color:#00ff88; border-color:#00ff88; background:#11221c; }
    .main-nav a:focus-visible { outline:2px solid #00ff88; outline-offset:2px; }
    @media(max-width:600px) { .main-nav { margin:12px 16px 0; } .main-nav a { flex:1 1 auto; text-align:center; } }
    .author-contact {
      max-width: 1128px;
      margin: 12px auto 24px;
      padding: 20px;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      flex-wrap: wrap;
      background: #10161d;
      border: 1px solid #1e2c3a;
      border-top: 2px solid #00ff88;
      border-radius: 8px;
      color: #e6eef5;
      position: relative;
      z-index: 1;
    }
    .author-info { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
    .author-label, .author-project { font: 12px monospace; color: #8298ad; }
    .author-name { font: 700 19px monospace; color: #00ff88; overflow-wrap: anywhere; }
    .contact-actions { display: flex; flex-wrap: wrap; gap: 10px; max-width: 100%; }
    .telegram-link {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 12px 16px;
      border-radius: 6px;
      border: 1px solid #38bdf8;
      background: rgba(56, 189, 248, 0.08);
      color: #7dd3fc;
      text-decoration: none;
      font: 700 13px monospace;
      transition: background .2s, color .2s;
    }
    .telegram-link:hover { background: #38bdf8; color: #07121a; }
    .telegram-link:focus-visible { outline: 2px solid #e6eef5; outline-offset: 3px; }
    .telegram-link svg { flex-shrink: 0; }
    .telegram-pending { font: 12px monospace; color: #8298ad; }
    @media (max-width: 600px) {
      .author-contact { margin: 12px 16px 24px; padding: 16px; }
      .contact-actions { width: 100%; }
      .telegram-link { width: 100%; justify-content: center; box-sizing: border-box; }
    }
  `]
})
export class App {
  readonly authorNickname = 'A E R O N I X';
  readonly telegramUrl = 'https://t.me/niikovv_1';
}
