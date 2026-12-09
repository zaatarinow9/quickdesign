/**
 * Vorschau-Modus mit Beispieldaten (EXPO_PUBLIC_DEMO=1) – nur für Bildschirmfotos/Präsentation.
 * Im echten Build ist der Modus aus.
 */
export const DEMO = process.env.EXPO_PUBLIC_DEMO === "1";

const now = Date.now();
const ago = (min: number) => new Date(now - min * 60000).toISOString();
const day = (d: number) => new Date(now + d * 86400000).toISOString().slice(0, 10);
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const inquiries = [
  { id: id(1), reference: "QD-000184", status: "neu", name: "Laura Becker", company_name: "Café Lindenblatt", email: "laura@lindenblatt.de", phone: "+49 681 123456", message: "Hallo, wir brauchen eine neue Schaufensterbeschriftung und 500 Flyer für unsere Neueröffnung am 1. Dezember. Können Sie uns ein Angebot machen?", interests: ["Schaufenster", "Flyer"], internal_notes: null, created_at: ago(14), landing_page: "/leistungen" },
  { id: id(2), reference: "QD-000183", status: "neu", name: "Ahmad Al-Hassan", company_name: null, email: "ahmad@example.de", phone: "+49 176 5550123", message: "Ich möchte meinen Lieferwagen komplett folieren lassen (VW Crafter). Was kostet das ungefähr?", interests: ["Fahrzeugbeschriftung"], internal_notes: null, created_at: ago(95), landing_page: "/" },
  { id: id(3), reference: "QD-000181", status: "in_bearbeitung", name: "Thomas Wagner", company_name: "Wagner Bau GmbH", email: "t.wagner@wagner-bau.de", phone: "+49 681 987654", message: "Bauzaunbanner 3,40 × 1,73 m, 6 Stück mit Logo.", interests: ["Banner"], internal_notes: "Angebot bis Freitag", created_at: ago(60 * 26), landing_page: "/" },
  { id: id(4), reference: "QD-000179", status: "erledigt", name: "Sara Nouri", company_name: "Praxis Nouri", email: "info@praxis-nouri.de", phone: null, message: "Praxisschild aus Acryl, 60 × 40 cm.", interests: ["Schilder"], internal_notes: null, created_at: ago(60 * 72), landing_page: "/" },
];

const projects = [
  { id: id(11), number: "AU-2026-0142", title: "Schaufenster Café Lindenblatt", kind: "auftrag", status: "in_arbeit", customer_name: "Laura Becker", company_name: "Café Lindenblatt", email: "laura@lindenblatt.de", phone: "+49 681 123456", appointment_type: "montage", appointment_date: day(0), appointment_time: "09:30:00", duration_hours: 3, site_street: "Bahnhofstraße 42", site_postal_code: "66111", site_city: "Saarbrücken", site_contact_name: "Laura Becker", site_contact_phone: "+49 681 123456", crew_notes: "Folie liegt im Lager Regal B. Leiter mitnehmen, Fenster vorher reinigen.", collect_amount: 450, internal_notes: null, value_gross: 1290, maps_url: "https://maps.apple.com/?q=Saarbrücken", navigation_url: "https://maps.apple.com/?q=Saarbrücken" },
  { id: id(12), number: "TE-2026-0088", title: "Material abholen – Folien", kind: "aufgabe", status: "angenommen", customer_name: "QuickDesign", company_name: null, appointment_type: "besorgung", appointment_date: day(0), appointment_time: "14:00:00", site_city: "Völklingen" },
  { id: id(13), number: "AU-2026-0139", title: "Fahrzeugfolierung VW Crafter", kind: "auftrag", status: "angenommen", customer_name: "Ahmad Al-Hassan", company_name: null, appointment_type: "abholung", appointment_date: day(1), appointment_time: "10:00:00", site_city: "Saarbrücken" },
  { id: id(14), number: "AU-2026-0135", title: "Bauzaunbanner 6 Stück", kind: "auftrag", status: "fertig", customer_name: "Thomas Wagner", company_name: "Wagner Bau GmbH", appointment_type: "lieferung", appointment_date: day(2), appointment_time: "08:00:00", site_city: "St. Ingbert" },
];

