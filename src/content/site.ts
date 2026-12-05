/* ============================================================
   CONTENU DU SITE — tout se modifie ICI, en un seul endroit.
   Textes, liens (WhatsApp, Instagram, site officiel) et photos.
   Remplacez les photos provisoires par vos vraies images quand
   vous les avez : collez simplement leur adresse dans `image`.
   ============================================================ */

export const CONTACTS_LINKS = {
  whatsappNumber: '00000000000', // numéro WhatsApp au format international, sans + ni espaces — À REMPLACER
  instagram: 'https://www.instagram.com/sykajewelry',
  website: 'https://sykajewelry.com',
};

export const POPUP_TEXT_VERSION = 'v1';

export const POPUP_TEXT = {
  titleBefore: 'Bienvenue dans ',
  titleItalic: "l'univers",
  titleAfter: ' SYKA.',
  paragraphs: [
    "Nous sommes ravis que vous ayez choisi une pièce SYKA. Laissez-nous vos coordonnées pour prolonger cette expérience.",
  ],
  consentLabel:
    'Je souhaite recevoir les actualités et nouveautés SYKA (facultatif).',
  consentHint:
    'Sans engagement : vous accédez au contenu que vous cochiez ou non.',
  submitLabel: 'Découvrir SYKA',
  fields: {
    firstName: 'Prénom',
    email: 'Adresse e-mail',
    phone: 'Numéro de téléphone (facultatif)',
  },
  errors: {
    firstName: 'Votre prénom nous aiderait à personnaliser votre accueil.',
    email: 'Merci de saisir une adresse e-mail valide.',
    phone: "Ce numéro semble incomplet — laissez le champ vide ou corrigez-le.",
    generic: 'Un petit souci est survenu. Merci de réessayer dans un instant.',
  },
};

export const HERO = {
  eyebrow: 'Merci pour votre confiance',
  image: '/editorial-hero.webp',
  titleBefore: 'Votre bijou,',
  titleItalic: 'son histoire',
  text: "Chaque pièce SYKA est façonnée à la main, en petites séries. Cette page vous est dédiée : découvrez l'univers derrière votre bijou, apprenez à prendre soin de lui et restons en contact.",
};

export interface Collection {
  id: string;
  name: string;
  meaning: string;
  text: string;
  image: string;
}

export const COLLECTIONS: Collection[] = [
  {
    id: 'tumi',
    name: 'TUMI',
    meaning: 'la force tranquille',
    text: "TUMI célèbre une force qui n'a pas besoin d'éclater au grand jour : une présence calme, sûre d'elle, qui se reconnaît au premier regard.",
    image: '/bague-editoriale.webp',
  },
  {
    id: 'sesa',
    name: 'SESA',
    meaning: 'le mouvement',
    text: "SESA est la pièce qui accompagne le mouvement : celle qui vit au rythme de vos journées, du matin au soir.",
    image: '/boucles-editoriales.webp',
  },
  {
    id: 'fafanto',
    name: 'FAFANTO',
    meaning: 'la transformation',
    text: "FAFANTO marque les passages : ce que l'on quitte, ce que l'on devient. Un bijou né pour accompagner les nouveaux chapitres.",
    image: '/WhatsApp_Image_2026-12-05_at_19.00.25.jpeg',
  },
  {
    id: 'kra',
    name: 'KRA',
    meaning: "l'essence intérieure",
    text: "KRA revient à l'essentiel : une ligne pure, presque silencieuse, qui met en valeur celle ou celui qui la porte.",
    image: '/WhatsApp_Image_2026-12-05_at_19.00.26.jpeg',
  },
];

