// Datamodell – se designdokumentet, avsnitt "Datamodell" och "Sparfilens format".

export type Lang = 'sv' | 'en';

export type Category = 'class' | 'openGym' | 'party' | 'camp' | 'other';
export const CATEGORIES: Category[] = ['class', 'openGym', 'party', 'camp', 'other'];

export interface Coach {
  id: string;
  name: string;
  /** Bakgrundsfärg på namnlappen, #RRGGBB */
  color: string;
  /** Textfärg; saknas den väljs svart/vit automatiskt */
  textColor?: string;
  active: boolean;
}

export interface ActivityType {
  id: string;
  nameSv: string;
  nameEn: string;
  category: Category;
  /** Standardtid "HH:MM" */
  start: string;
  end: string;
  /** Hur många coacher ett pass av typen ska ha (1–10) */
  coachCount: number;
  active: boolean;
}

export const MIN_COACH_COUNT = 1;
export const MAX_COACH_COUNT = 10;
export const DEFAULT_COACH_COUNT = 3;
/** Valbara antal coacher: 1, 2 … 10 */
export const COACH_COUNTS = Array.from({ length: MAX_COACH_COUNT - MIN_COACH_COUNT + 1 }, (_, i) => MIN_COACH_COUNT + i);

export type MonthStatus = 'draft' | 'published';

export interface Month {
  year: number;
  /** 1–12 */
  month: number;
  status: MonthStatus;
  /** ISO-tidpunkt för senaste export */
  lastExportedAt?: string;
  /** Fingeravtryck av månadens innehåll vid senaste export, för att se om något ändrats efteråt */
  exportedHash?: string;
}

export interface PartyDetails {
  /** E-post till beställaren – visas aldrig i exporten */
  contact: string;
  age?: number;
  childCount?: number;
  note?: string;
}

export interface Activity {
  id: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** Bara för läger: sista dagen, "YYYY-MM-DD" */
  endDate?: string;
  start: string;
  end: string;
  typeId: string;
  customTitle?: string;
  /** Ordningen styr ordningen på namnlapparna */
  coachIds: string[];
  /** Antal coacher just det här passet ska ha (1–10). Saknas det gäller typens antal. */
  coachCount?: number;
  note?: string;
  party?: PartyDetails;
}

export interface Settings {
  gymName: string;
  /** Logga som data-URL */
  logoDataUrl?: string;
  exportLang: Lang;
}

export interface AppData {
  version: 2;
  settings: Settings;
  coaches: Coach[];
  activityTypes: ActivityType[];
  months: Month[];
  activities: Activity[];
}

/** Version 2: antal coacher per aktivitetstyp och pass (`coachCount`). */
export const DATA_VERSION = 2 as const;
