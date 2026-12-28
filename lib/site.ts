// What the site starts with. The owner changes names, rooms, photos and contacts on the Website pages (lib/content.ts).
// SITE holds the settings that only change in code.
// Each text is { en, fr }. Items marked GUESS are not from the project document.
export type Lang = 'en' | 'fr';
export const LANGS: Lang[] = ['en', 'fr'];
export const isLang = (l: string): l is Lang => l === 'en' || l === 'fr';
type Both<T = string> = Record<Lang, T>;
export interface Room { id: string; units: number; max: number; price: number; size: number; name: Both; bed: Both; text: Both; has: Both<string[]>; off?: boolean }
export interface Photo { src: string; alt: Both; by: string; from: string; url: string }

export const INFO = {
  name: 'Umusozi Guesthouse',
  area: 'Kiyovu, Kigali',              // also the place shown on the map
  phone: '+250 700 000 000',           // placeholder, not a working number
  email: 'stay@umusozi.example',       // placeholder, .example never receives mail
  whatsapp: '250786207360',            // digits only, with the country code. Empty: no WhatsApp buttons.
  reception: { en: 'Every day, 7 AM to 9 PM', fr: 'Tous les jours, de 7 h à 21 h' } as Both, // GUESS
  airportMin: 25,                      // GUESS, minutes to the airport
  cityMin: 10,
};
export type Info = typeof INFO;
/** The rooms guests can choose. The owner can take a kind of room off the site. */
export const offered = (rooms: Room[]) => rooms.filter(r => !r.off);
export const SITE = {
  demo: true,                          // shows the demo notices. Turn off for a real client.
  depositRate: 0.30,
  holdMinutes: 10,                     // the plan says 10 to 15
  currency: 'RWF',
};