export const CARE_SECTIONS = [
  {
    material: 'Cuivre brut',
    title: "Laisser vivre la patine",
    tips: [
      "Le cuivre brut s'assombrit naturellement avec le temps : c'est vivant, pas un défaut.",
      "Évitez l'eau, le parfum et les produits ménagers — retirez le bijou avant de vous laver les mains.",
      "Pour lui redonner de l'éclat, frottez doucement avec un chiffon doux et un peu de citron, puis séchez bien.",
    ],
  },
  {
    material: 'Argent 925',
    title: "Préserver la lumière",
    tips: [
      "Rangez votre bijou dans sa pochette, à l'abri de l'air et de l'humidité.",
      "Portez-le souvent : la peau naturelle aide l'argent à garder son éclat.",
      "Nettoyez avec un chiffon spécial argent ; évite les bassins d'eau chaude et les sources thermales.",
    ],
  },
  {
    material: 'Argent 925 rhodié or jaune',
    title: "Garder la dorure intacte",
    tips: [
      "Le rhodium protège la surface : évitez les frottements répétés qui pourraient l'user.",
      "Retirez le bijou pour dormir, faire du sport ou aller à la piscine.",
      "Un chiffon doux suffit — jamais de produit abrasif ni de brosse métallique.",
    ],
  },
];

export const GAMA_LINES = [
  {
    name: 'ESSENTIAL',
    description:
      'Cuivre brut, façonné main : des pièces sincères, au plus près de la matière.',
  },
  {
    name: 'SIGNATURE',
    description:
      'Argent 925 ou rhodié or jaune : la signature SYKA, éclat durable et finitions soignées.',
  },
  {
    name: 'ICON',
    description:
      "Une sélection : les pièces les plus emblématiques, choisies pour leur caractère.",
  },
];

export const SECTION_MESSAGES = {
  historyTitleBefore: 'Votre bijou,',
  historyTitleItalic: 'son histoire',
  historyIntro:
    "Merci d'avoir choisi SYKA. Derrière chaque pièce, il y a une main, une inspiration et une collection qui dit quelque chose. Tapotez la vôtre pour découvrir son univers.",
  careTitleBefore: 'Prendre soin de',
  careTitleItalic: 'votre bijou',
  careIntro:
    'Quelques gestes simples suffisent pour que votre pièce vous accompagne longtemps.',
  exploreTitleBefore: 'Explorer',
  exploreTitleItalic: 'SYKA',
  exploreIntro:
    "Envie d'aller plus loin ? Retrouvez l'ensemble des collections et gammes sur notre site.",
  contactTitleBefore: 'Restons en',
  contactTitleItalic: 'contact',
  contactIntro:
    "Une question, l'envie de partager une photo de votre pièce, ou simplement l'envie de suivre nos nouveautés.",
  consentThankYou:
    'Vous recevrez nos actualités et nouveautés — promis, sans jamais en abuser.',
  genericError:
    'Un petit souci est survenu. Merci de réessayer dans un instant.',
  whatsappDefault:
    'Bonjour SYKA, je viens de recevoir une pièce et je souhaiterais vous poser une question.',
};

export function whatsappUrl(message: string, whatsappNumber = CONTACTS_LINKS.whatsappNumber): string {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export interface SiteSettings {
  links: typeof CONTACTS_LINKS;
  popup: {
    titleBefore: string;
    titleItalic: string;
    titleAfter: string;
    paragraph: string;
    consentLabel: string;
    consentHint: string;
    submitLabel: string;
  };
  hero: typeof HERO;
  collections: Collection[];
  careSections: Array<{
    material: string;
    title: string;
    tips: string[];
  }>;
  gamaLines: Array<{
    name: string;
    description: string;
  }>;
  messages: typeof SECTION_MESSAGES;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  links: CONTACTS_LINKS,
  popup: {
    titleBefore: POPUP_TEXT.titleBefore,
    titleItalic: POPUP_TEXT.titleItalic,
    titleAfter: POPUP_TEXT.titleAfter,
    paragraph: POPUP_TEXT.paragraphs[0],
    consentLabel: POPUP_TEXT.consentLabel,
    consentHint: POPUP_TEXT.consentHint,
    submitLabel: POPUP_TEXT.submitLabel,
  },
  hero: HERO,
  collections: COLLECTIONS,
  careSections: CARE_SECTIONS,
  gamaLines: GAMA_LINES,
  messages: SECTION_MESSAGES,
};
