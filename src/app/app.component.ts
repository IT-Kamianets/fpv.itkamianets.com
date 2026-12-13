import {AervyxTranslatePipe} from './aervyx-localization/preferences.service';
import {AervyxLanguagePickerComponent} from './aervyx-localization/language-picker.component';
import { Component, signal, afterNextRender } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

import { AeronixSupportComponent } from './aeronix-support/aeronix-support.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [AervyxTranslatePipe,AervyxLanguagePickerComponent,RouterOutlet, RouterLink, RouterLinkActive, AeronixSupportComponent],
  host: { '[class.light]': "theme() === 'light'" },
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class App {
  readonly theme = signal<'dark' | 'light'>('dark');
  constructor() {
    afterNextRender(() => {
      try {
        const saved = localStorage.getItem('aeronix-theme');
        if (saved === 'light' || saved === 'dark') this.theme.set(saved);
        else if (matchMedia('(prefers-color-scheme: light)').matches) this.theme.set('light');
      } catch {}
      const href = new URL('aeronix/favicon.ico', document.baseURI).href;
      document.querySelectorAll<HTMLLinkElement>('link[rel="icon"],link[rel="shortcut icon"]').forEach(l => l.remove());
      const icon = document.createElement('link');
      icon.rel = 'icon'; icon.href = href; document.head.appendChild(icon);
    });
  }
  toggleTheme(): void {
    const next = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    try { localStorage.setItem('aeronix-theme', next); } catch {}
  }
}
