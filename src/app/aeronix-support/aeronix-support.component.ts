import {AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import { Component } from '@angular/core';
import { MONO_JAR_URL, safeMonoJar } from './aeronix-support.config';

@Component({
  selector: 'app-aeronix-support',
  standalone: true, imports:[AervyxTranslatePipe],
  templateUrl: './aeronix-support.component.html',
  styleUrl: './aeronix-support.component.scss'
})
export class AeronixSupportComponent {
  readonly jarUrl = safeMonoJar(MONO_JAR_URL);
}
