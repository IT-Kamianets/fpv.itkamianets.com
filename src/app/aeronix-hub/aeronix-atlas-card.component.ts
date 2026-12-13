import {AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import { Component, Input, signal } from '@angular/core';
import type { AtlasEntry } from './aeronix-atlas.data';
import { ACADEMY_PHOTOS } from '../academy-photos';
import { AcademyPhotoGalleryComponent } from '../academy-photo-gallery.component';

@Component({
 selector:'app-aeronix-atlas-card',standalone:true,imports:[AervyxTranslatePipe,AcademyPhotoGalleryComponent],
 templateUrl:'./aeronix-atlas-card.component.html',styleUrl:'./aeronix-atlas-card.component.scss'
})
export class AeronixAtlasCardComponent {
 @Input({required:true}) entry!:AtlasEntry;
 readonly photos=ACADEMY_PHOTOS;
 readonly selected=signal<number|null>(null);
}
