// Central audited image registry. No unreviewed image can become a catalog photo.
export interface AcademyPhoto {
  file: string; alt: string; credit: string; license: string; licenseUrl: string;
  source: string; originalTitle: string; kind: 'photo' | 'diagram';
  changes?: string; origin?: 'commons' | 'user';
}
export const PHOTO_BASE = 'data/academy/verified-photos/';
export const ACADEMY_PHOTOS: Readonly<Record<string, AcademyPhoto>> = {
  "frame": {
    "file": "frame.jpg",
    "alt": "Відкрита карбонова рама, видима у складі моделі квадрокоптера. На фото не окрема гола рама.",
    "credit": "Lucasbosch",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:XLabs_Shrike_V2_200_mm_quadcopter_frame_with_components.jpg",
    "originalTitle": "XLabs Shrike V2 200 mm quadcopter frame with components.jpg",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  },
  "motor": {
    "file": "motor.jpg",
    "alt": "Безщітковий електромотор з зовнішнім ротором (outrunner); демонстраційний приклад.",
    "credit": "1sfoerster",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Outrunner.jpg",
    "originalTitle": "Outrunner.jpg",
    "kind": "photo",
    "changes": "Обрізано та зменшено",
    "origin": "commons"
  },
  "props": {
    "file": "props.jpg",
    "alt": "Дволопатевий пропелер квадрокоптера, вид зверху. На фото також видно частину кріплення.",
    "credit": "Ali.yusuf7",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Propeller_of_a_Quadcopter_-_Top_view.JPG",
    "originalTitle": "Propeller of a Quadcopter - Top view.JPG",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  },
  "fc": {
    "file": "fc.jpg",
    "alt": "Плата польотного контролера: передня та зворотна сторони. Це одна плата, а не дві різні моделі.",
    "credit": "Lucasbosch",
    "license": "Public domain",
    "licenseUrl": "",
    "source": "https://commons.wikimedia.org/wiki/File:AbuseMark_AfroFlight_Naze_32_Flight_Controller_rev5_white.jpg",
    "originalTitle": "AbuseMark AfroFlight Naze 32 Flight Controller rev5 white.jpg",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  },
  "esc": {
    "file": "esc.jpg",
    "alt": "Окремі електронні регулятори обертів безщіткових моторів квадрокоптера. Приклад зовнішнього вигляду, не підбір електроніки.",
    "credit": "Unknownlfcg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "source": "https://commons.wikimedia.org/wiki/File:1-Pcs-BLHeli-12A-Brushless-High-Speed-ESC-OneShot125-2-4S-For-FPV-Quadcopter-Mini-Quadcopter(1).jpg",
    "originalTitle": "1-Pcs-BLHeli-12A-Brushless-High-Speed-ESC-OneShot125-2-4S-For-FPV-Quadcopter-Mini-Quadcopter(1).jpg",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  },
  "battery": {
    "file": "battery.jpg",
    "alt": "Заводський літій-полімерний акумулятор цивільного квадрокоптера Parrot AR.Drone.",
    "credit": "Rhorton4549",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:AR_Drone_Battery_Top.jpg",
    "originalTitle": "AR Drone Battery Top.jpg",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  },
  "display": {
    "file": "display.jpg",
    "alt": "FPV-окуляри DJI. Це пристрій відображення, а не окремий модуль VRX.",
    "credit": "SimonWaldherr",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "source": "https://commons.wikimedia.org/wiki/File:DJI_Goggles.jpg",
    "originalTitle": "DJI Goggles.jpg",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  },
  "rx": {
    "file": "rx.jpg",
    "alt": "Приймач радіокерованої моделі Futaba, не побутове радіо.",
    "credit": "Daniel van den Ouden",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
    "source": "https://commons.wikimedia.org/wiki/File:Futaba_receiver.jpg",
    "originalTitle": "Futaba receiver.jpg",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  },
  "charger": {
    "file": "charger.jpg",
    "alt": "Зарядний пристрій для LiPo-пакетів радіокерованих моделей.",
    "credit": "SokilFPV",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "source": "https://commons.wikimedia.org/wiki/File:ToolkitRC_M8S_LiPo_battery_charger.jpg",
    "originalTitle": "ToolkitRC M8S LiPo battery charger.jpg",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  },
  "sensors": {
    "file": "sensors.jpg",
    "alt": "Приклад GPS-модуля навчальної електроніки; не спеціалізована плата конкретного дрона.",
    "credit": "oomlout",
    "license": "CC BY-SA 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0",
    "source": "https://commons.wikimedia.org/wiki/File:Adafruit_GPS_Module_Breakout.jpg",
    "originalTitle": "Adafruit GPS Module Breakout.jpg",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  },
  "defects": {
    "file": "defects.jpg",
    "alt": "Пошкоджений каркас квадрокоптера: приклад механічного дефекту.",
    "credit": "Ramiseif7",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Broken_Quadcopter_frame.jpg",
    "originalTitle": "Broken Quadcopter frame.jpg",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  },
  "camera": {
    "file": "camera.jpg",
    "alt": "Окрема FPV-камера RunCam Eagle з кронштейном. Це не USB-вебкамера.",
    "credit": "Lucasbosch",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Runcam_Eagle_black_FPV_camera_with_bracket.jpg",
    "originalTitle": "Runcam Eagle black FPV camera with bracket.jpg",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  },
  "antenna": {
    "file": "antenna.jpg",
    "alt": "Відеоантена FPV типу cloverleaf. На фото саме антена, а не інший радіопристрій.",
    "credit": "Lucasbosch",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:5.8_GHz_cloverleaf_antenna_with_SMA_connector.jpg",
    "originalTitle": "5.8 GHz cloverleaf antenna with SMA connector.jpg",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  },
  "remote": {
    "file": "remote.jpg",
    "alt": "Компактна двостикова апаратура керування цивільними мікроквадрокоптерами.",
    "credit": "SokilFPV",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "source": "https://commons.wikimedia.org/wiki/File:BetaFPV_LiteRadio_2.jpg",
    "originalTitle": "BetaFPV LiteRadio 2.jpg",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  },
  "vtx": {
    "file": "vtx.jpg",
    "alt": "Окремий відеопередавач FPV з кабелем антени, а не камера, приймач чи радіостанція.",
    "credit": "Lucasbosch",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
    "source": "https://commons.wikimedia.org/wiki/File:TeamBlacksheep_(TBS)_Unify_Pro_HV_5.8_GHz_RF_video_transmitter_with_RP_SMA_pigtail_front.png",
    "originalTitle": "TeamBlacksheep (TBS) Unify Pro HV 5.8 GHz RF video transmitter with RP SMA pigtail front.png",
    "kind": "photo",
    "changes": "Зменшено для сайту",
    "origin": "commons"
  }
};

export function photoUrl(id: string): string {
  const photo = ACADEMY_PHOTOS[id];
  return photo ? PHOTO_BASE + photo.file : '';
}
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