const files = [
  { id: id(21), name: "Lindenblatt_Schaufenster_final.pdf", size: 18400000, status: "bearbeitung", folder: "Kunden/Café Lindenblatt", assigned_to: "max@quickdesign24.de", uploaded_by: "Max", created_at: ago(40), thumb: null, message: "Bitte auf weißer Folie drucken", content_type: "application/pdf", project_id: id(11), width: null, height: null },
  { id: id(22), name: "Crafter_Seitenansicht.ai", size: 54200000, status: "bearbeitung", folder: "Kunden/Al-Hassan", assigned_to: null, uploaded_by: "Sami", created_at: ago(180), thumb: null, message: null, content_type: "application/postscript", project_id: null, width: null, height: null },
  { id: id(23), name: "Banner_Wagner_340x173.pdf", size: 9600000, status: "bearbeitung", folder: "Druck/2026-11-21", assigned_to: null, uploaded_by: "Max", created_at: ago(300), thumb: null, message: null, content_type: "application/pdf", project_id: id(14), width: null, height: null },
  { id: id(24), name: "Foto Fassade.jpg", size: 3100000, status: "neu", folder: "App-Uploads/2026-11-21", assigned_to: null, uploaded_by: "App", created_at: ago(8), thumb: null, message: null, content_type: "image/jpeg", project_id: null, width: null, height: null },
];

const shop = [
  { id: id(31), number: "SH-2026-0027", status: "bezahlt", name: "Omar Khalil", email: "omar@example.de", phone: "+49 160 1112233", shipping_method: "Express", amount_total: 7176, amount_subtotal: 5886, amount_shipping: 1290, items: [{ description: "T-Shirt „Hurriya“ – Schwarz – L", quantity: 2, amount: 4784 }, { description: "Fahne 90 × 150 cm", quantity: 1, amount: 1102 }], shipping_address: { line1: "Hauptstraße 5", postal_code: "66117", city: "Saarbrücken", country: "DE" }, livemode: true, created_at: ago(25) },
  { id: id(32), number: "SH-2026-0026", status: "in_produktion", name: "Rana Haddad", email: "rana@example.de", phone: null, shipping_method: "Standardversand", amount_total: 4384, amount_subtotal: 3894, amount_shipping: 490, items: [{ description: "Hoodie selbst gestalten – Olivgrün – M", quantity: 1, amount: 3894 }], shipping_address: {}, livemode: true, created_at: ago(240) },
];

const notifications = [
  { id: 5, category: "anfrage", title_de: "Neue Anfrage QD-000184 – Laura Becker", body_de: "Schaufensterbeschriftung und 500 Flyer …", title_ar: "استفسار جديد QD-000184 – Laura Becker", body_ar: "Schaufensterbeschriftung und 500 Flyer …", link: `/inquiries/${id(1)}`, created_at: ago(14) },
  { id: 4, category: "shop", title_de: "Neue Shop-Bestellung SH-2026-0027 · 71,76 €", body_de: "Omar Khalil · Express", title_ar: "طلب جديد من المتجر SH-2026-0027 · 71,76 €", body_ar: "Omar Khalil · Express", link: `/shop/${id(31)}`, created_at: ago(25) },
  { id: 3, category: "datei", title_de: "Lindenblatt_Schaufenster_final.pdf → Druckfertig", body_de: "Kunden/Café Lindenblatt", title_ar: "Lindenblatt_Schaufenster_final.pdf ← جاهز للطباعة", body_ar: "Kunden/Café Lindenblatt", link: `/files/${id(21)}`, created_at: ago(40) },
  { id: 2, category: "dokument", title_de: "Angebot AN-2026-0098 angenommen ✓", body_de: "Wagner Bau GmbH", title_ar: "تم قبول العرض AN-2026-0098 ✓", body_ar: "Wagner Bau GmbH", link: null, created_at: ago(120) },
];

const counts = { alle: 4, aktiv: 4, neu: 1, bearbeitung: 3, erledigt: 0 };