// Photos, from public/img. Each room needs one, and may have a second.
// Each one: { src: '/img/file.jpg', alt: { en, fr }, by: 'photographer', from: 'CC BY 4.0', url: 'https://…' }
// Slots: hero; standard, deluxe, family and a second photo of each; view and house (with a small one each) on the home page.
export const PHOTOS: Record<string, Photo> = {
  hero: { src: '/img/kigali-dusk.jpg', alt: { en: 'Kigali at dusk, seen from the hills', fr: 'Kigali au crépuscule, vue des collines' }, by: 'Adrien K', from: 'CC BY 2.0', url: 'https://commons.wikimedia.org/wiki/File:Kigali2018Cropped.jpg' },
  standard: { src: '/img/standard.jpg', alt: { en: 'Room with a double bed', fr: 'Chambre avec un lit double' }, by: 'Mike Peel', from: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:At_Salvador,_Bahia_2025_206.jpg' },
  standard2: { src: '/img/standard-wide.jpg', alt: { en: 'The same room from the door', fr: 'La même chambre vue de la porte' }, by: 'Mike Peel', from: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:At_Salvador,_Bahia_2025_207.jpg' },
  deluxe: { src: '/img/view-room.jpg', alt: { en: 'Room with tall windows and a wide view', fr: 'Chambre avec de grandes fenêtres et une large vue' }, by: 'GocheGanas', from: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:GocheGanas_elegant_suite_-_twin_beds_with_view.jpg' },
  deluxe2: { src: '/img/desk.jpg', alt: { en: 'Bright room with a desk', fr: 'Chambre lumineuse avec un bureau' }, by: 'Allvin Garamar', from: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:EXECUTIVE_ROOM_-_Teraskita_Hotel_Makassar.jpg' },
  family: { src: '/img/family.jpg', alt: { en: 'Room with two double beds', fr: 'Chambre avec deux lits doubles' }, by: 'Aishagrawal27', from: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Four_bed.jpg' },
  family2: { src: '/img/nets.jpg', alt: { en: 'Beds with mosquito nets and printed fabric', fr: 'Lits avec moustiquaires et tissus imprimés' }, by: 'Rasse2', from: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Forest_Of_Hope_Guest_House.jpg' },
  view: { src: '/img/distance.jpg', alt: { en: 'Kigali seen across a wooded hillside', fr: 'Kigali vue depuis une colline boisée' }, by: 'Francisco Anzola', from: 'CC BY 2.0', url: 'https://commons.wikimedia.org/wiki/File:Kigali_in_the_distance_(32964431833).jpg' },
  viewSmall: { src: '/img/clouds.jpg', alt: { en: 'Houses and towers under big clouds', fr: 'Maisons et tours sous de grands nuages' }, by: 'GATETE Pacifique', from: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:My_city_kigali.jpg' },
  house: { src: '/img/green.jpg', alt: { en: 'Trees and open green in Kigali', fr: 'Arbres et verdure à Kigali' }, by: 'Gilbert Sibomana', from: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Kigali_Golf_Club.jpg' },
  houseSmall: { src: '/img/hills.jpg', alt: { en: 'The hills around the city', fr: 'Les collines autour de la ville' }, by: 'Alex shema', from: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Kigali_hills.jpg' },
};

/** Empty places for more photos of each room, shown in its gallery. The owner fills them on the Photos page. */
const MORE = [3, 4, 5, 6, 7, 8];
export const moreOf = (room: string) => MORE.map(n => room + n);
/** Every photo there is of a room, in order. */
export const roomPhotos = (photos: Record<string, Photo | undefined>, room: string) => [room, room + '2', ...moreOf(room)].flatMap(id => (photos[id]?.src ? [photos[id]] : []));

export const ROOMS: Room[] = [
  { id: 'standard', units: 3 /* GUESS */, max: 2, price: 45000, size: 16 /* GUESS */,
    name: { en: 'Standard Room', fr: 'Chambre Standard' },
    bed: { en: '1 double bed', fr: '1 lit double' },
    text: { en: 'A calm room with everything a short stay needs.', fr: 'Une chambre calme, avec tout le nécessaire pour un court séjour.' },
    has: { en: ['Private bathroom', 'Wi-Fi', 'Breakfast'], fr: ['Salle de bain privée', 'Wi-Fi', 'Petit-déjeuner'] } },
  { id: 'deluxe', units: 2 /* GUESS */, max: 2, price: 65000, size: 24 /* GUESS */,
    name: { en: 'Deluxe Room', fr: 'Chambre Deluxe' },
    bed: { en: '1 king bed', fr: '1 très grand lit' },
    text: { en: 'More space, a desk to work at and a balcony over the garden.', fr: 'Plus d’espace, un bureau et un balcon qui donne sur le jardin.' },
    has: { en: ['Balcony, garden view', 'Desk', 'Private bathroom', 'Wi-Fi', 'Breakfast'], fr: ['Balcon, vue sur le jardin', 'Bureau', 'Salle de bain privée', 'Wi-Fi', 'Petit-déjeuner'] } },
  { id: 'family', units: 1 /* GUESS */, max: 4, price: 90000, size: 32 /* GUESS */,
    name: { en: 'Family Room', fr: 'Chambre Familiale' },
    bed: { en: '2 double beds', fr: '2 lits doubles' },
    text: { en: 'Two double beds in one room, so everyone stays together.', fr: 'Deux lits doubles dans une même chambre, pour rester ensemble.' },
    has: { en: ['Sleeps four', 'Private bathroom', 'Wi-Fi', 'Breakfast'], fr: ['Pour quatre personnes', 'Salle de bain privée', 'Wi-Fi', 'Petit-déjeuner'] } },
];

// Real Kigali places. No distances are given because none have been measured.
export const NEARBY: { name: string; about: Both }[] = [
  { name: 'Kandt House Museum', about: { en: 'Museum of Kigali’s history', fr: 'Musée de l’histoire de Kigali' } },
  { name: 'Imbuga City Walk', about: { en: 'Car-free street in the city centre', fr: 'Rue piétonne du centre-ville' } },
  { name: 'Kigali Genocide Memorial', about: { en: 'Memorial and museum in Gisozi', fr: 'Mémorial et musée à Gisozi' } },
  { name: 'Inema Arts Center', about: { en: 'Gallery of contemporary Rwandan art', fr: 'Galerie d’art contemporain rwandais' } },
];

