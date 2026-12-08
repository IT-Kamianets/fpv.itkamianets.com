// Photo metadata is independent of course JSON. All images are locally bundled.
export interface AcademyPhoto {
  file: string;
  alt: string;
  credit: string;
  license: string;
  licenseUrl: string;
  source: string;
  originalTitle: string;
  kind: 'photo' | 'diagram';
}
export const ACADEMY_PHOTOS: Readonly<Record<string, AcademyPhoto>> = {
  "frame": {
    "file": "frame.png",
    "alt": "Рама (зображення з наданого архіву).",
    "credit": "Надано користувачем; авторство не встановлено",
    "license": "Ліцензія не вказана",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "{DDD5DF50-8379-40F5-BE44-1AA6842489DB}.png",
    "kind": "photo"
  },
  "electricity": {
    "file": "electricity.png",
    "alt": "Вимірювальний прилад (зображення з наданого архіву).",
    "credit": "Надано користувачем; авторство не встановлено",
    "license": "Ліцензія не вказана",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "{EA7C4B0B-28D4-41B5-A7EA-A73024E5E04E}.png",
    "kind": "photo"
  },
  "motor": {
    "file": "motor.jpg",
    "alt": "Електродвигуни (зображення з наданого архіву).",
    "credit": "Надано користувачем; авторство не встановлено",
    "license": "Ліцензія не вказана",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "5211191912138746552_119.jpg",
    "kind": "photo"
  },
  "antenna": {
    "file": "antenna.jpg",
    "alt": "Антена (зображення з наданого архіву).",
    "credit": "Надано користувачем; авторство не встановлено",
    "license": "Ліцензія не вказана",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "5224183011388106956_121.jpg",
    "kind": "photo"
  },
  "display": {
    "file": "display.jpg",
    "alt": "Окуляри (зображення з наданого архіву).",
    "credit": "Надано користувачем; авторство не встановлено",
    "license": "Ліцензія не вказана",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "5235553688196162536_121.jpg",
    "kind": "photo"
  },
  "camera": {
    "file": "camera.jpg",
    "alt": "Камера (зображення з наданого архіву).",
    "credit": "Надано користувачем; авторство не встановлено",
    "license": "Ліцензія не вказана",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "5242619841405985411_120.jpg",
    "kind": "photo"
  },
  "remote": {
    "file": "remote.jpg",
    "alt": "Пульт (зображення з наданого архіву).",
    "credit": "Надано користувачем; авторство не встановлено",
    "license": "Ліцензія не вказана",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "5321248258665421323_119.jpg",
    "kind": "photo"
  },
  "battery": {
    "file": "battery.jpg",
    "alt": "Акумулятори (зображення з наданого архіву).",
    "credit": "Надано користувачем; авторство не встановлено",
    "license": "Ліцензія не вказана",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "5417996846593942084_121.jpg",
    "kind": "photo"
  },
  "props": {
    "file": "props.jpg",
    "alt": "Пропелери (зображення з наданого архіву).",
    "credit": "Надано користувачем; авторство не встановлено",
    "license": "Ліцензія не вказана",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "5425121033401868329_121.jpg",
    "kind": "photo"
  },
  "pairing": {
    "file": "illustration-pairing.svg",
    "alt": "Умовна ілюстрація: Що означає сполучення",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "pairing.svg",
    "kind": "diagram"
  },
  "signal": {
    "file": "illustration-signal.svg",
    "alt": "Умовна ілюстрація: Шлях інформації",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "signal.svg",
    "kind": "diagram"
  },
  "video-view": {
    "file": "illustration-video-view.svg",
    "alt": "Умовна ілюстрація: Відео на екрані",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "video-view.svg",
    "kind": "diagram"
  },
  "labels": {
    "file": "illustration-labels.svg",
    "alt": "Умовна ілюстрація: Виробник, модель і документація",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "labels.svg",
    "kind": "diagram"
  },
  "solder": {
    "file": "illustration-solder.svg",
    "alt": "Умовна ілюстрація: Що таке паяння",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "solder.svg",
    "kind": "diagram"
  },
  "defects": {
    "file": "illustration-defects.svg",
    "alt": "Умовна ілюстрація: Типові ознаки дефектів",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "defects.svg",
    "kind": "diagram"
  },
  "workshop": {
    "file": "illustration-workshop.svg",
    "alt": "Умовна ілюстрація: Організація навчального місця",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "workshop.svg",
    "kind": "diagram"
  },
  "virtual": {
    "file": "illustration-virtual.svg",
    "alt": "Умовна ілюстрація: Практична вправа без живлення",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "virtual.svg",
    "kind": "diagram"
  },
  "fc": {
    "file": "illustration-fc.svg",
    "alt": "Умовна ілюстрація: Польотний контролер",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "fc.svg",
    "kind": "diagram"
  },
  "esc": {
    "file": "illustration-esc.svg",
    "alt": "Умовна ілюстрація: Регулятор двигуна",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "esc.svg",
    "kind": "diagram"
  },
  "sensors": {
    "file": "illustration-sensors.svg",
    "alt": "Умовна ілюстрація: Датчики й координати",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "sensors.svg",
    "kind": "diagram"
  },
  "vtx": {
    "file": "illustration-vtx.svg",
    "alt": "Умовна ілюстрація: Відеопередавач і відеоприймач",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "vtx.svg",
    "kind": "diagram"
  },
  "rx": {
    "file": "illustration-rx.svg",
    "alt": "Умовна ілюстрація: Приймач команд",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "rx.svg",
    "kind": "diagram"
  },
  "charger": {
    "file": "illustration-charger.svg",
    "alt": "Умовна ілюстрація: Зарядний пристрій",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "charger.svg",
    "kind": "diagram"
  },
  "connectors": {
    "file": "illustration-connectors.svg",
    "alt": "Умовна ілюстрація: Роз'єми та корпуси",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "connectors.svg",
    "kind": "diagram"
  },
  "hexacopter": {
    "file": "illustration-aircraft-types.svg",
    "alt": "Умовна ілюстрація різновидів апаратів",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "aircraft-types.svg",
    "kind": "diagram"
  },
  "fixed-wing": {
    "file": "illustration-aircraft-types.svg",
    "alt": "Умовна ілюстрація різновидів апаратів",
    "credit": "Навчальна ілюстрація з попередньої версії",
    "license": "",
    "licenseUrl": "",
    "source": "",
    "originalTitle": "aircraft-types.svg",
    "kind": "diagram"
  }
};

