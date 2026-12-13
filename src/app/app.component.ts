import {AervyxThemeService} from './aervyx-firebase/theme.service';
import {AervyxPreferences} from './aervyx-localization/preferences.service';
import {AervyxTranslatePipe} from './aervyx-localization/preferences.service';
import { Component, inject, afterNextRender } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

import { AeronixSupportComponent } from './aeronix-support/aeronix-support.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [AervyxTranslatePipe,RouterOutlet, RouterLink, RouterLinkActive, AeronixSupportComponent],
  host: { '[class.light]': "theme() === 'light'" },
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class App {
  private readonly look=inject(AervyxThemeService);
  private readonly prefs=inject(AervyxPreferences);
  readonly theme=this.look.theme;
  constructor() {
    afterNextRender(() => {
      this.prefs.init(); this.look.init();
      const href = new URL('aeronix/favicon.ico', document.baseURI).href;
      document.querySelectorAll<HTMLLinkElement>('link[rel="icon"],link[rel="shortcut icon"]').forEach(l => l.remove());
      const icon = document.createElement('link');
      icon.rel = 'icon'; icon.href = href; document.head.appendChild(icon);
    });
  }
}
