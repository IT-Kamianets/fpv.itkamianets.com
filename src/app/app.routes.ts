import {backendConfig} from './aervyx-firebase/backend-mode';
import {inject} from '@angular/core';
import {Router} from '@angular/router';
import { Routes } from '@angular/router';
import { buildRouteMeta } from '@wawjs/ngx-default';
import { companyProfile } from './feature/company/company.data';

const hub = () => import('./aeronix-hub/aeronix-hub.component').then(m => m.AeronixHubComponent);

const account = () => import('./aeronix-account/aeronix-account.component').then(m => m.AeronixAccountComponent);

export const routes: Routes = [
  {
    path: '',
    title: 'AERVYX — FPV Academy',
    pathMatch: 'full',
    data: {
      meta: {
        ...buildRouteMeta(companyProfile, '/'),
        title: 'AERVYX — FPV Academy',
        image: 'https://fpv.itkamianets.com/aeronix/brand.png',
        titleSuffix: '',
      },
    },
    loadComponent: () =>
      import('./academy-content/academy-content.component')
        .then((m) => m.AcademyContentComponent),
  },
  { path: 'account', title:'Особистий кабінет | AERVYX', data:{section:'account'}, loadComponent:account },
  { path: 'exam', title:'Екзаменаційний центр | AERVYX', data:{section:'exam'}, loadComponent:account },
  { path: 'community', title:'Спільнота | AERVYX', data:{section:'community'}, loadComponent:account },
  { path: 'admin', title:'Кабінет адміністратора | AERVYX', data:{section:'admin'}, loadComponent:account },
  { path: 'catalog', title: 'Каталог компонентів | AERVYX', data: { page: 'atlas' }, loadComponent: hub },
  { path: 'assistant', title: 'Помічник | AERVYX', data: { page: 'assistant' }, loadComponent: hub },
  {
    path: 'flight-awareness',
    loadComponent: () => import('./flight-awareness/flight-awareness.component').then(m => m.FlightAwarenessComponent),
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
    path: 'connection-guide',
    loadComponent: () => import('./connection-guide/connection-guide.component').then(m => m.ConnectionGuideComponent),
  },
  {
    path: 'getting-started',
    loadComponent: () => import('./getting-started/getting-started.component').then(m => m.GettingStartedComponent),
  },
  { path: 'atlas', title: 'Атлас компонентів | AERVYX', data: { page: 'atlas' }, loadComponent: hub },
  { path: 'menu', title: 'Меню | AERVYX', data: { page: 'menu' }, loadComponent: hub },
  { path: 'contact', title: 'Автор | AERVYX', data: { page: 'contact' }, loadComponent: hub },
  { path: 'flight-start', title: 'Розпочнемо політ | AERVYX', data: { page: 'flight-start' }, loadComponent: hub },
  { path: 'batteries', title: 'Акумулятори | AERVYX', data: { page: 'batteries' }, loadComponent: hub },
  { path: 'motors', title: 'Мотори | AERVYX', data: { page: 'motors' }, loadComponent: hub },
  { path: 'propellers', title: 'Пропелери | AERVYX', data: { page: 'propellers' }, loadComponent: hub },
  { path: 'frames', title: 'Рами | AERVYX', data: { page: 'frames' }, loadComponent: hub },
  { path: 'cameras', title: 'Камери | AERVYX', data: { page: 'cameras' }, loadComponent: hub },
  { path: 'controllers', title: 'Контролери | AERVYX', data: { page: 'controllers' }, loadComponent: hub },
  { path: 'antennas', title: 'Антени | AERVYX', data: { page: 'antennas' }, loadComponent: hub },
  { path: 'video-receivers', title: 'Відеоприймачі | AERVYX', data: { page: 'video-receivers' }, loadComponent: hub },
  { path: 'calculator', title: 'Калькулятор | AERVYX', data: { page: 'calculator' }, loadComponent: hub },
  { path: 'builder', title: 'Створи свій дрон | AERVYX', data: { page: 'builder' }, loadComponent: hub },
  { path: 'ready-drones', title: 'Готові рішення | AERVYX', data: { page: 'ready-drones' }, loadComponent: hub },
  { path: 'recommendation', title: 'Опитування | AERVYX', data: { page: 'recommendation' }, loadComponent: hub },
  {
    path: 'academy-demo',
    pathMatch: 'full',
    redirectTo: '',
  },
  {
    path: 'search',
    title: 'Пошук та бібліотека | AERVYX',
    loadComponent: () => import('./aervyx-search/search.component').then(m => m.AervyxSearchComponent),
  },
  {
    path: 'security',
    canActivate: [() => { const router=inject(Router); return backendConfig().then(c=>c.mode==='firebase'?router.createUrlTree(['/settings']):true).catch(()=>true); }],
    title: 'Безпека акаунта | AERVYX',
    loadComponent: () => import('./aervyx-security/security.component').then(m=>m.AervyxSecurityComponent),
  },
  {
    path: 'settings',
    title: 'AERVYX | Settings',
    loadComponent: () => import('./aervyx-firebase/settings-center.component').then(m=>m.AervyxSettingsCenterComponent),
  },
  {
    path: 'dashboard',
    title: 'AERVYX | Dashboard',
    loadComponent: () => import('./aervyx-dashboard/dashboard.component').then(m=>m.AervyxDashboardComponent),
  },
  {
    path: 'notes',
    title: 'AERVYX | Notes',
    canDeactivate: [(component: {canLeave():boolean})=>component.canLeave()],
    loadComponent: () => import('./aervyx-notes/notes.component').then(m=>m.AervyxNotesComponent),
  },
  {
    path: 'glossary',
    title: 'AERVYX | Словник і картки',
    data: {page:'glossary'},
    loadComponent: () => import('./aervyx-final/study.component').then(m=>m.AervyxStudyComponent),
  },
  {
    path: 'planner',
    title: 'AERVYX | Навчальний планер',
    data: {page:'planner'},
    loadComponent: () => import('./aervyx-final/study.component').then(m=>m.AervyxStudyComponent),
  },
  {
    path: 'feedback',
    title: 'AERVYX | Відгуки про сайт',
    data: {page:'feedback'},
    loadComponent: () => import('./aervyx-final/study.component').then(m=>m.AervyxStudyComponent),
  },
  {
    path: 'release',
    title: 'AERVYX | Офлайн та оновлення',
    data: {page:'release'},
    loadComponent: () => import('./aervyx-final/study.component').then(m=>m.AervyxStudyComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