const LESSON_PHOTOS: Readonly<Record<string, readonly string[]>> = {
  "fpv-basics/introduction": [
    "frame",
    "camera",
    "display"
  ],
  "fpv-basics/types": [
    "frame",
    "hexacopter",
    "fixed-wing"
  ],
  "fpv-basics/system": [
    "frame",
    "fc"
  ],
  "fpv-basics/learning": [
    "virtual"
  ],
  "fpv-basics/civilian-categories": [
    "frame",
    "hexacopter",
    "fixed-wing"
  ],
  "components/frames": [
    "frame",
    "fixed-wing"
  ],
  "components/motors": [
    "motor",
    "props"
  ],
  "components/electronics": [
    "fc",
    "esc"
  ],
  "components/power-camera": [
    "battery",
    "camera"
  ],
  "components/connectors": [
    "connectors"
  ],
  "components/microcontrollers": [
    "fc"
  ],
  "physics-electronics/mechanics": [
    "motor"
  ],
  "physics-electronics/voltage": [
    "electricity"
  ],
  "physics-electronics/power": [
    "battery",
    "electricity"
  ],
  "physics-electronics/measurement": [
    "sensors",
    "electricity"
  ],
  "physics-electronics/aerodynamics": [
    "fixed-wing",
    "props"
  ],
  "radio-controllers/controller-categories": [
    "remote"
  ],
  "radio-controllers/signals": [
    "rx",
    "antenna"
  ],
  "radio-controllers/antennas": [
    "antenna"
  ],
  "radio-controllers/protocols": [
    "pairing"
  ],
  "radio-controllers/controller-literacy": [
    "remote",
    "labels"
  ],
  "radio-controllers/antenna-shapes": [
    "antenna"
  ],
  "video-systems/cameras": [
    "camera"
  ],
  "video-systems/video-chain": [
    "vtx",
    "rx",
    "display"
  ],
  "video-systems/displays": [
    "display",
    "video-view"
  ],
  "video-systems/video-metrics": [
    "video-view"
  ],
  "video-systems/video-catalog": [
    "camera",
    "labels"
  ],
  "batteries-safety/battery-types": [
    "battery"
  ],
  "batteries-safety/ratings": [
    "labels"
  ],
  "batteries-safety/battery-care": [
    "charger"
  ],
  "virtual-workshop/catalog": [
    "virtual"
  ],
  "virtual-workshop/documentation": [
    "labels"
  ],
  "virtual-workshop/model": [
    "virtual"
  ],
  "virtual-workshop/construction-thinking": [
    "virtual"
  ],
  "simulator/simulation": [
    "remote",
    "display"
  ],
  "simulator/learning-log": [
    "virtual"
  ],
  "civilian-safety/privacy": [
    "virtual"
  ],
  "case-studies/hypothetical": [
    "virtual"
  ]
};

export function photosForLesson(courseId: string, lessonId: string): readonly AcademyPhoto[] {
  const photos = (LESSON_PHOTOS[courseId + '/' + lessonId] ?? [])
    .map(id => ACADEMY_PHOTOS[id])
    .filter((photo): photo is AcademyPhoto => Boolean(photo));
  return [...new Map(photos.map(photo => [photo.file, photo])).values()];
}

export function photosForCard(id: string): readonly AcademyPhoto[] {
  const photo = ACADEMY_PHOTOS[id];
  return photo ? [photo] : [];
}
