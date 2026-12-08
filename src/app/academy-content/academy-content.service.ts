import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type {
  AcademyCourse,
  AcademyIndexItem
} from './academy-content.models';

@Injectable({ providedIn: 'root' })
export class AcademyContentService {
  private readonly platform = inject(PLATFORM_ID);

  private async read<T>(file: string): Promise<T> {
    if (!isPlatformBrowser(this.platform)) {
      throw new Error('Дані завантажуються у браузері.');
    }

    const url = new URL(
      'data/academy/' + file,
      document.baseURI
    );

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error('HTTP ' + response.status);
    }

    return await response.json() as T;
  }

  loadIndex(): Promise<AcademyIndexItem[]> {
    return this.read<AcademyIndexItem[]>('courses.json');
  }

  loadCourse(id: string): Promise<AcademyCourse> {
    if (!/^[a-z0-9-]+$/.test(id)) {
      return Promise.reject(
        new Error('Некоректний ідентифікатор курсу')
      );
    }

    return this.read<AcademyCourse>(
      'courses/' + id + '.json'
    );
  }
}