/** Antworten der API im Vorschau-Modus */
const customers = [
  { id: id(31), customer_number: "K-1042", kind: "firma", status: "aktiv", name: "Laura Becker", company_name: "Café Lindenblatt", email: "laura@lindenblatt.de", phone: "+49 681 123456", street: "Bahnhofstraße 42", postal_code: "66111", city: "Saarbrücken", website: "lindenblatt.de", notes: "Neueröffnung am 1. Dezember – Schaufenster + Flyer.", updated_at: ago(30) },
  { id: id(32), customer_number: "K-1041", kind: "firma", status: "aktiv", name: "Thomas Wagner", company_name: "Wagner Bau GmbH", email: "t.wagner@wagner-bau.de", phone: "+49 681 987654", street: null, postal_code: null, city: "St. Ingbert", website: null, notes: null, updated_at: ago(300) },
  { id: id(33), customer_number: "K-1039", kind: "privat", status: "lead", name: "Ahmad Al-Hassan", company_name: null, email: "ahmad@example.de", phone: "+49 176 5550123", street: null, postal_code: null, city: "Saarbrücken", website: null, notes: null, updated_at: ago(900) },
  { id: id(34), customer_number: "K-1035", kind: "firma", status: "aktiv", name: "Sara Nouri", company_name: "Praxis Nouri", email: "info@praxis-nouri.de", phone: null, street: null, postal_code: null, city: "Völklingen", website: null, notes: null, updated_at: ago(3000) },
];
const photo = (seed: string) => `https://images.unsplash.com/${seed === "fenster1" ? "photo-1441986300917-64674bd600d8" : "photo-1555396273-367ea4eb4db5"}?w=600&q=70`;
const measureItems = [
  { id: id(41), position: 1, label: "Schaufenster links", width_cm: 240, height_cm: 180, quantity: 1, material: "Folie weiß, matt", notes: null, photo_url: photo("fenster1"), photo_width: 600, photo_height: 450 },
  { id: id(42), position: 2, label: "Schaufenster rechts", width_cm: 240, height_cm: 180, quantity: 1, material: "Folie weiß, matt", notes: null, photo_url: photo("fenster2"), photo_width: 600, photo_height: 450 },
  { id: id(43), position: 3, label: "Tür – Öffnungszeiten", width_cm: 60, height_cm: 40, quantity: 2, material: "Plott", notes: "Unten rechts, 20 cm über Griff", photo_url: null, photo_width: null, photo_height: null },
];
const measures = [
  { id: id(51), number: "AM-2026-0018", title: "Schaufenster Neueröffnung", status: "offen", measured_at: day(0), site_address: "Bahnhofstraße 42, 66111 Saarbrücken", customer: { id: id(31), name: "Laura Becker", company_name: "Café Lindenblatt" }, count: 3, photos: 2 },
  { id: id(52), number: "AM-2026-0016", title: "Bauzaun Einfahrt", status: "fertig", measured_at: day(-3), site_address: "St. Ingbert", customer: { id: id(32), name: "Thomas Wagner", company_name: "Wagner Bau GmbH" }, count: 6, photos: 6 },
];
const notes = [
  { id: id(61), title: "Folie für Lindenblatt bestellen", done: false, done_at: null, due_at: new Date(now + 3 * 3600e3).toISOString(), sort: 1, created_at: ago(120) },
  { id: id(62), title: "Wagner zurückrufen wegen Banner", done: false, done_at: null, due_at: null, sort: 2, created_at: ago(300) },
  { id: id(63), title: "Leiter aus dem Lager mitnehmen", done: false, done_at: null, due_at: null, sort: 3, created_at: ago(500) },
  { id: id(64), title: "Rechnung Praxis Nouri schicken", done: true, done_at: ago(60), due_at: null, sort: 4, created_at: ago(900) },
];

