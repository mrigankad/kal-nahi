'use client';
import { Capacitor } from '@capacitor/core';

/** True inside the Android app, false in a browser. */
export const onPhone = () => Capacitor.isNativePlatform();

/** Android's back button goes back a screen, and leaves the app from the first one. */
export function onBackButton(isFirst: () => boolean) {
  if (!onPhone()) return () => {};
  const sub = import('@capacitor/app').then(({ App }) => App.addListener('backButton', () => {
    const sheet = document.querySelector<HTMLElement>('.veil');
    if (sheet) sheet.click(); else if (isFirst()) App.exitApp(); else window.history.back();
  }));
  return () => { sub.then((s) => s.remove()); };
}

/** One reminder for each letter, whichever of its screens it opens. */
const bell = (letter: string) => [...letter.split('/').pop()!].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) & 0x7fffffff;

/** Takes back the reminder of a letter that is dealt with. */
export async function unring(letter: string) {
  if (!onPhone()) return;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.cancel({ notifications: [{ id: bell(letter) }] }).catch(() => {});
}

/** A real notification around the chosen hour. Exact timing would send people to a settings page first. False when the person says no to notifications. */
export async function ring(title: string, body: string, date: string, hour: number, letter: string) {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  if ((await LocalNotifications.requestPermissions()).display !== 'granted') return false;
  const at = new Date(`${date}T${String(hour).padStart(2, '0')}:00:00`);
  await LocalNotifications.schedule({ notifications: [{ id: bell(letter), title, body, schedule: { at, allowWhileIdle: true }, isExactNotification: false, extra: { letter } }] });
  return true;
}

/** Opens the letter when its reminder is tapped. */
export function onReminder(open: (letter: string) => void) {
  if (!onPhone()) return () => {};
  const sub = import('@capacitor/local-notifications').then(({ LocalNotifications }) => LocalNotifications.addListener('localNotificationActionPerformed', (e) => { const id = e.notification.extra?.letter; if (id) open(id); }));
  return () => { sub.then((s) => s.remove()); };
}

/** Hands the reply, and the paper when there is one, to WhatsApp, Gmail or any other app. */
export async function shareOut(title: string, text: string, file: File | null) {
  const { Share } = await import('@capacitor/share');
  let files: string[] | undefined;
  if (file) {
    const { Directory, Filesystem } = await import('@capacitor/filesystem');
    const data = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(file); });
    files = [(await Filesystem.writeFile({ path: file.name, data, directory: Directory.Cache })).uri];
  }
  await Share.share({ title, text, dialogTitle: title, ...(files ? { files } : {}) });
}
