import { Routes } from '@angular/router';
import { buildRouteMeta } from '@wawjs/ngx-default';
import { companyProfile } from './feature/company/company.data';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    data: {
      meta: {
        ...buildRouteMeta(companyProfile, '/'),
        titleSuffix: '',
      },
    },
    loadComponent: () =>
      import('./academy-content/academy-content.component')
        .then((m) => m.AcademyContentComponent),
  },
  {
    path: 'catalog',
    data: { view: 'catalog' },
    loadComponent: () =>
      import('./component-catalog/component-catalog.component')
        .then(m => m.ComponentCatalogComponent),
  },
  {
    path: 'electronics',
    data: { view: 'electronics' },
    loadComponent: () =>
      import('./component-catalog/component-catalog.component')
        .then(m => m.ComponentCatalogComponent),
  },
  {
    path: 'interfaces',
    data: { view: 'interfaces' },
    loadComponent: () =>
      import('./component-catalog/component-catalog.component')
        .then(m => m.ComponentCatalogComponent),
  },
  {
    path: 'academy-demo',
    pathMatch: 'full',
    redirectTo: '',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