export function demoApi(path: string): unknown {
  const p = path.split("?")[0];
  const one = (list: { id: string }[]) => list.find((x) => p.endsWith(x.id));
  if (p === "/me") return { user: { email: "inhaber@quickdesign24.de", name: "Ammar", role: "owner", full: true }, unread: 3 };
  if (p === "/dashboard")
    return {
      date: day(0),
      counts: { newInquiries: 2, openShop: 2, activeFiles: 4, myFiles: 1, todayTasks: 2 },
      today: projects.slice(0, 2).map((x) => ({ id: x.id, number: x.number, title: x.title, customer: x.company_name || x.customer_name, status: x.status, type: x.appointment_type, time: x.appointment_time?.slice(0, 5), city: x.site_city })),
      recentInquiries: inquiries.slice(0, 3),
      recentShop: shop,
      sales: { today: 7176, month: 184320 },
    };
  if (p === "/inquiries") return { items: inquiries };
  if (p.startsWith("/inquiries/")) return { item: one(inquiries) ?? inquiries[0], documents: [] };
  if (p === "/projects") return { items: projects };
  if (p.startsWith("/projects/"))
    return {
      item: one(projects) ?? projects[0],
      events: [
        { id: 2, type: "status", note: "→ In Arbeit", actor: "max@quickdesign24.de", created_at: ago(60) },
        { id: 1, type: "status", note: "→ Angenommen", actor: "inhaber@quickdesign24.de", created_at: ago(60 * 30) },
      ],
      files: files.filter((x) => x.project_id === p.split("/").pop()),
      items: [
        { description: "Schaufensterbeschriftung, Folie weiß, geplottet", quantity: "1 Psch." },
        { description: "Montage vor Ort inkl. Anfahrt", quantity: "3 Std." },
      ],
      finance: { invoiced: 645, paid: 645, open: 645 },
    };
  if (p === "/files") return { items: files, counts };
  if (p.startsWith("/files/"))
    return {
      item: one(files) ?? files[0],
      events: [{ id: 1, type: "status", note: "Druckfertig", actor: "Max", created_at: ago(30) }],
      team: [{ email: "inhaber@quickdesign24.de", name: "Ammar" }, { email: "max@quickdesign24.de", name: "Max" }, { email: "sami@quickdesign24.de", name: "Sami" }],
      url: null,
      preview: null,
    };
  if (p === "/shop") return { items: shop };
  if (p.startsWith("/shop/")) return { item: one(shop) ?? shop[0] };
  if (p === "/notifications") return { items: notifications, lastReadAt: ago(30) };
  if (p === "/customers") return { items: customers };
  if (p.startsWith("/customers/"))
    return {
      item: one(customers) ?? customers[0],
      documents: [],
      projects: projects.slice(0, 1).map((x) => ({ id: x.id, number: x.number, title: x.title, status: x.status, appointment_date: x.appointment_date })),
      inquiries: inquiries.slice(0, 1),
      measurements: measures.slice(0, 1),
      appointments: [{ id: id(71), title: "Montage Schaufenster", kind: "montage", starts_at: new Date(now + 2 * 864e5).toISOString(), ends_at: new Date(now + 2 * 864e5 + 3 * 3600e3).toISOString(), status: "geplant", staff: [] }],
    };
  if (p === "/measurements") return { items: measures };
  if (p.startsWith("/measurements/"))
    return {
      item: { id: id(51), number: "AM-2026-0018", title: "Schaufenster Neueröffnung", site_address: "Bahnhofstraße 42, 66111 Saarbrücken", measured_at: day(0), status: "offen", notes: "Fenster vorher reinigen, Folie liegt im Lager Regal B.", customer_id: id(31) },
      customer: customers[0],
      project: null,
      items: measureItems,
    };
  if (p === "/notes") return { items: notes };
  if (p === "/appointments" || p.startsWith("/appointments/")) {
    const at = (h: number, m = 0, d = 0) => { const x = new Date(now + d * 864e5); x.setHours(h, m, 0, 0); return x.toISOString(); };
    const mk = (n: number, title: string, kind: string, d: number, h: number, dur: number, extra: Record<string, unknown> = {}) => ({ id: id(80 + n), title, kind, starts_at: at(h, 0, d), ends_at: at(h + dur, 0, d), status: "geplant", staff: [], customer_id: null, contact_name: "Restaurant Al-Rawda", contact_phone: "+49 681 123456", location: "Bahnhofstraße 5, Saarbrücken", agenda: null, notes: null, packlist: [], completion: null, ...extra });
    const list = [
      mk(1, "Aufmaß Schaufenster", "aufmass", 0, 22, 1),
      mk(2, "Leuchtreklame anbringen", "montage", 0, 23, 1, { contact_name: "Barber Shop", packlist: [{ id: "a", name: "Visitenkarten", qty: "500", group: "kunde", icon: "visitenkarten", done: true }, { id: "b", name: "Banner", qty: "2", group: "kunde", icon: "banner", done: false }, { id: "c", name: "Akkuschrauber", qty: null, group: "werkzeug", icon: "bohrer", done: false }] }),
      mk(3, "Beratung Speisekarte", "beratung", 1, 10, 1, { contact_name: "Café Lina" }),
      mk(4, "2 Banner abholen", "abholung", 1, 14, 1, { contact_name: "Café Lina" }),
      mk(5, "Folie liefern", "lieferung", 2, 9, 1, { contact_name: "Bäckerei Sonne" }),
      mk(6, "Schild montieren", "montage", 3, 8, 3, { contact_name: "Kiosk Yildiz" }),
    ];
    if (p.startsWith("/appointments/")) return { item: list.find((x) => p.endsWith(x.id)) ?? list[1] };
    return { items: list.map((item) => ({ source: "termin", item })), from: "", days: 14 };
  }
  if (p === "/stats") return { months: ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"].map((key, i) => ({ key, cents: [820000, 910000, 760000, 1040000, 980000, 1210000, 1150000, 640000][i] })), month: { cents: 640000, change: -12 }, week: { appointments: 4, montage: 2, measurements: 3, pickups: 2, done: 1, total: 6 }, team: [{ email: "a@x", name: "Ammar", avatar: null, done: 2, total: 4 }, { email: "m@x", name: "Mahmoud", avatar: null, done: 1, total: 3 }], invoices: { count: 5, cents: 342000, overdue: 1 } };
  if (p === "/time") return { entry: { id: "t", started_at: new Date(now - 2.5 * 3600e3).toISOString(), paused_at: null, paused_seconds: 0 } };
  if (p === "/documents") return { items: [] };
  return { ok: true };
}
