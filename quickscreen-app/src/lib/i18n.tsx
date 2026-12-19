import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { I18nManager } from "react-native";
import { getLocales } from "expo-localization";
import { prefs } from "./storage";

/** Sprachen der App. Oberfläche: DE / AR / TR / EN – die Anleitung gibt es in allen 9 Sprachen. */
export const LANGS = ["de", "ar", "tr", "ku", "fr", "en", "pl", "ru", "uk"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_NAMES: Record<Lang, string> = { de: "Deutsch", ar: "العربية", tr: "Türkçe", ku: "Kurdî", fr: "Français", en: "English", pl: "Polski", ru: "Русский", uk: "Українська" };

const de = {
  tabs: { home: "Übersicht", screens: "Bildschirme", content: "Inhalte", walls: "Wände", guide: "Anleitung" },
  login: { tagline: "Alle deine Bildschirme. In deiner Hosentasche.", email: "E-Mail", password: "Passwort", signIn: "Anmelden", wrong: "E-Mail oder Passwort stimmt nicht.", offline: "Keine Verbindung. Bitte Internet prüfen.", noAccess: "Dieses Konto hat noch keine Bildschirme. Bitte QuickDesign kontaktieren.", help: "Zugangsdaten bekommst du von QuickDesign.", by: "by QuickDesign" },
  greet: { morning: "Guten Morgen", day: "Hallo", evening: "Guten Abend" },
  home: { title: "Übersicht", live: "Bildschirme live", of: "von", allCurrent: "Alle Boxen haben die neueste App", needUpdate: (n: number) => `${n} Box${n === 1 ? "" : "en"} brauchen ein Update`, allOn: "Alle an", allOff: "Alle aus", update: "Update", video: "Video", addBox: "Box +", screens: "Bildschirme", all: "Alle", empty: "Noch keine Box. Tippe auf „Box +“.", sentAll: (n: number) => `An ${n} Box${n === 1 ? "" : "en"} gesendet` },
  state: { on: "Läuft", off: "Aus", offline: "Offline", update: "Update" },
  screens: { title: "Bildschirme", showNumbers: "Nummer auf jedem TV anzeigen", numbersSent: "Jeder TV zeigt jetzt 15 Sekunden seine Nummer", noContent: "Kein Inhalt" },
  box: { online: "Online", offline: "Offline", lastSeen: "Zuletzt", screenOn: "Bildschirm an", screenOff: "Bildschirm aus", hdmi: "TV auf Box (HDMI)", schedule: "Zeitplan", scheduleOff: "Aus", wifi: "WLAN", keepAwake: "TV wach halten", update: "Update", restart: "Neustart", clearCache: "Cache leeren", identify: "Nummer am TV", log: "Verlauf", noLog: "Noch keine Einträge", sent: "Befehl gesendet", now: "Jetzt", playing: "Zeigt", nothing: "Kein Inhalt", rename: "Name ändern", saved: "Gespeichert" },
  plan: { title: "Zeitplan", auto: "Automatisch ein- und ausschalten", on: "An um", off: "Aus um", everyDay: "Jeden Tag gleich", save: "Speichern", saved: "Zeitplan an die Box gesendet" },
  content: { title: "Inhalte", upload: "Video vom iPhone hochladen", uploadHint: "Aus Fotos · läuft weiter, auch wenn du wechselst", uploading: "Wird hochgeladen", done: "Hochgeladen", videos: "Videos", empty: "Noch keine Videos.", sendTo: "An Bildschirme senden", pickScreens: "Auf welchen Bildschirmen?", sent: "Video gesendet – die Boxen laden es im Hintergrund", pickVideo: "Tippe zuerst auf ein Video", failed: "Hochladen fehlgeschlagen" },
  walls: { title: "Videowände", boxes: "Boxen", sync: "Sync-Start", synced: "Alle Boxen starten jetzt gleichzeitig", on: "An", off: "Aus", empty: "Noch keine Videowand. Videowände richtet QuickDesign für dich ein.", running: "Läuft", paused: "Pausiert", landscape: "Quer", portrait: "Hochkant" },
  add: { title: "Box hinzufügen", lead: "Auf dem Fernseher steht ein 6-stelliger Code.", code: "Code vom TV", name: "Name (z. B. Theke links)", orientation: "Ausrichtung", add: "Box hinzufügen", done: "Box hinzugefügt", badCode: "Diesen Code gibt es nicht (mehr). Bitte den Code auf dem TV prüfen.", failed: "Hinzufügen fehlgeschlagen." },
  settings: { title: "Einstellungen", account: "Konto", customer: "Kunde", language: "Sprache", signOut: "Abmelden", version: "Version", support: "Hilfe von QuickDesign" },
  common: { cancel: "Abbrechen", error: "Etwas ist schiefgelaufen", retry: "Erneut versuchen", close: "Schließen" },
};
type Dict = typeof de;

const ar: Dict = {
  tabs: { home: "الرئيسية", screens: "الشاشات", content: "المحتوى", walls: "الجدران", guide: "الشرح" },
  login: { tagline: "كل شاشاتك… في جيبك.", email: "البريد الإلكتروني", password: "كلمة المرور", signIn: "تسجيل الدخول", wrong: "البريد أو كلمة المرور غير صحيحة.", offline: "لا يوجد اتصال. تأكد من الإنترنت.", noAccess: "هذا الحساب ليس له شاشات بعد. تواصل مع QuickDesign.", help: "تحصل على بيانات الدخول من QuickDesign.", by: "by QuickDesign" },
  greet: { morning: "صباح الخير", day: "أهلاً", evening: "مساء الخير" },
  home: { title: "الرئيسية", live: "شاشات تعمل الآن", of: "من", allCurrent: "كل البوكسات عليها آخر نسخة", needUpdate: (n) => `${n} بوكس بحاجة لتحديث`, allOn: "تشغيل الكل", allOff: "إطفاء الكل", update: "تحديث", video: "فيديو", addBox: "بوكس +", screens: "الشاشات", all: "الكل", empty: "لا يوجد بوكس بعد. اضغط «بوكس +».", sentAll: (n) => `تم الإرسال إلى ${n} بوكس` },
  state: { on: "يعمل", off: "مطفأ", offline: "غير متصل", update: "تحديث" },
  screens: { title: "الشاشات", showNumbers: "إظهار الرقم على كل تلفزيون", numbersSent: "كل تلفزيون يعرض رقمه الآن لمدة 15 ثانية", noContent: "بدون محتوى" },
  box: { online: "متصل", offline: "غير متصل", lastSeen: "آخر اتصال", screenOn: "الشاشة تعمل", screenOff: "الشاشة مطفأة", hdmi: "تحويل التلفزيون للبوكس (HDMI)", schedule: "الجدولة", scheduleOff: "متوقفة", wifi: "الواي فاي", keepAwake: "إبقاء التلفزيون يعمل", update: "تحديث", restart: "إعادة تشغيل", clearCache: "مسح الكاش", identify: "الرقم على التلفزيون", log: "السجل", noLog: "لا يوجد سجل بعد", sent: "تم إرسال الأمر", now: "الآن", playing: "يعرض", nothing: "بدون محتوى", rename: "تغيير الاسم", saved: "تم الحفظ" },
  plan: { title: "الجدولة", auto: "تشغيل وإطفاء تلقائي", on: "تشغيل الساعة", off: "إطفاء الساعة", everyDay: "نفس الوقت كل يوم", save: "حفظ", saved: "تم إرسال الجدولة للبوكس" },
  content: { title: "المحتوى", upload: "رفع فيديو من الآيفون", uploadHint: "من الصور · يكمل الرفع حتى لو انتقلت لصفحة ثانية", uploading: "جارِ الرفع", done: "تم الرفع", videos: "الفيديوهات", empty: "لا توجد فيديوهات بعد.", sendTo: "إرسال إلى الشاشات", pickScreens: "على أي شاشات؟", sent: "تم إرسال الفيديو – البوكسات تحمّله بالخلفية", pickVideo: "اختر فيديو أولاً", failed: "فشل الرفع" },
  walls: { title: "جدران الفيديو", boxes: "البوكسات", sync: "تشغيل متزامن", synced: "كل البوكسات تبدأ الآن معاً", on: "تشغيل", off: "إطفاء", empty: "لا يوجد جدار فيديو بعد. QuickDesign يجهزه لك.", running: "يعمل", paused: "متوقف", landscape: "عرضي", portrait: "طولي" },
  add: { title: "إضافة بوكس", lead: "على التلفزيون يظهر رمز من 6 أرقام.", code: "الرمز من التلفزيون", name: "الاسم (مثلاً: الكاونتر يسار)", orientation: "الاتجاه", add: "إضافة البوكس", done: "تمت إضافة البوكس", badCode: "هذا الرمز غير موجود. تأكد من الرمز على التلفزيون.", failed: "فشلت الإضافة." },
  settings: { title: "الإعدادات", account: "الحساب", customer: "العميل", language: "اللغة", signOut: "تسجيل الخروج", version: "النسخة", support: "مساعدة من QuickDesign" },
  common: { cancel: "إلغاء", error: "حدث خطأ", retry: "إعادة المحاولة", close: "إغلاق" },
};

const tr: Dict = {
  tabs: { home: "Genel", screens: "Ekranlar", content: "İçerik", walls: "Duvarlar", guide: "Kılavuz" },
  login: { tagline: "Tüm ekranların. Cebinde.", email: "E-posta", password: "Şifre", signIn: "Giriş yap", wrong: "E-posta veya şifre yanlış.", offline: "Bağlantı yok. İnterneti kontrol et.", noAccess: "Bu hesabın henüz ekranı yok. Lütfen QuickDesign ile iletişime geç.", help: "Giriş bilgilerini QuickDesign verir.", by: "by QuickDesign" },
  greet: { morning: "Günaydın", day: "Merhaba", evening: "İyi akşamlar" },
  home: { title: "Genel bakış", live: "Canlı ekranlar", of: "/", allCurrent: "Tüm kutular güncel", needUpdate: (n) => `${n} kutu güncelleme bekliyor`, allOn: "Hepsini aç", allOff: "Hepsini kapat", update: "Güncelle", video: "Video", addBox: "Kutu +", screens: "Ekranlar", all: "Tümü", empty: "Henüz kutu yok. „Kutu +“ya dokun.", sentAll: (n) => `${n} kutuya gönderildi` },
  state: { on: "Açık", off: "Kapalı", offline: "Çevrimdışı", update: "Güncelle" },
  screens: { title: "Ekranlar", showNumbers: "Her TV'de numarayı göster", numbersSent: "Her TV şimdi 15 saniye numarasını gösteriyor", noContent: "İçerik yok" },
  box: { online: "Çevrimiçi", offline: "Çevrimdışı", lastSeen: "Son görülme", screenOn: "Ekran açık", screenOff: "Ekran kapalı", hdmi: "TV'yi kutuya al (HDMI)", schedule: "Zamanlama", scheduleOff: "Kapalı", wifi: "Wi‑Fi", keepAwake: "TV'yi açık tut", update: "Güncelle", restart: "Yeniden başlat", clearCache: "Önbelleği temizle", identify: "TV'de numara", log: "Geçmiş", noLog: "Henüz kayıt yok", sent: "Komut gönderildi", now: "Şimdi", playing: "Gösteriyor", nothing: "İçerik yok", rename: "Adı değiştir", saved: "Kaydedildi" },
  plan: { title: "Zamanlama", auto: "Otomatik aç / kapat", on: "Açılış", off: "Kapanış", everyDay: "Her gün aynı", save: "Kaydet", saved: "Zamanlama kutuya gönderildi" },
  content: { title: "İçerik", upload: "iPhone'dan video yükle", uploadHint: "Fotoğraflardan · sayfa değiştirsen de devam eder", uploading: "Yükleniyor", done: "Yüklendi", videos: "Videolar", empty: "Henüz video yok.", sendTo: "Ekranlara gönder", pickScreens: "Hangi ekranlara?", sent: "Video gönderildi – kutular arka planda indiriyor", pickVideo: "Önce bir video seç", failed: "Yükleme başarısız" },
  walls: { title: "Video duvarları", boxes: "Kutular", sync: "Senkron başlat", synced: "Tüm kutular şimdi aynı anda başlıyor", on: "Aç", off: "Kapat", empty: "Henüz video duvarı yok. QuickDesign senin için kurar.", running: "Çalışıyor", paused: "Duraklatıldı", landscape: "Yatay", portrait: "Dikey" },
  add: { title: "Kutu ekle", lead: "Televizyonda 6 haneli bir kod görünür.", code: "TV'deki kod", name: "Ad (ör. Tezgâh sol)", orientation: "Yön", add: "Kutu ekle", done: "Kutu eklendi", badCode: "Bu kod yok. Lütfen TV'deki kodu kontrol et.", failed: "Eklenemedi." },
  settings: { title: "Ayarlar", account: "Hesap", customer: "Müşteri", language: "Dil", signOut: "Çıkış yap", version: "Sürüm", support: "QuickDesign'dan yardım" },
  common: { cancel: "İptal", error: "Bir şeyler ters gitti", retry: "Tekrar dene", close: "Kapat" },
};

const en: Dict = {
  tabs: { home: "Overview", screens: "Screens", content: "Content", walls: "Walls", guide: "Guide" },
  login: { tagline: "All your screens. In your pocket.", email: "Email", password: "Password", signIn: "Sign in", wrong: "Email or password is wrong.", offline: "No connection. Please check the internet.", noAccess: "This account has no screens yet. Please contact QuickDesign.", help: "You get your login from QuickDesign.", by: "by QuickDesign" },
  greet: { morning: "Good morning", day: "Hello", evening: "Good evening" },
  home: { title: "Overview", live: "Screens live", of: "of", allCurrent: "All boxes are up to date", needUpdate: (n) => `${n} box${n === 1 ? "" : "es"} need an update`, allOn: "All on", allOff: "All off", update: "Update", video: "Video", addBox: "Box +", screens: "Screens", all: "All", empty: "No box yet. Tap “Box +”.", sentAll: (n) => `Sent to ${n} box${n === 1 ? "" : "es"}` },
  state: { on: "On", off: "Off", offline: "Offline", update: "Update" },
  screens: { title: "Screens", showNumbers: "Show number on every TV", numbersSent: "Every TV now shows its number for 15 seconds", noContent: "No content" },
  box: { online: "Online", offline: "Offline", lastSeen: "Last seen", screenOn: "Screen on", screenOff: "Screen off", hdmi: "Switch TV to box (HDMI)", schedule: "Schedule", scheduleOff: "Off", wifi: "Wi‑Fi", keepAwake: "Keep TV awake", update: "Update", restart: "Restart", clearCache: "Clear cache", identify: "Number on TV", log: "History", noLog: "No entries yet", sent: "Command sent", now: "Now", playing: "Showing", nothing: "No content", rename: "Rename", saved: "Saved" },
  plan: { title: "Schedule", auto: "Turn on and off automatically", on: "On at", off: "Off at", everyDay: "Same every day", save: "Save", saved: "Schedule sent to the box" },
  content: { title: "Content", upload: "Upload video from iPhone", uploadHint: "From Photos · keeps going if you switch screens", uploading: "Uploading", done: "Uploaded", videos: "Videos", empty: "No videos yet.", sendTo: "Send to screens", pickScreens: "Which screens?", sent: "Video sent – the boxes download it in the background", pickVideo: "Tap a video first", failed: "Upload failed" },
  walls: { title: "Video walls", boxes: "Boxes", sync: "Sync start", synced: "All boxes now start at the same time", on: "On", off: "Off", empty: "No video wall yet. QuickDesign sets it up for you.", running: "Running", paused: "Paused", landscape: "Landscape", portrait: "Portrait" },
  add: { title: "Add box", lead: "The TV shows a 6-digit code.", code: "Code from the TV", name: "Name (e.g. Counter left)", orientation: "Orientation", add: "Add box", done: "Box added", badCode: "This code doesn't exist. Please check the code on the TV.", failed: "Could not add the box." },
  settings: { title: "Settings", account: "Account", customer: "Customer", language: "Language", signOut: "Sign out", version: "Version", support: "Help from QuickDesign" },
  common: { cancel: "Cancel", error: "Something went wrong", retry: "Try again", close: "Close" },
};

const UI: Record<Lang, Dict> = { de, ar, tr, en, ku: en, fr: en, pl: en, ru: en, uk: en };

/** Anleitung „Box verbinden“ – in allen Sprachen */
export const GUIDE: Record<Lang, { title: string; sub: string; cta: string; steps: string[] }> = {
  de: { title: "Box verbinden", sub: "5 Schritte – 2 Minuten", cta: "Box jetzt hinzufügen", steps: ["Box per HDMI-Kabel an den Fernseher und an den Strom anschließen.", "Fernseher einschalten und den HDMI-Eingang wählen.", "Mit der Fernbedienung der Box das WLAN verbinden – danach steht ein 6-stelliger Code auf dem TV.", "In der App „Box hinzufügen“ tippen und den Code eintippen.", "Fertig! Unter „Inhalte“ ein Video senden – die Box zeigt es sofort."] },
  ar: { title: "ربط البوكس", sub: "5 خطوات – دقيقتان", cta: "أضف البوكس الآن", steps: ["وصّل البوكس بالتلفزيون بكابل HDMI ثم بالكهرباء.", "شغّل التلفزيون واختر مدخل HDMI.", "اتصل بالواي فاي بريموت البوكس – بعدها يظهر رمز من 6 أرقام على التلفزيون.", "في التطبيق اضغط «إضافة بوكس» واكتب الرمز.", "انتهى! من «المحتوى» أرسل فيديو – والبوكس يعرضه فوراً."] },
  tr: { title: "Kutuyu bağla", sub: "5 adım – 2 dakika", cta: "Şimdi kutu ekle", steps: ["Kutuyu HDMI kablosuyla televizyona ve prize bağla.", "Televizyonu aç ve HDMI girişini seç.", "Kutunun kumandasıyla Wi‑Fi'ye bağlan – ardından TV'de 6 haneli bir kod görünür.", "Uygulamada „Kutu ekle“ye dokun ve kodu yaz.", "Bitti! „İçerik“ bölümünden bir video gönder – kutu hemen gösterir."] },
  ku: { title: "Boxê girê bide", sub: "5 gav – 2 deqîqe", cta: "Niha box zêde bike", steps: ["Boxê bi kabloya HDMI bi televizyonê û bi elektrîkê ve girê bide.", "Televizyonê veke û têketina HDMI hilbijêre.", "Bi kumandeya boxê WLAN girê bide – paşê li ser televizyonê kodek 6 hejmarî xuya dibe.", "Di sepanê de „Box zêde bike“ bitikîne û kodê binivîse.", "Qediya! Ji „Naverok“ vîdyoyekê bişîne – box yekser nîşan dide."] },
  fr: { title: "Connecter la box", sub: "5 étapes – 2 minutes", cta: "Ajouter une box", steps: ["Branche la box à la télé avec le câble HDMI, puis au courant.", "Allume la télé et choisis l’entrée HDMI.", "Connecte le Wi‑Fi avec la télécommande de la box – un code à 6 chiffres s’affiche ensuite à l’écran.", "Dans l’app, touche « Ajouter une box » et saisis le code.", "C’est fait ! Envoie une vidéo depuis « Contenus » – la box l’affiche aussitôt."] },
  en: { title: "Connect your box", sub: "5 steps – 2 minutes", cta: "Add a box now", steps: ["Plug the box into the TV with the HDMI cable, then into power.", "Turn on the TV and select the HDMI input.", "Connect Wi‑Fi with the box remote – then a 6-digit code appears on the TV.", "In the app, tap “Add box” and type the code.", "Done! Send a video under “Content” – the box shows it right away."] },
  pl: { title: "Podłącz box", sub: "5 kroków – 2 minuty", cta: "Dodaj box teraz", steps: ["Podłącz box do telewizora kablem HDMI, a potem do prądu.", "Włącz telewizor i wybierz wejście HDMI.", "Połącz Wi‑Fi pilotem boxa – potem na ekranie pojawi się 6-cyfrowy kod.", "W aplikacji stuknij „Dodaj box” i wpisz kod.", "Gotowe! Wyślij film w „Treści” – box od razu go pokaże."] },
  ru: { title: "Подключите бокс", sub: "5 шагов – 2 минуты", cta: "Добавить бокс", steps: ["Подключите бокс к телевизору кабелем HDMI, затем к розетке.", "Включите телевизор и выберите вход HDMI.", "Подключите Wi‑Fi пультом бокса – затем на экране появится 6-значный код.", "В приложении нажмите «Добавить бокс» и введите код.", "Готово! Отправьте видео в разделе «Контент» – бокс сразу его покажет."] },
  uk: { title: "Підключіть бокс", sub: "5 кроків – 2 хвилини", cta: "Додати бокс", steps: ["Підключіть бокс до телевізора кабелем HDMI, потім до розетки.", "Увімкніть телевізор і виберіть вхід HDMI.", "Підключіть Wi‑Fi пультом боксу – потім на екрані з’явиться 6-значний код.", "У застосунку натисніть «Додати бокс» і введіть код.", "Готово! Надішліть відео в розділі «Контент» – бокс одразу його покаже."] },
};

type Ctx = { lang: Lang; t: Dict; rtl: boolean; setLang: (l: Lang) => void; ready: boolean };
const LangCtx = createContext<Ctx | null>(null);

function deviceLang(): Lang {
  const code = getLocales()[0]?.languageCode ?? "de";
  return (LANGS as readonly string[]).includes(code) ? (code as Lang) : code === "ckb" || code === "kmr" ? "ku" : "de";
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("de");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Layout bleibt links→rechts; Arabisch wird pro Bildschirm gespiegelt (stabiler als globales RTL)
    I18nManager.allowRTL(false);
    void prefs.get("lang").then((v) => {
      setLangState(v && (LANGS as readonly string[]).includes(v) ? (v as Lang) : deviceLang());
      setReady(true);
    });
  }, []);
  const value = useMemo<Ctx>(
    () => ({
      lang,
      t: UI[lang],
      rtl: lang === "ar",
      ready,
      setLang: (l) => {
        setLangState(l);
        void prefs.set("lang", l);
      },
    }),
    [lang, ready],
  );
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useT() {
  const v = useContext(LangCtx);
  if (!v) throw new Error("LangProvider fehlt");
  return v;
}
