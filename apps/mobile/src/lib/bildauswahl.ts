import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import type { Datei } from "@oldtimer/shared";
import { hinweis } from "@oldtimer/shared/hinweis";
import { alsDatei } from "./mappe";

export type Foto = { uri: string };
const MAX_KANTE = 2000;
const OPTIONEN: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1, exif: false };

/** Leer, wenn abgebrochen. */
export async function ausGalerie(anzahl: number): Promise<Foto[]> {
  try {
    const r = await ImagePicker.launchImageLibraryAsync({ ...OPTIONEN, allowsMultipleSelection: anzahl > 1, selectionLimit: anzahl, orderedSelection: true });
    return r.canceled ? [] : r.assets.slice(0, anzahl);
  } catch {
    hinweis("Die Galerie konnte nicht geöffnet werden.", "fehler");
    return [];
  }
}

export async function ausKamera(): Promise<Foto[]> {
  try {
    if (!(await ImagePicker.requestCameraPermissionsAsync()).granted) {
      hinweis("Ohne Zugriff auf die Kamera geht das nicht. Du kannst ihn in den Einstellungen erlauben.", "fehler");
      return [];
    }
    const r = await ImagePicker.launchCameraAsync(OPTIONEN);
    return r.canceled ? [] : r.assets;
  } catch {
    hinweis("Die Kamera konnte nicht geöffnet werden.", "fehler");
    return [];
  }
}

/** Immer JPEG mit höchstens `kante` px: Der Server nimmt kein HEIC. Liefert auch die Adresse zum Anzeigen. */
export async function alsJpegMitVorschau({ uri }: Foto, kante = MAX_KANTE): Promise<{ uri: string; datei: Datei }> {
  const bearbeitung = ImageManipulator.manipulate(uri);
  let bild = await bearbeitung.renderAsync();
  if (Math.max(bild.width, bild.height) > kante) {
    bild = await bearbeitung.resize(bild.width >= bild.height ? { width: kante } : { height: kante }).renderAsync();
  }
  const jpeg = await bild.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  return { uri: jpeg.uri, datei: await alsDatei(jpeg.uri, "Foto", "image/jpeg") };
}

export const alsJpeg = async (foto: Foto) => (await alsJpegMitVorschau(foto)).datei;
