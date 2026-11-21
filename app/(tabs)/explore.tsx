import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import type { Session } from "@supabase/supabase-js";
import * as DocumentPicker from "expo-document-picker";
import { router } from "expo-router";
import { File, Paths } from "expo-file-system";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import * as Sharing from "expo-sharing";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Alert,
  Animated,
  Keyboard,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { type ThemePreference, useAppTheme } from "@/lib/app-theme";
import { supabase } from "@/lib/supabase";

type CategoryIcon = keyof typeof Ionicons.glyphMap;
type AppToastVariant = "success" | "info" | "warning" | "danger";
type AppToastAction = {
  agendaScopeId: string;
  label: string;
};
type AppToast = {
  action?: AppToastAction;
  duration?: number;
  icon: CategoryIcon;
  id: string;
  message?: string;
  title: string;
  variant: AppToastVariant;
};
type TutorialStep = {
  accentColor: string;
  icon: CategoryIcon;
  text: string;
  title: string;
};
type SettingsScreenMode =
  | "main"
  | "tutorial"
  | "trash"
  | "categories"
  | "templates"
  | "reminders"
  | "sharing";
type ReminderPermissionStatus = "checking" | "granted" | "denied" | "web";
type SettingsSectionKey = "appearance" | "data" | "account";
type SettingsSectionState = Record<SettingsSectionKey, boolean>;
type SyncArea = "categories" | "events" | "habits" | "tasks" | "templates";
type AgendaSyncState = {
  lastSyncedAt?: string;
  pendingByArea: Record<SyncArea, number>;
  updatedAt?: string;
};
type ShareRole = "viewer" | "editor";
type SharedActivityFilter =
  | "all"
  | "events"
  | "settings"
  | "invites"
  | "members"
  | "agenda";
type SharedActivityReadState = Record<string, string>;
type ShareInviteStatus = "active" | "expired" | "revoked" | "accepted";
type SettingsAgendaScope = {
  agendaId: string | null;
  canEdit: boolean;
  color: string;
  description: string;
  id: string;
  label: string;
  ownerUserId?: string;
  role: "personal" | "owner" | ShareRole;
};
type SharedActivityAgendaOption = {
  color: string;
  id: string;
  label: string;
  ownerEmail?: string;
  role: "owner" | ShareRole;
};

type AgendaCategory = {
  agendaId?: string;
  id: string;
  label: string;
  icon: CategoryIcon;
  color: string;
  tone: string;
  sortOrder: number;
  isDefault: boolean;
};

type AgendaCategoryRow = {
  agenda_id: string | null;
  user_id: string;
  id: string;
  label: string;
  icon: string;
  color: string;
  tone: string;
  sort_order: number | null;
  is_default: boolean | null;
};

type Recurrence = "none" | "daily" | "weekly" | "monthly";

type StoredAgendaEvent = {
  agendaId?: string;
  id: string;
  title: string;
  description: string;
  location: string;
  completed: boolean;
  dateKey: string;
  startTime: string;
  color: string;
  tone: string;
  reminder: string;
  reminderCustomAt?: string;
  recurrence: Recurrence;
  recurrenceInterval: number;
  recurrenceWeekdays: number[];
  recurrenceEndDate?: string;
  recurrenceSkippedDates: string[];
  category: string;
  notificationId?: string;
  deletedAt?: string;
  updatedAt?: string;
};

type AgendaEventRow = {
  agenda_id: string | null;
  id: string;
  user_id: string;
  title: string;
  description: string;
  location: string | null;
  completed: boolean | null;
  date_key: string;
  start_time: string;
  color: string;
  tone: string;
  reminder: string;
  reminder_custom_at: string | null;
  recurrence: Recurrence | null;
  recurrence_interval: number | null;
  recurrence_weekdays: number[] | null;
  recurrence_end_date: string | null;
  recurrence_skipped_dates: string[] | null;
  category: string | null;
  notification_id: string | null;
  deleted_at: string | null;
  updated_at: string | null;
};

type AgendaEventTask = {
  id: string;
  eventId: string;
  title: string;
  completed: boolean;
  sortOrder: number;
};

type AgendaEventTaskRow = {
  user_id: string;
  id: string;
  event_id: string;
  title: string;
  completed: boolean | null;
  sort_order: number | null;
};

type EventTemplate = {
  agendaId?: string;
  categoryId: string;
  description: string;
  icon: CategoryIcon;
  id: string;
  isDefault: boolean;
  label: string;
  location: string;
  reminder: string;
  sortOrder: number;
  startTime?: string;
  tasks: string[];
  title: string;
};

type EventTemplateRow = {
  agenda_id: string | null;
  user_id: string;
  id: string;
  label: string;
  title: string;
  description: string;
  location: string | null;
  reminder: string;
  start_time: string | null;
  category_id: string | null;
  icon: string;
  tasks: string[] | null;
  sort_order: number | null;
  is_default: boolean | null;
};

type HabitFrequency = "daily" | "weekdays" | "custom";
type AgendaHabit = {
  id: string;
  title: string;
  icon: CategoryIcon;
  color: string;
  tone: string;
  frequency: HabitFrequency;
  weekdays: number[];
  completedDates: string[];
  sortOrder: number;
  archived: boolean;
};

type AgendaHabitRow = {
  user_id: string;
  id: string;
  title: string;
  icon: string;
  color: string;
  tone: string;
  frequency: HabitFrequency | null;
  weekdays: number[] | null;
  completed_dates: string[] | null;
  sort_order: number | null;
  archived: boolean | null;
};

type AgendaSharedAgenda = {
  id: string;
  ownerUserId: string;
  ownerEmail: string;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
};

type AgendaSharedAgendaRow = {
  id: string;
  owner_user_id: string;
  owner_email: string | null;
  name: string | null;
  color: string | null;
  created_at: string | null;
  updated_at: string | null;
};

type AgendaShareMembership = {
  agendaId: string;
  agendaName: string;
  ownerUserId: string;
  ownerEmail: string;
  memberUserId: string;
  memberEmail: string;
  role: ShareRole;
  createdAt: string;
  updatedAt: string;
};

type AgendaShareMembershipRow = {
  agenda_id: string;
  agenda_name: string | null;
  owner_user_id: string;
  owner_email: string | null;
  member_user_id: string;
  member_email: string | null;
  role: ShareRole | null;
  created_at: string | null;
  updated_at: string | null;
};

type AgendaShareInvite = {
  id: string;
  agendaId: string;
  agendaName: string;
  ownerUserId: string;
  ownerEmail: string;
  inviteeEmail: string;
  role: ShareRole;
  createdAt: string;
  expiresAt: string;
  acceptedAt?: string;
  acceptedBy?: string;
  revokedAt?: string;
};

type AgendaShareInviteRow = {
  id: string;
  agenda_id: string;
  agenda_name: string | null;
  owner_user_id: string;
  owner_email: string | null;
  invitee_email: string;
  role: ShareRole | null;
  created_at: string | null;
  expires_at: string | null;
  accepted_at: string | null;
  accepted_by: string | null;
  revoked_at: string | null;
};

type AgendaSharedActivity = {
  id: string;
  agendaId: string;
  userId?: string;
  userEmail: string;
  action: string;
  entityType: string;
  entityId?: string;
  title: string;
  detail: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

type AgendaSharedActivityRow = {
  id: string;
  agenda_id: string;
  user_id: string | null;
  user_email: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  title: string;
  detail: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string | null;
};

type NewAgendaSharedActivity = {
  action: string;
  agendaId: string;
  detail?: string;
  entityId?: string;
  entityType?: string;
  metadata?: Record<string, unknown>;
  title: string;
};

type TemplateForm = {
  categoryId: string;
  description: string;
  icon: CategoryIcon;
  label: string;
  location: string;
  reminder: string;
  startTime: string;
  taskDraft: string;
  tasks: string[];
  title: string;
};

type AgendaBackup = {
  app: "agenda-app";
  data: {
    categories: AgendaCategory[];
    eventTasks: AgendaEventTask[];
    events: StoredAgendaEvent[];
    habits?: AgendaHabit[];
    templates: EventTemplate[];
  };
  exportedAt: string;
  version: 1;
};

type CategoryForm = {
  label: string;
  icon: CategoryIcon;
  color: string;
  tone: string;
};

type BrowserLocalStorage = {
  getItem: (key: string) => string | null;
  removeItem?: (key: string) => void;
  setItem: (key: string, value: string) => void;
};

const FALLBACK_CATEGORY_ID = "personal";
const PERSONAL_SETTINGS_AGENDA_SCOPE_ID = "personal";
const HOURS = Array.from({ length: 24 }, (_, index) =>
  String(index).padStart(2, "0"),
);
const MINUTES = Array.from({ length: 60 }, (_, index) =>
  String(index).padStart(2, "0"),
);
const CATEGORIES_STORAGE_KEY = "agenda-app/categories";
const CATEGORIES_STORAGE_FILE = "agenda-categories.json";
const EVENTS_STORAGE_KEY = "agenda-app/events";
const EVENTS_STORAGE_FILE = "agenda-events.json";
const EVENT_TASKS_STORAGE_KEY = "agenda-app/event-tasks";
const EVENT_TASKS_STORAGE_FILE = "agenda-event-tasks.json";
const EVENT_TEMPLATES_STORAGE_KEY = "agenda-app/event-templates";
const EVENT_TEMPLATES_STORAGE_FILE = "agenda-event-templates.json";
const HABITS_STORAGE_KEY = "agenda-app/habits";
const HABITS_STORAGE_FILE = "agenda-habits.json";
const DATA_OWNER_STORAGE_KEY = "agenda-app/data-owner";
const DATA_OWNER_STORAGE_FILE = "agenda-data-owner.json";
const SYNC_STATE_STORAGE_KEY = "agenda-app/sync-state";
const SYNC_STATE_STORAGE_FILE = "agenda-sync-state.json";
const SETTINGS_SECTIONS_STORAGE_KEY = "agenda-app/settings-sections";
const SETTINGS_SECTIONS_STORAGE_FILE = "agenda-settings-sections.json";
const SHARED_ACTIVITY_READ_STORAGE_KEY = "agenda-app/shared-activity-read";
const SHARED_ACTIVITY_READ_STORAGE_FILE = "agenda-shared-activity-read.json";
const DEFAULT_SETTINGS_SECTIONS: SettingsSectionState = {
  appearance: false,
  data: false,
  account: false,
};
const SYNC_AREAS: SyncArea[] = [
  "events",
  "tasks",
  "categories",
  "templates",
  "habits",
];
const SYNC_AREA_LABELS: Record<SyncArea, string> = {
  categories: "categorías",
  events: "eventos",
  habits: "hábitos",
  tasks: "tareas",
  templates: "plantillas",
};
const REMINDER_OFFSETS_IN_MINUTES: Record<string, number | null> = {
  "Sin aviso": null,
  "15 min antes": 15,
  "30 min antes": 30,
  "1 hora antes": 60,
  "2 horas antes": 120,
  "3 horas antes": 180,
};
const CUSTOM_REMINDER_OPTION = "Libre";
const REMINDER_CENTER_DATE_FORMATTER = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  month: "short",
  weekday: "short",
});

const TOAST_PALETTE: Record<
  AppToastVariant,
  { backgroundColor: string; iconBackgroundColor: string; iconColor: string }
> = {
  success: {
    backgroundColor: "#102B25",
    iconBackgroundColor: "#3D8B7D",
    iconColor: "#FFFFFF",
  },
  info: {
    backgroundColor: "#172033",
    iconBackgroundColor: "#4D74B8",
    iconColor: "#FFFFFF",
  },
  warning: {
    backgroundColor: "#3B2A12",
    iconBackgroundColor: "#D28A2E",
    iconColor: "#FFFFFF",
  },
  danger: {
    backgroundColor: "#3A1616",
    iconBackgroundColor: "#B42318",
    iconColor: "#FFFFFF",
  },
};

const THEME_OPTIONS: {
  description: string;
  icon: CategoryIcon;
  label: string;
  value: ThemePreference;
}[] = [
  {
    description: "Sigue el móvil",
    icon: "phone-portrait-outline",
    label: "Sistema",
    value: "system",
  },
  {
    description: "Fondo claro",
    icon: "sunny-outline",
    label: "Claro",
    value: "light",
  },
  {
    description: "Fondo oscuro",
    icon: "moon-outline",
    label: "Oscuro",
    value: "dark",
  },
];

const SHARE_ROLE_OPTIONS: {
  description: string;
  icon: CategoryIcon;
  label: string;
  value: ShareRole;
}[] = [
  {
    description: "Puede crear, editar y borrar eventos compartidos",
    icon: "create-outline",
    label: "Puede editar",
    value: "editor",
  },
  {
    description: "Solo puede ver la agenda compartida",
    icon: "eye-outline",
    label: "Solo ver",
    value: "viewer",
  },
];

const SHARED_ACTIVITY_FILTERS: {
  icon: CategoryIcon;
  label: string;
  value: SharedActivityFilter;
}[] = [
  { icon: "sparkles-outline", label: "Todo", value: "all" },
  { icon: "calendar-outline", label: "Eventos", value: "events" },
  { icon: "options-outline", label: "Ajustes", value: "settings" },
  { icon: "mail-outline", label: "Invitaciones", value: "invites" },
  { icon: "people-outline", label: "Miembros", value: "members" },
  { icon: "create-outline", label: "Agenda", value: "agenda" },
];

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    accentColor: "#2F6BFF",
    icon: "calendar-outline",
    title: "Crea tu primer evento",
    text: "Desde Agenda pulsa el botón de añadir, pon hora, categoría y aviso. Si el plan cambia, entra al evento y edítalo.",
  },
  {
    accentColor: "#06B6D4",
    icon: "flash-outline",
    title: "Aprovecha huecos libres",
    text: "En el día seleccionado verás horas sugeridas para crear planes rápidos sin revisar toda la agenda.",
  },
  {
    accentColor: "#FF4D6D",
    icon: "albums-outline",
    title: "Usa plantillas",
    text: "En Ajustes puedes preparar plantillas como médico, compra o viaje para crear eventos completos en menos pasos.",
  },
  {
    accentColor: "#00A884",
    icon: "pricetags-outline",
    title: "Personaliza categorías",
    text: "Cambia nombre, icono y color para que la agenda se lea rápido de un vistazo.",
  },
  {
    accentColor: "#22C55E",
    icon: "repeat-outline",
    title: "Controla repeticiones",
    text: "Al editar o borrar un evento repetido puedes cambiar solo ese día, este y siguientes, o toda la serie.",
  },
  {
    accentColor: "#22C55E",
    icon: "checkbox-outline",
    title: "Marca hábitos",
    text: "En Agenda puedes crear rutinas diarias o por días concretos, marcarlas y ver el avance semanal separado de los eventos.",
  },
  {
    accentColor: "#FF9F1C",
    icon: "notifications-outline",
    title: "Activa recordatorios",
    text: "Usa avisos rapidos de 15 min a 3 horas o un aviso libre con fecha y hora. En el centro de avisos puedes probar permisos y reprogramar.",
  },
  {
    accentColor: "#A855F7",
    icon: "cloud-done-outline",
    title: "Sincroniza con Supabase",
    text: "Tu cuenta separa los datos de cada usuario. Al cambiar de cuenta no se mezclan datos locales: se cargan desde Supabase.",
  },
  {
    accentColor: "#7C3AED",
    icon: "people-outline",
    title: "Comparte una agenda",
    text: "Crea una agenda compartida desde Ajustes, invita por correo y revisa miembros, invitaciones y últimos movimientos.",
  },
  {
    accentColor: "#06B6D4",
    icon: "archive-outline",
    title: "Haz copias",
    text: "Exporta o importa un JSON desde Ajustes para guardar datos o moverlos entre cuentas cuando quieras.",
  },
];

const EVENT_COLORS = [
  { color: "#F07F8F", tone: "#FFF0F3" },
  { color: "#7C9CFF", tone: "#EEF3FF" },
  { color: "#55C7B0", tone: "#E9FAF6" },
  { color: "#F2B15E", tone: "#FFF3E3" },
  { color: "#B889E8", tone: "#F6EDFF" },
  { color: "#65C9DC", tone: "#EAF9FC" },
  { color: "#F48BA0", tone: "#FFF0F4" },
  { color: "#8B8EF4", tone: "#F0F1FF" },
  { color: "#6FD1C4", tone: "#EAFBFA" },
  { color: "#A8D85F", tone: "#F4FAE7" },
  { color: "#F6A86F", tone: "#FFF1E8" },
  { color: "#EE8AC2", tone: "#FDEDF7" },
  { color: "#67B7E8", tone: "#EAF6FE" },
  { color: "#68D391", tone: "#EAFBF0" },
];

const LEGACY_DEFAULT_CATEGORY_PALETTES: Record<
  string,
  { color: string; tone: string }[]
> = {
  personal: [
    { color: "#E05D5D", tone: "#FDECEC" },
    { color: "#FF4D6D", tone: "#FFE7EC" },
  ],
  cita: [
    { color: "#4D74B8", tone: "#EAF0FB" },
    { color: "#2F6BFF", tone: "#E7EEFF" },
  ],
  trabajo: [
    { color: "#3D8B7D", tone: "#E7F4F1" },
    { color: "#00A884", tone: "#DDF8F1" },
  ],
  casa: [
    { color: "#D28A2E", tone: "#FFF1DF" },
    { color: "#FF9F1C", tone: "#FFF0D6" },
  ],
  cumpleanos: [
    { color: "#9B6AAB", tone: "#F3EAF7" },
    { color: "#A855F7", tone: "#F3E8FF" },
  ],
  recordatorio: [
    { color: "#6B7280", tone: "#F1F3F5" },
    { color: "#06B6D4", tone: "#E0F7FC" },
  ],
};

const CATEGORY_ICON_OPTIONS: CategoryIcon[] = [
  "heart-outline",
  "calendar-outline",
  "briefcase-outline",
  "home-outline",
  "gift-outline",
  "notifications-outline",
  "star-outline",
  "fitness-outline",
  "medical-outline",
  "restaurant-outline",
  "book-outline",
  "sparkles-outline",
  "cart-outline",
  "airplane-outline",
];

const DEFAULT_EVENT_CATEGORIES: AgendaCategory[] = [
  {
    id: "personal",
    color: "#F07F8F",
    icon: "heart-outline",
    label: "Personal",
    tone: "#FFF0F3",
    sortOrder: 0,
    isDefault: true,
  },
  {
    id: "cita",
    color: "#7C9CFF",
    icon: "calendar-outline",
    label: "Cita",
    tone: "#EEF3FF",
    sortOrder: 1,
    isDefault: true,
  },
  {
    id: "trabajo",
    color: "#55C7B0",
    icon: "briefcase-outline",
    label: "Trabajo/estudio",
    tone: "#E9FAF6",
    sortOrder: 2,
    isDefault: true,
  },
  {
    id: "casa",
    color: "#F2B15E",
    icon: "home-outline",
    label: "Casa",
    tone: "#FFF3E3",
    sortOrder: 3,
    isDefault: true,
  },
  {
    id: "cumpleanos",
    color: "#B889E8",
    icon: "gift-outline",
    label: "Cumpleaños",
    tone: "#F6EDFF",
    sortOrder: 4,
    isDefault: true,
  },
  {
    id: "recordatorio",
    color: "#65C9DC",
    icon: "notifications-outline",
    label: "Recordatorio",
    tone: "#EAF9FC",
    sortOrder: 5,
    isDefault: true,
  },
];

const DEFAULT_EVENT_TEMPLATES: EventTemplate[] = [
  {
    categoryId: "cita",
    description: "Revisar hora, direccion y llevar lo necesario.",
    icon: "medical-outline",
    id: "medico",
    isDefault: true,
    label: "Medico",
    location: "",
    reminder: "1 hora antes",
    sortOrder: 0,
    startTime: "10:00",
    tasks: [
      "Confirmar hora de la cita",
      "Llevar tarjeta sanitaria o documentacion",
      "Anotar sintomas o preguntas",
      "Revisar direccion y tiempo de llegada",
    ],
    title: "Cita medica",
  },
  {
    categoryId: "casa",
    description: "Lista rapida para no olvidarse de nada importante.",
    icon: "cart-outline",
    id: "compra",
    isDefault: true,
    label: "Compra",
    location: "Supermercado",
    reminder: "30 min antes",
    sortOrder: 1,
    startTime: "11:00",
    tasks: [
      "Revisar nevera y despensa",
      "Apuntar productos basicos",
      "Anadir capricho o plan especial",
      "Llevar bolsas",
    ],
    title: "Compra",
  },
  {
    categoryId: "cita",
    description: "Plan bonito reservado para disfrutar sin prisas.",
    icon: "heart-outline",
    id: "cita",
    isDefault: true,
    label: "Cita",
    location: "",
    reminder: "1 hora antes",
    sortOrder: 2,
    startTime: "20:30",
    tasks: [
      "Reservar sitio",
      "Confirmar hora",
      "Preparar detalle",
      "Mirar ruta o transporte",
    ],
    title: "Cita especial",
  },
  {
    categoryId: "personal",
    description: "Organizar viaje con lo esencial controlado.",
    icon: "airplane-outline",
    id: "viaje",
    isDefault: true,
    label: "Viaje",
    location: "",
    reminder: "1 hora antes",
    sortOrder: 3,
    startTime: "09:00",
    tasks: [
      "Revisar documentacion",
      "Preparar maleta",
      "Confirmar reservas",
      "Mirar horarios y transporte",
      "Cargar movil y bateria externa",
    ],
    title: "Viaje",
  },
  {
    categoryId: "cumpleanos",
    description: "Preparar cumpleanos con regalo, felicitacion y plan.",
    icon: "gift-outline",
    id: "cumpleanos",
    isDefault: true,
    label: "Cumple",
    location: "",
    reminder: "1 hora antes",
    sortOrder: 4,
    startTime: "18:00",
    tasks: [
      "Comprar regalo",
      "Preparar felicitacion",
      "Confirmar plan o reserva",
      "Llevar velas o detalle",
    ],
    title: "Cumpleanos",
  },
  {
    categoryId: "trabajo",
    description: "Bloque enfocado para avanzar sin interrupciones.",
    icon: "briefcase-outline",
    id: "trabajo",
    isDefault: true,
    label: "Trabajo",
    location: "",
    reminder: "15 min antes",
    sortOrder: 5,
    startTime: "09:00",
    tasks: [
      "Definir objetivo del bloque",
      "Preparar material",
      "Cerrar distracciones",
      "Anotar siguiente paso",
    ],
    title: "Bloque de trabajo",
  },
];

const DEFAULT_HABITS: AgendaHabit[] = [];

function createDefaultCategories() {
  return DEFAULT_EVENT_CATEGORIES.map((category) => ({ ...category }));
}

function refreshDefaultCategoryPalette(category: AgendaCategory) {
  const defaultCategory = DEFAULT_EVENT_CATEGORIES.find(
    (defaultItem) => defaultItem.id === category.id,
  );
  const legacyPalettes = LEGACY_DEFAULT_CATEGORY_PALETTES[category.id] ?? [];
  const usesPreviousDefaultPalette = legacyPalettes.some(
    (palette) =>
      category.color === palette.color && category.tone === palette.tone,
  );

  if (
    !defaultCategory ||
    !category.isDefault ||
    !usesPreviousDefaultPalette
  ) {
    return category;
  }

  return {
    ...category,
    color: defaultCategory.color,
    tone: defaultCategory.tone,
  };
}

function createDefaultEventTemplates() {
  return DEFAULT_EVENT_TEMPLATES.map((template) => ({
    ...template,
    tasks: [...template.tasks],
  }));
}

function createDefaultHabits() {
  return DEFAULT_HABITS.map((habit) => ({
    ...habit,
    completedDates: [...habit.completedDates],
    weekdays: [...habit.weekdays],
  }));
}

function sortEventTemplates(templates: EventTemplate[]) {
  return [...templates].sort((firstTemplate, secondTemplate) => {
    if (firstTemplate.sortOrder !== secondTemplate.sortOrder) {
      return firstTemplate.sortOrder - secondTemplate.sortOrder;
    }

    return firstTemplate.label.localeCompare(secondTemplate.label, "es");
  });
}

function sortCategories(categories: AgendaCategory[]) {
  return [...categories].sort((firstCategory, secondCategory) => {
    if (firstCategory.sortOrder !== secondCategory.sortOrder) {
      return firstCategory.sortOrder - secondCategory.sortOrder;
    }

    return firstCategory.label.localeCompare(secondCategory.label, "es");
  });
}

function sortHabits(habits: AgendaHabit[]) {
  return [...habits].sort((firstHabit, secondHabit) => {
    if (firstHabit.sortOrder !== secondHabit.sortOrder) {
      return firstHabit.sortOrder - secondHabit.sortOrder;
    }

    return firstHabit.title.localeCompare(secondHabit.title, "es");
  });
}

function normalizeCategoryIcon(value: unknown): CategoryIcon {
  if (typeof value === "string" && value in Ionicons.glyphMap) {
    return value as CategoryIcon;
  }

  return "pricetag-outline";
}

function normalizeCategoryId(value: unknown) {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : FALLBACK_CATEGORY_ID;
}

function normalizeAgendaCategory(value: unknown): AgendaCategory | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as Partial<AgendaCategory>;

  if (
    typeof candidate.id !== "string" ||
    typeof candidate.label !== "string" ||
    typeof candidate.color !== "string" ||
    typeof candidate.tone !== "string"
  ) {
    return null;
  }

  return {
    id: normalizeCategoryId(candidate.id),
    label: candidate.label.trim() || "Categoría",
    icon: normalizeCategoryIcon(candidate.icon),
    color: candidate.color,
    tone: candidate.tone,
    sortOrder:
      typeof candidate.sortOrder === "number" ? candidate.sortOrder : 999,
    isDefault:
      typeof candidate.isDefault === "boolean" ? candidate.isDefault : false,
  };
}

function normalizeAgendaCategoryList(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }

  const normalizedCategories = value
    .map((category) => normalizeAgendaCategory(category))
    .filter((category): category is AgendaCategory => category !== null);

  return normalizedCategories.length > 0
    ? sortCategories(normalizedCategories)
    : null;
}

function isValidRecurrence(value: unknown): value is Recurrence {
  return (
    value === "none" ||
    value === "daily" ||
    value === "weekly" ||
    value === "monthly"
  );
}

function normalizeRecurrenceInterval(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 1;
  }

  return Math.min(Math.max(Math.round(value), 1), 365);
}

function normalizeRecurrenceWeekdays(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .map((weekday) => Number(weekday))
        .filter(
          (weekday) =>
            Number.isInteger(weekday) && weekday >= 0 && weekday <= 6,
        ),
    ),
  );
}

function normalizeDateKeyList(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(item)),
    ),
  ).sort();
}

function normalizeRecurrenceEndDate(value: unknown) {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }

  return value;
}

function normalizeStoredEvent(value: unknown): StoredAgendaEvent | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as Partial<StoredAgendaEvent>;

  if (
    typeof candidate.id !== "string" ||
    typeof candidate.title !== "string" ||
    typeof candidate.description !== "string" ||
    typeof candidate.dateKey !== "string" ||
    typeof candidate.startTime !== "string" ||
    typeof candidate.color !== "string" ||
    typeof candidate.tone !== "string" ||
    typeof candidate.reminder !== "string"
  ) {
    return null;
  }

  return {
    id: candidate.id,
    title: candidate.title,
    description: candidate.description,
    location: typeof candidate.location === "string" ? candidate.location : "",
    completed:
      typeof candidate.completed === "boolean" ? candidate.completed : false,
    dateKey: candidate.dateKey,
    startTime: candidate.startTime,
    color: candidate.color,
    tone: candidate.tone,
    reminder: candidate.reminder,
    reminderCustomAt:
      typeof candidate.reminderCustomAt === "string"
        ? candidate.reminderCustomAt
        : undefined,
    recurrence: isValidRecurrence(candidate.recurrence)
      ? candidate.recurrence
      : "none",
    recurrenceInterval: normalizeRecurrenceInterval(
      candidate.recurrenceInterval,
    ),
    recurrenceWeekdays: normalizeRecurrenceWeekdays(
      candidate.recurrenceWeekdays,
    ),
    recurrenceEndDate: normalizeRecurrenceEndDate(candidate.recurrenceEndDate),
    recurrenceSkippedDates: normalizeDateKeyList(
      candidate.recurrenceSkippedDates,
    ),
    category:
      typeof candidate.category === "string" && candidate.category.trim()
        ? candidate.category
        : FALLBACK_CATEGORY_ID,
    notificationId:
      typeof candidate.notificationId === "string"
        ? candidate.notificationId
        : undefined,
    deletedAt:
      typeof candidate.deletedAt === "string" ? candidate.deletedAt : undefined,
    updatedAt:
      typeof candidate.updatedAt === "string" ? candidate.updatedAt : undefined,
  };
}

function normalizeStoredEventList(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }

  return value
    .map((event) => normalizeStoredEvent(event))
    .filter((event): event is StoredAgendaEvent => event !== null);
}

function normalizeAgendaEventTask(value: unknown): AgendaEventTask | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as Partial<AgendaEventTask>;

  if (
    typeof candidate.id !== "string" ||
    typeof candidate.eventId !== "string" ||
    typeof candidate.title !== "string"
  ) {
    return null;
  }

  return {
    id: candidate.id,
    eventId: candidate.eventId,
    title: candidate.title,
    completed:
      typeof candidate.completed === "boolean" ? candidate.completed : false,
    sortOrder:
      typeof candidate.sortOrder === "number" ? candidate.sortOrder : 999,
  };
}

function normalizeAgendaEventTaskList(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }

  return value
    .map((task) => normalizeAgendaEventTask(task))
    .filter((task): task is AgendaEventTask => task !== null)
    .sort((firstTask, secondTask) => {
      if (firstTask.eventId !== secondTask.eventId) {
        return firstTask.eventId.localeCompare(secondTask.eventId);
      }

      return firstTask.sortOrder - secondTask.sortOrder;
    });
}

function isValidHabitFrequency(value: unknown): value is HabitFrequency {
  return value === "daily" || value === "weekdays" || value === "custom";
}

function normalizeHabitCompletedDates(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(
    new Set(
      value.filter(
        (dateKey): dateKey is string =>
          typeof dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateKey),
      ),
    ),
  );
}

function normalizeAgendaHabit(value: unknown): AgendaHabit | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as Partial<AgendaHabit>;

  if (
    typeof candidate.id !== "string" ||
    typeof candidate.title !== "string" ||
    typeof candidate.color !== "string" ||
    typeof candidate.tone !== "string"
  ) {
    return null;
  }

  return {
    id: normalizeCategoryId(candidate.id),
    title: candidate.title.trim() || "Habito",
    icon: normalizeCategoryIcon(candidate.icon),
    color: candidate.color,
    tone: candidate.tone,
    frequency: isValidHabitFrequency(candidate.frequency)
      ? candidate.frequency
      : "daily",
    weekdays: normalizeRecurrenceWeekdays(candidate.weekdays),
    completedDates: normalizeHabitCompletedDates(candidate.completedDates),
    sortOrder:
      typeof candidate.sortOrder === "number" ? candidate.sortOrder : 999,
    archived: typeof candidate.archived === "boolean" ? candidate.archived : false,
  };
}

function normalizeAgendaHabitList(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }

  const normalizedHabits = value
    .map((habit) => normalizeAgendaHabit(habit))
    .filter((habit): habit is AgendaHabit => habit !== null);

  return normalizedHabits.length === value.length
    ? sortHabits(normalizedHabits)
    : null;
}

function normalizeEventTemplate(value: unknown): EventTemplate | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as Partial<EventTemplate>;

  if (
    typeof candidate.id !== "string" ||
    typeof candidate.label !== "string" ||
    typeof candidate.title !== "string" ||
    typeof candidate.description !== "string" ||
    typeof candidate.location !== "string" ||
    typeof candidate.reminder !== "string" ||
    typeof candidate.categoryId !== "string" ||
    !Array.isArray(candidate.tasks)
  ) {
    return null;
  }

  return {
    id: candidate.id,
    label: candidate.label,
    title: candidate.title,
    description: candidate.description,
    location: candidate.location,
    reminder: candidate.reminder,
    startTime:
      typeof candidate.startTime === "string" ? candidate.startTime : undefined,
    categoryId: candidate.categoryId,
    icon: normalizeCategoryIcon(candidate.icon),
    tasks: candidate.tasks.filter(
      (task): task is string => typeof task === "string",
    ),
    sortOrder:
      typeof candidate.sortOrder === "number" ? candidate.sortOrder : 999,
    isDefault:
      typeof candidate.isDefault === "boolean" ? candidate.isDefault : false,
  };
}

function normalizeEventTemplateList(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }

  const normalizedTemplates = value
    .map((template) => normalizeEventTemplate(template))
    .filter((template): template is EventTemplate => template !== null);

  return normalizedTemplates.length > 0
    ? sortEventTemplates(normalizedTemplates)
    : null;
}

function normalizeAgendaBackup(value: unknown): AgendaBackup | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as Partial<AgendaBackup>;
  const data = candidate.data as Partial<AgendaBackup["data"]> | undefined;

  if (candidate.app !== "agenda-app" || candidate.version !== 1 || !data) {
    return null;
  }

  const categories = normalizeAgendaCategoryList(data.categories);
  const events = normalizeStoredEventList(data.events);
  const eventTasks = normalizeAgendaEventTaskList(data.eventTasks);

  if (!categories || !events || !eventTasks) {
    return null;
  }

  return {
    app: "agenda-app",
    data: {
      categories,
      eventTasks,
      events,
      habits: normalizeAgendaHabitList(data.habits) ?? createDefaultHabits(),
      templates:
        normalizeEventTemplateList(data.templates) ??
        createDefaultEventTemplates(),
    },
    exportedAt:
      typeof candidate.exportedAt === "string"
        ? candidate.exportedAt
        : new Date().toISOString(),
    version: 1,
  };
}

function createEmptyCategoryForm(): CategoryForm {
  return {
    label: "",
    icon: "pricetag-outline",
    color: EVENT_COLORS[0].color,
    tone: EVENT_COLORS[0].tone,
  };
}

function splitTime(time: string) {
  const [hour = "09", minute = "00"] = time.split(":");

  return {
    hour: hour.padStart(2, "0"),
    minute: minute.padStart(2, "0"),
  };
}

function addDays(date: Date, days: number) {
  const nextDate = new Date(date);
  nextDate.setDate(date.getDate() + days);
  return nextDate;
}

function parseDateKey(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfDay(date: Date) {
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  return dayStart;
}

function startOfWeek(date: Date) {
  const weekStart = new Date(date);
  const day = weekStart.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  weekStart.setDate(weekStart.getDate() + diff);
  weekStart.setHours(0, 0, 0, 0);
  return weekStart;
}

function getDaysBetween(firstDate: Date, secondDate: Date) {
  return Math.round(
    (startOfDay(secondDate).getTime() - startOfDay(firstDate).getTime()) /
      (24 * 60 * 60 * 1000),
  );
}

function getMonthsBetween(firstDate: Date, secondDate: Date) {
  return (
    (secondDate.getFullYear() - firstDate.getFullYear()) * 12 +
    secondDate.getMonth() -
    firstDate.getMonth()
  );
}

function eventOccursOnDate(event: StoredAgendaEvent, date: Date) {
  const eventDate = parseDateKey(event.dateKey);
  const occurrenceDate = startOfDay(date);
  const occurrenceDateKey = toDateKey(occurrenceDate);
  const interval = normalizeRecurrenceInterval(event.recurrenceInterval);
  const daysSinceStart = getDaysBetween(eventDate, occurrenceDate);

  if (daysSinceStart < 0) {
    return false;
  }

  if (event.recurrenceSkippedDates.includes(occurrenceDateKey)) {
    return false;
  }

  if (event.recurrenceEndDate) {
    const recurrenceEndDate = parseDateKey(event.recurrenceEndDate);

    if (getDaysBetween(recurrenceEndDate, occurrenceDate) > 0) {
      return false;
    }
  }

  if (event.recurrence === "none") {
    return daysSinceStart === 0;
  }

  if (event.recurrence === "daily") {
    return daysSinceStart % interval === 0;
  }

  if (event.recurrence === "weekly") {
    const selectedWeekdays =
      event.recurrenceWeekdays.length > 0
        ? event.recurrenceWeekdays
        : [eventDate.getDay()];
    const weeksSinceStart = Math.floor(
      getDaysBetween(startOfWeek(eventDate), startOfWeek(occurrenceDate)) / 7,
    );

    return (
      weeksSinceStart >= 0 &&
      weeksSinceStart % interval === 0 &&
      selectedWeekdays.includes(occurrenceDate.getDay())
    );
  }

  const monthsSinceStart = getMonthsBetween(eventDate, occurrenceDate);

  if (monthsSinceStart < 0 || monthsSinceStart % interval !== 0) {
    return false;
  }

  return occurrenceDate.getDate() === eventDate.getDate();
}

function getEventStartDate(event: StoredAgendaEvent) {
  const date = parseDateKey(event.dateKey);
  const { hour, minute } = splitTime(event.startTime);
  date.setHours(Number(hour), Number(minute), 0, 0);
  return date;
}

function getNextOccurrenceStart(
  event: StoredAgendaEvent,
  fromDate = new Date(),
) {
  const firstOccurrence = getEventStartDate(event);

  if (event.recurrence === "none") {
    return firstOccurrence > fromDate ? firstOccurrence : null;
  }

  const searchEndDate = event.recurrenceEndDate
    ? parseDateKey(event.recurrenceEndDate)
    : addDays(fromDate, 365 * 3);
  const candidate = startOfDay(
    fromDate > firstOccurrence ? fromDate : firstOccurrence,
  );
  const { hour, minute } = splitTime(event.startTime);

  while (candidate <= searchEndDate) {
    if (eventOccursOnDate(event, candidate)) {
      const occurrenceDate = new Date(candidate);
      occurrenceDate.setHours(Number(hour), Number(minute), 0, 0);

      if (occurrenceDate > fromDate) {
        return occurrenceDate;
      }
    }

    candidate.setDate(candidate.getDate() + 1);
  }

  return null;
}

function getReminderCustomDate(value?: string) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getNotificationDate(event: StoredAgendaEvent) {
  if (event.reminder === CUSTOM_REMINDER_OPTION) {
    const customNotificationDate = getReminderCustomDate(event.reminderCustomAt);

    if (!customNotificationDate) {
      return null;
    }

    const nextOccurrence = getNextOccurrenceStart(event);

    if (nextOccurrence && customNotificationDate > nextOccurrence) {
      return null;
    }

    return customNotificationDate > new Date() ? customNotificationDate : null;
  }

  const reminderOffset = REMINDER_OFFSETS_IN_MINUTES[event.reminder];

  if (reminderOffset === null || reminderOffset === undefined) {
    return null;
  }

  const nextOccurrence = getNextOccurrenceStart(event);

  if (!nextOccurrence) {
    return null;
  }

  const notificationDate = new Date(nextOccurrence);
  notificationDate.setMinutes(notificationDate.getMinutes() - reminderOffset);

  return notificationDate > new Date() ? notificationDate : null;
}

async function cancelStoredEventNotification(notificationId?: string) {
  if (!notificationId || Platform.OS === "web") {
    return;
  }

  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.warn("No se pudo cancelar el recordatorio local", error);
  }
}

async function getReminderPermissionStatus(): Promise<ReminderPermissionStatus> {
  if (Platform.OS === "web") {
    return "web";
  }

  const permissions = await Notifications.getPermissionsAsync();
  return permissions.granted ? "granted" : "denied";
}

async function requestReminderPermissions() {
  if (Platform.OS === "web") {
    return false;
  }

  const currentPermissions = await Notifications.getPermissionsAsync();

  if (currentPermissions.granted) {
    return true;
  }

  const requestedPermissions = await Notifications.requestPermissionsAsync();
  return requestedPermissions.granted;
}

async function scheduleStoredEventNotification(
  event: StoredAgendaEvent,
  category: AgendaCategory,
) {
  if (Platform.OS === "web") {
    return undefined;
  }

  const notificationDate = getNotificationDate(event);

  if (!notificationDate) {
    return undefined;
  }

  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: event.title,
        body: `${event.startTime} · ${category.label}`,
        data: { eventId: event.id },
        sound: "default",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: notificationDate,
      },
    });
  } catch (error) {
    console.warn("No se pudo programar el recordatorio local", error);
    return undefined;
  }
}

function createEmptyTemplateForm(categoryId: string): TemplateForm {
  return {
    categoryId,
    description: "",
    icon: "albums-outline",
    label: "",
    location: "",
    reminder: "15 min antes",
    startTime: "09:00",
    taskDraft: "",
    tasks: [],
    title: "",
  };
}

function createCategoryId(label: string, existingIds: string[]) {
  const baseId =
    label
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "categoria";

  let nextId = baseId;
  let suffix = 2;

  while (existingIds.includes(nextId)) {
    nextId = `${baseId}-${suffix}`;
    suffix += 1;
  }

  return nextId;
}

function createTemplateId(label: string, existingIds: string[]) {
  return createCategoryId(label, existingIds);
}

function getFallbackCategory(categories: AgendaCategory[]) {
  return (
    categories.find((category) => category.id === FALLBACK_CATEGORY_ID) ??
    DEFAULT_EVENT_CATEGORIES[0]
  );
}

function getScopedStorageKey(storageKey: string, userId?: string | null) {
  return userId ? `${storageKey}/${userId}` : storageKey;
}

function getScopedStorageFileName(fileName: string, userId?: string | null) {
  if (!userId) {
    return fileName;
  }

  const safeUserId = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const extensionIndex = fileName.lastIndexOf(".");

  if (extensionIndex === -1) {
    return `${fileName}-${safeUserId}`;
  }

  return `${fileName.slice(0, extensionIndex)}-${safeUserId}${fileName.slice(
    extensionIndex,
  )}`;
}

function getCategoriesFile(userId?: string | null) {
  return new File(
    Paths.document,
    getScopedStorageFileName(CATEGORIES_STORAGE_FILE, userId),
  );
}

function getEventsFile(userId?: string | null) {
  return new File(
    Paths.document,
    getScopedStorageFileName(EVENTS_STORAGE_FILE, userId),
  );
}

function getEventTasksFile(userId?: string | null) {
  return new File(
    Paths.document,
    getScopedStorageFileName(EVENT_TASKS_STORAGE_FILE, userId),
  );
}

function getEventTemplatesFile(userId?: string | null) {
  return new File(
    Paths.document,
    getScopedStorageFileName(EVENT_TEMPLATES_STORAGE_FILE, userId),
  );
}

function getHabitsFile(userId?: string | null) {
  return new File(
    Paths.document,
    getScopedStorageFileName(HABITS_STORAGE_FILE, userId),
  );
}

function getDataOwnerFile() {
  return new File(Paths.document, DATA_OWNER_STORAGE_FILE);
}

function getSyncStateFile(userId?: string | null) {
  return new File(
    Paths.document,
    getScopedStorageFileName(SYNC_STATE_STORAGE_FILE, userId),
  );
}

function getSettingsSectionsFile() {
  return new File(Paths.document, SETTINGS_SECTIONS_STORAGE_FILE);
}

function getSharedActivityReadFile() {
  return new File(Paths.document, SHARED_ACTIVITY_READ_STORAGE_FILE);
}

function normalizeStoredDataOwner(value: unknown) {
  if (typeof value === "string") {
    const trimmedValue = value.trim();
    return trimmedValue.length > 0 ? trimmedValue : null;
  }

  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as { userId?: unknown };
  return typeof candidate.userId === "string" && candidate.userId.trim()
    ? candidate.userId.trim()
    : null;
}

function normalizeSettingsSectionState(value: unknown): SettingsSectionState {
  if (!value || typeof value !== "object") {
    return DEFAULT_SETTINGS_SECTIONS;
  }

  const candidate = value as Partial<Record<SettingsSectionKey, unknown>>;

  return {
    appearance:
      typeof candidate.appearance === "boolean"
        ? candidate.appearance
        : DEFAULT_SETTINGS_SECTIONS.appearance,
    data:
      typeof candidate.data === "boolean"
        ? candidate.data
        : DEFAULT_SETTINGS_SECTIONS.data,
    account:
      typeof candidate.account === "boolean"
        ? candidate.account
        : DEFAULT_SETTINGS_SECTIONS.account,
  };
}

function normalizeSharedActivityReadState(
  value: unknown,
): SharedActivityReadState {
  if (!value || typeof value !== "object") {
    return {};
  }

  return Object.entries(value as Record<string, unknown>).reduce(
    (readState, [agendaId, createdAt]) => {
      if (
        typeof agendaId === "string" &&
        agendaId.trim() &&
        typeof createdAt === "string" &&
        createdAt.trim()
      ) {
        return {
          ...readState,
          [agendaId]: createdAt,
        };
      }

      return readState;
    },
    {} as SharedActivityReadState,
  );
}

async function loadStoredSharedActivityReadState() {
  try {
    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      const storedReadState = localStorage?.getItem(
        SHARED_ACTIVITY_READ_STORAGE_KEY,
      );

      if (!storedReadState) {
        return {};
      }

      return normalizeSharedActivityReadState(JSON.parse(storedReadState));
    }

    const readStateFile = getSharedActivityReadFile();

    if (!readStateFile.exists) {
      return {};
    }

    return normalizeSharedActivityReadState(
      JSON.parse(await readStateFile.text()),
    );
  } catch (error) {
    console.warn("No se pudo cargar la actividad compartida vista", error);
    return {};
  }
}

async function saveStoredSharedActivityReadState(
  readState: SharedActivityReadState,
) {
  try {
    const serializedReadState = JSON.stringify(readState);

    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      localStorage?.setItem(
        SHARED_ACTIVITY_READ_STORAGE_KEY,
        serializedReadState,
      );
      return;
    }

    const readStateFile = getSharedActivityReadFile();

    if (!readStateFile.exists) {
      readStateFile.create({ intermediates: true, overwrite: true });
    }

    readStateFile.write(serializedReadState);
  } catch (error) {
    console.warn("No se pudo guardar la actividad compartida vista", error);
  }
}

async function loadStoredSettingsSections() {
  try {
    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      const storedSections = localStorage?.getItem(
        SETTINGS_SECTIONS_STORAGE_KEY,
      );

      if (!storedSections) {
        return DEFAULT_SETTINGS_SECTIONS;
      }

      return normalizeSettingsSectionState(JSON.parse(storedSections));
    }

    const sectionsFile = getSettingsSectionsFile();

    if (!sectionsFile.exists) {
      return DEFAULT_SETTINGS_SECTIONS;
    }

    return normalizeSettingsSectionState(JSON.parse(await sectionsFile.text()));
  } catch (error) {
    console.warn("No se pudieron cargar las secciones de ajustes", error);
    return DEFAULT_SETTINGS_SECTIONS;
  }
}

async function saveStoredSettingsSections(sections: SettingsSectionState) {
  try {
    const serializedSections = JSON.stringify(sections);

    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      localStorage?.setItem(SETTINGS_SECTIONS_STORAGE_KEY, serializedSections);
      return;
    }

    const sectionsFile = getSettingsSectionsFile();

    if (!sectionsFile.exists) {
      sectionsFile.create({ intermediates: true, overwrite: true });
    }

    sectionsFile.write(serializedSections);
  } catch (error) {
    console.warn("No se pudieron guardar las secciones de ajustes", error);
  }
}

async function canUseLegacyStoredDataForUser(userId?: string | null) {
  return Boolean(userId && (await loadStoredDataOwner()) === userId);
}

async function loadStoredCategories(userId?: string | null) {
  try {
    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      const scopedCategories = localStorage?.getItem(
        getScopedStorageKey(CATEGORIES_STORAGE_KEY, userId),
      );
      const storedCategories =
        scopedCategories ??
        ((await canUseLegacyStoredDataForUser(userId))
          ? localStorage?.getItem(CATEGORIES_STORAGE_KEY)
          : null);

      if (!storedCategories) {
        return null;
      }

      return normalizeAgendaCategoryList(JSON.parse(storedCategories));
    }

    let categoriesFile = getCategoriesFile(userId);

    if (
      !categoriesFile.exists &&
      (await canUseLegacyStoredDataForUser(userId))
    ) {
      categoriesFile = getCategoriesFile();
    }

    if (!categoriesFile.exists) {
      return null;
    }

    return normalizeAgendaCategoryList(JSON.parse(await categoriesFile.text()));
  } catch (error) {
    console.warn("No se pudieron cargar las categorías locales", error);
    return null;
  }
}

async function saveStoredCategories(
  categories: AgendaCategory[],
  userId?: string | null,
) {
  try {
    const serializedCategories = JSON.stringify(categories);

    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      localStorage?.setItem(
        getScopedStorageKey(CATEGORIES_STORAGE_KEY, userId),
        serializedCategories,
      );
      if (userId) {
        await saveStoredDataOwner(userId);
      }
      return;
    }

    const categoriesFile = getCategoriesFile(userId);

    if (!categoriesFile.exists) {
      categoriesFile.create({ intermediates: true, overwrite: true });
    }

    categoriesFile.write(serializedCategories);
    if (userId) {
      await saveStoredDataOwner(userId);
    }
  } catch (error) {
    console.warn("No se pudieron guardar las categorías locales", error);
  }
}

async function loadStoredEvents(userId?: string | null) {
  try {
    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      const scopedEvents = localStorage?.getItem(
        getScopedStorageKey(EVENTS_STORAGE_KEY, userId),
      );
      const storedEvents =
        scopedEvents ??
        ((await canUseLegacyStoredDataForUser(userId))
          ? localStorage?.getItem(EVENTS_STORAGE_KEY)
          : null);

      if (!storedEvents) {
        return null;
      }

      return normalizeStoredEventList(JSON.parse(storedEvents));
    }

    let eventsFile = getEventsFile(userId);

    if (!eventsFile.exists && (await canUseLegacyStoredDataForUser(userId))) {
      eventsFile = getEventsFile();
    }

    if (!eventsFile.exists) {
      return null;
    }

    return normalizeStoredEventList(JSON.parse(await eventsFile.text()));
  } catch (error) {
    console.warn("No se pudieron cargar los eventos locales", error);
    return null;
  }
}

async function saveStoredEvents(
  events: StoredAgendaEvent[],
  userId?: string | null,
) {
  try {
    const serializedEvents = JSON.stringify(events);

    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      localStorage?.setItem(
        getScopedStorageKey(EVENTS_STORAGE_KEY, userId),
        serializedEvents,
      );
      if (userId) {
        await saveStoredDataOwner(userId);
      }
      return;
    }

    const eventsFile = getEventsFile(userId);

    if (!eventsFile.exists) {
      eventsFile.create({ intermediates: true, overwrite: true });
    }

    eventsFile.write(serializedEvents);
    if (userId) {
      await saveStoredDataOwner(userId);
    }
  } catch (error) {
    console.warn("No se pudieron guardar los eventos locales", error);
  }
}

async function loadStoredEventTasks(userId?: string | null) {
  try {
    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      const scopedTasks = localStorage?.getItem(
        getScopedStorageKey(EVENT_TASKS_STORAGE_KEY, userId),
      );
      const storedTasks =
        scopedTasks ??
        ((await canUseLegacyStoredDataForUser(userId))
          ? localStorage?.getItem(EVENT_TASKS_STORAGE_KEY)
          : null);

      if (!storedTasks) {
        return null;
      }

      return normalizeAgendaEventTaskList(JSON.parse(storedTasks));
    }

    let tasksFile = getEventTasksFile(userId);

    if (!tasksFile.exists && (await canUseLegacyStoredDataForUser(userId))) {
      tasksFile = getEventTasksFile();
    }

    if (!tasksFile.exists) {
      return null;
    }

    return normalizeAgendaEventTaskList(JSON.parse(await tasksFile.text()));
  } catch (error) {
    console.warn("No se pudieron cargar las tareas locales", error);
    return null;
  }
}

async function saveStoredEventTasks(
  tasks: AgendaEventTask[],
  userId?: string | null,
) {
  try {
    const serializedTasks = JSON.stringify(tasks);

    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      localStorage?.setItem(
        getScopedStorageKey(EVENT_TASKS_STORAGE_KEY, userId),
        serializedTasks,
      );
      if (userId) {
        await saveStoredDataOwner(userId);
      }
      return;
    }

    const tasksFile = getEventTasksFile(userId);

    if (!tasksFile.exists) {
      tasksFile.create({ intermediates: true, overwrite: true });
    }

    tasksFile.write(serializedTasks);
    if (userId) {
      await saveStoredDataOwner(userId);
    }
  } catch (error) {
    console.warn("No se pudieron guardar las tareas locales", error);
  }
}

async function loadStoredEventTemplates(userId?: string | null) {
  try {
    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      const scopedTemplates = localStorage?.getItem(
        getScopedStorageKey(EVENT_TEMPLATES_STORAGE_KEY, userId),
      );
      const storedTemplates =
        scopedTemplates ??
        ((await canUseLegacyStoredDataForUser(userId))
          ? localStorage?.getItem(EVENT_TEMPLATES_STORAGE_KEY)
          : null);

      if (!storedTemplates) {
        return null;
      }

      return normalizeEventTemplateList(JSON.parse(storedTemplates));
    }

    let templatesFile = getEventTemplatesFile(userId);

    if (!templatesFile.exists && (await canUseLegacyStoredDataForUser(userId))) {
      templatesFile = getEventTemplatesFile();
    }

    if (!templatesFile.exists) {
      return null;
    }

    return normalizeEventTemplateList(JSON.parse(await templatesFile.text()));
  } catch (error) {
    console.warn("No se pudieron cargar las plantillas locales", error);
    return null;
  }
}

async function saveStoredEventTemplates(
  templates: EventTemplate[],
  userId?: string | null,
) {
  try {
    const serializedTemplates = JSON.stringify(templates);

    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      localStorage?.setItem(
        getScopedStorageKey(EVENT_TEMPLATES_STORAGE_KEY, userId),
        serializedTemplates,
      );
      if (userId) {
        await saveStoredDataOwner(userId);
      }
      return;
    }

    const templatesFile = getEventTemplatesFile(userId);

    if (!templatesFile.exists) {
      templatesFile.create({ intermediates: true, overwrite: true });
    }

    templatesFile.write(serializedTemplates);
    if (userId) {
      await saveStoredDataOwner(userId);
    }
  } catch (error) {
    console.warn("No se pudieron guardar las plantillas locales", error);
  }
}

async function loadStoredHabits(userId?: string | null) {
  try {
    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      const scopedHabits = localStorage?.getItem(
        getScopedStorageKey(HABITS_STORAGE_KEY, userId),
      );
      const storedHabits =
        scopedHabits ??
        ((await canUseLegacyStoredDataForUser(userId))
          ? localStorage?.getItem(HABITS_STORAGE_KEY)
          : null);

      if (!storedHabits) {
        return null;
      }

      return normalizeAgendaHabitList(JSON.parse(storedHabits));
    }

    let habitsFile = getHabitsFile(userId);

    if (!habitsFile.exists && (await canUseLegacyStoredDataForUser(userId))) {
      habitsFile = getHabitsFile();
    }

    if (!habitsFile.exists) {
      return null;
    }

    return normalizeAgendaHabitList(JSON.parse(await habitsFile.text()));
  } catch (error) {
    console.warn("No se pudieron cargar los hábitos locales", error);
    return null;
  }
}

async function saveStoredHabits(habits: AgendaHabit[], userId?: string | null) {
  try {
    const serializedHabits = JSON.stringify(habits);

    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      localStorage?.setItem(
        getScopedStorageKey(HABITS_STORAGE_KEY, userId),
        serializedHabits,
      );
      if (userId) {
        await saveStoredDataOwner(userId);
      }
      return;
    }

    const habitsFile = getHabitsFile(userId);

    if (!habitsFile.exists) {
      habitsFile.create({ intermediates: true, overwrite: true });
    }

    habitsFile.write(serializedHabits);
    if (userId) {
      await saveStoredDataOwner(userId);
    }
  } catch (error) {
    console.warn("No se pudieron guardar los hábitos locales", error);
  }
}

async function loadStoredDataOwner() {
  try {
    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      const storedOwner = localStorage?.getItem(DATA_OWNER_STORAGE_KEY);

      if (!storedOwner) {
        return null;
      }

      try {
        return normalizeStoredDataOwner(JSON.parse(storedOwner));
      } catch {
        return normalizeStoredDataOwner(storedOwner);
      }
    }

    const ownerFile = getDataOwnerFile();

    if (!ownerFile.exists) {
      return null;
    }

    const storedOwner = await ownerFile.text();

    try {
      return normalizeStoredDataOwner(JSON.parse(storedOwner));
    } catch {
      return normalizeStoredDataOwner(storedOwner);
    }
  } catch (error) {
    console.warn("No se pudo cargar el propietario local de la agenda", error);
    return null;
  }
}

async function clearStoredDataOwner() {
  try {
    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      localStorage?.removeItem?.(DATA_OWNER_STORAGE_KEY);
      return;
    }

    const ownerFile = getDataOwnerFile();

    if (ownerFile.exists) {
      ownerFile.delete();
    }
  } catch (error) {
    console.warn("No se pudo limpiar el propietario local de la agenda", error);
  }
}

async function saveStoredDataOwner(userId: string) {
  try {
    const serializedOwner = JSON.stringify({
      updatedAt: new Date().toISOString(),
      userId,
    });

    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      localStorage?.setItem(DATA_OWNER_STORAGE_KEY, serializedOwner);
      return;
    }

    const ownerFile = getDataOwnerFile();

    if (!ownerFile.exists) {
      ownerFile.create({ intermediates: true, overwrite: true });
    }

    ownerFile.write(serializedOwner);
  } catch (error) {
    console.warn("No se pudo guardar el propietario local de la agenda", error);
  }
}

function createEmptySyncState(): AgendaSyncState {
  return {
    pendingByArea: SYNC_AREAS.reduce(
      (pendingByArea, area) => ({
        ...pendingByArea,
        [area]: 0,
      }),
      {} as Record<SyncArea, number>,
    ),
  };
}

function normalizeSyncState(value: unknown): AgendaSyncState | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as Partial<AgendaSyncState>;
  const sourcePendingByArea: Partial<Record<SyncArea, unknown>> =
    candidate.pendingByArea &&
    typeof candidate.pendingByArea === "object" &&
    !Array.isArray(candidate.pendingByArea)
      ? candidate.pendingByArea
      : {};
  const emptyState = createEmptySyncState();

  return {
    lastSyncedAt:
      typeof candidate.lastSyncedAt === "string"
        ? candidate.lastSyncedAt
        : undefined,
    pendingByArea: SYNC_AREAS.reduce(
      (pendingByArea, area) => ({
        ...pendingByArea,
        [area]:
          typeof sourcePendingByArea[area] === "number" &&
          Number.isFinite(sourcePendingByArea[area])
            ? Math.max(0, Math.round(sourcePendingByArea[area]))
            : emptyState.pendingByArea[area],
      }),
      {} as Record<SyncArea, number>,
    ),
    updatedAt:
      typeof candidate.updatedAt === "string" ? candidate.updatedAt : undefined,
  };
}

function getPendingSyncCount(syncState: AgendaSyncState) {
  return SYNC_AREAS.reduce(
    (total, area) => total + syncState.pendingByArea[area],
    0,
  );
}

function getPendingSyncItems(syncState: AgendaSyncState) {
  return SYNC_AREAS.map((area) => ({
    area,
    count: syncState.pendingByArea[area],
    label: SYNC_AREA_LABELS[area],
  })).filter((item) => item.count > 0);
}

async function loadStoredSyncState(userId?: string | null) {
  try {
    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      const scopedSyncState = localStorage?.getItem(
        getScopedStorageKey(SYNC_STATE_STORAGE_KEY, userId),
      );
      const storedSyncState =
        scopedSyncState ??
        ((await canUseLegacyStoredDataForUser(userId))
          ? localStorage?.getItem(SYNC_STATE_STORAGE_KEY)
          : null);

      if (!storedSyncState) {
        return null;
      }

      return normalizeSyncState(JSON.parse(storedSyncState));
    }

    let syncStateFile = getSyncStateFile(userId);

    if (
      !syncStateFile.exists &&
      (await canUseLegacyStoredDataForUser(userId))
    ) {
      syncStateFile = getSyncStateFile();
    }

    if (!syncStateFile.exists) {
      return null;
    }

    return normalizeSyncState(JSON.parse(await syncStateFile.text()));
  } catch (error) {
    console.warn("No se pudo cargar el estado local de sincronización", error);
    return null;
  }
}

async function saveStoredSyncState(
  syncState: AgendaSyncState,
  userId?: string | null,
) {
  try {
    const serializedSyncState = JSON.stringify(syncState);

    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;
      localStorage?.setItem(
        getScopedStorageKey(SYNC_STATE_STORAGE_KEY, userId),
        serializedSyncState,
      );
      if (userId) {
        await saveStoredDataOwner(userId);
      }
      return;
    }

    const syncStateFile = getSyncStateFile(userId);

    if (!syncStateFile.exists) {
      syncStateFile.create({ intermediates: true, overwrite: true });
    }

    syncStateFile.write(serializedSyncState);
    if (userId) {
      await saveStoredDataOwner(userId);
    }
  } catch (error) {
    console.warn("No se pudo guardar el estado local de sincronización", error);
  }
}

async function clearLocalDataSnapshot(userId?: string | null) {
  await Promise.all([
    saveStoredCategories(createDefaultCategories(), userId),
    saveStoredEvents([], userId),
    saveStoredEventTasks([], userId),
    saveStoredEventTemplates(createDefaultEventTemplates(), userId),
    saveStoredHabits(createDefaultHabits(), userId),
    saveStoredSyncState(createEmptySyncState(), userId),
    clearStoredDataOwner(),
  ]);
}

function categoryToRow(
  category: AgendaCategory,
  userId: string,
  agendaId: string | null = category.agendaId ?? null,
): AgendaCategoryRow {
  return {
    agenda_id: agendaId,
    user_id: userId,
    id: category.id,
    label: category.label,
    icon: category.icon,
    color: category.color,
    tone: category.tone,
    sort_order: category.sortOrder,
    is_default: category.isDefault,
  };
}

function rowToCategory(row: AgendaCategoryRow): AgendaCategory {
  return {
    agendaId: row.agenda_id ?? undefined,
    id: normalizeCategoryId(row.id),
    label: row.label,
    icon: normalizeCategoryIcon(row.icon),
    color: row.color,
    tone: row.tone,
    sortOrder: row.sort_order ?? 999,
    isDefault: row.is_default ?? false,
  };
}

function eventToRow(
  event: StoredAgendaEvent,
  userId: string,
  agendaId: string | null = event.agendaId ?? null,
): AgendaEventRow {
  return {
    agenda_id: agendaId,
    id: event.id,
    user_id: userId,
    title: event.title,
    description: event.description,
    location: event.location,
    completed: event.completed,
    date_key: event.dateKey,
    start_time: event.startTime,
    color: event.color,
    tone: event.tone,
    reminder: event.reminder,
    reminder_custom_at: event.reminderCustomAt ?? null,
    recurrence: event.recurrence,
    recurrence_interval: event.recurrenceInterval,
    recurrence_weekdays: event.recurrenceWeekdays,
    recurrence_end_date: event.recurrenceEndDate ?? null,
    recurrence_skipped_dates: event.recurrenceSkippedDates,
    category: event.category,
    notification_id: event.notificationId ?? null,
    deleted_at: event.deletedAt ?? null,
    updated_at: event.updatedAt ?? new Date().toISOString(),
  };
}

function rowToEvent(row: AgendaEventRow): StoredAgendaEvent {
  return {
    agendaId: row.agenda_id ?? undefined,
    id: row.id,
    title: row.title,
    description: row.description,
    location: row.location ?? "",
    completed: row.completed ?? false,
    dateKey: row.date_key,
    startTime: row.start_time,
    color: row.color,
    tone: row.tone,
    reminder: row.reminder,
    reminderCustomAt: row.reminder_custom_at ?? undefined,
    recurrence: isValidRecurrence(row.recurrence) ? row.recurrence : "none",
    recurrenceInterval: normalizeRecurrenceInterval(row.recurrence_interval),
    recurrenceWeekdays: normalizeRecurrenceWeekdays(row.recurrence_weekdays),
    recurrenceEndDate: normalizeRecurrenceEndDate(row.recurrence_end_date),
    recurrenceSkippedDates: normalizeDateKeyList(row.recurrence_skipped_dates),
    category:
      typeof row.category === "string" && row.category.trim()
        ? row.category
        : FALLBACK_CATEGORY_ID,
    notificationId: row.notification_id ?? undefined,
    deletedAt: row.deleted_at ?? undefined,
    updatedAt: row.updated_at ?? undefined,
  };
}

function eventTemplateToRow(
  template: EventTemplate,
  userId: string,
  agendaId: string | null = template.agendaId ?? null,
): EventTemplateRow {
  return {
    agenda_id: agendaId,
    user_id: userId,
    id: template.id,
    label: template.label,
    title: template.title,
    description: template.description,
    location: template.location,
    reminder: template.reminder,
    start_time: template.startTime ?? null,
    category_id: template.categoryId,
    icon: template.icon,
    tasks: template.tasks,
    sort_order: template.sortOrder,
    is_default: template.isDefault,
  };
}

function rowToEventTemplate(row: EventTemplateRow): EventTemplate {
  return {
    agendaId: row.agenda_id ?? undefined,
    id: row.id,
    label: row.label,
    title: row.title,
    description: row.description,
    location: row.location ?? "",
    reminder: row.reminder,
    startTime: row.start_time ?? undefined,
    categoryId:
      typeof row.category_id === "string" && row.category_id.trim()
        ? row.category_id
        : FALLBACK_CATEGORY_ID,
    icon: normalizeCategoryIcon(row.icon),
    tasks: row.tasks ?? [],
    sortOrder: row.sort_order ?? 999,
    isDefault: row.is_default ?? false,
  };
}

function eventTaskToRow(
  task: AgendaEventTask,
  userId: string,
): AgendaEventTaskRow {
  return {
    user_id: userId,
    id: task.id,
    event_id: task.eventId,
    title: task.title,
    completed: task.completed,
    sort_order: task.sortOrder,
  };
}

function rowToEventTask(row: AgendaEventTaskRow): AgendaEventTask {
  return {
    id: row.id,
    eventId: row.event_id,
    title: row.title,
    completed: row.completed ?? false,
    sortOrder: row.sort_order ?? 999,
  };
}

function habitToRow(habit: AgendaHabit, userId: string): AgendaHabitRow {
  return {
    user_id: userId,
    id: habit.id,
    title: habit.title,
    icon: habit.icon,
    color: habit.color,
    tone: habit.tone,
    frequency: habit.frequency,
    weekdays: habit.weekdays,
    completed_dates: habit.completedDates,
    sort_order: habit.sortOrder,
    archived: habit.archived,
  };
}

function rowToHabit(row: AgendaHabitRow): AgendaHabit {
  return {
    id: normalizeCategoryId(row.id),
    title: row.title,
    icon: normalizeCategoryIcon(row.icon),
    color: row.color,
    tone: row.tone,
    frequency: isValidHabitFrequency(row.frequency) ? row.frequency : "daily",
    weekdays: normalizeRecurrenceWeekdays(row.weekdays),
    completedDates: normalizeHabitCompletedDates(row.completed_dates),
    sortOrder: row.sort_order ?? 999,
    archived: row.archived ?? false,
  };
}

function isValidShareRole(value: unknown): value is ShareRole {
  return value === "viewer" || value === "editor";
}

function rowToSharedAgenda(row: AgendaSharedAgendaRow): AgendaSharedAgenda {
  return {
    id: row.id,
    ownerUserId: row.owner_user_id,
    ownerEmail: row.owner_email ?? "",
    name: row.name?.trim() || "Agenda compartida",
    color: row.color ?? "#FF8FA3",
    createdAt: row.created_at ?? "",
    updatedAt: row.updated_at ?? "",
  };
}

function rowToShareMembership(
  row: AgendaShareMembershipRow,
): AgendaShareMembership {
  return {
    agendaId: row.agenda_id,
    agendaName: row.agenda_name?.trim() || "Agenda compartida",
    ownerUserId: row.owner_user_id,
    ownerEmail: row.owner_email ?? "",
    memberUserId: row.member_user_id,
    memberEmail: row.member_email ?? "",
    role: isValidShareRole(row.role) ? row.role : "viewer",
    createdAt: row.created_at ?? "",
    updatedAt: row.updated_at ?? "",
  };
}

function rowToShareInvite(row: AgendaShareInviteRow): AgendaShareInvite {
  return {
    id: row.id,
    agendaId: row.agenda_id,
    agendaName: row.agenda_name?.trim() || "Agenda compartida",
    ownerUserId: row.owner_user_id,
    ownerEmail: row.owner_email ?? "",
    inviteeEmail: row.invitee_email,
    role: isValidShareRole(row.role) ? row.role : "viewer",
    createdAt: row.created_at ?? "",
    expiresAt: row.expires_at ?? "",
    acceptedAt: row.accepted_at ?? undefined,
    acceptedBy: row.accepted_by ?? undefined,
    revokedAt: row.revoked_at ?? undefined,
  };
}

function rowToSharedActivity(
  row: AgendaSharedActivityRow,
): AgendaSharedActivity {
  return {
    id: row.id,
    agendaId: row.agenda_id,
    userId: row.user_id ?? undefined,
    userEmail: row.user_email ?? "",
    action: row.action,
    entityType: row.entity_type ?? "agenda",
    entityId: row.entity_id ?? undefined,
    title: row.title,
    detail: row.detail ?? "",
    metadata: row.metadata ?? {},
    createdAt: row.created_at ?? "",
  };
}

function normalizeShareEmail(email: string) {
  return email.trim().toLowerCase();
}

function isValidShareEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getShareRoleLabel(role: ShareRole) {
  return role === "editor" ? "Puede editar" : "Solo ver";
}

function getSharedAgendaRoleLabel(role: "owner" | ShareRole) {
  if (role === "owner") {
    return "Propietario";
  }

  return getShareRoleLabel(role);
}

function getSettingsAgendaScopeRoleLabel(scope?: SettingsAgendaScope) {
  if (!scope || scope.role === "personal") {
    return "Privada";
  }

  if (scope.role === "owner") {
    return "Propietario";
  }

  return getShareRoleLabel(scope.role);
}

function isShareInviteActive(invite: AgendaShareInvite) {
  return (
    !invite.acceptedAt &&
    !invite.revokedAt &&
    (!invite.expiresAt || new Date(invite.expiresAt) > new Date())
  );
}

function getShareInviteStatus(invite: AgendaShareInvite): ShareInviteStatus {
  if (invite.acceptedAt) {
    return "accepted";
  }

  if (invite.revokedAt) {
    return "revoked";
  }

  return isShareInviteActive(invite) ? "active" : "expired";
}

function canResendShareInvite(invite: AgendaShareInvite) {
  const status = getShareInviteStatus(invite);
  return status === "expired" || status === "revoked";
}

function getShareInviteStatusLabel(status: ShareInviteStatus) {
  if (status === "active") {
    return "Pendiente";
  }

  if (status === "expired") {
    return "Caducada";
  }

  if (status === "revoked") {
    return "Cancelada";
  }

  return "Aceptada";
}

function formatShareInviteExpiry(expiresAt: string) {
  if (!expiresAt) {
    return "Caduca pronto";
  }

  const expiryDate = new Date(expiresAt);

  if (Number.isNaN(expiryDate.getTime())) {
    return "Caduca pronto";
  }

  return `Caduca ${REMINDER_CENTER_DATE_FORMATTER.format(expiryDate)}`;
}

function formatShareInviteDateLabel(value?: string) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : REMINDER_CENTER_DATE_FORMATTER.format(date);
}

function formatShareInviteStatusDetail(invite: AgendaShareInvite) {
  const status = getShareInviteStatus(invite);

  if (status === "active") {
    return formatShareInviteExpiry(invite.expiresAt);
  }

  if (status === "expired") {
    const expiryDateLabel = formatShareInviteDateLabel(invite.expiresAt);
    return expiryDateLabel ? `Caducó ${expiryDateLabel}` : "Caducada";
  }

  if (status === "revoked") {
    return "Cancelada por el propietario";
  }

  const acceptedDateLabel = formatShareInviteDateLabel(invite.acceptedAt);
  return acceptedDateLabel ? `Aceptada ${acceptedDateLabel}` : "Aceptada";
}

function getNextShareInviteExpiryDate() {
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + 7);
  return expiryDate.toISOString();
}

function formatSharedActivityTime(createdAt: string) {
  if (!createdAt) {
    return "Ahora";
  }

  const activityDate = new Date(createdAt);

  if (Number.isNaN(activityDate.getTime())) {
    return "Ahora";
  }

  return REMINDER_CENTER_DATE_FORMATTER.format(activityDate);
}

function getSharedActivityTimeValue(activity: Pick<AgendaSharedActivity, "createdAt">) {
  const timeValue = new Date(activity.createdAt).getTime();
  return Number.isNaN(timeValue) ? 0 : timeValue;
}

function getLatestSharedActivityReadState(
  activities: AgendaSharedActivity[],
  currentReadState: SharedActivityReadState = {},
) {
  return activities.reduce((readState, activity) => {
    const currentReadAt = readState[activity.agendaId];
    const currentReadTime = currentReadAt
      ? new Date(currentReadAt).getTime()
      : 0;
    const activityTime = getSharedActivityTimeValue(activity);

    if (!activityTime || activityTime <= currentReadTime) {
      return readState;
    }

    return {
      ...readState,
      [activity.agendaId]: activity.createdAt,
    };
  }, currentReadState);
}

function areSharedActivityReadStatesEqual(
  firstState: SharedActivityReadState,
  secondState: SharedActivityReadState,
) {
  const firstKeys = Object.keys(firstState);
  const secondKeys = Object.keys(secondState);

  return (
    firstKeys.length === secondKeys.length &&
    firstKeys.every((key) => firstState[key] === secondState[key])
  );
}

function removeSupabaseRealtimeChannelsByPrefix(prefix: string) {
  supabase.getChannels().forEach((channel) => {
    const topic = (channel as { topic?: string }).topic ?? "";
    const realtimePrefix = `realtime:${prefix}`;

    if (
      topic === prefix ||
      topic === realtimePrefix ||
      topic.startsWith(`${prefix}:`) ||
      topic.startsWith(`${realtimePrefix}:`)
    ) {
      void supabase.removeChannel(channel);
    }
  });
}

function getUnreadSharedActivities(
  activities: AgendaSharedActivity[],
  readState: SharedActivityReadState,
  currentUserEmail: string,
) {
  const normalizedCurrentEmail = normalizeShareEmail(currentUserEmail);

  return activities.filter((activity) => {
    const lastReadAt = readState[activity.agendaId];

    if (!lastReadAt) {
      return false;
    }

    const activityTime = getSharedActivityTimeValue(activity);
    const lastReadTime = new Date(lastReadAt).getTime();

    if (!activityTime || Number.isNaN(lastReadTime) || activityTime <= lastReadTime) {
      return false;
    }

    return normalizeShareEmail(activity.userEmail) !== normalizedCurrentEmail;
  });
}

function getSharedActivityIcon(action: string): CategoryIcon {
  if (action.includes("invite")) {
    return action.includes("cancel") ? "mail-open-outline" : "mail-outline";
  }

  if (action.includes("member") || action.includes("role")) {
    return action.includes("removed") ? "person-remove-outline" : "people-outline";
  }

  if (action.includes("event")) {
    if (action.includes("delete")) {
      return "trash-outline";
    }

    if (action.includes("restore")) {
      return "return-down-back-outline";
    }

    if (action.includes("complete")) {
      return "checkmark-circle-outline";
    }

    if (action.includes("move") || action.includes("time")) {
      return "swap-horizontal-outline";
    }

    return "calendar-outline";
  }

  if (action.includes("category")) {
    return action.includes("delete") ? "trash-outline" : "pricetag-outline";
  }

  if (action.includes("template")) {
    return action.includes("delete") ? "trash-outline" : "albums-outline";
  }

  if (action.includes("reminder")) {
    return "notifications-outline";
  }

  if (action.includes("trash")) {
    return "trash-outline";
  }

  return action.includes("rename") ? "create-outline" : "sparkles-outline";
}

function getSharedActivityActorLabel(
  activity: AgendaSharedActivity,
  currentUserEmail: string,
) {
  const actorEmail = normalizeShareEmail(activity.userEmail);

  if (!actorEmail) {
    return "Sistema";
  }

  if (actorEmail === normalizeShareEmail(currentUserEmail)) {
    return "Tú";
  }

  return actorEmail;
}

function getSharedActivityDetailLabel(activity: AgendaSharedActivity) {
  const detail =
    activity.detail || activity.userEmail || "Cambio en agenda compartida";
  const actorEmail = activity.userEmail.trim();

  if (actorEmail && detail.toLowerCase().startsWith(actorEmail.toLowerCase())) {
    return detail.slice(actorEmail.length).trimStart();
  }

  return detail;
}

function sharedActivityMatchesFilter(
  activity: AgendaSharedActivity,
  filter: SharedActivityFilter,
) {
  if (filter === "all") {
    return true;
  }

  if (filter === "events") {
    return (
      activity.entityType === "event" ||
      activity.entityType === "task" ||
      activity.entityType === "trash" ||
      activity.action.includes("event") ||
      activity.action.includes("trash")
    );
  }

  if (filter === "settings") {
    return (
      activity.entityType === "category" ||
      activity.entityType === "template" ||
      activity.entityType === "reminder" ||
      activity.action.includes("category") ||
      activity.action.includes("template") ||
      activity.action.includes("reminder")
    );
  }

  if (filter === "invites") {
    return (
      activity.entityType === "invite" || activity.action.includes("invite")
    );
  }

  if (filter === "members") {
    return (
      activity.entityType === "member" ||
      activity.action.includes("member") ||
      activity.action.includes("role")
    );
  }

  return activity.entityType === "agenda" || activity.action.includes("agenda");
}

function getSharingErrorMessage(error: unknown) {
  const message =
    error && typeof error === "object" && "message" in error
      ? String((error as { message?: unknown }).message)
      : "";
  const normalizedMessage = message.toLowerCase();

  if (
    normalizedMessage.includes("schema cache") ||
    normalizedMessage.includes("could not find the table") ||
    normalizedMessage.includes("could not find the function") ||
    (normalizedMessage.includes("relation") &&
      normalizedMessage.includes("does not exist"))
  ) {
    return "Supabase todavía no ve las tablas nuevas. Ejecuta NOTIFY pgrst, 'reload schema'; o espera unos segundos y vuelve a abrir la app.";
  }

  if (normalizedMessage.includes("row-level security")) {
    return "Supabase ha bloqueado la acción por permisos. Revisa que la sesión esté iniciada y que el SQL se haya aplicado completo.";
  }

  if (normalizedMessage.includes("violates check constraint")) {
    return "Hay un dato que no pasa la validación de Supabase. Revisa el correo electrónico o el nombre de la agenda.";
  }

  if (normalizedMessage.includes("invalid_or_expired_invite")) {
    return "La invitación ya no está disponible o ha caducado.";
  }

  if (normalizedMessage.includes("owner_cannot_accept_own_invite")) {
    return "No puedes aceptar una invitación enviada por tu propia cuenta.";
  }

  if (normalizedMessage.includes("not_shared_agenda_member")) {
    return "Esta agenda ya no aparece como compartida contigo.";
  }

  if (normalizedMessage.includes("duplicate")) {
    return "Ya existe una invitación o un acceso para ese correo electrónico.";
  }

  return "No se pudo completar la acción. Revisa la conexión e inténtalo de nuevo.";
}

async function loadSupabaseCategories(
  userId: string,
  agendaId: string | null = null,
) {
  const { data, error } = await supabase
    .from("agenda_categories")
    .select("agenda_id,user_id,id,label,icon,color,tone,sort_order,is_default")
    .eq("user_id", userId)
    .filter("agenda_id", agendaId ? "eq" : "is", agendaId)
    .order("sort_order", { ascending: true })
    .order("label", { ascending: true });

  if (error) {
    throw error;
  }

  return sortCategories(
    ((data ?? []) as AgendaCategoryRow[]).map(rowToCategory),
  );
}

async function saveSupabaseCategory(
  category: AgendaCategory,
  userId: string,
  agendaId: string | null = null,
) {
  const { error } = await supabase
    .from("agenda_categories")
    .upsert(categoryToRow(category, userId, agendaId), {
      onConflict: "user_id,scope_key,id",
    });

  if (error) {
    throw error;
  }
}

async function saveSupabaseCategories(
  categories: AgendaCategory[],
  userId: string,
  agendaId: string | null = null,
) {
  if (categories.length === 0) {
    return;
  }

  const { error } = await supabase
    .from("agenda_categories")
    .upsert(
      categories.map((category) => categoryToRow(category, userId, agendaId)),
      {
        onConflict: "user_id,scope_key,id",
      },
    );

  if (error) {
    throw error;
  }
}

async function deleteSupabaseCategory(
  categoryId: string,
  userId: string,
  agendaId: string | null = null,
) {
  const { error } = await supabase
    .from("agenda_categories")
    .delete()
    .eq("id", categoryId)
    .eq("user_id", userId)
    .filter("agenda_id", agendaId ? "eq" : "is", agendaId);

  if (error) {
    throw error;
  }
}

async function loadSupabaseEvents(userId: string, agendaId: string | null = null) {
  const { data, error } = await supabase
    .from("agenda_events")
    .select(
      "agenda_id,id,user_id,title,description,location,completed,date_key,start_time,color,tone,reminder,reminder_custom_at,recurrence,recurrence_interval,recurrence_weekdays,recurrence_end_date,recurrence_skipped_dates,category,notification_id,deleted_at,updated_at",
    )
    .eq("user_id", userId)
    .filter("agenda_id", agendaId ? "eq" : "is", agendaId)
    .order("date_key", { ascending: true })
    .order("start_time", { ascending: true });

  if (error) {
    throw error;
  }

  return ((data ?? []) as AgendaEventRow[]).map(rowToEvent);
}

async function loadSupabaseEventTemplates(
  userId: string,
  agendaId: string | null = null,
) {
  const { data, error } = await supabase
    .from("agenda_event_templates")
    .select(
      "agenda_id,user_id,id,label,title,description,location,reminder,start_time,category_id,icon,tasks,sort_order,is_default",
    )
    .eq("user_id", userId)
    .filter("agenda_id", agendaId ? "eq" : "is", agendaId)
    .order("sort_order", { ascending: true })
    .order("label", { ascending: true });

  if (error) {
    throw error;
  }

  return sortEventTemplates(
    ((data ?? []) as EventTemplateRow[]).map(rowToEventTemplate),
  );
}

async function saveSupabaseEventTemplates(
  templates: EventTemplate[],
  userId: string,
  agendaId: string | null = null,
) {
  if (templates.length === 0) {
    return;
  }

  const { error } = await supabase
    .from("agenda_event_templates")
    .upsert(
      templates.map((template) => eventTemplateToRow(template, userId, agendaId)),
      { onConflict: "user_id,scope_key,id" },
    );

  if (error) {
    throw error;
  }
}

async function deleteSupabaseEventTemplate(
  templateId: string,
  userId: string,
  agendaId: string | null = null,
) {
  const { error } = await supabase
    .from("agenda_event_templates")
    .delete()
    .eq("id", templateId)
    .eq("user_id", userId)
    .filter("agenda_id", agendaId ? "eq" : "is", agendaId);

  if (error) {
    throw error;
  }
}

async function loadSupabaseHabits(userId: string) {
  const { data, error } = await supabase
    .from("agenda_habits")
    .select(
      "user_id,id,title,icon,color,tone,frequency,weekdays,completed_dates,sort_order,archived",
    )
    .eq("user_id", userId)
    .order("sort_order", { ascending: true })
    .order("title", { ascending: true });

  if (error) {
    throw error;
  }

  return sortHabits(((data ?? []) as AgendaHabitRow[]).map(rowToHabit));
}

async function loadSupabaseSharingData(userId: string, email: string) {
  const normalizedEmail = normalizeShareEmail(email);
  const agendaColumns =
    "id,owner_user_id,owner_email,name,color,created_at,updated_at";
  const membershipColumns =
    "agenda_id,agenda_name,owner_user_id,owner_email,member_user_id,member_email,role,created_at,updated_at";
  const inviteColumns =
    "id,agenda_id,agenda_name,owner_user_id,owner_email,invitee_email,role,created_at,expires_at,accepted_at,accepted_by,revoked_at";
  const activityColumns =
    "id,agenda_id,user_id,user_email,action,entity_type,entity_id,title,detail,metadata,created_at";

  const [
    agendasResult,
    membershipsResult,
    invitesResult,
    activityResult,
  ] = await Promise.all([
    supabase
      .from("agenda_shared_agendas")
      .select(agendaColumns)
      .eq("owner_user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("agenda_shared_memberships")
      .select(membershipColumns)
      .order("updated_at", { ascending: false }),
    normalizedEmail
      ? supabase
          .from("agenda_shared_invites")
          .select(inviteColumns)
          .order("created_at", { ascending: false })
      : supabase
          .from("agenda_shared_invites")
          .select(inviteColumns)
          .eq("owner_user_id", userId)
          .order("created_at", { ascending: false }),
    supabase
      .from("agenda_shared_activity")
      .select(activityColumns)
      .order("created_at", { ascending: false })
      .limit(240),
  ]);

  const firstError =
    agendasResult.error ??
    membershipsResult.error ??
    invitesResult.error ??
    activityResult.error;

  if (firstError) {
    throw firstError;
  }

  return {
    agendas: ((agendasResult.data ?? []) as AgendaSharedAgendaRow[]).map(
      rowToSharedAgenda,
    ),
    invites: ((invitesResult.data ?? []) as AgendaShareInviteRow[]).map(
      rowToShareInvite,
    ),
    activity: ((activityResult.data ?? []) as AgendaSharedActivityRow[]).map(
      rowToSharedActivity,
    ),
    memberships: ((
      membershipsResult.data ?? []
    ) as AgendaShareMembershipRow[]).map(rowToShareMembership),
  };
}

async function createSupabaseSharedAgenda(
  name: string,
  userId: string,
  ownerEmail: string,
) {
  const { data, error } = await supabase
    .from("agenda_shared_agendas")
    .insert({
      owner_user_id: userId,
      owner_email: normalizeShareEmail(ownerEmail),
      name: name.trim(),
    })
    .select("id,owner_user_id,owner_email,name,color,created_at,updated_at")
    .single();

  if (error) {
    throw error;
  }

  return rowToSharedAgenda(data as AgendaSharedAgendaRow);
}

async function updateSupabaseSharedAgendaName(
  agenda: AgendaSharedAgenda,
  name: string,
  userId: string,
) {
  const nextName = name.trim();
  const agendaColumns =
    "id,owner_user_id,owner_email,name,color,created_at,updated_at";
  const { data, error } = await supabase
    .from("agenda_shared_agendas")
    .update({ name: nextName })
    .eq("id", agenda.id)
    .eq("owner_user_id", userId)
    .select(agendaColumns)
    .single();

  if (error) {
    throw error;
  }

  const [membershipsResult, invitesResult] = await Promise.all([
    supabase
      .from("agenda_shared_memberships")
      .update({ agenda_name: nextName })
      .eq("agenda_id", agenda.id)
      .eq("owner_user_id", userId),
    supabase
      .from("agenda_shared_invites")
      .update({ agenda_name: nextName })
      .eq("agenda_id", agenda.id)
      .eq("owner_user_id", userId),
  ]);

  const secondaryError = membershipsResult.error ?? invitesResult.error;

  if (secondaryError) {
    throw secondaryError;
  }

  return rowToSharedAgenda(data as AgendaSharedAgendaRow);
}

async function deleteSupabaseSharedAgenda(agendaId: string, userId: string) {
  const { error } = await supabase
    .from("agenda_shared_agendas")
    .delete()
    .eq("id", agendaId)
    .eq("owner_user_id", userId);

  if (error) {
    throw error;
  }
}

async function createSupabaseShareInvite(
  agenda: AgendaSharedAgenda,
  inviteeEmail: string,
  role: ShareRole,
  userId: string,
  ownerEmail: string,
) {
  const { error } = await supabase.from("agenda_shared_invites").insert({
    agenda_id: agenda.id,
    agenda_name: agenda.name,
    owner_user_id: userId,
    owner_email: normalizeShareEmail(ownerEmail),
    invitee_email: normalizeShareEmail(inviteeEmail),
    role,
  });

  if (error) {
    throw error;
  }
}

async function acceptSupabaseShareInvite(inviteId: string) {
  const { error } = await supabase.rpc(
    "accept_independent_agenda_share_invite",
    {
      invite_id: inviteId,
    },
  );

  if (error) {
    throw error;
  }
}

async function revokeSupabaseShareInvite(inviteId: string, userId: string) {
  const { error } = await supabase
    .from("agenda_shared_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", inviteId)
    .eq("owner_user_id", userId);

  if (error) {
    throw error;
  }
}

async function resendSupabaseShareInvite(
  inviteId: string,
  userId: string,
  role: ShareRole,
) {
  const { data, error } = await supabase
    .from("agenda_shared_invites")
    .update({
      accepted_at: null,
      accepted_by: null,
      expires_at: getNextShareInviteExpiryDate(),
      revoked_at: null,
      role,
    })
    .eq("id", inviteId)
    .eq("owner_user_id", userId)
    .select(
      "id,agenda_id,agenda_name,owner_user_id,owner_email,invitee_email,role,created_at,expires_at,accepted_at,accepted_by,revoked_at",
    )
    .single();

  if (error) {
    throw error;
  }

  return rowToShareInvite(data as AgendaShareInviteRow);
}

async function deleteSupabaseShareMembership(
  agendaId: string,
  memberUserId: string,
) {
  const { error } = await supabase
    .from("agenda_shared_memberships")
    .delete()
    .eq("agenda_id", agendaId)
    .eq("member_user_id", memberUserId);

  if (error) {
    throw error;
  }
}

async function leaveSupabaseSharedAgenda(agendaId: string) {
  const { error } = await supabase.rpc("leave_independent_shared_agenda", {
    target_agenda_id: agendaId,
  });

  if (error) {
    throw error;
  }
}

async function updateSupabaseShareMembershipRole(
  agendaId: string,
  memberUserId: string,
  role: ShareRole,
) {
  const { error } = await supabase
    .from("agenda_shared_memberships")
    .update({ role })
    .eq("agenda_id", agendaId)
    .eq("member_user_id", memberUserId);

  if (error) {
    throw error;
  }
}

async function createSupabaseSharedActivity(
  activity: NewAgendaSharedActivity,
  userId: string,
  userEmail: string,
) {
  const { data, error } = await supabase
    .from("agenda_shared_activity")
    .insert({
      agenda_id: activity.agendaId,
      user_id: userId,
      user_email: normalizeShareEmail(userEmail),
      action: activity.action,
      entity_type: activity.entityType ?? "agenda",
      entity_id: activity.entityId ?? null,
      title: activity.title,
      detail: activity.detail ?? "",
      metadata: activity.metadata ?? {},
    })
    .select(
      "id,agenda_id,user_id,user_email,action,entity_type,entity_id,title,detail,metadata,created_at",
    )
    .single();

  if (error) {
    throw error;
  }

  return rowToSharedActivity(data as AgendaSharedActivityRow);
}

async function saveSupabaseHabits(habits: AgendaHabit[], userId: string) {
  if (habits.length === 0) {
    return;
  }

  const { error } = await supabase
    .from("agenda_habits")
    .upsert(habits.map((habit) => habitToRow(habit, userId)));

  if (error) {
    throw error;
  }
}

async function saveSupabaseEvents(
  events: StoredAgendaEvent[],
  userId: string,
  agendaId: string | null = null,
) {
  if (events.length === 0) {
    return;
  }

  const { error } = await supabase
    .from("agenda_events")
    .upsert(events.map((event) => eventToRow(event, userId, agendaId)));

  if (error) {
    throw error;
  }
}

async function loadSupabaseEventTasks(
  userId: string,
  agendaId: string | null = null,
) {
  const { data, error } = await supabase
    .from("agenda_event_tasks")
    .select("user_id,id,event_id,title,completed,sort_order")
    .eq("user_id", userId)
    .filter("agenda_id", agendaId ? "eq" : "is", agendaId)
    .order("event_id", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) {
    throw error;
  }

  return ((data ?? []) as AgendaEventTaskRow[]).map(rowToEventTask);
}

async function saveSupabaseEventTasks(
  tasks: AgendaEventTask[],
  userId: string,
) {
  if (tasks.length === 0) {
    return;
  }

  const { error } = await supabase
    .from("agenda_event_tasks")
    .upsert(tasks.map((task) => eventTaskToRow(task, userId)));

  if (error) {
    throw error;
  }
}

async function replaceSupabaseBackupData(
  categories: AgendaCategory[],
  events: StoredAgendaEvent[],
  tasks: AgendaEventTask[],
  templates: EventTemplate[],
  habits: AgendaHabit[],
  userId: string,
) {
  const { error: deleteTasksError } = await supabase
    .from("agenda_event_tasks")
    .delete()
    .eq("user_id", userId)
    .filter("agenda_id", "is", null);

  if (deleteTasksError) {
    throw deleteTasksError;
  }

  const { error: deleteEventsError } = await supabase
    .from("agenda_events")
    .delete()
    .eq("user_id", userId)
    .filter("agenda_id", "is", null);

  if (deleteEventsError) {
    throw deleteEventsError;
  }

  const { error: deleteCategoriesError } = await supabase
    .from("agenda_categories")
    .delete()
    .eq("user_id", userId)
    .filter("agenda_id", "is", null);

  if (deleteCategoriesError) {
    throw deleteCategoriesError;
  }

  const { error: deleteTemplatesError } = await supabase
    .from("agenda_event_templates")
    .delete()
    .eq("user_id", userId)
    .filter("agenda_id", "is", null);

  if (deleteTemplatesError) {
    throw deleteTemplatesError;
  }

  const { error: deleteHabitsError } = await supabase
    .from("agenda_habits")
    .delete()
    .eq("user_id", userId);

  if (deleteHabitsError) {
    throw deleteHabitsError;
  }

  await saveSupabaseCategories(categories, userId);
  await saveSupabaseEventTemplates(templates, userId);
  await saveSupabaseHabits(habits, userId);
  await saveSupabaseEvents(events, userId);
  await saveSupabaseEventTasks(tasks, userId);
}

async function ensureDefaultCategories(
  categories: AgendaCategory[],
  userId?: string,
  agendaId: string | null = null,
) {
  const refreshedCategories = categories.map(refreshDefaultCategoryPalette);
  const refreshedChangedCategories = refreshedCategories.filter(
    (category, index) =>
      category.color !== categories[index]?.color ||
      category.tone !== categories[index]?.tone,
  );
  const existingIds = new Set(refreshedCategories.map((category) => category.id));
  const defaultCategories = createDefaultCategories();
  const missingCategories =
    categories.length === 0
      ? defaultCategories
      : defaultCategories.filter(
          (category) =>
            category.id === FALLBACK_CATEGORY_ID && !existingIds.has(category.id),
        );
  const categoriesToSave = [
    ...refreshedChangedCategories,
    ...missingCategories,
  ];

  if (categoriesToSave.length === 0) {
    return sortCategories(refreshedCategories);
  }

  const nextCategories = sortCategories([
    ...refreshedCategories,
    ...missingCategories,
  ]);

  if (userId) {
    await saveSupabaseCategories(categoriesToSave, userId, agendaId);
  }

  return nextCategories;
}

async function ensureDefaultEventTemplates(
  templates: EventTemplate[],
  userId?: string,
  agendaId: string | null = null,
  seedDefaults = false,
) {
  const existingIds = new Set(templates.map((template) => template.id));
  const missingTemplates = seedDefaults
    ? createDefaultEventTemplates().filter(
        (template) => !existingIds.has(template.id),
      )
    : [];

  if (missingTemplates.length === 0) {
    return sortEventTemplates(templates);
  }

  const nextTemplates = sortEventTemplates([...templates, ...missingTemplates]);

  if (userId) {
    await saveSupabaseEventTemplates(missingTemplates, userId, agendaId);
  }

  return nextTemplates;
}

async function ensureDefaultHabits(habits: AgendaHabit[], _userId?: string) {
  return sortHabits(habits);
}

function createBackupFileName(date = new Date()) {
  return `agenda-backup-${date.toISOString().slice(0, 10)}.json`;
}

async function playSettingsFeedback(
  feedback: "light" | "selection" | "success" | "warning",
) {
  if (Platform.OS === "web") {
    return;
  }

  try {
    if (feedback === "success") {
      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      );
      return;
    }

    if (feedback === "warning") {
      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Warning,
      );
      return;
    }

    if (feedback === "light") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      return;
    }

    await Haptics.selectionAsync();
  } catch (error) {
    console.warn("No se pudo reproducir la vibración de ajustes", error);
  }
}

function downloadTextFileOnWeb(fileName: string, contents: string) {
  if (typeof document === "undefined") {
    return false;
  }

  const blob = new Blob([contents], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  return true;
}

async function readBackupAssetText(asset: DocumentPicker.DocumentPickerAsset) {
  if (Platform.OS === "web" && asset.file) {
    return asset.file.text();
  }

  return new File(asset.uri).text();
}

type SettingsScreenContentProps = {
  mode?: SettingsScreenMode;
};

export function SettingsScreenContent({
  mode = "main",
}: SettingsScreenContentProps) {
  const { isDark, preference, resolvedTheme, setPreference } = useAppTheme();
  const styles = useMemo(() => getSettingsStyles(isDark), [isDark]);
  const primaryIconColor = isDark ? "#F8FAFC" : "#1F2A37";
  const mutedIconColor = isDark ? "#CBD5E1" : "#6B7280";
  const [session, setSession] = useState<Session | null>(null);
  const [hasLoadedSession, setHasLoadedSession] = useState(false);
  const [categories, setCategories] = useState(createDefaultCategories);
  const [events, setEvents] = useState<StoredAgendaEvent[]>([]);
  const [eventTasks, setEventTasks] = useState<AgendaEventTask[]>([]);
  const [eventTemplates, setEventTemplates] = useState(() =>
    createDefaultEventTemplates(),
  );
  const [habits, setHabits] = useState(() => createDefaultHabits());
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    FALLBACK_CATEGORY_ID,
  );
  const [categoryForm, setCategoryForm] = useState(createEmptyCategoryForm);
  const [categoryError, setCategoryError] = useState("");
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(
    null,
  );
  const [templateForm, setTemplateForm] = useState(() =>
    createEmptyTemplateForm(FALLBACK_CATEGORY_ID),
  );
  const [templateError, setTemplateError] = useState("");
  const [isTemplateTimePickerOpen, setIsTemplateTimePickerOpen] =
    useState(false);
  const [timePickerHour, setTimePickerHour] = useState("09");
  const [timePickerMinute, setTimePickerMinute] = useState("00");
  const [syncStatus, setSyncStatus] = useState("Cargando...");
  const [agendaSyncState, setAgendaSyncState] =
    useState<AgendaSyncState>(createEmptySyncState);
  const [isRetryingPendingSync, setIsRetryingPendingSync] = useState(false);
  const [backupStatus, setBackupStatus] = useState("");
  const [isBackupBusy, setIsBackupBusy] = useState(false);
  const [reminderPermissionStatus, setReminderPermissionStatus] =
    useState<ReminderPermissionStatus>("checking");
  const [isReminderBusy, setIsReminderBusy] = useState(false);
  const [sharedAgendas, setSharedAgendas] = useState<AgendaSharedAgenda[]>([]);
  const [selectedSettingsAgendaScopeId, setSelectedSettingsAgendaScopeId] =
    useState(PERSONAL_SETTINGS_AGENDA_SCOPE_ID);
  const [selectedSharedAgendaId, setSelectedSharedAgendaId] = useState<
    string | null
  >(null);
  const [selectedSharedActivityAgendaId, setSelectedSharedActivityAgendaId] =
    useState<string | null>(null);
  const [sharedAgendaName, setSharedAgendaName] = useState("Nuestra agenda");
  const [sharedAgendaEditName, setSharedAgendaEditName] = useState("");
  const [sharingLoadError, setSharingLoadError] = useState("");
  const [hasLoadedSharingData, setHasLoadedSharingData] = useState(false);
  const [shareMemberships, setShareMemberships] = useState<
    AgendaShareMembership[]
  >([]);
  const [shareInvites, setShareInvites] = useState<AgendaShareInvite[]>([]);
  const [sharedActivities, setSharedActivities] = useState<
    AgendaSharedActivity[]
  >([]);
  const [sharedActivityReadState, setSharedActivityReadState] =
    useState<SharedActivityReadState>({});
  const [
    hasLoadedSharedActivityReadState,
    setHasLoadedSharedActivityReadState,
  ] = useState(false);
  const [sharedActivityFilter, setSharedActivityFilter] =
    useState<SharedActivityFilter>("all");
  const [isSharingActivityPanelOpen, setIsSharingActivityPanelOpen] =
    useState(false);
  const [isSharedActivityExpanded, setIsSharedActivityExpanded] =
    useState(false);
  const [shareEmail, setShareEmail] = useState("");
  const [shareRole, setShareRole] = useState<ShareRole>("editor");
  const [shareError, setShareError] = useState("");
  const [isSharingBusy, setIsSharingBusy] = useState(false);
  const [openSettingsSections, setOpenSettingsSections] = useState(
    DEFAULT_SETTINGS_SECTIONS,
  );
  const [hasLoadedSettingsSections, setHasLoadedSettingsSections] =
    useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [appToast, setAppToast] = useState<AppToast | null>(null);
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastTranslateY = useRef(new Animated.Value(18)).current;
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sharedActivityNoticeSignatureRef = useRef("");
  const sharingRealtimeRefreshTimeoutRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshSharingDataRef = useRef<
    ((showLoading?: boolean) => Promise<void>) | null
  >(null);
  const sharingRealtimeChannelSequenceRef = useRef(0);

  const userId = session?.user.id;
  const normalizedUserEmail = normalizeShareEmail(session?.user.email ?? "");
  const userEmail = session?.user.email ?? "Sin sesión";
  const syncState =
    syncStatus === "Sincronizado"
      ? "online"
      : syncStatus === "Modo local"
        ? "local"
        : "syncing";
  const syncIcon: CategoryIcon =
    syncState === "online"
      ? "cloud-done-outline"
      : syncState === "local"
        ? "cloud-offline-outline"
        : "sync-outline";
  const syncColor =
    syncState === "online"
      ? "#3D8B7D"
      : syncState === "local"
        ? "#D28A2E"
        : "#4D74B8";
  const selectedCategory = useMemo(
    () =>
      editingCategoryId
        ? (categories.find((category) => category.id === editingCategoryId) ??
          null)
        : null,
    [categories, editingCategoryId],
  );
  const activeEvents = useMemo(
    () => events.filter((event) => !event.deletedAt),
    [events],
  );
  const categoriesById = useMemo(
    () =>
      categories.reduce(
        (categoryMap, category) => ({
          ...categoryMap,
          [category.id]: category,
        }),
        {} as Record<string, AgendaCategory>,
      ),
    [categories],
  );
  const reminderCandidates = useMemo(
    () =>
      activeEvents
        .filter((event) => !event.completed)
        .map((event) => ({
          event,
          notificationDate: getNotificationDate(event),
        }))
        .filter(
          (
            item,
          ): item is { event: StoredAgendaEvent; notificationDate: Date } =>
            item.notificationDate !== null,
        )
        .sort(
          (firstItem, secondItem) =>
            firstItem.notificationDate.getTime() -
            secondItem.notificationDate.getTime(),
        ),
    [activeEvents],
  );
  const nextReminderCandidate = reminderCandidates[0];
  const scheduledReminderCount = activeEvents.filter(
    (event) => typeof event.notificationId === "string",
  ).length;
  const eventsWithReminderCount = activeEvents.filter(
    (event) => event.reminder !== "Sin aviso",
  ).length;
  const reminderCandidatesLabel =
    reminderCandidates.length === 1
      ? "1 próximo"
      : `${reminderCandidates.length} próximos`;
  const deletedEvents = useMemo(
    () =>
      events
        .filter((event) => event.deletedAt)
        .sort((firstEvent, secondEvent) =>
          (secondEvent.deletedAt ?? "").localeCompare(
            firstEvent.deletedAt ?? "",
          ),
        ),
    [events],
  );
  const selectedTemplate = useMemo(
    () =>
      editingTemplateId
        ? (eventTemplates.find(
            (template) => template.id === editingTemplateId,
          ) ?? null)
        : null,
    [editingTemplateId, eventTemplates],
  );
  const categoryCounts = useMemo(() => {
    return activeEvents.reduce(
      (counts, event) => ({
        ...counts,
        [event.category]: (counts[event.category] ?? 0) + 1,
      }),
      {} as Record<string, number>,
    );
  }, [activeEvents]);
  const localDataSummary = `${activeEvents.length} ${
    activeEvents.length === 1 ? "evento" : "eventos"
  } · ${categories.length} ${
    categories.length === 1 ? "categoría" : "categorías"
  } · ${habits.filter((habit) => !habit.archived).length} hábitos`;
  const pendingSyncCount = getPendingSyncCount(agendaSyncState);
  const pendingSyncItems = getPendingSyncItems(agendaSyncState);
  const hasPendingSync = pendingSyncCount > 0;
  const lastSyncLabel = agendaSyncState.lastSyncedAt
    ? REMINDER_CENTER_DATE_FORMATTER.format(
        new Date(agendaSyncState.lastSyncedAt),
      )
    : "Aún sin sincronizar";
  const syncCenterTitle = hasPendingSync
    ? `${pendingSyncCount} ${
        pendingSyncCount === 1 ? "cambio pendiente" : "cambios pendientes"
      }`
    : syncState === "online"
      ? "La nube está al día"
      : syncState === "local"
        ? "Cambios guardados en este móvil"
        : "Comprobando cambios";
  const syncCenterText = hasPendingSync
    ? "Tus datos están guardados en este móvil. Se subirán cuando haya conexión."
    : session
      ? "La copia local de esta cuenta está preparada para trabajar sin wifi."
      : "Inicia sesión desde Agenda para activar Supabase.";

  const reminderPermissionLabel =
    reminderPermissionStatus === "granted"
      ? "Activos"
      : reminderPermissionStatus === "web"
        ? "No disponible en web"
        : reminderPermissionStatus === "checking"
          ? "Comprobando"
          : "Sin permiso";
  const reminderPermissionText =
    reminderPermissionStatus === "granted"
      ? "El móvil permite avisos locales para los eventos con recordatorio."
      : reminderPermissionStatus === "web"
        ? "Las vibraciones y avisos nativos se gestionan desde Expo Go o la app instalada."
        : reminderPermissionStatus === "checking"
          ? "Estoy comprobando el permiso de notificaciones."
          : "Activa el permiso para que la agenda pueda avisarte a tiempo.";

  const selectedSharedAgenda = useMemo(
    () =>
      sharedAgendas.find((agenda) => agenda.id === selectedSharedAgendaId) ??
      sharedAgendas[0] ??
      null,
    [selectedSharedAgendaId, sharedAgendas],
  );
  const isSharedAgendaNameChanged =
    Boolean(selectedSharedAgenda) &&
    sharedAgendaEditName.trim() !== selectedSharedAgenda?.name;

  useEffect(() => {
    setSharedAgendaEditName(selectedSharedAgenda?.name ?? "");
  }, [selectedSharedAgenda?.id, selectedSharedAgenda?.name]);

  const ownedShareMemberships = useMemo(
    () =>
      shareMemberships.filter(
        (membership) => membership.ownerUserId === userId,
      ),
    [shareMemberships, userId],
  );
  const joinedShareMemberships = useMemo(
    () =>
      shareMemberships.filter(
        (membership) => membership.memberUserId === userId,
      ),
    [shareMemberships, userId],
  );
  const sharedActivityAgendaOptions = useMemo<SharedActivityAgendaOption[]>(() => {
    const optionsById = new Map<string, SharedActivityAgendaOption>();

    sharedAgendas.forEach((agenda) => {
      optionsById.set(agenda.id, {
        color: agenda.color,
        id: agenda.id,
        label: agenda.name,
        ownerEmail: agenda.ownerEmail || userEmail,
        role: "owner",
      });
    });

    joinedShareMemberships.forEach((membership) => {
      if (optionsById.has(membership.agendaId)) {
        return;
      }

      optionsById.set(membership.agendaId, {
        color: "#7C9CFF",
        id: membership.agendaId,
        label: membership.agendaName,
        ownerEmail: membership.ownerEmail,
        role: membership.role,
      });
    });

    sharedActivities.forEach((activity) => {
      if (optionsById.has(activity.agendaId)) {
        return;
      }

      const activityAgendaName =
        typeof activity.metadata.agendaName === "string"
          ? activity.metadata.agendaName
          : "Agenda compartida";

      optionsById.set(activity.agendaId, {
        color: "#94A3B8",
        id: activity.agendaId,
        label: activityAgendaName,
        role: "viewer",
      });
    });

    return Array.from(optionsById.values());
  }, [joinedShareMemberships, sharedActivities, sharedAgendas, userEmail]);
  const settingsAgendaScopes = useMemo<SettingsAgendaScope[]>(() => {
    const personalScope: SettingsAgendaScope = {
      agendaId: null,
      canEdit: true,
      color: "#FF8FA3",
      description: "Tu agenda privada",
      id: PERSONAL_SETTINGS_AGENDA_SCOPE_ID,
      label: "Agenda privada",
      ownerUserId: userId,
      role: "personal",
    };
    const ownedScopes = sharedAgendas.map((agenda) => ({
      agendaId: agenda.id,
      canEdit: true,
      color: agenda.color,
      description: "Agenda compartida propia",
      id: agenda.id,
      label: agenda.name,
      ownerUserId: agenda.ownerUserId,
      role: "owner" as const,
    }));
    const joinedScopes = joinedShareMemberships.map((membership) => ({
      agendaId: membership.agendaId,
      canEdit: membership.role === "editor",
      color: "#7C3AED",
      description:
        membership.role === "editor"
          ? "Compartida contigo, puedes editar"
          : "Compartida contigo, solo ver",
      id: membership.agendaId,
      label: membership.agendaName,
      ownerUserId: membership.ownerUserId,
      role: membership.role,
    }));
    const scopesById = new Map<string, SettingsAgendaScope>();

    [personalScope, ...ownedScopes, ...joinedScopes].forEach((scope) => {
      scopesById.set(scope.id, scope);
    });

    return Array.from(scopesById.values());
  }, [joinedShareMemberships, sharedAgendas, userId]);
  const selectedSettingsAgendaScope = useMemo(
    () =>
      settingsAgendaScopes.find(
        (scope) => scope.id === selectedSettingsAgendaScopeId,
      ) ?? settingsAgendaScopes[0],
    [selectedSettingsAgendaScopeId, settingsAgendaScopes],
  );
  const selectedSettingsAgendaOwnerUserId =
    selectedSettingsAgendaScope?.ownerUserId ?? userId;
  const selectedSettingsAgendaId = selectedSettingsAgendaScope?.agendaId ?? null;
  const isPrivateSettingsAgenda =
    selectedSettingsAgendaScope?.id === PERSONAL_SETTINGS_AGENDA_SCOPE_ID;
  const canEditSelectedSettingsAgenda =
    selectedSettingsAgendaScope?.canEdit ?? false;
  const ownedShareInvites = useMemo(
    () => shareInvites.filter((invite) => invite.ownerUserId === userId),
    [shareInvites, userId],
  );
  const pendingOwnedShareInvites = useMemo(
    () => ownedShareInvites.filter(isShareInviteActive),
    [ownedShareInvites],
  );
  const selectedAgendaOwnedInvites = useMemo(
    () =>
      selectedSharedAgenda
        ? ownedShareInvites.filter(
            (invite) =>
              invite.agendaId === selectedSharedAgenda.id &&
              !invite.acceptedAt,
          )
        : [],
    [ownedShareInvites, selectedSharedAgenda],
  );
  const selectedAgendaMembers = useMemo(
    () =>
      selectedSharedAgenda
        ? ownedShareMemberships.filter(
            (membership) => membership.agendaId === selectedSharedAgenda.id,
          )
        : [],
    [ownedShareMemberships, selectedSharedAgenda],
  );
  const selectedAgendaPendingInvites = useMemo(
    () =>
      selectedSharedAgenda
        ? pendingOwnedShareInvites.filter(
            (invite) => invite.agendaId === selectedSharedAgenda.id,
          )
        : [],
    [pendingOwnedShareInvites, selectedSharedAgenda],
  );
  const selectedAgendaEditorCount = useMemo(
    () =>
      selectedAgendaMembers.filter((membership) => membership.role === "editor")
        .length,
    [selectedAgendaMembers],
  );
  const selectedAgendaViewerCount = useMemo(
    () =>
      selectedAgendaMembers.filter((membership) => membership.role === "viewer")
        .length,
    [selectedAgendaMembers],
  );
  const selectedAgendaAccessCount =
    (selectedSharedAgenda ? 1 : 0) + selectedAgendaMembers.length;
  const selectedAgendaReusableInviteCount = useMemo(
    () => selectedAgendaOwnedInvites.filter(canResendShareInvite).length,
    [selectedAgendaOwnedInvites],
  );
  const receivedShareInvites = useMemo(
    () =>
      shareInvites.filter(
        (invite) =>
          invite.inviteeEmail === normalizedUserEmail &&
          isShareInviteActive(invite),
      ),
    [normalizedUserEmail, shareInvites],
  );
  const receivedShareInviteCount = receivedShareInvites.length;
  const firstReceivedShareInvite = receivedShareInvites[0];
  const sharingReadinessTitle = sharingLoadError
    ? "Revisa Supabase"
    : hasLoadedSharingData
      ? "Compartir listo"
      : "Comprobando compartir";
  const sharingReadinessText = sharingLoadError
    ? sharingLoadError
    : hasLoadedSharingData
      ? `${sharedAgendas.length} propias · ${joinedShareMemberships.length} contigo · ${receivedShareInviteCount} invitaciones pendientes`
      : "Comprobando tablas, permisos e invitaciones.";
  const sharingReadinessIcon: CategoryIcon = sharingLoadError
    ? "warning-outline"
    : hasLoadedSharingData
      ? "shield-checkmark-outline"
      : "sync-outline";
  const sharingReadinessColor = sharingLoadError
    ? "#D28A2E"
    : hasLoadedSharingData
      ? "#3D8B7D"
      : "#4D74B8";
  const selectedSharedActivityAgenda = useMemo(
    () =>
      sharedActivityAgendaOptions.find(
        (option) => option.id === selectedSharedActivityAgendaId,
      ) ??
      sharedActivityAgendaOptions[0] ??
      null,
    [selectedSharedActivityAgendaId, sharedActivityAgendaOptions],
  );
  const sharingRealtimeAgendaIds = useMemo(
    () =>
      Array.from(
        new Set([
          ...sharedAgendas.map((agenda) => agenda.id),
          ...shareMemberships.map((membership) => membership.agendaId),
        ]),
      ).sort(),
    [shareMemberships, sharedAgendas],
  );
  const sharingRealtimeAgendaKey = sharingRealtimeAgendaIds.join("|");

  useEffect(() => {
    if (sharedActivityAgendaOptions.length === 0) {
      if (selectedSharedActivityAgendaId !== null) {
        setSelectedSharedActivityAgendaId(null);
      }
      return;
    }

    if (
      !selectedSharedActivityAgendaId ||
      !sharedActivityAgendaOptions.some(
        (option) => option.id === selectedSharedActivityAgendaId,
      )
    ) {
      setSelectedSharedActivityAgendaId(sharedActivityAgendaOptions[0].id);
    }
  }, [selectedSharedActivityAgendaId, sharedActivityAgendaOptions]);

  const selectedAgendaSharedActivities = useMemo(
    () =>
      selectedSharedActivityAgenda
        ? sharedActivities.filter(
            (activity) => activity.agendaId === selectedSharedActivityAgenda.id,
          )
        : [],
    [selectedSharedActivityAgenda, sharedActivities],
  );
  const selectedAgendaUnreadSharedActivityCount = useMemo(() => {
    if (!selectedSharedActivityAgenda || !hasLoadedSharedActivityReadState) {
      return 0;
    }

    return getUnreadSharedActivities(
      selectedAgendaSharedActivities,
      sharedActivityReadState,
      userEmail,
    ).length;
  }, [
    hasLoadedSharedActivityReadState,
    selectedAgendaSharedActivities,
    selectedSharedActivityAgenda,
    sharedActivityReadState,
    userEmail,
  ]);
  const filteredSharedActivities = useMemo(
    () =>
      selectedAgendaSharedActivities.filter((activity) =>
        sharedActivityMatchesFilter(activity, sharedActivityFilter),
      ),
    [selectedAgendaSharedActivities, sharedActivityFilter],
  );
  const visibleSharedActivities = useMemo(
    () =>
      isSharedActivityExpanded
        ? filteredSharedActivities
        : filteredSharedActivities.slice(0, 8),
    [filteredSharedActivities, isSharedActivityExpanded],
  );

  function hideAppToast() {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = null;
    }

    toastOpacity.stopAnimation();
    toastTranslateY.stopAnimation();
    Animated.parallel([
      Animated.timing(toastOpacity, {
        duration: 170,
        toValue: 0,
        useNativeDriver: true,
      }),
      Animated.timing(toastTranslateY, {
        duration: 170,
        toValue: 18,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setAppToast(null);
      }
    });
  }

  function showAppToast(
    toast: Omit<AppToast, "id">,
    duration = toast.duration ?? 3600,
  ) {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = null;
    }

    const nextToast: AppToast = {
      ...toast,
      duration,
      id: `${Date.now()}-${toast.title}`,
    };

    setAppToast(nextToast);
    toastOpacity.stopAnimation();
    toastTranslateY.stopAnimation();
    toastOpacity.setValue(0);
    toastTranslateY.setValue(18);

    Animated.parallel([
      Animated.timing(toastOpacity, {
        duration: 210,
        toValue: 1,
        useNativeDriver: true,
      }),
      Animated.spring(toastTranslateY, {
        damping: 18,
        mass: 0.8,
        stiffness: 180,
        toValue: 0,
        useNativeDriver: true,
      }),
    ]).start();

    AccessibilityInfo.announceForAccessibility(
      `${nextToast.title}${nextToast.message ? `. ${nextToast.message}` : ""}`,
    );

    if (duration > 0) {
      toastTimeoutRef.current = setTimeout(() => {
        hideAppToast();
      }, duration);
    }
  }

  function openSettingsRoute(screen: Exclude<SettingsScreenMode, "main">) {
    void playSettingsFeedback("selection");
    router.push(`/settings/${screen}`);
  }

  function openSharedAgendaInAgenda(
    agendaScopeId: string,
    agendaNotice?: "invite-accepted",
  ) {
    hideAppToast();
    if (!agendaNotice) {
      void playSettingsFeedback("selection");
    }
    router.push({
      pathname: "/",
      params: {
        ...(agendaNotice ? { agendaNotice } : {}),
        agendaScope: agendaScopeId,
        agendaScopeJump: `${Date.now()}`,
      },
    });
  }

  async function recordSharedActivity(activity: NewAgendaSharedActivity) {
    if (!userId) {
      return;
    }

    try {
      const savedActivity = await createSupabaseSharedActivity(
        activity,
        userId,
        userEmail,
      );
      setSharedActivities((currentActivities) => [
        savedActivity,
        ...currentActivities.filter(
          (currentActivity) => currentActivity.id !== savedActivity.id,
        ),
      ].slice(0, 240));
    } catch (error) {
      console.warn("No se pudo registrar la actividad compartida", error);
    }
  }

  async function recordSelectedSettingsAgendaActivity(
    activity: Omit<NewAgendaSharedActivity, "agendaId">,
  ) {
    if (!selectedSettingsAgendaId) {
      return;
    }

    await recordSharedActivity({
      ...activity,
      agendaId: selectedSettingsAgendaId,
    });
  }

  function markSharedActivitiesAsRead(activities: AgendaSharedActivity[]) {
    if (activities.length === 0) {
      return;
    }

    setSharedActivityReadState((currentReadState) => {
      const nextReadState = getLatestSharedActivityReadState(
        activities,
        currentReadState,
      );

      if (areSharedActivityReadStatesEqual(currentReadState, nextReadState)) {
        return currentReadState;
      }

      void saveStoredSharedActivityReadState(nextReadState);
      return nextReadState;
    });
  }

  function closeSettingsScreen() {
    void playSettingsFeedback("selection");
    router.back();
  }

  function toggleSettingsSection(section: SettingsSectionKey) {
    void playSettingsFeedback("selection");
    setOpenSettingsSections((currentSections) => ({
      ...currentSections,
      [section]: !currentSections[section],
    }));
  }

  async function refreshSharingData(showLoading = true) {
    if (!userId) {
      return;
    }

    if (showLoading) {
      setIsSharingBusy(true);
    }

    setShareError("");

    try {
      const sharingData = await loadSupabaseSharingData(userId, userEmail);
      setSharedAgendas(sharingData.agendas);
      setSharedActivities(sharingData.activity);
      setShareMemberships(sharingData.memberships);
      setShareInvites(sharingData.invites);
      setSharingLoadError("");
      setHasLoadedSharingData(true);
      setSelectedSharedAgendaId((currentAgendaId) => {
        if (
          currentAgendaId &&
          sharingData.agendas.some((agenda) => agenda.id === currentAgendaId)
        ) {
          return currentAgendaId;
        }

        return sharingData.agendas[0]?.id ?? null;
      });
    } catch (error) {
      const message = getSharingErrorMessage(error);
      console.warn("No se pudo cargar la agenda compartida", error);
      setShareError(message);
      setSharingLoadError(message);
      setHasLoadedSharingData(true);

      if (showLoading) {
        showAppToast({
          icon: "people-outline",
          message,
          title: "Agenda compartida no disponible",
          variant: "warning",
        });
      }
    } finally {
      if (showLoading) {
        setIsSharingBusy(false);
      }
    }
  }

  useEffect(() => {
    refreshSharingDataRef.current = refreshSharingData;
  });

  async function createSharedAgenda() {
    if (!userId) {
      return;
    }

    const name = sharedAgendaName.trim();

    if (!name) {
      setShareError("Ponle un nombre a la agenda compartida.");
      return;
    }

    setIsSharingBusy(true);
    setShareError("");
    void playSettingsFeedback("selection");

    try {
      const nextAgenda = await createSupabaseSharedAgenda(
        name,
        userId,
        userEmail,
      );
      setSharedAgendas((currentAgendas) => [nextAgenda, ...currentAgendas]);
      setSelectedSharedAgendaId(nextAgenda.id);
      setSharedAgendaName("Nuestra agenda");
      await recordSharedActivity({
        action: "agenda_created",
        agendaId: nextAgenda.id,
        entityId: nextAgenda.id,
        entityType: "agenda",
        title: "Agenda compartida creada",
        detail: `${userEmail} ha creado ${nextAgenda.name}.`,
        metadata: { agendaName: nextAgenda.name },
      });
      await refreshSharingData(false);
      await playSettingsFeedback("success");
      showAppToast({
        action: {
          agendaScopeId: nextAgenda.id,
          label: "Abrir",
        },
        duration: 7200,
        icon: "people-outline",
        message: "Toca Abrir para verla en Agenda.",
        title: "Agenda compartida creada",
        variant: "success",
      });
    } catch (error) {
      const message = getSharingErrorMessage(error);
      setShareError(message);
      await playSettingsFeedback("warning");
      showAppToast({
        icon: "alert-circle-outline",
        message,
        title: "No se pudo crear",
        variant: "danger",
      });
    } finally {
      setIsSharingBusy(false);
    }
  }

  async function sendShareInvite() {
    if (!userId) {
      return;
    }

    const email = normalizeShareEmail(shareEmail);

    if (!email) {
      setShareError("Escribe el correo electrónico de la persona invitada.");
      return;
    }

    if (!isValidShareEmail(email)) {
      setShareError("El correo electrónico no parece válido.");
      return;
    }

    if (email === normalizedUserEmail) {
      setShareError("No puedes invitar a tu propia cuenta.");
      return;
    }

    if (!selectedSharedAgenda) {
      setShareError("Crea o selecciona una agenda compartida primero.");
      return;
    }

    if (
      selectedAgendaMembers.some(
        (membership) => membership.memberEmail === email,
      )
    ) {
      setShareError("Ese correo electrónico ya tiene acceso a esta agenda compartida.");
      return;
    }

    if (
      selectedAgendaPendingInvites.some(
        (invite) => invite.inviteeEmail === email,
      )
    ) {
      setShareError("Ya hay una invitación pendiente para ese correo electrónico.");
      return;
    }

    const reusableInvite = selectedAgendaOwnedInvites.find(
      (invite) => invite.inviteeEmail === email && canResendShareInvite(invite),
    );

    if (reusableInvite) {
      await resendShareInvite(reusableInvite, shareRole, true);
      return;
    }

    setIsSharingBusy(true);
    setShareError("");
    void playSettingsFeedback("selection");

    try {
      await createSupabaseShareInvite(
        selectedSharedAgenda,
        email,
        shareRole,
        userId,
        userEmail,
      );
      setShareEmail("");
      await recordSharedActivity({
        action: "invite_sent",
        agendaId: selectedSharedAgenda.id,
        entityType: "invite",
        title: "Invitación enviada",
        detail: `${email} ha recibido acceso a ${selectedSharedAgenda.name}.`,
        metadata: {
          agendaName: selectedSharedAgenda.name,
          inviteeEmail: email,
          role: shareRole,
        },
      });
      await refreshSharingData(false);
      await playSettingsFeedback("success");
      showAppToast({
        icon: "mail-outline",
        message: `${selectedSharedAgenda.name} · ${getShareRoleLabel(shareRole)} · ${email}`,
        title: "Invitación enviada",
        variant: "success",
      });
    } catch (error) {
      const message = getSharingErrorMessage(error);
      setShareError(message);
      await playSettingsFeedback("warning");
      showAppToast({
        icon: "alert-circle-outline",
        message,
        title: "No se pudo invitar",
        variant: "danger",
      });
    } finally {
      setIsSharingBusy(false);
    }
  }

  async function resendShareInvite(
    invite: AgendaShareInvite,
    role: ShareRole = invite.role,
    shouldClearComposer = false,
  ) {
    if (!userId) {
      return;
    }

    if (
      selectedAgendaMembers.some(
        (membership) => membership.memberEmail === invite.inviteeEmail,
      )
    ) {
      setShareError("Ese correo electrónico ya tiene acceso a esta agenda compartida.");
      return;
    }

    setIsSharingBusy(true);
    setShareError("");
    void playSettingsFeedback("selection");

    try {
      const nextInvite = await resendSupabaseShareInvite(
        invite.id,
        userId,
        role,
      );

      setShareInvites((currentInvites) => [
        nextInvite,
        ...currentInvites.filter(
          (currentInvite) => currentInvite.id !== nextInvite.id,
        ),
      ]);

      if (shouldClearComposer) {
        setShareEmail("");
      }

      await recordSharedActivity({
        action: "invite_resent",
        agendaId: nextInvite.agendaId,
        entityId: nextInvite.id,
        entityType: "invite",
        title: "Invitación reenviada",
        detail: `${nextInvite.inviteeEmail} vuelve a tener invitación para ${nextInvite.agendaName}.`,
        metadata: {
          agendaName: nextInvite.agendaName,
          inviteeEmail: nextInvite.inviteeEmail,
          role: nextInvite.role,
        },
      });
      await refreshSharingData(false);
      await playSettingsFeedback("success");
      showAppToast({
        icon: "paper-plane-outline",
        message: `${nextInvite.inviteeEmail} · ${getShareRoleLabel(nextInvite.role)} · 7 días`,
        title: "Invitación reenviada",
        variant: "success",
      });
    } catch (error) {
      const message = getSharingErrorMessage(error);
      setShareError(message);
      await playSettingsFeedback("warning");
      showAppToast({
        icon: "alert-circle-outline",
        message,
        title: "No se pudo reenviar",
        variant: "danger",
      });
    } finally {
      setIsSharingBusy(false);
    }
  }

  async function acceptShareInvite(inviteId: string) {
    const acceptedInvite = receivedShareInvites.find(
      (invite) => invite.id === inviteId,
    );

    setIsSharingBusy(true);
    setShareError("");
    void playSettingsFeedback("selection");

    try {
      await acceptSupabaseShareInvite(inviteId);
      await refreshSharingData(false);
      await playSettingsFeedback("success");

      if (acceptedInvite) {
        openSharedAgendaInAgenda(acceptedInvite.agendaId, "invite-accepted");
        return;
      }

      showAppToast({
        icon: "people-outline",
        message: "Ya puedes acceder a esa agenda compartida.",
        title: "Invitación aceptada",
        variant: "success",
      });
    } catch (error) {
      const message = getSharingErrorMessage(error);
      setShareError(message);
      await playSettingsFeedback("warning");
      showAppToast({
        icon: "alert-circle-outline",
        message,
        title: "No se pudo aceptar",
        variant: "danger",
      });
    } finally {
      setIsSharingBusy(false);
    }
  }

  async function saveSelectedSharedAgendaName() {
    if (!userId || !selectedSharedAgenda || isSharingBusy) {
      return;
    }

    const nextName = sharedAgendaEditName.trim();

    if (!nextName) {
      showAppToast({
        icon: "alert-circle-outline",
        message: "Ponle un nombre antes de guardar.",
        title: "Nombre vacío",
        variant: "warning",
      });
      return;
    }

    if (nextName === selectedSharedAgenda.name) {
      return;
    }

    setIsSharingBusy(true);
    setShareError("");
    void playSettingsFeedback("selection");

    try {
      const updatedAgenda = await updateSupabaseSharedAgendaName(
        selectedSharedAgenda,
        nextName,
        userId,
      );

      setSharedAgendas((currentAgendas) =>
        currentAgendas.map((agenda) =>
          agenda.id === updatedAgenda.id ? updatedAgenda : agenda,
        ),
      );
      setShareMemberships((currentMemberships) =>
        currentMemberships.map((membership) =>
          membership.agendaId === updatedAgenda.id
            ? { ...membership, agendaName: updatedAgenda.name }
            : membership,
        ),
      );
      setShareInvites((currentInvites) =>
        currentInvites.map((invite) =>
          invite.agendaId === updatedAgenda.id
            ? { ...invite, agendaName: updatedAgenda.name }
            : invite,
        ),
      );
      setSharedAgendaEditName(updatedAgenda.name);
      await recordSharedActivity({
        action: "agenda_renamed",
        agendaId: updatedAgenda.id,
        entityId: updatedAgenda.id,
        entityType: "agenda",
        title: "Agenda renombrada",
        detail: `${selectedSharedAgenda.name} ahora se llama ${updatedAgenda.name}.`,
        metadata: {
          nextName: updatedAgenda.name,
          previousName: selectedSharedAgenda.name,
        },
      });
      await playSettingsFeedback("success");
      showAppToast({
        action: {
          agendaScopeId: updatedAgenda.id,
          label: "Abrir",
        },
        icon: "create-outline",
        message: updatedAgenda.name,
        title: "Nombre actualizado",
        variant: "success",
      });
    } catch (error) {
      const message = getSharingErrorMessage(error);
      setShareError(message);
      await playSettingsFeedback("warning");
      showAppToast({
        icon: "alert-circle-outline",
        message,
        title: "No se pudo renombrar",
        variant: "danger",
      });
    } finally {
      setIsSharingBusy(false);
    }
  }

  async function deleteSelectedSharedAgenda() {
    if (!userId || !selectedSharedAgenda || isSharingBusy) {
      return;
    }

    const deletedAgenda = selectedSharedAgenda;

    setIsSharingBusy(true);
    setShareError("");
    void playSettingsFeedback("warning");

    try {
      await deleteSupabaseSharedAgenda(deletedAgenda.id, userId);

      const nextAgendas = sharedAgendas.filter(
        (agenda) => agenda.id !== deletedAgenda.id,
      );
      setSharedAgendas(nextAgendas);
      setSelectedSharedAgendaId(nextAgendas[0]?.id ?? null);
      setSelectedSharedActivityAgendaId((currentAgendaId) =>
        currentAgendaId === deletedAgenda.id
          ? (nextAgendas[0]?.id ?? null)
          : currentAgendaId,
      );
      setShareMemberships((currentMemberships) =>
        currentMemberships.filter(
          (membership) => membership.agendaId !== deletedAgenda.id,
        ),
      );
      setShareInvites((currentInvites) =>
        currentInvites.filter((invite) => invite.agendaId !== deletedAgenda.id),
      );
      setSharedAgendaEditName("");
      await playSettingsFeedback("success");
      showAppToast({
        icon: "trash-outline",
        message: deletedAgenda.name,
        title: "Agenda compartida borrada",
        variant: "warning",
      });
    } catch (error) {
      const message = getSharingErrorMessage(error);
      setShareError(message);
      await playSettingsFeedback("warning");
      showAppToast({
        icon: "alert-circle-outline",
        message,
        title: "No se pudo borrar",
        variant: "danger",
      });
    } finally {
      setIsSharingBusy(false);
    }
  }

  function confirmDeleteSharedAgenda() {
    if (!selectedSharedAgenda) {
      return;
    }

    const message =
      "Se borrará la agenda compartida, sus eventos, miembros e invitaciones. Tu agenda privada no se tocará.";

    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (window.confirm(`Borrar ${selectedSharedAgenda.name}\n\n${message}`)) {
        void deleteSelectedSharedAgenda();
      }
      return;
    }

    Alert.alert(`Borrar ${selectedSharedAgenda.name}`, message, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Borrar",
        style: "destructive",
        onPress: () => {
          void deleteSelectedSharedAgenda();
        },
      },
    ]);
  }

  async function revokeShareInvite(inviteId: string) {
    if (!userId) {
      return;
    }

    const revokedInvite = shareInvites.find((invite) => invite.id === inviteId);

    setIsSharingBusy(true);
    setShareError("");
    void playSettingsFeedback("selection");

    try {
      await revokeSupabaseShareInvite(inviteId, userId);
      if (revokedInvite) {
        await recordSharedActivity({
          action: "invite_cancelled",
          agendaId: revokedInvite.agendaId,
          entityId: revokedInvite.id,
          entityType: "invite",
          title: "Invitación cancelada",
          detail: `${revokedInvite.inviteeEmail} ya no tiene invitación pendiente.`,
          metadata: {
            agendaName: revokedInvite.agendaName,
            inviteeEmail: revokedInvite.inviteeEmail,
            role: revokedInvite.role,
          },
        });
      }
      await refreshSharingData(false);
      await playSettingsFeedback("success");
      showAppToast({
        icon: "close-circle-outline",
        title: "Invitación cancelada",
        variant: "success",
      });
    } catch (error) {
      const message = getSharingErrorMessage(error);
      setShareError(message);
      await playSettingsFeedback("warning");
      showAppToast({
        icon: "alert-circle-outline",
        message,
        title: "No se pudo cancelar",
        variant: "danger",
      });
    } finally {
      setIsSharingBusy(false);
    }
  }

  async function leaveSharedAgenda(membership: AgendaShareMembership) {
    if (!userId || isSharingBusy) {
      return;
    }

    setIsSharingBusy(true);
    setShareError("");
    void playSettingsFeedback("warning");

    try {
      await leaveSupabaseSharedAgenda(membership.agendaId);

      setShareMemberships((currentMemberships) =>
        currentMemberships.filter(
          (currentMembership) =>
            !(
              currentMembership.agendaId === membership.agendaId &&
              currentMembership.memberUserId === userId
            ),
        ),
      );
      setSharedActivities((currentActivities) =>
        currentActivities.filter(
          (activity) => activity.agendaId !== membership.agendaId,
        ),
      );
      setSelectedSharedActivityAgendaId((currentAgendaId) =>
        currentAgendaId === membership.agendaId ? null : currentAgendaId,
      );

      if (selectedSettingsAgendaScopeId === membership.agendaId) {
        setSelectedSettingsAgendaScopeId(PERSONAL_SETTINGS_AGENDA_SCOPE_ID);
      }

      await refreshSharingData(false);
      await playSettingsFeedback("success");
      showAppToast({
        action: {
          agendaScopeId: PERSONAL_SETTINGS_AGENDA_SCOPE_ID,
          label: "Mi agenda",
        },
        icon: "log-out-outline",
        message: membership.agendaName,
        title: "Has salido de la agenda",
        variant: "success",
      });
    } catch (error) {
      const message = getSharingErrorMessage(error);
      setShareError(message);
      await playSettingsFeedback("warning");
      showAppToast({
        icon: "alert-circle-outline",
        message,
        title: "No se pudo salir",
        variant: "danger",
      });
    } finally {
      setIsSharingBusy(false);
    }
  }

  function confirmLeaveSharedAgenda(membership: AgendaShareMembership) {
    const message =
      "Dejarás de ver sus eventos, categorías, plantillas, recordatorios e historial. Tu agenda privada no se tocará.";

    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (window.confirm(`Salir de ${membership.agendaName}\n\n${message}`)) {
        void leaveSharedAgenda(membership);
      }
      return;
    }

    Alert.alert(`Salir de ${membership.agendaName}`, message, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Salir",
        style: "destructive",
        onPress: () => {
          void leaveSharedAgenda(membership);
        },
      },
    ]);
  }

  async function removeShareMember(membership: AgendaShareMembership) {
    setIsSharingBusy(true);
    setShareError("");
    void playSettingsFeedback("selection");

    try {
      await deleteSupabaseShareMembership(
        membership.agendaId,
        membership.memberUserId,
      );
      await recordSharedActivity({
        action: "member_removed",
        agendaId: membership.agendaId,
        entityId: membership.memberUserId,
        entityType: "member",
        title: "Acceso retirado",
        detail: `${membership.memberEmail || "Un miembro"} ya no tiene acceso a ${membership.agendaName}.`,
        metadata: {
          agendaName: membership.agendaName,
          memberEmail: membership.memberEmail,
          previousRole: membership.role,
        },
      });
      await refreshSharingData(false);
      await playSettingsFeedback("success");
      showAppToast({
        icon: "person-remove-outline",
        message: membership.memberEmail || "Acceso eliminado",
        title: "Acceso retirado",
        variant: "success",
      });
    } catch (error) {
      const message = getSharingErrorMessage(error);
      setShareError(message);
      await playSettingsFeedback("warning");
      showAppToast({
        icon: "alert-circle-outline",
        message,
        title: "No se pudo quitar",
        variant: "danger",
      });
    } finally {
      setIsSharingBusy(false);
    }
  }

  async function updateShareMemberRole(
    membership: AgendaShareMembership,
    role: ShareRole,
  ) {
    if (membership.role === role) {
      return;
    }

    setIsSharingBusy(true);
    setShareError("");
    void playSettingsFeedback("selection");

    try {
      await updateSupabaseShareMembershipRole(
        membership.agendaId,
        membership.memberUserId,
        role,
      );
      setShareMemberships((currentMemberships) =>
        currentMemberships.map((currentMembership) =>
          currentMembership.agendaId === membership.agendaId &&
          currentMembership.memberUserId === membership.memberUserId
            ? { ...currentMembership, role }
            : currentMembership,
        ),
      );
      await recordSharedActivity({
        action: "member_role_updated",
        agendaId: membership.agendaId,
        entityId: membership.memberUserId,
        entityType: "member",
        title: "Permiso actualizado",
        detail: `${membership.memberEmail || "Un miembro"} ahora tiene permiso: ${getShareRoleLabel(role)}.`,
        metadata: {
          agendaName: membership.agendaName,
          memberEmail: membership.memberEmail,
          nextRole: role,
          previousRole: membership.role,
        },
      });
      await playSettingsFeedback("success");
      showAppToast({
        icon: role === "editor" ? "create-outline" : "eye-outline",
        message: `${membership.memberEmail || "Miembro"} · ${getShareRoleLabel(role)}`,
        title: "Permiso actualizado",
        variant: "success",
      });
    } catch (error) {
      const message = getSharingErrorMessage(error);
      setShareError(message);
      await playSettingsFeedback("warning");
      showAppToast({
        icon: "alert-circle-outline",
        message,
        title: "No se pudo cambiar",
        variant: "danger",
      });
    } finally {
      setIsSharingBusy(false);
    }
  }

  function confirmRemoveShareMember(membership: AgendaShareMembership) {
    Alert.alert(
      "Quitar acceso",
      `${membership.memberEmail || "Esta persona"} dejará de ver ${membership.agendaName}.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Quitar",
          style: "destructive",
          onPress: () => {
            void removeShareMember(membership);
          },
        },
      ],
    );
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setHasLoadedSession(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setHasLoadedSession(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function hydrateSettingsSections() {
      const storedSections = await loadStoredSettingsSections();

      if (!isMounted) {
        return;
      }

      setOpenSettingsSections(storedSections);
      setHasLoadedSettingsSections(true);
    }

    void hydrateSettingsSections();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function hydrateSharedActivityReadState() {
      const storedReadState = await loadStoredSharedActivityReadState();

      if (!isMounted) {
        return;
      }

      setSharedActivityReadState(storedReadState);
      setHasLoadedSharedActivityReadState(true);
    }

    void hydrateSharedActivityReadState();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hasLoadedSettingsSections) {
      return;
    }

    void saveStoredSettingsSections(openSettingsSections);
  }, [hasLoadedSettingsSections, openSettingsSections]);

  useEffect(() => {
    if (Platform.OS === "android") {
      void Notifications.setNotificationChannelAsync("default", {
        name: "Recordatorios",
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    let isMounted = true;

    async function hydrateReminderPermissions() {
      const status = await getReminderPermissionStatus();

      if (isMounted) {
        setReminderPermissionStatus(status);
      }
    }

    void hydrateReminderPermissions();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
      if (sharingRealtimeRefreshTimeoutRef.current) {
        clearTimeout(sharingRealtimeRefreshTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!hasLoadedSession || !userId) {
      return undefined;
    }

    const scheduleRealtimeSharingRefresh = () => {
      if (sharingRealtimeRefreshTimeoutRef.current) {
        clearTimeout(sharingRealtimeRefreshTimeoutRef.current);
      }

      sharingRealtimeRefreshTimeoutRef.current = setTimeout(() => {
        sharingRealtimeRefreshTimeoutRef.current = null;
        void refreshSharingDataRef.current?.(false);
      }, 600);
    };
    removeSupabaseRealtimeChannelsByPrefix("settings-sharing-live");
    sharingRealtimeChannelSequenceRef.current += 1;
    const channelSequence = `${sharingRealtimeChannelSequenceRef.current}:${Date.now()}`;
    const channels: ReturnType<typeof supabase.channel>[] = [];
    const subscribeToSharingRealtime = (
      table: string,
      filter: string,
      event: "*" | "INSERT",
      index: number,
    ) => {
      const channel = supabase
        .channel(`settings-sharing-live:${userId}:${channelSequence}:${index}`)
        .on(
          "postgres_changes",
          {
            event,
            filter,
            schema: "public",
            table,
          },
          scheduleRealtimeSharingRefresh,
        );

      channel.subscribe((status, error) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.warn("Realtime de ajustes compartidos no disponible", error);
        }
      });
      channels.push(channel);
    };

    subscribeToSharingRealtime(
      "agenda_shared_agendas",
      `owner_user_id=eq.${userId}`,
      "*",
      0,
    );
    subscribeToSharingRealtime(
      "agenda_shared_memberships",
      `owner_user_id=eq.${userId}`,
      "*",
      1,
    );
    subscribeToSharingRealtime(
      "agenda_shared_memberships",
      `member_user_id=eq.${userId}`,
      "*",
      2,
    );
    subscribeToSharingRealtime(
      "agenda_shared_invites",
      `owner_user_id=eq.${userId}`,
      "*",
      3,
    );

    if (normalizedUserEmail) {
      subscribeToSharingRealtime(
        "agenda_shared_invites",
        `invitee_email=eq.${normalizedUserEmail}`,
        "*",
        4,
      );
    }

    sharingRealtimeAgendaIds.forEach((agendaId, index) => {
      subscribeToSharingRealtime(
        "agenda_shared_activity",
        `agenda_id=eq.${agendaId}`,
        "INSERT",
        index + 5,
      );
    });

    return () => {
      channels.forEach((channel) => {
        void supabase.removeChannel(channel);
      });
    };
  }, [
    hasLoadedSession,
    normalizedUserEmail,
    sharingRealtimeAgendaIds,
    sharingRealtimeAgendaKey,
    userId,
  ]);

  useEffect(() => {
    if (!hasLoadedSession) {
      return;
    }

    void loadSettings(userId);
    // loadSettings intentionally reads the latest local form state after auth changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasLoadedSession, userId]);
  useFocusEffect(
    useCallback(() => {
      if (hasLoadedSession) {
        void loadSettings(userId);
        if (userId) {
          void refreshSharingData(false);
        }
      }
      // loadSettings intentionally reads the latest local form state when Settings regains focus.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasLoadedSession, userId]),
  );

  useEffect(() => {
    if (mode !== "sharing" || !hasLoadedSession || !userId) {
      return;
    }

    void refreshSharingData(false);
    // refreshSharingData reads the latest settings screen state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, hasLoadedSession, userId]);

  useEffect(() => {
    if (!hasLoadedSharedActivityReadState || sharedActivities.length === 0) {
      return;
    }

    const activitiesWithoutBaseline = sharedActivities.filter(
      (activity) => !sharedActivityReadState[activity.agendaId],
    );

    if (activitiesWithoutBaseline.length > 0) {
      markSharedActivitiesAsRead(activitiesWithoutBaseline);
    }
  }, [
    hasLoadedSharedActivityReadState,
    sharedActivities,
    sharedActivityReadState,
  ]);

  useEffect(() => {
    if (
      mode !== "sharing" ||
      !hasLoadedSharedActivityReadState ||
      sharedActivities.length === 0
    ) {
      return;
    }

    const unreadActivities = getUnreadSharedActivities(
      sharedActivities,
      sharedActivityReadState,
      userEmail,
    );

    if (unreadActivities.length === 0) {
      return;
    }

    const newestUnreadTime = Math.max(
      ...unreadActivities.map(getSharedActivityTimeValue),
    );
    const signature = `${unreadActivities.length}-${newestUnreadTime}`;

    if (sharedActivityNoticeSignatureRef.current === signature) {
      return;
    }

    sharedActivityNoticeSignatureRef.current = signature;

    const unreadAgendaIds = Array.from(
      new Set(unreadActivities.map((activity) => activity.agendaId)),
    );
    const unreadAgendaLabel =
      unreadAgendaIds.length === 1
        ? (sharedActivityAgendaOptions.find(
            (agenda) => agenda.id === unreadAgendaIds[0],
          )?.label ?? "esta agenda")
        : "tus agendas compartidas";

    showAppToast({
      icon: "notifications-outline",
      message:
        unreadActivities.length === 1
          ? `1 movimiento nuevo en ${unreadAgendaLabel}.`
          : `${unreadActivities.length} movimientos nuevos en ${unreadAgendaLabel}.`,
      title: "Actividad compartida nueva",
      variant: "info",
    });
    markSharedActivitiesAsRead(unreadActivities);
    // markSharedActivitiesAsRead persists only when the derived state changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    hasLoadedSharedActivityReadState,
    mode,
    sharedActivities,
    sharedActivityReadState,
    sharedActivityAgendaOptions,
    userEmail,
  ]);

  async function loadSettings(
    authenticatedUserId?: string,
    options: { preferRemote?: boolean } = {},
  ) {
    setIsLoading(true);
    setSyncStatus(authenticatedUserId ? "Sincronizando..." : "Modo local");

    const storedCategories = await loadStoredCategories(authenticatedUserId);
    const storedEvents = await loadStoredEvents(authenticatedUserId);
    const storedTasks = await loadStoredEventTasks(authenticatedUserId);
    const storedTemplates = await loadStoredEventTemplates(authenticatedUserId);
    const storedHabits = await loadStoredHabits(authenticatedUserId);
    const storedSyncState =
      (await loadStoredSyncState(authenticatedUserId)) ?? createEmptySyncState();
    const storedDataOwner = await loadStoredDataOwner();
    let nextSyncState = storedSyncState;
    const canUseLocalCache =
      !authenticatedUserId ||
      (!options.preferRemote && storedDataOwner === authenticatedUserId);
    let nextCategories = await ensureDefaultCategories(
      canUseLocalCache && storedCategories
        ? storedCategories
        : createDefaultCategories(),
    );
    let nextEvents = canUseLocalCache ? storedEvents ?? [] : [];
    let nextTasks = canUseLocalCache ? storedTasks ?? [] : [];
    let nextTemplates = await ensureDefaultEventTemplates(
      canUseLocalCache && storedTemplates
        ? storedTemplates
        : createDefaultEventTemplates(),
    );
    let nextHabits = await ensureDefaultHabits(
      canUseLocalCache && storedHabits ? storedHabits : createDefaultHabits(),
    );

    setAgendaSyncState(storedSyncState);

    try {
      if (authenticatedUserId) {
        const remoteCategories =
          await loadSupabaseCategories(authenticatedUserId);

        nextCategories = await ensureDefaultCategories(
          remoteCategories.length > 0 ? remoteCategories : nextCategories,
          authenticatedUserId,
        );

        if (remoteCategories.length === 0) {
          await saveSupabaseCategories(nextCategories, authenticatedUserId);
        }

        const remoteEvents = await loadSupabaseEvents(authenticatedUserId);

        if (remoteEvents.length > 0) {
          nextEvents = remoteEvents;
        }

        const remoteTasks = await loadSupabaseEventTasks(authenticatedUserId);

        if (remoteTasks.length > 0) {
          nextTasks = remoteTasks;
        }

        const remoteTemplates =
          await loadSupabaseEventTemplates(authenticatedUserId);
        const shouldInitializeRemoteTemplates =
          remoteCategories.length === 0 && remoteTemplates.length === 0;

        nextTemplates = await ensureDefaultEventTemplates(
          remoteTemplates.length > 0
            ? remoteTemplates
            : shouldInitializeRemoteTemplates && canUseLocalCache
              ? nextTemplates
              : [],
          shouldInitializeRemoteTemplates && !canUseLocalCache
            ? authenticatedUserId
            : undefined,
          null,
          shouldInitializeRemoteTemplates && !canUseLocalCache,
        );

        if (
          shouldInitializeRemoteTemplates &&
          canUseLocalCache &&
          nextTemplates.length > 0
        ) {
          await saveSupabaseEventTemplates(nextTemplates, authenticatedUserId);
        }

        const remoteHabits = await loadSupabaseHabits(authenticatedUserId);

        nextHabits = await ensureDefaultHabits(
          remoteHabits.length > 0 ? remoteHabits : nextHabits,
          authenticatedUserId,
        );

        if (remoteHabits.length === 0) {
          await saveSupabaseHabits(nextHabits, authenticatedUserId);
        }

        setSyncStatus("Sincronizado");
        if (getPendingSyncCount(nextSyncState) === 0) {
          const syncedAt = new Date().toISOString();
          nextSyncState = {
            ...nextSyncState,
            lastSyncedAt: syncedAt,
            updatedAt: syncedAt,
          };
          setAgendaSyncState(nextSyncState);
          await saveStoredSyncState(nextSyncState, authenticatedUserId);
        }
      }
    } catch (error) {
      console.warn("No se pudieron sincronizar los ajustes", error);
      setSyncStatus("Modo local");

      if (authenticatedUserId && options.preferRemote) {
        setIsLoading(false);
        throw error;
      }
    }

    if (authenticatedUserId && getPendingSyncCount(nextSyncState) > 0) {
      setSyncStatus("Cambios pendientes");
    }

    setCategories(nextCategories);
    setEvents(nextEvents);
    setEventTasks(nextTasks);
    setEventTemplates(nextTemplates);
    setHabits(nextHabits);
    if (isPrivateSettingsAgenda) {
      await saveStoredCategories(nextCategories, authenticatedUserId);
      await saveStoredEvents(nextEvents, authenticatedUserId);
      await saveStoredEventTasks(nextTasks, authenticatedUserId);
      await saveStoredEventTemplates(nextTemplates, authenticatedUserId);
      await saveStoredHabits(nextHabits, authenticatedUserId);
    }

    if (
      editingCategoryId &&
      !nextCategories.some((category) => category.id === editingCategoryId)
    ) {
      selectCategory(getFallbackCategory(nextCategories));
    } else if (editingCategoryId === FALLBACK_CATEGORY_ID) {
      selectCategory(getFallbackCategory(nextCategories));
    }

    if (
      editingTemplateId &&
      !nextTemplates.some((template) => template.id === editingTemplateId)
    ) {
      startNewTemplate(nextCategories[0]?.id ?? FALLBACK_CATEGORY_ID);
    }

    setIsLoading(false);
  }

  async function loadSettingsAgendaScope(scope: SettingsAgendaScope) {
    if (scope.id === PERSONAL_SETTINGS_AGENDA_SCOPE_ID) {
      await loadSettings(userId);
      return;
    }

    if (!scope.ownerUserId || !scope.agendaId) {
      return;
    }

    setIsLoading(true);
    setSyncStatus(scope.canEdit ? "Agenda compartida" : "Solo ver");

    try {
      const [remoteCategories, remoteTemplates, remoteEvents, remoteTasks] =
        await Promise.all([
          loadSupabaseCategories(scope.ownerUserId, scope.agendaId),
          loadSupabaseEventTemplates(scope.ownerUserId, scope.agendaId),
          loadSupabaseEvents(scope.ownerUserId, scope.agendaId),
          loadSupabaseEventTasks(scope.ownerUserId, scope.agendaId),
        ]);
      const nextCategories = await ensureDefaultCategories(
        remoteCategories,
        scope.canEdit ? scope.ownerUserId : undefined,
        scope.canEdit ? scope.agendaId : null,
      );
      const shouldSeedSharedTemplates =
        remoteCategories.length === 0 && remoteTemplates.length === 0;
      const nextTemplates = await ensureDefaultEventTemplates(
        shouldSeedSharedTemplates ? [] : remoteTemplates,
        shouldSeedSharedTemplates && scope.canEdit ? scope.ownerUserId : undefined,
        scope.agendaId,
        shouldSeedSharedTemplates,
      );

      setCategories(nextCategories);
      setEventTemplates(nextTemplates);
      setEvents(remoteEvents);
      setEventTasks(remoteTasks);
      selectCategory(getFallbackCategory(nextCategories));
      startNewTemplate(getFallbackCategory(nextCategories).id);
      setSyncStatus(scope.canEdit ? "Agenda compartida" : "Solo ver");
    } catch (error) {
      console.warn("No se pudo cargar la agenda seleccionada en ajustes", error);
      setSyncStatus("Modo local");
      showAppToast({
        icon: "cloud-offline-outline",
        message: "No se pudieron cargar los datos de esa agenda.",
        title: "Agenda no disponible",
        variant: "warning",
      });
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (!settingsAgendaScopes.some((scope) => scope.id === selectedSettingsAgendaScopeId)) {
      setSelectedSettingsAgendaScopeId(PERSONAL_SETTINGS_AGENDA_SCOPE_ID);
    }
  }, [selectedSettingsAgendaScopeId, settingsAgendaScopes]);

  useEffect(() => {
    if (
      !session ||
      !userId ||
      !["categories", "templates", "reminders", "trash"].includes(mode)
    ) {
      return;
    }

    void loadSettingsAgendaScope(selectedSettingsAgendaScope);
    // loadSettingsAgendaScope intentionally uses the latest form state for the selected settings scope.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, selectedSettingsAgendaScope?.id, userId]);

  function selectCategory(category: AgendaCategory) {
    setEditingCategoryId(category.id);
    setCategoryForm({
      label: category.label,
      icon: category.icon,
      color: category.color,
      tone: category.tone,
    });
    setCategoryError("");
  }

  function startNewCategory() {
    setEditingCategoryId(null);
    setCategoryForm(createEmptyCategoryForm());
    setCategoryError("");
  }

  function selectTemplate(template: EventTemplate) {
    setEditingTemplateId(template.id);
    setTemplateForm({
      categoryId: template.categoryId,
      description: template.description,
      icon: template.icon,
      label: template.label,
      location: template.location,
      reminder: template.reminder,
      startTime: template.startTime ?? "09:00",
      taskDraft: "",
      tasks: [...template.tasks],
      title: template.title,
    });
    setTemplateError("");
  }

  function startNewTemplate(categoryId = FALLBACK_CATEGORY_ID) {
    setEditingTemplateId(null);
    setTemplateForm(createEmptyTemplateForm(categoryId));
    setTemplateError("");
  }

  function selectPalette(color: string, tone: string) {
    setCategoryForm((currentForm) => ({ ...currentForm, color, tone }));
  }

  async function updateEventsForCategory(
    categoryId: string,
    nextCategory: AgendaCategory,
    ownerUserId: string,
    agendaId: string | null,
  ) {
    const nextEvents = events.map((event) =>
      event.category === categoryId
        ? {
            ...event,
            category: nextCategory.id,
            color: nextCategory.color,
            tone: nextCategory.tone,
          }
        : event,
    );

    setEvents(nextEvents);
    if (agendaId === null) {
      await saveStoredEvents(nextEvents, ownerUserId);
    }

    if (!ownerUserId) {
      return;
    }

    const { error } = await supabase
      .from("agenda_events")
      .update({
        category: nextCategory.id,
        color: nextCategory.color,
        tone: nextCategory.tone,
      })
      .eq("user_id", ownerUserId)
      .eq("category", categoryId)
      .filter("agenda_id", agendaId ? "eq" : "is", agendaId);

    if (error) {
      throw error;
    }
  }

  async function saveCategory() {
    if (!canEditSelectedSettingsAgenda) {
      showAppToast({
        icon: "lock-closed-outline",
        message: "No tienes permiso para editar esta agenda.",
        title: "Solo ver",
        variant: "warning",
      });
      return;
    }

    const label = categoryForm.label.trim();

    if (!label) {
      setCategoryError("Ponle un nombre a la categoría.");
      showAppToast({
        icon: "alert-circle-outline",
        message: "Añade un nombre antes de guardar.",
        title: "Falta completar la categoría",
        variant: "danger",
      });
      return;
    }

    const existingCategory = editingCategoryId
      ? categories.find((category) => category.id === editingCategoryId)
      : undefined;
    const nextCategory: AgendaCategory = {
      agendaId: selectedSettingsAgendaId ?? undefined,
      id:
        existingCategory?.id ??
        createCategoryId(
          label,
          categories.map((category) => category.id),
        ),
      label,
      icon: categoryForm.icon,
      color: categoryForm.color,
      tone: categoryForm.tone,
      sortOrder: existingCategory?.sortOrder ?? categories.length,
      isDefault: existingCategory?.isDefault ?? false,
    };
    const targetUserId = selectedSettingsAgendaOwnerUserId;
    const targetAgendaId = selectedSettingsAgendaId;
    const nextCategories = sortCategories(
      existingCategory
        ? categories.map((category) =>
            category.id === existingCategory.id ? nextCategory : category,
          )
        : [...categories, nextCategory],
    );

    setCategories(nextCategories);
    if (isPrivateSettingsAgenda) {
      await saveStoredCategories(nextCategories, targetUserId);
    }
    setEditingCategoryId(nextCategory.id);
    setCategoryForm({
      label: nextCategory.label,
      icon: nextCategory.icon,
      color: nextCategory.color,
      tone: nextCategory.tone,
    });
    setCategoryError("");
    void playSettingsFeedback(existingCategory ? "light" : "success");
    showAppToast({
      icon: existingCategory ? "pricetag-outline" : "add-circle-outline",
      message: nextCategory.label,
      title: existingCategory ? "Categoría actualizada" : "Categoría creada",
      variant: "success",
    });
    setSyncStatus(targetUserId ? "Sincronizando..." : "Modo local");

    try {
      if (existingCategory) {
        await updateEventsForCategory(
          existingCategory.id,
          nextCategory,
          targetUserId ?? "",
          targetAgendaId,
        );
      }

      if (targetUserId) {
        await saveSupabaseCategory(nextCategory, targetUserId, targetAgendaId);
        await recordSelectedSettingsAgendaActivity({
          action: existingCategory ? "category_updated" : "category_created",
          detail: existingCategory
            ? `${existingCategory.label} ahora se muestra como ${nextCategory.label}.`
            : `${nextCategory.label} se ha añadido a la agenda.`,
          entityId: nextCategory.id,
          entityType: "category",
          metadata: {
            categoryId: nextCategory.id,
            color: nextCategory.color,
            label: nextCategory.label,
            previousLabel: existingCategory?.label,
          },
          title: existingCategory ? "Categoría actualizada" : "Categoría creada",
        });
        setSyncStatus("Sincronizado");
      }
    } catch (error) {
      console.warn("No se pudo guardar la categoría", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "Se ha guardado en este dispositivo.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      setSyncStatus("Modo local");
    }
  }

  async function deleteCategory(categoryId: string) {
    if (!canEditSelectedSettingsAgenda) {
      showAppToast({
        icon: "lock-closed-outline",
        message: "No tienes permiso para editar esta agenda.",
        title: "Solo ver",
        variant: "warning",
      });
      return;
    }

    if (categoryId === FALLBACK_CATEGORY_ID) {
      return;
    }

    const categoryToDelete = categories.find(
      (category) => category.id === categoryId,
    );
    const deletedCategoryLabel = categoryToDelete?.label ?? "Categoría";
    const reassignedEventCount = events.filter(
      (event) => event.category === categoryId,
    ).length;
    const nextCategories = categories.filter(
      (category) => category.id !== categoryId,
    );
    const safeFallback = getFallbackCategory(nextCategories);
    const nextEvents = events.map((event) =>
      event.category === categoryId
        ? {
            ...event,
            category: safeFallback.id,
            color: safeFallback.color,
            tone: safeFallback.tone,
          }
        : event,
    );
    const nextTemplates = eventTemplates.map((template) =>
      template.categoryId === categoryId
        ? { ...template, categoryId: safeFallback.id }
        : template,
    );
    const reassignedTemplates = nextTemplates.filter(
      (template, index) => template.categoryId !== eventTemplates[index]?.categoryId,
    );

    setCategories(nextCategories);
    setEvents(nextEvents);
    setEventTemplates(nextTemplates);
    if (templateForm.categoryId === categoryId) {
      setTemplateForm((currentForm) => ({
        ...currentForm,
        categoryId: safeFallback.id,
      }));
    }
    startNewCategory();
    if (isPrivateSettingsAgenda) {
      await saveStoredCategories(
        nextCategories,
        selectedSettingsAgendaOwnerUserId,
      );
      await saveStoredEvents(nextEvents, selectedSettingsAgendaOwnerUserId);
      await saveStoredEventTemplates(
        nextTemplates,
        selectedSettingsAgendaOwnerUserId,
      );
    }
    void playSettingsFeedback("warning");
    showAppToast({
      icon: "trash-outline",
      message: "Los eventos y plantillas se han reasignado a Personal.",
      title: "Categoría eliminada",
      variant: "warning",
    });
    setSyncStatus(selectedSettingsAgendaOwnerUserId ? "Sincronizando..." : "Modo local");

    try {
      if (selectedSettingsAgendaOwnerUserId) {
        await supabase
          .from("agenda_events")
          .update({
            category: safeFallback.id,
            color: safeFallback.color,
            tone: safeFallback.tone,
          })
          .eq("user_id", selectedSettingsAgendaOwnerUserId)
          .eq("category", categoryId)
          .filter(
            "agenda_id",
            selectedSettingsAgendaId ? "eq" : "is",
            selectedSettingsAgendaId,
          );
        await deleteSupabaseCategory(
          categoryId,
          selectedSettingsAgendaOwnerUserId,
          selectedSettingsAgendaId,
        );
        await saveSupabaseEventTemplates(
          reassignedTemplates,
          selectedSettingsAgendaOwnerUserId,
          selectedSettingsAgendaId,
        );
        await recordSelectedSettingsAgendaActivity({
          action: "category_deleted",
          detail: `${deletedCategoryLabel} se ha borrado. Sus eventos y plantillas pasan a Personal.`,
          entityId: categoryId,
          entityType: "category",
          metadata: {
            categoryId,
            label: deletedCategoryLabel,
            reassignedEventCount,
            reassignedTemplateCount: reassignedTemplates.length,
          },
          title: "Categoría eliminada",
        });
        setSyncStatus("Sincronizado");
      }
    } catch (error) {
      console.warn("No se pudo borrar la categoría", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "El cambio queda guardado en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      setSyncStatus("Modo local");
    }
  }

  function confirmDeleteCategory(categoryId: string) {
    const eventCount = categoryCounts[categoryId] ?? 0;
    const message =
      eventCount > 0
        ? `Sus ${eventCount} eventos pasarán a Personal.`
        : "La categoría desaparecerá de tus ajustes.";

    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (window.confirm(`¿Borrar categoría? ${message}`)) {
        void deleteCategory(categoryId);
      }
      return;
    }

    Alert.alert("Borrar categoría", message, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Borrar",
        style: "destructive",
        onPress: () => {
          void deleteCategory(categoryId);
        },
      },
    ]);
  }

  function openTemplateTimePicker() {
    Keyboard.dismiss();
    const selectedTime = splitTime(templateForm.startTime);
    setTimePickerHour(selectedTime.hour);
    setTimePickerMinute(selectedTime.minute);
    setIsTemplateTimePickerOpen(true);
  }

  function closeTemplateTimePicker() {
    setIsTemplateTimePickerOpen(false);
  }

  function confirmTemplateTimePicker() {
    setTemplateForm((currentForm) => ({
      ...currentForm,
      startTime: `${timePickerHour}:${timePickerMinute}`,
    }));
    setIsTemplateTimePickerOpen(false);
  }

  function addTemplateTask() {
    const title = templateForm.taskDraft.trim();

    if (!title) {
      return;
    }

    setTemplateForm((currentForm) => ({
      ...currentForm,
      taskDraft: "",
      tasks: [...currentForm.tasks, title],
    }));
  }

  function updateTemplateTask(index: number, title: string) {
    setTemplateForm((currentForm) => ({
      ...currentForm,
      tasks: currentForm.tasks.map((task, taskIndex) =>
        taskIndex === index ? title : task,
      ),
    }));
  }

  function deleteTemplateTask(index: number) {
    setTemplateForm((currentForm) => ({
      ...currentForm,
      tasks: currentForm.tasks.filter(
        (_task, taskIndex) => taskIndex !== index,
      ),
    }));
  }

  async function saveTemplate() {
    if (!canEditSelectedSettingsAgenda) {
      showAppToast({
        icon: "lock-closed-outline",
        message: "No tienes permiso para editar esta agenda.",
        title: "Solo ver",
        variant: "warning",
      });
      return;
    }

    const label = templateForm.label.trim();
    const title = templateForm.title.trim();

    if (!label || !title) {
      setTemplateError("Pon nombre y titulo a la plantilla.");
      showAppToast({
        icon: "alert-circle-outline",
        message: "Añade nombre y título antes de guardar.",
        title: "Falta completar la plantilla",
        variant: "danger",
      });
      return;
    }

    const existingTemplate = editingTemplateId
      ? eventTemplates.find((template) => template.id === editingTemplateId)
      : undefined;
    const templateCategory =
      categoriesById[templateForm.categoryId] ?? getFallbackCategory(categories);
    const tasks = templateForm.tasks.map((task) => task.trim()).filter(Boolean);
    const nextTemplate: EventTemplate = {
      agendaId: selectedSettingsAgendaId ?? undefined,
      id:
        existingTemplate?.id ??
        createTemplateId(
          label,
          eventTemplates.map((template) => template.id),
        ),
      label,
      title,
      description: templateForm.description.trim(),
      location: templateForm.location.trim(),
      reminder: templateForm.reminder,
      startTime: templateForm.startTime.trim() || "09:00",
      categoryId: templateCategory.id,
      icon: templateForm.icon,
      tasks,
      sortOrder: existingTemplate?.sortOrder ?? eventTemplates.length,
      isDefault: existingTemplate?.isDefault ?? false,
    };
    const nextTemplates = sortEventTemplates(
      existingTemplate
        ? eventTemplates.map((template) =>
            template.id === existingTemplate.id ? nextTemplate : template,
          )
        : [...eventTemplates, nextTemplate],
    );

    setEventTemplates(nextTemplates);
    setEditingTemplateId(nextTemplate.id);
    setTemplateError("");
    if (isPrivateSettingsAgenda) {
      await saveStoredEventTemplates(
        nextTemplates,
        selectedSettingsAgendaOwnerUserId,
      );
    }
    void playSettingsFeedback(existingTemplate ? "light" : "success");
    showAppToast({
      icon: existingTemplate ? "create-outline" : "sparkles-outline",
      message: nextTemplate.label,
      title: existingTemplate ? "Plantilla actualizada" : "Plantilla creada",
      variant: "success",
    });
    setSyncStatus(selectedSettingsAgendaOwnerUserId ? "Sincronizando..." : "Modo local");

    try {
      if (selectedSettingsAgendaOwnerUserId) {
        await saveSupabaseEventTemplates(
          [nextTemplate],
          selectedSettingsAgendaOwnerUserId,
          selectedSettingsAgendaId,
        );
        await recordSelectedSettingsAgendaActivity({
          action: existingTemplate ? "template_updated" : "template_created",
          detail: existingTemplate
            ? `${nextTemplate.label} se ha actualizado.`
            : `${nextTemplate.label} se ha añadido a la agenda.`,
          entityId: nextTemplate.id,
          entityType: "template",
          metadata: {
            label: nextTemplate.label,
            taskCount: nextTemplate.tasks.length,
            templateId: nextTemplate.id,
          },
          title: existingTemplate
            ? "Plantilla actualizada"
            : "Plantilla creada",
        });
        setSyncStatus("Sincronizado");
      }
    } catch (error) {
      console.warn("No se pudo guardar la plantilla", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "Se ha guardado en este dispositivo.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      setSyncStatus("Modo local");
    }
  }

  async function deleteTemplate(templateId: string) {
    if (!canEditSelectedSettingsAgenda) {
      showAppToast({
        icon: "lock-closed-outline",
        message: "No tienes permiso para editar esta agenda.",
        title: "Solo ver",
        variant: "warning",
      });
      return;
    }

    const nextTemplates = eventTemplates.filter(
      (template) => template.id !== templateId,
    );
    const deletedTemplate =
      eventTemplates.find((template) => template.id === templateId) ?? null;

    setEventTemplates(nextTemplates);
    startNewTemplate(categories[0]?.id ?? FALLBACK_CATEGORY_ID);
    if (isPrivateSettingsAgenda) {
      await saveStoredEventTemplates(
        nextTemplates,
        selectedSettingsAgendaOwnerUserId,
      );
    }
    void playSettingsFeedback("warning");
    showAppToast({
      icon: "trash-outline",
      title: "Plantilla eliminada",
      variant: "warning",
    });
    setSyncStatus(selectedSettingsAgendaOwnerUserId ? "Sincronizando..." : "Modo local");

    try {
      if (selectedSettingsAgendaOwnerUserId) {
        await deleteSupabaseEventTemplate(
          templateId,
          selectedSettingsAgendaOwnerUserId,
          selectedSettingsAgendaId,
        );
        await recordSelectedSettingsAgendaActivity({
          action: "template_deleted",
          detail: `${deletedTemplate?.label ?? "Una plantilla"} se ha borrado.`,
          entityId: templateId,
          entityType: "template",
          metadata: {
            label: deletedTemplate?.label,
            templateId,
          },
          title: "Plantilla eliminada",
        });
        setSyncStatus("Sincronizado");
      }
    } catch (error) {
      console.warn("No se pudo borrar la plantilla", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "El cambio queda guardado en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      setSyncStatus("Modo local");
    }
  }

  function confirmDeleteTemplate(templateId: string) {
    const template = eventTemplates.find((item) => item.id === templateId);
    const message = `La plantilla ${template?.label ?? ""} desaparecera del selector de nuevos eventos.`;

    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (window.confirm(`Borrar plantilla\n\n${message}`)) {
        void deleteTemplate(templateId);
      }
      return;
    }

    Alert.alert("Borrar plantilla", message, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Borrar",
        style: "destructive",
        onPress: () => {
          void deleteTemplate(templateId);
        },
      },
    ]);
  }

  function canModifySelectedTrash() {
    if (canEditSelectedSettingsAgenda) {
      return true;
    }

    showAppToast({
      icon: "lock-closed-outline",
      message: "Puedes ver esta papelera, pero no restaurar ni borrar eventos.",
      title: "Agenda de solo lectura",
      variant: "warning",
    });
    return false;
  }

  async function restoreEventFromTrash(eventId: string) {
    if (!canModifySelectedTrash()) {
      return;
    }

    const restoredEvent = events.find((event) => event.id === eventId);

    if (!restoredEvent) {
      return;
    }

    const nextEvent = { ...restoredEvent, deletedAt: undefined };
    const nextEvents = events.map((event) =>
      event.id === eventId ? nextEvent : event,
    );

    setEvents(nextEvents);
    if (isPrivateSettingsAgenda) {
      await saveStoredEvents(nextEvents, selectedSettingsAgendaOwnerUserId);
    }
    void playSettingsFeedback("success");
    showAppToast({
      icon: "return-down-back-outline",
      message: nextEvent.title,
      title: "Evento restaurado",
      variant: "success",
    });
    setSyncStatus(selectedSettingsAgendaOwnerUserId ? "Sincronizando..." : "Modo local");

    try {
      if (selectedSettingsAgendaOwnerUserId) {
        await saveSupabaseEvents(
          [nextEvent],
          selectedSettingsAgendaOwnerUserId,
          selectedSettingsAgendaId,
        );
        await recordSelectedSettingsAgendaActivity({
          action: "event_restored_from_trash",
          detail: `${nextEvent.title} se ha restaurado desde la papelera.`,
          entityId: nextEvent.id,
          entityType: "event",
          metadata: {
            eventTitle: nextEvent.title,
          },
          title: "Evento restaurado",
        });
        setSyncStatus("Sincronizado");
      }
    } catch (error) {
      console.warn("No se pudo restaurar el evento", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "La restauración queda guardada en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      setSyncStatus("Modo local");
    }
  }

  async function permanentlyDeleteEvent(eventId: string) {
    if (!canModifySelectedTrash()) {
      return;
    }

    const deletedEventTitle =
      events.find((event) => event.id === eventId)?.title ?? "Evento";
    const nextEvents = events.filter((event) => event.id !== eventId);
    const nextTasks = eventTasks.filter((task) => task.eventId !== eventId);

    setEvents(nextEvents);
    setEventTasks(nextTasks);
    if (isPrivateSettingsAgenda) {
      await saveStoredEvents(nextEvents, selectedSettingsAgendaOwnerUserId);
      await saveStoredEventTasks(nextTasks, selectedSettingsAgendaOwnerUserId);
    }
    void playSettingsFeedback("warning");
    showAppToast({
      icon: "trash-outline",
      message: deletedEventTitle,
      title: "Evento eliminado definitivamente",
      variant: "danger",
    });
    setSyncStatus(selectedSettingsAgendaOwnerUserId ? "Sincronizando..." : "Modo local");

    try {
      if (selectedSettingsAgendaOwnerUserId) {
        const { error: deleteTasksError } = await supabase
          .from("agenda_event_tasks")
          .delete()
          .eq("event_id", eventId)
          .eq("user_id", selectedSettingsAgendaOwnerUserId)
          .filter(
            "agenda_id",
            selectedSettingsAgendaId ? "eq" : "is",
            selectedSettingsAgendaId,
          );

        if (deleteTasksError) {
          throw deleteTasksError;
        }

        const { error: deleteEventError } = await supabase
          .from("agenda_events")
          .delete()
          .eq("id", eventId)
          .eq("user_id", selectedSettingsAgendaOwnerUserId)
          .filter(
            "agenda_id",
            selectedSettingsAgendaId ? "eq" : "is",
            selectedSettingsAgendaId,
          );

        if (deleteEventError) {
          throw deleteEventError;
        }

        await recordSelectedSettingsAgendaActivity({
          action: "event_permanently_deleted",
          detail: `${deletedEventTitle} se ha eliminado definitivamente.`,
          entityId: eventId,
          entityType: "event",
          metadata: {
            eventTitle: deletedEventTitle,
          },
          title: "Evento eliminado definitivamente",
        });
        setSyncStatus("Sincronizado");
      }
    } catch (error) {
      console.warn("No se pudo eliminar definitivamente el evento", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "El cambio queda guardado en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      setSyncStatus("Modo local");
    }
  }

  async function restoreAllEventsFromTrash() {
    if (!canModifySelectedTrash()) {
      return;
    }

    if (deletedEvents.length === 0) {
      return;
    }

    const restoredEvents = deletedEvents.map((event) => ({
      ...event,
      deletedAt: undefined,
    }));
    const restoredById = new Map(
      restoredEvents.map((event) => [event.id, event]),
    );
    const nextEvents = events.map((event) =>
      restoredById.get(event.id) ?? event,
    );

    setEvents(nextEvents);
    if (isPrivateSettingsAgenda) {
      await saveStoredEvents(nextEvents, selectedSettingsAgendaOwnerUserId);
    }
    void playSettingsFeedback("success");
    showAppToast({
      icon: "return-down-back-outline",
      message: `${restoredEvents.length} eventos`,
      title: "Papelera restaurada",
      variant: "success",
    });
    setSyncStatus(selectedSettingsAgendaOwnerUserId ? "Sincronizando..." : "Modo local");

    try {
      if (selectedSettingsAgendaOwnerUserId) {
        await saveSupabaseEvents(
          restoredEvents,
          selectedSettingsAgendaOwnerUserId,
          selectedSettingsAgendaId,
        );
        await recordSelectedSettingsAgendaActivity({
          action: "trash_restored",
          detail:
            restoredEvents.length === 1
              ? "Se ha restaurado 1 evento desde la papelera."
              : `Se han restaurado ${restoredEvents.length} eventos desde la papelera.`,
          entityType: "trash",
          metadata: {
            restoredCount: restoredEvents.length,
          },
          title: "Papelera restaurada",
        });
        setSyncStatus("Sincronizado");
        if (isPrivateSettingsAgenda) {
          await saveStoredDataOwner(selectedSettingsAgendaOwnerUserId);
        }
      }
    } catch (error) {
      console.warn("No se pudo restaurar la papelera", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "La restauración queda guardada en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      setSyncStatus("Modo local");
    }
  }

  async function permanentlyDeleteAllTrashEvents() {
    if (!canModifySelectedTrash()) {
      return;
    }

    if (deletedEvents.length === 0) {
      return;
    }

    const deletedEventIds = deletedEvents.map((event) => event.id);
    const deletedEventIdSet = new Set(deletedEventIds);
    const nextEvents = events.filter((event) => !deletedEventIdSet.has(event.id));
    const nextTasks = eventTasks.filter(
      (task) => !deletedEventIdSet.has(task.eventId),
    );

    setEvents(nextEvents);
    setEventTasks(nextTasks);
    if (isPrivateSettingsAgenda) {
      await saveStoredEvents(nextEvents, selectedSettingsAgendaOwnerUserId);
      await saveStoredEventTasks(nextTasks, selectedSettingsAgendaOwnerUserId);
    }
    void playSettingsFeedback("warning");
    showAppToast({
      icon: "trash-outline",
      message: `${deletedEventIds.length} eventos`,
      title: "Papelera vaciada",
      variant: "danger",
    });
    setSyncStatus(selectedSettingsAgendaOwnerUserId ? "Sincronizando..." : "Modo local");

    try {
      if (selectedSettingsAgendaOwnerUserId) {
        const { error: deleteTasksError } = await supabase
          .from("agenda_event_tasks")
          .delete()
          .in("event_id", deletedEventIds)
          .eq("user_id", selectedSettingsAgendaOwnerUserId)
          .filter(
            "agenda_id",
            selectedSettingsAgendaId ? "eq" : "is",
            selectedSettingsAgendaId,
          );

        if (deleteTasksError) {
          throw deleteTasksError;
        }

        const { error: deleteEventsError } = await supabase
          .from("agenda_events")
          .delete()
          .in("id", deletedEventIds)
          .eq("user_id", selectedSettingsAgendaOwnerUserId)
          .filter(
            "agenda_id",
            selectedSettingsAgendaId ? "eq" : "is",
            selectedSettingsAgendaId,
          );

        if (deleteEventsError) {
          throw deleteEventsError;
        }

        await recordSelectedSettingsAgendaActivity({
          action: "trash_emptied",
          detail:
            deletedEventIds.length === 1
              ? "Se ha eliminado definitivamente 1 evento de la papelera."
              : `Se han eliminado definitivamente ${deletedEventIds.length} eventos de la papelera.`,
          entityType: "trash",
          metadata: {
            deletedCount: deletedEventIds.length,
          },
          title: "Papelera vaciada",
        });
        setSyncStatus("Sincronizado");
      }
    } catch (error) {
      console.warn("No se pudo vaciar la papelera", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "El cambio queda guardado en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      setSyncStatus("Modo local");
    }
  }

  function confirmPermanentlyDeleteEvent(eventId: string) {
    if (!canModifySelectedTrash()) {
      return;
    }

    const event = events.find((item) => item.id === eventId);
    const agendaLabel = selectedSettingsAgendaScope?.label ?? "esta agenda";
    const message = `Esta acción eliminará ${event?.title ?? "este evento"} para siempre solo en ${agendaLabel}. No se podrá deshacer.`;

    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (window.confirm(`Eliminar definitivamente\n\n${message}`)) {
        void permanentlyDeleteEvent(eventId);
      }
      return;
    }

    Alert.alert("Eliminar definitivamente", message, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: () => {
          void permanentlyDeleteEvent(eventId);
        },
      },
    ]);
  }

  function confirmEmptyTrash() {
    if (!canModifySelectedTrash()) {
      return;
    }

    if (deletedEvents.length === 0) {
      return;
    }

    const agendaLabel = selectedSettingsAgendaScope?.label ?? "esta agenda";
    const message = `Se eliminarán definitivamente ${deletedEvents.length} eventos y sus tareas solo en ${agendaLabel}. No se podrá deshacer.`;

    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (window.confirm(`Vaciar papelera\n\n${message}`)) {
        void permanentlyDeleteAllTrashEvents();
      }
      return;
    }

    Alert.alert("Vaciar papelera", message, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Vaciar",
        style: "destructive",
        onPress: () => {
          void permanentlyDeleteAllTrashEvents();
        },
      },
    ]);
  }

  async function createBackupPayload(): Promise<AgendaBackup> {
    let backupCategories = categories;
    let backupEvents = events;
    let backupTasks = eventTasks;
    let backupTemplates = eventTemplates;
    let backupHabits = habits;

    try {
      if (userId) {
        const [
          remoteCategories,
          remoteEvents,
          remoteTasks,
          remoteTemplates,
          remoteHabits,
        ] = await Promise.all([
            loadSupabaseCategories(userId),
            loadSupabaseEvents(userId),
            loadSupabaseEventTasks(userId),
            loadSupabaseEventTemplates(userId),
            loadSupabaseHabits(userId),
          ]);

        backupCategories = await ensureDefaultCategories(
          remoteCategories.length > 0 ? remoteCategories : backupCategories,
        );
        backupEvents = remoteEvents.length > 0 ? remoteEvents : backupEvents;
        backupTasks = remoteTasks.length > 0 ? remoteTasks : backupTasks;
        backupTemplates =
          remoteTemplates.length > 0 ? remoteTemplates : backupTemplates;
        backupHabits = remoteHabits.length > 0 ? remoteHabits : backupHabits;
      }
    } catch (error) {
      console.warn("No se pudo refrescar Supabase para la copia", error);
      setBackupStatus("Exportando la copia local disponible.");
    }

    return {
      app: "agenda-app",
      data: {
        categories: await ensureDefaultCategories(backupCategories),
        eventTasks: backupTasks,
        events: backupEvents,
        habits: await ensureDefaultHabits(backupHabits),
        templates: await ensureDefaultEventTemplates(backupTemplates),
      },
      exportedAt: new Date().toISOString(),
      version: 1,
    };
  }

  async function exportBackup() {
    if (isBackupBusy) {
      return;
    }

    setIsBackupBusy(true);
    setBackupStatus("Preparando copia...");

    try {
      const backup = await createBackupPayload();
      const fileName = createBackupFileName();
      const serializedBackup = JSON.stringify(backup, null, 2);

      if (Platform.OS === "web") {
        const didDownload = downloadTextFileOnWeb(fileName, serializedBackup);

        if (!didDownload) {
          throw new Error("No se pudo iniciar la descarga web.");
        }
      } else {
        const backupFile = new File(Paths.cache, fileName);
        backupFile.create({ intermediates: true, overwrite: true });
        backupFile.write(serializedBackup);

        const canShare = await Sharing.isAvailableAsync();

        if (!canShare) {
          throw new Error("El sistema no permite compartir archivos.");
        }

        await Sharing.shareAsync(backupFile.uri, {
          dialogTitle: "Exportar copia de agenda",
          mimeType: "application/json",
          UTI: "public.json",
        });
      }

      setBackupStatus(
        `Copia lista: ${backup.data.events.length} eventos, ${backup.data.eventTasks.length} tareas y ${backup.data.habits?.length ?? 0} hábitos.`,
      );
      showAppToast({
        icon: "download-outline",
        message: `${backup.data.events.length} eventos · ${backup.data.habits?.length ?? 0} hábitos`,
        title: "Copia exportada",
        variant: "success",
      });
    } catch (error) {
      console.warn("No se pudo exportar la copia de seguridad", error);
      setBackupStatus("No se pudo exportar la copia.");
      showAppToast({
        icon: "alert-circle-outline",
        message: "Revisa el archivo o los permisos del dispositivo.",
        title: "No se pudo exportar",
        variant: "danger",
      });
    } finally {
      setIsBackupBusy(false);
    }
  }

  function confirmApplyBackup(backup: AgendaBackup) {
    const message = `Se reemplazaran los datos actuales por ${backup.data.events.length} eventos, ${backup.data.eventTasks.length} tareas y ${backup.data.habits?.length ?? 0} hábitos.`;

    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (window.confirm(`Importar copia de seguridad\n\n${message}`)) {
        void applyBackup(backup);
      }
      return;
    }

    Alert.alert("Importar copia", message, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Importar",
        style: "destructive",
        onPress: () => {
          void applyBackup(backup);
        },
      },
    ]);
  }

  async function importBackup() {
    if (isBackupBusy) {
      return;
    }

    setIsBackupBusy(true);
    setBackupStatus("Leyendo archivo...");

    try {
      const result = await DocumentPicker.getDocumentAsync({
        base64: false,
        copyToCacheDirectory: true,
        multiple: false,
        type: ["application/json", "text/plain"],
      });

      if (result.canceled || result.assets.length === 0) {
        setBackupStatus("");
        setIsBackupBusy(false);
        return;
      }

      const backupText = await readBackupAssetText(result.assets[0]);
      const backup = normalizeAgendaBackup(JSON.parse(backupText));

      if (!backup) {
        throw new Error("El archivo no tiene el formato de la agenda.");
      }

      setIsBackupBusy(false);
      confirmApplyBackup(backup);
    } catch (error) {
      console.warn("No se pudo leer la copia de seguridad", error);
      setBackupStatus("No se pudo leer ese archivo.");
      showAppToast({
        icon: "alert-circle-outline",
        message: "El archivo no parece una copia válida de Agenda.",
        title: "No se pudo importar",
        variant: "danger",
      });
      setIsBackupBusy(false);
    }
  }

  async function applyBackup(backup: AgendaBackup) {
    setIsBackupBusy(true);
    setBackupStatus("Importando copia...");
    setSyncStatus(userId ? "Sincronizando..." : "Modo local");

    const nextCategories = await ensureDefaultCategories(
      backup.data.categories,
    );
    const nextTemplates = await ensureDefaultEventTemplates(
      backup.data.templates,
    );
    const nextHabits = await ensureDefaultHabits(
      backup.data.habits ?? createDefaultHabits(),
    );
    const categoriesById = nextCategories.reduce(
      (categoryMap, category) => ({
        ...categoryMap,
        [category.id]: category,
      }),
      {} as Record<string, AgendaCategory>,
    );
    const fallbackCategory = getFallbackCategory(nextCategories);
    const nextEvents = backup.data.events.map((event) => {
      const eventCategory = categoriesById[event.category] ?? fallbackCategory;

      return {
        ...event,
        category: eventCategory.id,
        color: eventCategory.color,
        tone: eventCategory.tone,
      };
    });
    const eventIds = new Set(nextEvents.map((event) => event.id));
    const nextTasks = backup.data.eventTasks.filter((task) =>
      eventIds.has(task.eventId),
    );

    try {
      if (userId) {
        await replaceSupabaseBackupData(
          nextCategories,
          nextEvents,
          nextTasks,
          nextTemplates,
          nextHabits,
          userId,
        );
      }

      await saveStoredCategories(nextCategories, userId);
      await saveStoredEvents(nextEvents, userId);
      await saveStoredEventTasks(nextTasks, userId);
      await saveStoredEventTemplates(nextTemplates, userId);
      await saveStoredHabits(nextHabits, userId);
      if (userId) {
        await saveStoredDataOwner(userId);
        await markSettingsSyncClean(userId);
      }
      setCategories(nextCategories);
      setEvents(nextEvents);
      setEventTasks(nextTasks);
      setEventTemplates(nextTemplates);
      setHabits(nextHabits);
      selectCategory(getFallbackCategory(nextCategories));
      startNewTemplate(getFallbackCategory(nextCategories).id);
      setSyncStatus(userId ? "Sincronizado" : "Modo local");
      setBackupStatus(
        `Copia importada: ${nextEvents.length} eventos, ${nextTasks.length} tareas y ${nextHabits.length} hábitos.`,
      );
      showAppToast({
        icon: "cloud-upload-outline",
        message: `${nextEvents.length} eventos · ${nextHabits.length} hábitos`,
        title: "Copia importada",
        variant: "success",
      });
    } catch (error) {
      console.warn("No se pudo importar la copia de seguridad", error);
      setSyncStatus("Modo local");
      setBackupStatus("No se pudo importar la copia.");
      showAppToast({
        icon: "alert-circle-outline",
        message: "No se han reemplazado los datos actuales.",
        title: "Importación cancelada",
        variant: "danger",
      });
    } finally {
      setIsBackupBusy(false);
    }
  }

  async function markSettingsSyncClean(targetUserId: string) {
    const syncedAt = new Date().toISOString();
    const nextSyncState: AgendaSyncState = {
      ...createEmptySyncState(),
      lastSyncedAt: syncedAt,
      updatedAt: syncedAt,
    };

    setAgendaSyncState(nextSyncState);
    await saveStoredSyncState(nextSyncState, targetUserId);
  }

  async function retryPendingLocalSync() {
    if (!userId) {
      showAppToast({
        icon: "lock-closed-outline",
        message: "Inicia sesión para subir los cambios guardados en local.",
        title: "Sin cuenta activa",
        variant: "warning",
      });
      return;
    }

    if (pendingSyncCount === 0 || isRetryingPendingSync) {
      return;
    }

    setIsRetryingPendingSync(true);
    setIsLoading(true);
    setSyncStatus("Sincronizando...");

    try {
      const shouldUseCurrentPrivateState =
        selectedSettingsAgendaScopeId === PERSONAL_SETTINGS_AGENDA_SCOPE_ID;
      const storedCategories = await loadStoredCategories(userId);
      const storedEvents = await loadStoredEvents(userId);
      const storedTasks = await loadStoredEventTasks(userId);
      const storedTemplates = await loadStoredEventTemplates(userId);
      const storedHabits = await loadStoredHabits(userId);
      const nextCategories = await ensureDefaultCategories(
        storedCategories ??
          (shouldUseCurrentPrivateState ? categories : createDefaultCategories()),
      );
      const nextTemplates = await ensureDefaultEventTemplates(
        storedTemplates ??
          (shouldUseCurrentPrivateState
            ? eventTemplates
            : createDefaultEventTemplates()),
      );
      const nextHabits = await ensureDefaultHabits(
        storedHabits ?? (shouldUseCurrentPrivateState ? habits : []),
      );
      const nextEvents =
        storedEvents ?? (shouldUseCurrentPrivateState ? events : []);
      const nextTasks =
        storedTasks ?? (shouldUseCurrentPrivateState ? eventTasks : []);

      await saveSupabaseCategories(nextCategories, userId);
      await saveSupabaseEventTemplates(nextTemplates, userId);
      await saveSupabaseHabits(nextHabits, userId);
      await saveSupabaseEvents(nextEvents, userId);
      await saveSupabaseEventTasks(nextTasks, userId);
      await saveStoredCategories(nextCategories, userId);
      await saveStoredEvents(nextEvents, userId);
      await saveStoredEventTasks(nextTasks, userId);
      await saveStoredEventTemplates(nextTemplates, userId);
      await saveStoredHabits(nextHabits, userId);
      await saveStoredDataOwner(userId);
      await markSettingsSyncClean(userId);
      setSelectedSettingsAgendaScopeId(PERSONAL_SETTINGS_AGENDA_SCOPE_ID);
      setCategories(nextCategories);
      setEvents(nextEvents);
      setEventTasks(nextTasks);
      setEventTemplates(nextTemplates);
      setHabits(nextHabits);
      setSyncStatus("Sincronizado");
      void playSettingsFeedback("success");
      showAppToast({
        icon: "cloud-done-outline",
        message: "Los cambios locales ya están guardados en Supabase.",
        title: "Pendientes subidos",
        variant: "success",
      });
    } catch (error) {
      console.warn("No se pudieron subir los cambios pendientes", error);
      setSyncStatus("Cambios pendientes");
      void playSettingsFeedback("warning");
      showAppToast({
        icon: "cloud-offline-outline",
        message: "La copia local sigue protegida. Reintenta cuando haya conexiÃ³n.",
        title: "Sincronización pendiente",
        variant: "warning",
      });
    } finally {
      setIsRetryingPendingSync(false);
      setIsLoading(false);
    }
  }

  async function forceSyncLocalData() {
    if (!userId) {
      showAppToast({
        icon: "lock-closed-outline",
        message: "Inicia sesión para recargar la agenda desde Supabase.",
        title: "Sin sesión",
        variant: "warning",
      });
      return;
    }

    setIsLoading(true);
    setSyncStatus("Sincronizando...");

    try {
      await loadSettings(userId, { preferRemote: true });
      await markSettingsSyncClean(userId);
      showAppToast({
        icon: "cloud-done-outline",
        message: "Datos recargados desde Supabase.",
        title: "Agenda sincronizada",
        variant: "success",
      });
    } catch (error) {
      console.warn("No se pudo recargar la sincronización", error);
      setSyncStatus("Modo local");
      showAppToast({
        icon: "cloud-offline-outline",
        message: "No se han podido descargar los datos de Supabase.",
        title: "Sincronización pendiente",
        variant: "warning",
      });
    } finally {
      setIsLoading(false);
    }
  }

  async function clearLocalData() {
    setIsLoading(true);

    try {
      if (selectedSettingsAgendaOwnerUserId) {
        await loadSettings(userId, { preferRemote: true });
      } else {
        await clearLocalDataSnapshot();
        const nextCategories = createDefaultCategories();
        const nextTemplates = createDefaultEventTemplates();
        setCategories(nextCategories);
        setEvents([]);
        setEventTasks([]);
        setEventTemplates(nextTemplates);
        selectCategory(getFallbackCategory(nextCategories));
        startNewTemplate(getFallbackCategory(nextCategories).id);
        setSyncStatus("Modo local");
      }

      showAppToast({
        icon: "phone-portrait-outline",
        message: userId
          ? "Copia local renovada desde Supabase."
          : "Se ha eliminado la copia guardada en este móvil.",
        title: userId ? "Datos locales renovados" : "Datos locales limpios",
        variant: "success",
      });
    } catch (error) {
      console.warn("No se pudieron limpiar los datos locales", error);
      showAppToast({
        icon: "alert-circle-outline",
        message: "No se ha podido limpiar la copia local.",
        title: "Acción cancelada",
        variant: "danger",
      });
    } finally {
      setIsLoading(false);
    }
  }

  function confirmClearLocalData() {
    const message =
      "Esto borra solo la copia guardada en este móvil. No borra los datos de Supabase de tu cuenta.";

    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (window.confirm(`Limpiar datos locales\n\n${message}`)) {
        void clearLocalData();
      }
      return;
    }

    Alert.alert("Limpiar datos locales", message, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Limpiar",
        style: "destructive",
        onPress: () => {
          void clearLocalData();
        },
      },
    ]);
  }

  function getCategoryForEvent(event: StoredAgendaEvent) {
    return categoriesById[event.category] ?? getFallbackCategory(categories);
  }

  async function activateReminderPermissions() {
    if (Platform.OS === "web") {
      setReminderPermissionStatus("web");
      showAppToast({
        icon: "phone-portrait-outline",
        message: "Los avisos nativos se activan desde Expo Go o la app instalada.",
        title: "No disponible en web",
        variant: "info",
      });
      return false;
    }

    setIsReminderBusy(true);

    try {
      const granted = await requestReminderPermissions();
      setReminderPermissionStatus(granted ? "granted" : "denied");
      await playSettingsFeedback(granted ? "success" : "warning");
      showAppToast({
        icon: granted ? "notifications-outline" : "alert-circle-outline",
        message: granted
          ? "Ya puedes programar avisos para tus eventos."
          : "El permiso sigue desactivado en el móvil.",
        title: granted ? "Recordatorios activos" : "Permiso pendiente",
        variant: granted ? "success" : "warning",
      });
      return granted;
    } finally {
      setIsReminderBusy(false);
    }
  }

  async function sendTestReminder() {
    if (Platform.OS === "web") {
      showAppToast({
        icon: "phone-portrait-outline",
        message: "La prueba de aviso necesita Expo Go o una app instalada.",
        title: "Prueba no disponible",
        variant: "info",
      });
      return;
    }

    setIsReminderBusy(true);

    try {
      const granted = await requestReminderPermissions();
      setReminderPermissionStatus(granted ? "granted" : "denied");

      if (!granted) {
        showAppToast({
          icon: "alert-circle-outline",
          message: "Activa el permiso para enviar una prueba.",
          title: "Permiso pendiente",
          variant: "warning",
        });
        return;
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Recordatorio de prueba",
          body: "Los avisos de Agenda funcionan correctamente.",
          sound: "default",
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(Date.now() + 3000),
        },
      });
      await playSettingsFeedback("success");
      showAppToast({
        icon: "notifications-outline",
        message: "Te llegará en unos segundos.",
        title: "Prueba enviada",
        variant: "success",
      });
    } catch (error) {
      console.warn("No se pudo enviar el recordatorio de prueba", error);
      showAppToast({
        icon: "alert-circle-outline",
        message: "No se ha podido crear el aviso de prueba.",
        title: "Prueba pendiente",
        variant: "danger",
      });
    } finally {
      setIsReminderBusy(false);
    }
  }

  async function rescheduleEventReminders() {
    if (!canEditSelectedSettingsAgenda) {
      showAppToast({
        icon: "lock-closed-outline",
        message: "No tienes permiso para reprogramar avisos en esta agenda.",
        title: "Solo ver",
        variant: "warning",
      });
      return;
    }

    if (Platform.OS === "web") {
      showAppToast({
        icon: "phone-portrait-outline",
        message: "La programación de avisos locales necesita Expo Go o la app instalada.",
        title: "No disponible en web",
        variant: "info",
      });
      return;
    }

    setIsReminderBusy(true);

    try {
      const granted = await requestReminderPermissions();
      setReminderPermissionStatus(granted ? "granted" : "denied");

      if (!granted) {
        showAppToast({
          icon: "alert-circle-outline",
          message: "Activa las notificaciones para reprogramar recordatorios.",
          title: "Permiso pendiente",
          variant: "warning",
        });
        return;
      }

      let scheduledCount = 0;
      const nextEvents = await Promise.all(
        events.map(async (event) => {
          await cancelStoredEventNotification(event.notificationId);

          if (event.deletedAt || event.completed || !getNotificationDate(event)) {
            return { ...event, notificationId: undefined };
          }

          const notificationId = await scheduleStoredEventNotification(
            event,
            getCategoryForEvent(event),
          );

          if (notificationId) {
            scheduledCount += 1;
          }

          return { ...event, notificationId };
        }),
      );

      setEvents(nextEvents);
      if (isPrivateSettingsAgenda) {
        await saveStoredEvents(nextEvents, selectedSettingsAgendaOwnerUserId);
      }

      if (selectedSettingsAgendaOwnerUserId) {
        await saveSupabaseEvents(
          nextEvents,
          selectedSettingsAgendaOwnerUserId,
          selectedSettingsAgendaId,
        );
        await recordSelectedSettingsAgendaActivity({
          action: "reminders_rescheduled",
          detail:
            scheduledCount === 1
              ? "Se ha reprogramado 1 recordatorio local."
              : `Se han reprogramado ${scheduledCount} recordatorios locales.`,
          entityType: "reminder",
          metadata: {
            scheduledCount,
          },
          title: "Recordatorios actualizados",
        });
      }

      await playSettingsFeedback("success");
      showAppToast({
        icon: "alarm-outline",
        message:
          scheduledCount === 1
            ? "1 recordatorio ha quedado preparado."
            : `${scheduledCount} recordatorios han quedado preparados.`,
        title: "Recordatorios actualizados",
        variant: "success",
      });
    } catch (error) {
      console.warn("No se pudieron reprogramar los recordatorios", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "No se han podido guardar los nuevos avisos.",
        title: "Reprogramación pendiente",
        variant: "danger",
      });
    } finally {
      setIsReminderBusy(false);
    }
  }

  async function signOut() {
    setIsLoading(true);
    await supabase.auth.signOut();
    setSession(null);
    setSyncStatus("Modo local");
    setEvents([]);
    setEventTasks([]);
    setCategories(createDefaultCategories());
    setEventTemplates(createDefaultEventTemplates());
    showAppToast({
      icon: "log-out-outline",
      title: "Sesión cerrada",
      variant: "info",
    });
    setIsLoading(false);
  }

  function confirmSignOut() {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (window.confirm("¿Cerrar sesión en esta agenda?")) {
        void signOut();
      }
      return;
    }

    Alert.alert("Cerrar sesión", "¿Quieres cerrar sesión en esta agenda?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Cerrar sesión",
        style: "destructive",
        onPress: () => {
          void signOut();
        },
      },
    ]);
  }

  function renderSettingsAgendaScopeSelector() {
    if (!session || settingsAgendaScopes.length <= 1) {
      return null;
    }

    return (
      <View style={styles.settingsScopePanel}>
        <View style={styles.settingsScopeHeader}>
          <View>
            <Text style={styles.sectionLabel}>Agenda</Text>
            <Text style={styles.settingsScopeTitle}>
              {selectedSettingsAgendaScope?.label ?? "Agenda privada"}
            </Text>
          </View>
          <View
            style={[
              styles.settingsScopeBadge,
              !canEditSelectedSettingsAgenda && styles.settingsScopeBadgeReadOnly,
            ]}
          >
            <Text
              style={[
                styles.settingsScopeBadgeText,
                !canEditSelectedSettingsAgenda &&
                  styles.settingsScopeBadgeTextReadOnly,
              ]}
            >
              {getSettingsAgendaScopeRoleLabel(selectedSettingsAgendaScope)}
            </Text>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.settingsScopeStrip}>
            {settingsAgendaScopes.map((scope) => {
              const isSelected = selectedSettingsAgendaScope?.id === scope.id;

              return (
                <Pressable
                  key={scope.id}
                  accessibilityRole="button"
                  style={[
                    styles.settingsScopeChip,
                    isSelected && {
                      backgroundColor: scope.color,
                      borderColor: scope.color,
                    },
                  ]}
                  onPress={() => {
                    setSelectedSettingsAgendaScopeId(scope.id);
                    void playSettingsFeedback("selection");
                  }}
                >
                  <Text
                    style={[
                      styles.settingsScopeChipText,
                      isSelected && styles.settingsScopeChipTextSelected,
                    ]}
                    numberOfLines={1}
                  >
                    {scope.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
        <Text style={styles.settingsScopeDescription}>
          {selectedSettingsAgendaScope?.description ??
            "Elige qué agenda quieres gestionar."}
        </Text>
      </View>
    );
  }

  if (!hasLoadedSession) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingScreen}>
          <Ionicons
            name="settings-outline"
            size={34}
            color={primaryIconColor}
          />
          <Text style={styles.loadingText}>Cargando ajustes</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {mode === "main" ? (
          <>
            <View style={styles.header}>
              <View>
                <Text style={styles.kicker}>Configuración</Text>
                <Text style={styles.title}>Ajustes de la app</Text>
              </View>
            </View>

            <Text style={styles.subtitle}>
              {session
                ? "Gestiona plantillas, categorías, apariencia y datos de la agenda."
                : "Gestiona la apariencia de la app. Las categorías se desbloquean al iniciar sesión."}
            </Text>

            {session && firstReceivedShareInvite ? (
              <View style={styles.shareInboxBanner}>
                <View style={styles.shareInboxIcon}>
                  <Ionicons
                    name="mail-unread-outline"
                    size={22}
                    color="#FFFFFF"
                  />
                </View>
                <View style={styles.shareInboxBody}>
                  <Text style={styles.shareInboxKicker}>
                    {receivedShareInviteCount === 1
                      ? "Invitación pendiente"
                      : `${receivedShareInviteCount} invitaciones pendientes`}
                  </Text>
                  <Text style={styles.shareInboxTitle} numberOfLines={1}>
                    {firstReceivedShareInvite.agendaName}
                  </Text>
                  <Text style={styles.shareInboxText} numberOfLines={2}>
                    {firstReceivedShareInvite.ownerEmail || "Otra cuenta"} quiere
                    compartir una agenda contigo.
                  </Text>
                  <View style={styles.shareInboxActions}>
                    <Pressable
                      accessibilityLabel={`Aceptar invitación a ${firstReceivedShareInvite.agendaName}`}
                      accessibilityRole="button"
                      disabled={isSharingBusy}
                      style={[
                        styles.shareInboxPrimaryButton,
                        isSharingBusy && styles.disabledButton,
                      ]}
                      onPress={() => {
                        void acceptShareInvite(firstReceivedShareInvite.id);
                      }}
                    >
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={16}
                        color="#FFFFFF"
                      />
                      <Text style={styles.shareInboxPrimaryText}>
                        Aceptar
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityLabel="Ver invitaciones pendientes"
                      accessibilityRole="button"
                      style={styles.shareInboxSecondaryButton}
                      onPress={() => openSettingsRoute("sharing")}
                    >
                      <Text style={styles.shareInboxSecondaryText}>
                        Ver todas
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ) : null}

            {session ? (
              <View style={styles.panel}>
                <View style={styles.panelHeader}>
                  <View>
                    <Text style={styles.sectionLabel}>Accesos rápidos</Text>
                    <Text style={styles.panelTitle}>Organizar la agenda</Text>
                  </View>
                </View>

                <View style={styles.settingsLinkList}>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.settingsLinkItem}
                    onPress={() => openSettingsRoute("categories")}
                  >
                    <View style={styles.settingsLinkIcon}>
                      <Ionicons
                        name="pricetags-outline"
                        size={22}
                        color={primaryIconColor}
                      />
                    </View>
                    <View style={styles.trashItemBody}>
                      <Text style={styles.trashItemTitle} numberOfLines={1}>
                        Categorías
                      </Text>
                      <Text style={styles.trashItemMeta} numberOfLines={1}>
                        {categories.length} categorías con icono y color
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={mutedIconColor}
                    />
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    style={styles.settingsLinkItem}
                    onPress={() => openSettingsRoute("templates")}
                  >
                    <View style={styles.settingsLinkIcon}>
                      <Ionicons
                        name="albums-outline"
                        size={22}
                        color={primaryIconColor}
                      />
                    </View>
                    <View style={styles.trashItemBody}>
                      <Text style={styles.trashItemTitle} numberOfLines={1}>
                        Plantillas
                      </Text>
                      <Text style={styles.trashItemMeta} numberOfLines={1}>
                        {eventTemplates.length} atajos para crear eventos
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={mutedIconColor}
                    />
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    style={styles.settingsLinkItem}
                    onPress={() => openSettingsRoute("reminders")}
                  >
                    <View style={styles.settingsLinkIcon}>
                      <Ionicons
                        name="notifications-outline"
                        size={22}
                        color={primaryIconColor}
                      />
                    </View>
                    <View style={styles.trashItemBody}>
                      <Text style={styles.trashItemTitle} numberOfLines={1}>
                        Recordatorios
                      </Text>
                      <Text style={styles.trashItemMeta} numberOfLines={1}>
                        {reminderPermissionLabel} · {reminderCandidatesLabel}
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={mutedIconColor}
                    />
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    style={styles.settingsLinkItem}
                    onPress={() => openSettingsRoute("sharing")}
                  >
                    <View style={styles.settingsLinkIcon}>
                      <Ionicons
                        name={
                          receivedShareInviteCount > 0
                            ? "mail-unread-outline"
                            : "people-outline"
                        }
                        size={22}
                        color={
                          receivedShareInviteCount > 0
                            ? "#E05D5D"
                            : primaryIconColor
                        }
                      />
                    </View>
                    <View style={styles.trashItemBody}>
                      <Text style={styles.trashItemTitle} numberOfLines={1}>
                        Agenda compartida
                      </Text>
                      <Text style={styles.trashItemMeta} numberOfLines={1}>
                        {receivedShareInviteCount > 0
                          ? `${receivedShareInviteCount} ${
                              receivedShareInviteCount === 1
                                ? "invitación pendiente"
                                : "invitaciones pendientes"
                            }`
                          : "Invita otra cuenta y gestiona accesos"}
                      </Text>
                    </View>
                    {receivedShareInviteCount > 0 ? (
                      <View style={styles.settingsLinkBadge}>
                        <Text style={styles.settingsLinkBadgeText}>
                          {receivedShareInviteCount > 9
                            ? "9+"
                            : receivedShareInviteCount}
                        </Text>
                      </View>
                    ) : null}
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={mutedIconColor}
                    />
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    style={styles.settingsLinkItem}
                    onPress={() => openSettingsRoute("trash")}
                  >
                    <View style={styles.settingsLinkIcon}>
                      <Ionicons
                        name={
                          deletedEvents.length === 0
                            ? "checkmark-circle-outline"
                            : "trash-outline"
                        }
                        size={22}
                        color={
                          deletedEvents.length === 0 ? "#3D8B7D" : "#B42318"
                        }
                      />
                    </View>
                    <View style={styles.trashItemBody}>
                      <Text style={styles.trashItemTitle} numberOfLines={1}>
                        Papelera
                      </Text>
                      <Text style={styles.trashItemMeta} numberOfLines={1}>
                        {deletedEvents.length === 0
                          ? "Sin eventos eliminados"
                          : `${deletedEvents.length} eventos eliminados`}
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={mutedIconColor}
                    />
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    style={styles.settingsLinkItem}
                    onPress={() => openSettingsRoute("tutorial")}
                  >
                    <View style={styles.settingsLinkIcon}>
                      <Ionicons
                        name="help-circle-outline"
                        size={22}
                        color={primaryIconColor}
                      />
                    </View>
                    <View style={styles.trashItemBody}>
                      <Text style={styles.trashItemTitle} numberOfLines={1}>
                        Guía rápida
                      </Text>
                      <Text style={styles.trashItemMeta} numberOfLines={1}>
                        Primeros pasos y funciones clave
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={mutedIconColor}
                    />
                  </Pressable>
                </View>
              </View>
            ) : null}

            <View style={styles.panel}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{
                  expanded: openSettingsSections.appearance,
                }}
                style={styles.collapsibleHeader}
                onPress={() => toggleSettingsSection("appearance")}
              >
                <View>
                  <Text style={styles.sectionLabel}>Apariencia</Text>
                  <Text style={styles.panelTitle}>Tema de la app</Text>
                </View>
                <View style={styles.collapsibleHeaderActions}>
                  <View style={styles.themeStatusBadge}>
                    <Ionicons
                      name={
                        resolvedTheme === "dark"
                          ? "moon-outline"
                          : "sunny-outline"
                      }
                      size={16}
                      color={resolvedTheme === "dark" ? "#A7C7FF" : "#D28A2E"}
                    />
                    <Text style={styles.themeStatusText}>
                      {resolvedTheme === "dark" ? "Oscuro" : "Claro"}
                    </Text>
                  </View>
                  <Ionicons
                    name={
                      openSettingsSections.appearance
                        ? "chevron-up"
                        : "chevron-down"
                    }
                    size={21}
                    color={mutedIconColor}
                  />
                </View>
              </Pressable>

              {openSettingsSections.appearance ? (
                <View style={styles.collapsibleContent}>
                  <View style={styles.themeOptionsRow}>
                    {THEME_OPTIONS.map((option) => {
                      const isSelected = preference === option.value;

                      return (
                        <Pressable
                          key={option.value}
                          style={[
                            styles.themeOption,
                            isSelected && styles.themeOptionSelected,
                          ]}
                          onPress={() => setPreference(option.value)}
                        >
                          <Ionicons
                            name={option.icon}
                            size={20}
                            color={isSelected ? "#FFFFFF" : primaryIconColor}
                          />
                          <Text
                            style={[
                              styles.themeOptionTitle,
                              isSelected && styles.themeOptionTitleSelected,
                            ]}
                          >
                            {option.label}
                          </Text>
                          <Text
                            style={[
                              styles.themeOptionText,
                              isSelected && styles.themeOptionTextSelected,
                            ]}
                            numberOfLines={1}
                          >
                            {option.description}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}
            </View>
          </>
        ) : null}

        {session ? (
          mode === "trash" ? (
            <View style={styles.panel}>
              <View style={styles.trashViewHeader}>
                <Pressable
                  accessibilityLabel="Volver a ajustes"
                  style={styles.secondaryButton}
                  onPress={closeSettingsScreen}
                >
                  <Ionicons name="chevron-back" size={18} color={primaryIconColor} />
                  <Text style={styles.secondaryButtonText}>Ajustes</Text>
                </Pressable>
                <View style={styles.trashCountBadge}>
                  <Text style={styles.trashCountText}>
                    {deletedEvents.length}
                  </Text>
                </View>
              </View>

              {renderSettingsAgendaScopeSelector()}

              <View style={styles.trashViewTitleBlock}>
                <Text style={styles.sectionLabel}>Papelera</Text>
                <Text style={styles.panelTitle}>Eventos eliminados</Text>
                <Text style={styles.trashViewText}>
                  Mostrando solo la papelera de{" "}
                  {selectedSettingsAgendaScope?.label ?? "Agenda privada"}.
                </Text>
                {!canEditSelectedSettingsAgenda ? (
                  <View style={styles.trashScopeNotice}>
                    <Ionicons
                      name="lock-closed-outline"
                      size={17}
                      color="#D28A2E"
                    />
                    <Text style={styles.trashScopeNoticeText}>
                      Esta agenda es de solo lectura. Puedes revisar los eventos,
                      pero no restaurarlos ni borrarlos.
                    </Text>
                  </View>
                ) : null}
              </View>

              {deletedEvents.length > 0 ? (
                <View style={styles.trashBulkActions}>
                  <Pressable
                    disabled={!canEditSelectedSettingsAgenda}
                    style={[
                      styles.secondaryButton,
                      !canEditSelectedSettingsAgenda && styles.disabledButton,
                    ]}
                    onPress={() => {
                      void restoreAllEventsFromTrash();
                    }}
                  >
                    <Ionicons
                      name="return-down-back-outline"
                      size={18}
                      color={primaryIconColor}
                    />
                    <Text style={styles.secondaryButtonText}>
                      Restaurar todo
                    </Text>
                  </Pressable>
                  <Pressable
                    disabled={!canEditSelectedSettingsAgenda}
                    style={[
                      styles.deleteButton,
                      !canEditSelectedSettingsAgenda && styles.disabledButton,
                    ]}
                    onPress={confirmEmptyTrash}
                  >
                    <Ionicons name="trash-outline" size={18} color="#B42318" />
                    <Text style={styles.deleteButtonText}>Vaciar</Text>
                  </Pressable>
                </View>
              ) : null}

              {deletedEvents.length === 0 ? (
                <View style={styles.emptySettingsBox}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={22}
                    color="#3D8B7D"
                  />
                  <Text style={styles.emptySettingsText}>
                    No hay eventos en la papelera de{" "}
                    {selectedSettingsAgendaScope?.label ?? "esta agenda"}.
                  </Text>
                </View>
              ) : (
                <View style={styles.trashList}>
                  {deletedEvents.map((event) => (
                    <View key={event.id} style={styles.trashItem}>
                      <View style={styles.trashItemBody}>
                        <Text style={styles.trashItemTitle} numberOfLines={1}>
                          {event.title}
                        </Text>
                        <Text style={styles.trashItemMeta} numberOfLines={1}>
                          {event.dateKey} · {event.startTime}
                        </Text>
                      </View>
                      <Pressable
                        disabled={!canEditSelectedSettingsAgenda}
                        style={[
                          styles.trashRestoreButton,
                          !canEditSelectedSettingsAgenda && styles.disabledButton,
                        ]}
                        onPress={() => {
                          void restoreEventFromTrash(event.id);
                        }}
                      >
                        <Text style={styles.trashRestoreButtonText}>
                          Restaurar
                        </Text>
                      </Pressable>
                      <Pressable
                        disabled={!canEditSelectedSettingsAgenda}
                        style={[
                          styles.trashDeleteButton,
                          !canEditSelectedSettingsAgenda && styles.disabledButton,
                        ]}
                        onPress={() => {
                          confirmPermanentlyDeleteEvent(event.id);
                        }}
                      >
                        <Ionicons name="close" size={17} color="#B42318" />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ) : (
            <>
            {mode === "main" ? (
              <>
            <View style={styles.dataPanel}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: openSettingsSections.data }}
                style={styles.collapsibleHeader}
                onPress={() => toggleSettingsSection("data")}
              >
                <View>
                  <Text style={styles.sectionLabel}>Datos</Text>
                  <Text style={styles.panelTitle}>Estado de la agenda</Text>
                </View>
                <View style={styles.collapsibleHeaderActions}>
                  <Text style={styles.collapsibleSummaryText}>
                    {activeEvents.length} eventos
                  </Text>
                  <Ionicons
                    name={
                      openSettingsSections.data
                        ? "chevron-up"
                        : "chevron-down"
                    }
                    size={21}
                    color={mutedIconColor}
                  />
                </View>
              </Pressable>

              {openSettingsSections.data ? (
                <View style={styles.collapsibleContent}>
                  <View style={styles.summaryGrid}>
                    <View style={styles.summaryCard}>
                      <Text style={styles.summaryValue}>{activeEvents.length}</Text>
                      <Text style={styles.summaryLabel}>Eventos</Text>
                    </View>
                    <View style={styles.summaryCard}>
                      <Text style={styles.summaryValue}>{eventTasks.length}</Text>
                      <Text style={styles.summaryLabel}>Tareas</Text>
                    </View>
                    <View style={styles.summaryCard}>
                      <Text style={styles.summaryValue}>{categories.length}</Text>
                      <Text style={styles.summaryLabel}>Categorías</Text>
                    </View>
                  </View>

                  <View style={styles.backupBox}>
                    <View style={styles.backupHeader}>
                      <View style={styles.backupIcon}>
                        <Ionicons
                          name="archive-outline"
                          size={21}
                          color={primaryIconColor}
                        />
                      </View>
                      <View style={styles.backupTextBlock}>
                        <Text style={styles.backupTitle}>Copia de seguridad</Text>
                        <Text style={styles.backupText}>
                          Exporta o restaura eventos, tareas, categorías,
                          plantillas y hábitos.
                        </Text>
                      </View>
                    </View>

                    <View style={styles.backupActions}>
                      <Pressable
                        disabled={isBackupBusy || isLoading}
                        style={[
                          styles.backupButton,
                          (isBackupBusy || isLoading) && styles.disabledButton,
                        ]}
                        onPress={() => {
                          void exportBackup();
                        }}
                      >
                        <Ionicons
                          name="download-outline"
                          size={18}
                          color={primaryIconColor}
                        />
                        <Text style={styles.backupButtonText}>Exportar JSON</Text>
                      </Pressable>
                      <Pressable
                        disabled={isBackupBusy || isLoading}
                        style={[
                          styles.backupButton,
                          styles.backupImportButton,
                          (isBackupBusy || isLoading) && styles.disabledButton,
                        ]}
                        onPress={() => {
                          void importBackup();
                        }}
                      >
                        <Ionicons
                          name="cloud-upload-outline"
                          size={18}
                          color="#FFFFFF"
                        />
                        <Text style={styles.backupImportButtonText}>
                          Importar copia
                        </Text>
                      </Pressable>
                    </View>

                    {backupStatus ? (
                      <Text style={styles.backupStatus}>{backupStatus}</Text>
                    ) : null}
                  </View>
                </View>
              ) : null}
            </View>

            <View style={styles.syncHealthPanel}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: openSettingsSections.account }}
                style={styles.collapsibleHeader}
                onPress={() => toggleSettingsSection("account")}
              >
                <View
                  style={[
                    styles.syncHealthIcon,
                    { backgroundColor: `${syncColor}22` },
                  ]}
                >
                  <Ionicons
                    name={session ? syncIcon : "lock-closed-outline"}
                    size={22}
                    color={session ? syncColor : primaryIconColor}
                  />
                </View>
                <View style={styles.syncHealthTitleBlock}>
                  <Text style={styles.sectionLabel}>Sincronización</Text>
                  <Text style={styles.syncHealthTitle} numberOfLines={1}>
                    {session ? userEmail : "Sesión no iniciada"}
                  </Text>
                  <Text style={styles.syncHealthText}>
                    {session
                      ? syncCenterText
                      : "Inicia sesión desde Inicio para activar Supabase."}
                  </Text>
                </View>
                <Ionicons
                  name={
                    openSettingsSections.account
                      ? "chevron-up"
                      : "chevron-down"
                  }
                  size={21}
                  color={mutedIconColor}
                />
              </Pressable>

              {openSettingsSections.account ? (
                <View style={styles.collapsibleContent}>
                  <View style={styles.syncCenterCard}>
                    <View
                      style={[
                        styles.syncCenterCardIcon,
                        { backgroundColor: `${syncColor}22` },
                      ]}
                    >
                      <Ionicons
                        name={hasPendingSync ? "cloud-upload-outline" : syncIcon}
                        size={22}
                        color={syncColor}
                      />
                    </View>
                    <View style={styles.syncCenterCardBody}>
                      <Text style={styles.syncCenterCardTitle}>
                        {syncCenterTitle}
                      </Text>
                      <Text style={styles.syncCenterCardText}>
                        {syncCenterText}
                      </Text>
                    </View>
                  </View>

                  {hasPendingSync ? (
                    <View style={styles.syncPendingList}>
                      {pendingSyncItems.map((item) => (
                        <View key={item.area} style={styles.syncPendingRow}>
                          <Text style={styles.syncPendingRowLabel}>
                            {item.label}
                          </Text>
                          <Text style={styles.syncPendingRowCount}>
                            {item.count}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  <View style={styles.syncHealthRows}>
                    <View style={styles.syncHealthRow}>
                      <Text style={styles.syncHealthLabel}>Estado</Text>
                      <Text style={[styles.syncHealthValue, { color: syncColor }]}>
                        {syncStatus}
                      </Text>
                    </View>
                    <View style={styles.syncHealthRow}>
                      <Text style={styles.syncHealthLabel}>Última sync</Text>
                      <Text style={styles.syncHealthValue} numberOfLines={1}>
                        {lastSyncLabel}
                      </Text>
                    </View>
                    <View style={styles.syncHealthRow}>
                      <Text style={styles.syncHealthLabel}>En este móvil</Text>
                      <Text style={styles.syncHealthValue} numberOfLines={1}>
                        {localDataSummary}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.syncHealthActions}>
                    <Pressable
                      disabled={!session || isLoading || isRetryingPendingSync}
                      style={[
                        styles.syncHealthPrimaryButton,
                        (!session || isLoading || isRetryingPendingSync) &&
                          styles.disabledButton,
                      ]}
                      onPress={() => {
                        if (hasPendingSync) {
                          void retryPendingLocalSync();
                          return;
                        }

                        void forceSyncLocalData();
                      }}
                    >
                      <Ionicons
                        name={
                          hasPendingSync
                            ? "cloud-upload-outline"
                            : "refresh-outline"
                        }
                        size={17}
                        color="#FFFFFF"
                      />
                      <Text style={styles.syncHealthPrimaryText}>
                        {isRetryingPendingSync
                          ? "Subiendo..."
                          : hasPendingSync
                            ? "Subir pendientes"
                            : "Recargar nube"}
                      </Text>
                    </Pressable>
                    <Pressable
                      disabled={isLoading}
                      style={[
                        styles.syncHealthSecondaryButton,
                        isLoading && styles.disabledButton,
                      ]}
                      onPress={confirmClearLocalData}
                    >
                      <Ionicons
                        name="phone-portrait-outline"
                        size={17}
                        color={primaryIconColor}
                      />
                      <Text style={styles.syncHealthSecondaryText}>
                        Limpiar local
                      </Text>
                    </Pressable>
                  <Pressable
                    disabled={isLoading}
                    style={[
                      styles.syncHealthDangerButton,
                      isLoading && styles.disabledButton,
                    ]}
                    onPress={confirmSignOut}
                  >
                    <Ionicons name="log-out-outline" size={17} color="#B42318" />
                    <Text style={styles.syncHealthDangerText}>Salir</Text>
                  </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
              </>
            ) : null}

            {mode === "tutorial" ? (
              <>
            <View style={styles.subscreenHeader}>
              <Pressable
                accessibilityLabel="Volver a ajustes"
                style={styles.secondaryButton}
                onPress={closeSettingsScreen}
              >
                <Ionicons name="chevron-back" size={18} color={primaryIconColor} />
                <Text style={styles.secondaryButtonText}>Ajustes</Text>
              </Pressable>
            </View>

            <View style={styles.panel}>
              <View style={styles.tutorialHero}>
                <View style={styles.tutorialHeroIcon}>
                  <Ionicons
                    name="help-circle-outline"
                    size={28}
                    color={primaryIconColor}
                  />
                </View>
                <View style={styles.tutorialHeroTextBlock}>
                  <Text style={styles.sectionLabel}>Guía rápida</Text>
                  <Text style={styles.panelTitle}>Primeros pasos</Text>
                  <Text style={styles.tutorialHeroText}>
                    Repasa las funciones importantes de la agenda cuando lo
                    necesites.
                  </Text>
                </View>
              </View>

              <View style={styles.tutorialStepList}>
                {TUTORIAL_STEPS.map((step, index) => (
                  <View key={step.title} style={styles.tutorialStepCard}>
                    <View
                      style={[
                        styles.tutorialStepIcon,
                        { backgroundColor: `${step.accentColor}22` },
                      ]}
                    >
                      <Ionicons
                        name={step.icon}
                        size={21}
                        color={step.accentColor}
                      />
                    </View>
                    <View style={styles.tutorialStepBody}>
                      <Text style={styles.tutorialStepIndex}>
                        Paso {index + 1}
                      </Text>
                      <Text style={styles.tutorialStepTitle}>
                        {step.title}
                      </Text>
                      <Text style={styles.tutorialStepText}>{step.text}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
              </>
            ) : null}

            {mode === "reminders" ? (
              <>
            <View style={styles.subscreenHeader}>
              <Pressable
                accessibilityLabel="Volver a ajustes"
                style={styles.secondaryButton}
                onPress={closeSettingsScreen}
              >
                <Ionicons name="chevron-back" size={18} color={primaryIconColor} />
                <Text style={styles.secondaryButtonText}>Ajustes</Text>
              </Pressable>
            </View>

            {renderSettingsAgendaScopeSelector()}

            <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <View>
                  <Text style={styles.sectionLabel}>Recordatorios</Text>
                  <Text style={styles.panelTitle}>Centro de avisos</Text>
                </View>
                <View style={styles.themeStatusBadge}>
                  <Ionicons
                    name={
                      reminderPermissionStatus === "granted"
                        ? "notifications-outline"
                        : "notifications-off-outline"
                    }
                    size={16}
                    color={
                      reminderPermissionStatus === "granted"
                        ? "#3D8B7D"
                        : "#D28A2E"
                    }
                  />
                  <Text style={styles.themeStatusText}>
                    {reminderPermissionLabel}
                  </Text>
                </View>
              </View>

              <View style={styles.reminderInfoBox}>
                <View style={styles.reminderInfoIcon}>
                  <Ionicons
                    name="alarm-outline"
                    size={24}
                    color={primaryIconColor}
                  />
                </View>
                <View style={styles.reminderInfoBody}>
                  <Text style={styles.reminderInfoTitle}>
                    {reminderPermissionLabel}
                  </Text>
                  <Text style={styles.reminderInfoText}>
                    {reminderPermissionText}
                  </Text>
                </View>
              </View>

              <View style={styles.summaryGrid}>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryValue}>
                    {reminderCandidates.length}
                  </Text>
                  <Text style={styles.summaryLabel}>Por programar</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryValue}>
                    {scheduledReminderCount}
                  </Text>
                  <Text style={styles.summaryLabel}>Guardados</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryValue}>
                    {eventsWithReminderCount}
                  </Text>
                  <Text style={styles.summaryLabel}>Con aviso</Text>
                </View>
              </View>

              <View style={styles.reminderPreviewBox}>
                <View style={styles.backupHeader}>
                  <View style={styles.backupIcon}>
                    <Ionicons
                      name={
                        nextReminderCandidate
                          ? "notifications-outline"
                          : "checkmark-circle-outline"
                      }
                      size={21}
                      color={nextReminderCandidate ? primaryIconColor : "#3D8B7D"}
                    />
                  </View>
                  <View style={styles.backupTextBlock}>
                    <Text style={styles.backupTitle}>
                      {nextReminderCandidate
                        ? nextReminderCandidate.event.title
                        : "Sin avisos pendientes"}
                    </Text>
                    <Text style={styles.backupText}>
                      {nextReminderCandidate
                        ? REMINDER_CENTER_DATE_FORMATTER.format(
                            nextReminderCandidate.notificationDate,
                          )
                        : "Los próximos eventos con aviso aparecerán aquí."}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.reminderActions}>
                <Pressable
                  disabled={isReminderBusy}
                  style={[
                    styles.syncHealthPrimaryButton,
                    isReminderBusy && styles.disabledButton,
                  ]}
                  onPress={() => {
                    void activateReminderPermissions();
                  }}
                >
                  <Ionicons name="shield-checkmark-outline" size={17} color="#FFFFFF" />
                  <Text style={styles.syncHealthPrimaryText}>
                    Activar permisos
                  </Text>
                </Pressable>

                <Pressable
                  disabled={isReminderBusy}
                  style={[
                    styles.syncHealthSecondaryButton,
                    isReminderBusy && styles.disabledButton,
                  ]}
                  onPress={() => {
                    void sendTestReminder();
                  }}
                >
                  <Ionicons
                    name="paper-plane-outline"
                    size={17}
                    color={primaryIconColor}
                  />
                  <Text style={styles.syncHealthSecondaryText}>
                    Enviar prueba
                  </Text>
                </Pressable>

                <Pressable
                  disabled={isReminderBusy || reminderCandidates.length === 0}
                  style={[
                    styles.syncHealthSecondaryButton,
                    (isReminderBusy || reminderCandidates.length === 0) &&
                      styles.disabledButton,
                  ]}
                  onPress={() => {
                    void rescheduleEventReminders();
                  }}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={17}
                    color={primaryIconColor}
                  />
                  <Text style={styles.syncHealthSecondaryText}>
                    Reprogramar avisos
                  </Text>
                </Pressable>
              </View>
            </View>
              </>
            ) : null}

            {mode === "sharing" ? (
              <>
            <View style={styles.subscreenHeader}>
              <Pressable
                accessibilityLabel="Volver a ajustes"
                style={styles.secondaryButton}
                onPress={closeSettingsScreen}
              >
                <Ionicons name="chevron-back" size={18} color={primaryIconColor} />
                <Text style={styles.secondaryButtonText}>Ajustes</Text>
              </Pressable>
            </View>

            <View style={styles.panel}>
              <View style={styles.sharingHero}>
                <View style={styles.sharingHeroIcon}>
                  <Ionicons
                    name="people-outline"
                    size={26}
                    color={primaryIconColor}
                  />
                </View>
                <View style={styles.sharingHeroBody}>
                  <Text style={styles.sectionLabel}>Agenda compartida</Text>
                  <Text style={styles.panelTitle}>Compartir agenda</Text>
                  <Text style={styles.sharingHeroText}>
                    Tu agenda privada sigue separada. Aquí solo gestionas
                    agendas independientes para compartir con otra cuenta.
                  </Text>
                </View>
              </View>

              <View style={styles.sharingReadinessBox}>
                <View
                  style={[
                    styles.sharingReadinessIcon,
                    { backgroundColor: `${sharingReadinessColor}22` },
                  ]}
                >
                  <Ionicons
                    name={sharingReadinessIcon}
                    size={20}
                    color={sharingReadinessColor}
                  />
                </View>
                <View style={styles.sharingReadinessBody}>
                  <Text style={styles.sharingReadinessTitle}>
                    {sharingReadinessTitle}
                  </Text>
                  <Text style={styles.sharingReadinessText}>
                    {sharingReadinessText}
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel="Actualizar estado de agenda compartida"
                  disabled={isSharingBusy}
                  style={[
                    styles.sharingReadinessButton,
                    isSharingBusy && styles.disabledButton,
                  ]}
                  onPress={() => {
                    void refreshSharingData();
                  }}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={17}
                    color={primaryIconColor}
                  />
                </Pressable>
              </View>

              <View style={styles.sharingGuideList}>
                <View style={styles.sharingGuideStep}>
                  <View style={styles.sharingGuideNumber}>
                    <Text style={styles.sharingGuideNumberText}>1</Text>
                  </View>
                  <Text style={styles.sharingGuideText}>
                    Crea o elige una agenda compartida.
                  </Text>
                </View>
                <View style={styles.sharingGuideStep}>
                  <View style={styles.sharingGuideNumber}>
                    <Text style={styles.sharingGuideNumberText}>2</Text>
                  </View>
                  <Text style={styles.sharingGuideText}>
                    Invita por correo y elige si puede editar o solo ver.
                  </Text>
                </View>
                <View style={styles.sharingGuideStep}>
                  <View style={styles.sharingGuideNumber}>
                    <Text style={styles.sharingGuideNumberText}>3</Text>
                  </View>
                  <Text style={styles.sharingGuideText}>
                    Abre esa agenda desde Agenda y trabaja ahí.
                  </Text>
                </View>
              </View>

              <View style={styles.sharingInviteBox}>
                <Text style={styles.inputLabel}>Crear agenda compartida</Text>
                <View style={styles.sharingCreateRow}>
                  <TextInput
                    editable={!isSharingBusy}
                    onChangeText={(value) => {
                      setSharedAgendaName(value);
                      setShareError("");
                    }}
                    placeholder="Ej. Nuestra agenda"
                    placeholderTextColor="#9CA3AF"
                    style={[styles.textInput, styles.sharingCreateInput]}
                    value={sharedAgendaName}
                  />
                  <Pressable
                    accessibilityLabel="Crear agenda compartida"
                    disabled={isSharingBusy}
                    style={[
                      styles.sharingCreateButton,
                      isSharingBusy && styles.disabledButton,
                    ]}
                    onPress={() => {
                      void createSharedAgenda();
                    }}
                  >
                    <Ionicons name="add" size={22} color="#FFFFFF" />
                  </Pressable>
                </View>

                {sharedAgendas.length > 0 ? (
                  <>
                  {selectedSharedAgenda ? (
                    <View style={styles.sharingWorkspaceCard}>
                      <View
                        style={[
                          styles.sharingWorkspaceIcon,
                          { backgroundColor: selectedSharedAgenda.color },
                        ]}
                      >
                        <Ionicons name="people-outline" size={20} color="#FFFFFF" />
                      </View>
                      <View style={styles.sharingWorkspaceBody}>
                        <Text style={styles.sectionLabel}>Gestionando</Text>
                        <Text
                          style={styles.sharingWorkspaceTitle}
                          numberOfLines={1}
                        >
                          {selectedSharedAgenda.name}
                        </Text>
                        <Text
                          style={styles.sharingWorkspaceMeta}
                          numberOfLines={1}
                        >
                          Propietario · {selectedAgendaMembers.length}{" "}
                          {selectedAgendaMembers.length === 1
                            ? "miembro"
                            : "miembros"}{" "}
                          · {selectedAgendaPendingInvites.length}{" "}
                          {selectedAgendaPendingInvites.length === 1
                            ? "pendiente"
                            : "pendientes"}
                          {selectedAgendaReusableInviteCount > 0
                            ? ` · ${selectedAgendaReusableInviteCount} por reenviar`
                            : ""}
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  <Text style={styles.inputLabel}>Agenda propia</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                  >
                    <View style={styles.sharingAgendaStrip}>
                      {sharedAgendas.map((agenda) => {
                        const isSelected =
                          selectedSharedAgenda?.id === agenda.id;

                        return (
                          <Pressable
                            key={agenda.id}
                            accessibilityRole="button"
                            accessibilityState={{ selected: isSelected }}
                            style={[
                              styles.sharingAgendaCard,
                              isSelected && styles.sharingAgendaCardSelected,
                            ]}
                            onPress={() => {
                              setSelectedSharedAgendaId(agenda.id);
                              setSelectedSharedActivityAgendaId(agenda.id);
                              setShareError("");
                            }}
                          >
                            <View
                              style={[
                                styles.sharingAgendaDot,
                                { backgroundColor: agenda.color },
                              ]}
                            />
                            <Text
                              style={[
                                styles.sharingAgendaTitle,
                                isSelected &&
                                  styles.sharingAgendaTitleSelected,
                              ]}
                              numberOfLines={1}
                            >
                              {agenda.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </ScrollView>
                  </>
                ) : (
                  <View style={styles.emptySettingsBox}>
                    <Ionicons
                      name="calendar-outline"
                      size={20}
                      color={mutedIconColor}
                    />
                    <Text style={styles.emptySettingsText}>
                      Crea una agenda compartida antes de invitar a nadie.
                    </Text>
                  </View>
                )}

                {selectedSharedAgenda ? (
                  <>
                <Text style={styles.sharingBlockTitle}>Nueva invitación</Text>
                <Text style={styles.inputLabel}>Correo de la persona</Text>
                <Text style={styles.sharingSelectedHint} numberOfLines={1}>
                  Se enviará acceso a {selectedSharedAgenda.name}
                </Text>
                <TextInput
                  autoCapitalize="none"
                  editable={!isSharingBusy}
                  keyboardType="email-address"
                  onChangeText={(value) => {
                    setShareEmail(value);
                    setShareError("");
                  }}
                  placeholder="persona@correo.com"
                  placeholderTextColor="#9CA3AF"
                  style={[
                    styles.textInput,
                    shareError && styles.textInputError,
                  ]}
                  value={shareEmail}
                />

                <View style={styles.sharingRoleRow}>
                  {SHARE_ROLE_OPTIONS.map((option) => {
                    const isSelected = shareRole === option.value;

                    return (
                      <Pressable
                        key={option.value}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        style={[
                          styles.sharingRoleOption,
                          isSelected && styles.sharingRoleOptionSelected,
                        ]}
                        onPress={() => {
                          setShareRole(option.value);
                          setShareError("");
                        }}
                      >
                        <Ionicons
                          name={option.icon}
                          size={19}
                          color={isSelected ? "#FFFFFF" : primaryIconColor}
                        />
                        <View style={styles.sharingRoleTextBlock}>
                          <Text
                            style={[
                              styles.sharingRoleTitle,
                              isSelected && styles.sharingRoleTitleSelected,
                            ]}
                            numberOfLines={1}
                          >
                            {option.label}
                          </Text>
                          <Text
                            style={[
                              styles.sharingRoleText,
                              isSelected && styles.sharingRoleTextSelected,
                            ]}
                            numberOfLines={2}
                          >
                            {option.description}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>

                {shareError ? (
                  <Text style={styles.fieldError}>{shareError}</Text>
                ) : null}

                <Pressable
                  disabled={isSharingBusy || !selectedSharedAgenda}
                  style={[
                    styles.saveButton,
                    (isSharingBusy || !selectedSharedAgenda) &&
                      styles.saveButtonDisabled,
                  ]}
                  onPress={() => {
                    void sendShareInvite();
                  }}
                >
                  <Ionicons name="mail-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.saveButtonText}>
                    Enviar invitación
                  </Text>
                </Pressable>
                  </>
                ) : null}
              </View>
            </View>

            {receivedShareInvites.length > 0 ? (
              <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <View style={styles.panelHeaderText}>
                  <Text style={styles.sectionLabel}>Recibidas</Text>
                  <Text style={styles.panelTitle} numberOfLines={1}>
                    Invitaciones pendientes
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel="Actualizar agenda compartida"
                  disabled={isSharingBusy}
                  style={[
                    styles.secondaryButton,
                    styles.sharingRefreshButton,
                    isSharingBusy && styles.disabledButton,
                  ]}
                  onPress={() => {
                    void refreshSharingData();
                  }}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={18}
                    color={primaryIconColor}
                  />
                  <Text style={styles.secondaryButtonText}>Actualizar</Text>
                </Pressable>
              </View>

              <View style={styles.sharingList}>
                  {receivedShareInvites.map((invite) => (
                    <View
                      key={invite.id}
                      style={styles.sharingNotificationCard}
                    >
                      <View style={styles.sharingNotificationHeader}>
                        <View style={styles.sharingNotificationIcon}>
                          <Ionicons
                            name="mail-unread-outline"
                            size={20}
                            color="#FFFFFF"
                          />
                        </View>
                        <View style={styles.sharingNotificationBody}>
                          <View style={styles.sharingNotificationTopRow}>
                            <Text style={styles.sharingNotificationBadge}>
                              Invitación nueva
                            </Text>
                          </View>
                          <Text
                            style={styles.sharingNotificationTitle}
                            numberOfLines={1}
                          >
                            {invite.agendaName}
                          </Text>
                          <Text
                            style={styles.sharingNotificationText}
                            numberOfLines={2}
                          >
                            {invite.ownerEmail || "Otra cuenta"} quiere
                            compartir una agenda contigo.
                          </Text>
                        </View>
                      </View>
                      <View style={styles.sharingNotificationDetails}>
                        <View style={styles.sharingNotificationPill}>
                          <Ionicons
                            name={
                              invite.role === "editor"
                                ? "create-outline"
                                : "eye-outline"
                            }
                            size={13}
                            color={primaryIconColor}
                          />
                          <Text
                            style={styles.sharingNotificationPillText}
                            numberOfLines={1}
                          >
                            {getShareRoleLabel(invite.role)}
                          </Text>
                        </View>
                        <View style={styles.sharingNotificationPill}>
                          <Ionicons
                            name="time-outline"
                            size={13}
                            color={primaryIconColor}
                          />
                          <Text
                            style={styles.sharingNotificationPillText}
                            numberOfLines={1}
                          >
                            {formatShareInviteExpiry(invite.expiresAt)}
                          </Text>
                        </View>
                      </View>
                      <Pressable
                        accessibilityLabel={`Aceptar invitación a ${invite.agendaName}`}
                        accessibilityRole="button"
                        disabled={isSharingBusy}
                        style={[
                          styles.sharingNotificationAcceptButton,
                          isSharingBusy && styles.disabledButton,
                        ]}
                        onPress={() => {
                          void acceptShareInvite(invite.id);
                        }}
                      >
                        <Ionicons
                          name="checkmark-circle-outline"
                          size={18}
                          color="#FFFFFF"
                        />
                        <Text style={styles.sharingNotificationAcceptText}>
                          Aceptar
                        </Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
            </View>
            ) : null}

            <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <View style={styles.panelHeaderText}>
                  <Text style={styles.sectionLabel}>Actividad</Text>
                  <Text style={styles.panelTitle} numberOfLines={1}>
                    Historial compartido
                  </Text>
                  <Text style={styles.panelSubtitle} numberOfLines={1}>
                    {selectedAgendaUnreadSharedActivityCount > 0
                      ? `${selectedAgendaUnreadSharedActivityCount} nuevos · `
                      : ""}
                    {selectedSharedActivityAgenda
                      ? `${selectedSharedActivityAgenda.label} · `
                      : ""}
                    {filteredSharedActivities.length}{" "}
                    {filteredSharedActivities.length === 1
                      ? "movimiento"
                      : "movimientos"}
                  </Text>
                </View>
                <View style={styles.sharingActivityHeaderActions}>
                  <Pressable
                    accessibilityLabel={
                      isSharingActivityPanelOpen
                        ? "Ocultar historial compartido"
                        : "Ver historial compartido"
                    }
                    style={styles.sharingActivityToggleButton}
                    onPress={() => {
                      setIsSharingActivityPanelOpen((isOpen) => !isOpen);
                      setIsSharedActivityExpanded(false);
                      void playSettingsFeedback("selection");
                    }}
                  >
                    <Text style={styles.sharingActivityToggleText}>
                      {isSharingActivityPanelOpen ? "Ocultar" : "Ver"}
                    </Text>
                  </Pressable>
                  {isSharingActivityPanelOpen ? (
                  <Pressable
                    accessibilityLabel="Actualizar actividad compartida"
                    disabled={isSharingBusy}
                    style={[
                      styles.secondaryButton,
                      styles.sharingRefreshButton,
                      isSharingBusy && styles.disabledButton,
                    ]}
                    onPress={() => {
                      void refreshSharingData();
                    }}
                  >
                    <Ionicons
                      name="refresh-outline"
                      size={18}
                      color={primaryIconColor}
                    />
                  </Pressable>
                  ) : null}
                </View>
              </View>

              {isSharingActivityPanelOpen &&
              sharedActivityAgendaOptions.length > 1 ? (
                <ScrollView
                  contentContainerStyle={styles.sharingHistoryAgendaStrip}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                >
                  {sharedActivityAgendaOptions.map((option) => {
                    const isSelected =
                      selectedSharedActivityAgenda?.id === option.id;
                    const optionActivityCount = sharedActivities.filter(
                      (activity) => activity.agendaId === option.id,
                    ).length;

                    return (
                      <Pressable
                        key={option.id}
                        accessibilityLabel={`Ver historial de ${option.label}`}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        style={[
                          styles.sharingHistoryAgendaChip,
                          isSelected &&
                            styles.sharingHistoryAgendaChipSelected,
                        ]}
                        onPress={() => {
                          setSelectedSharedActivityAgendaId(option.id);
                          setSharedActivityFilter("all");
                          setIsSharedActivityExpanded(false);
                          void playSettingsFeedback("selection");
                        }}
                      >
                        <View
                          style={[
                            styles.sharingHistoryAgendaDot,
                            { backgroundColor: option.color },
                          ]}
                        />
                        <View style={styles.sharingHistoryAgendaTextBlock}>
                          <Text
                            style={[
                              styles.sharingHistoryAgendaTitle,
                              isSelected &&
                                styles.sharingHistoryAgendaTitleSelected,
                            ]}
                            numberOfLines={1}
                          >
                            {option.label}
                          </Text>
                          <Text
                            style={[
                              styles.sharingHistoryAgendaMeta,
                              isSelected &&
                                styles.sharingHistoryAgendaMetaSelected,
                            ]}
                            numberOfLines={1}
                          >
                            {getSharedAgendaRoleLabel(option.role)} ·{" "}
                            {optionActivityCount}{" "}
                            {optionActivityCount === 1
                              ? "movimiento"
                              : "movimientos"}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : null}

              {isSharingActivityPanelOpen ? (
                <>
              <ScrollView
                contentContainerStyle={styles.sharingActivityFilterRow}
                horizontal
                showsHorizontalScrollIndicator={false}
              >
                {SHARED_ACTIVITY_FILTERS.map((filter) => {
                  const isSelected = sharedActivityFilter === filter.value;
                  const filterCount = selectedAgendaSharedActivities.filter(
                    (activity) =>
                      sharedActivityMatchesFilter(activity, filter.value),
                  ).length;

                  return (
                    <Pressable
                      key={filter.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      style={[
                        styles.sharingActivityFilterChip,
                        isSelected && styles.sharingActivityFilterChipSelected,
                      ]}
                      onPress={() => {
                        setSharedActivityFilter(filter.value);
                        setIsSharedActivityExpanded(false);
                        void playSettingsFeedback("selection");
                      }}
                    >
                      <Ionicons
                        name={filter.icon}
                        size={14}
                        color={isSelected ? "#FFFFFF" : primaryIconColor}
                      />
                      <Text
                        style={[
                          styles.sharingActivityFilterText,
                          isSelected &&
                            styles.sharingActivityFilterTextSelected,
                        ]}
                      >
                        {filter.label}
                      </Text>
                      <Text
                        style={[
                          styles.sharingActivityFilterCount,
                          isSelected &&
                            styles.sharingActivityFilterTextSelected,
                        ]}
                      >
                        {filterCount}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {filteredSharedActivities.length > 8 ? (
                <Pressable
                  accessibilityRole="button"
                  style={styles.sharingActivityExpandInlineButton}
                  onPress={() => {
                    setIsSharedActivityExpanded((isExpanded) => !isExpanded);
                    void playSettingsFeedback("selection");
                  }}
                >
                  <Text style={styles.sharingActivityToggleText}>
                    {isSharedActivityExpanded
                      ? "Ver menos movimientos"
                      : "Ver todos los movimientos"}
                  </Text>
                </Pressable>
              ) : null}

              {visibleSharedActivities.length === 0 ? (
                <View style={styles.emptySettingsBox}>
                  <Ionicons
                    name="sparkles-outline"
                    size={20}
                    color={mutedIconColor}
                  />
                  <Text style={styles.emptySettingsText}>
                    {selectedAgendaSharedActivities.length === 0
                      ? "Cuando haya cambios en una agenda compartida aparecerán aquí."
                      : "No hay movimientos con este filtro."}
                  </Text>
                </View>
              ) : (
                <View style={styles.sharingActivityList}>
                  {visibleSharedActivities.map((activity) => (
                    <View key={activity.id} style={styles.sharingActivityItem}>
                      <View style={styles.sharingActivityIcon}>
                        <Ionicons
                          name={getSharedActivityIcon(activity.action)}
                          size={17}
                          color="#FFFFFF"
                        />
                      </View>
                      <View style={styles.trashItemBody}>
                        <Text
                          style={styles.sharingActivityTitle}
                          numberOfLines={1}
                        >
                          {activity.title}
                        </Text>
                        <Text
                          style={styles.sharingActivityText}
                          numberOfLines={2}
                        >
                          {getSharedActivityActorLabel(activity, userEmail)} ·{" "}
                          {getSharedActivityDetailLabel(activity)}
                        </Text>
                      </View>
                      <Text style={styles.sharingActivityTime} numberOfLines={1}>
                        {formatSharedActivityTime(activity.createdAt)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
                </>
              ) : (
                <View style={styles.sharingActivityCompactBox}>
                  <Ionicons
                    name={
                      selectedAgendaSharedActivities.length > 0
                        ? getSharedActivityIcon(
                            selectedAgendaSharedActivities[0].action,
                          )
                        : "sparkles-outline"
                    }
                    size={18}
                    color={primaryIconColor}
                  />
                  <View style={styles.sharingActivityCompactTextBlock}>
                    <Text style={styles.sharingActivityCompactTitle}>
                      {selectedAgendaSharedActivities.length > 0
                        ? selectedAgendaSharedActivities[0].title
                        : "Sin movimientos todavía"}
                    </Text>
                    <Text style={styles.sharingActivityCompactText}>
                      {selectedAgendaSharedActivities.length > 0
                        ? `${getSharedActivityActorLabel(
                            selectedAgendaSharedActivities[0],
                            userEmail,
                          )} · ${formatSharedActivityTime(
                            selectedAgendaSharedActivities[0].createdAt,
                          )}`
                        : "Cuando alguien cambie algo, podrás verlo aquí."}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {selectedSharedAgenda ? (
            <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <View style={styles.panelHeaderText}>
                  <Text style={styles.sectionLabel}>Gestionar agenda</Text>
                  <Text style={styles.panelTitle} numberOfLines={1}>
                    {selectedSharedAgenda?.name ?? "Sin agenda"}
                  </Text>
                </View>
                {selectedSharedAgenda ? (
                  <Pressable
                    accessibilityLabel={`Abrir ${selectedSharedAgenda.name} en Agenda`}
                    accessibilityRole="button"
                    style={styles.secondaryButton}
                    onPress={() =>
                      openSharedAgendaInAgenda(selectedSharedAgenda.id)
                    }
                  >
                    <Ionicons
                      name="open-outline"
                      size={17}
                      color={primaryIconColor}
                    />
                    <Text style={styles.secondaryButtonText}>Abrir</Text>
                  </Pressable>
                ) : null}
              </View>

              {selectedSharedAgenda ? (
                <View style={styles.sharingManageBox}>
                  <Text style={styles.sharingSectionTitle}>Ajustes de agenda</Text>
                  <Text style={styles.inputLabel}>Nombre de la agenda</Text>
                  <View style={styles.sharingManageRow}>
                    <TextInput
                      editable={!isSharingBusy}
                      onChangeText={(value) => {
                        setSharedAgendaEditName(value);
                        setShareError("");
                      }}
                      placeholder="Nombre de agenda"
                      placeholderTextColor="#9CA3AF"
                      style={[styles.textInput, styles.sharingManageInput]}
                      value={sharedAgendaEditName}
                    />
                    <Pressable
                      accessibilityLabel="Guardar nombre de agenda"
                      accessibilityRole="button"
                      disabled={
                        isSharingBusy ||
                        !isSharedAgendaNameChanged ||
                        !sharedAgendaEditName.trim()
                      }
                      style={[
                        styles.sharingManageSaveButton,
                        (isSharingBusy ||
                          !isSharedAgendaNameChanged ||
                          !sharedAgendaEditName.trim()) &&
                          styles.saveButtonDisabled,
                      ]}
                      onPress={() => {
                        void saveSelectedSharedAgendaName();
                      }}
                    >
                      <Ionicons name="checkmark" size={19} color="#FFFFFF" />
                    </Pressable>
                  </View>
                </View>
              ) : null}

              {selectedSharedAgenda ? (
                <Text style={styles.sharingBlockTitle}>Miembros y permisos</Text>
              ) : null}

              {selectedSharedAgenda ? (
                <View style={styles.sharingAccessSummary}>
                  <View style={styles.sharingAccessSummaryHeader}>
                    <View style={styles.sharingAccessSummaryIcon}>
                      <Ionicons
                        name="shield-checkmark-outline"
                        size={19}
                        color="#FFFFFF"
                      />
                    </View>
                    <View style={styles.trashItemBody}>
                      <Text style={styles.sharingAccessSummaryTitle}>
                        Acceso actual
                      </Text>
                      <Text style={styles.sharingAccessSummaryText}>
                        {selectedAgendaAccessCount}{" "}
                        {selectedAgendaAccessCount === 1
                          ? "persona puede"
                          : "personas pueden"}{" "}
                        ver esta agenda
                      </Text>
                    </View>
                  </View>
                  <View style={styles.sharingAccessSummaryPills}>
                    <View style={styles.sharingAccessSummaryPill}>
                      <Ionicons
                        name="key-outline"
                        size={13}
                        color={primaryIconColor}
                      />
                      <Text style={styles.sharingAccessSummaryPillText}>
                        Tú propietario
                      </Text>
                    </View>
                    <View style={styles.sharingAccessSummaryPill}>
                      <Ionicons
                        name="create-outline"
                        size={13}
                        color={primaryIconColor}
                      />
                      <Text style={styles.sharingAccessSummaryPillText}>
                        {selectedAgendaEditorCount}{" "}
                        {selectedAgendaEditorCount === 1
                          ? "editor"
                          : "editores"}
                      </Text>
                    </View>
                    <View style={styles.sharingAccessSummaryPill}>
                      <Ionicons
                        name="eye-outline"
                        size={13}
                        color={primaryIconColor}
                      />
                      <Text style={styles.sharingAccessSummaryPillText}>
                        {selectedAgendaViewerCount} solo lectura
                      </Text>
                    </View>
                    {selectedAgendaPendingInvites.length > 0 ? (
                      <View style={styles.sharingAccessSummaryPill}>
                        <Ionicons
                          name="mail-outline"
                          size={13}
                          color={primaryIconColor}
                        />
                        <Text style={styles.sharingAccessSummaryPillText}>
                          {selectedAgendaPendingInvites.length} pendientes
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              ) : null}

              {!selectedSharedAgenda ? (
                <View style={styles.emptySettingsBox}>
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={mutedIconColor}
                  />
                  <Text style={styles.emptySettingsText}>
                    Crea una agenda compartida para gestionar miembros.
                  </Text>
                </View>
              ) : selectedAgendaMembers.length === 0 ? (
                <View style={styles.emptySettingsBox}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={20}
                    color="#3D8B7D"
                  />
                  <Text style={styles.emptySettingsText}>
                    Todavía no has dado acceso a nadie.
                  </Text>
                </View>
              ) : (
                <View style={styles.sharingList}>
                  {selectedAgendaMembers.map((membership) => (
                    <View
                      key={`${membership.agendaId}-${membership.memberUserId}`}
                      style={styles.sharingMemberCard}
                    >
                      <View style={styles.sharingMemberHeader}>
                        <View style={styles.sharingItemIcon}>
                          <Ionicons
                            name="person-circle-outline"
                            size={20}
                            color={primaryIconColor}
                          />
                        </View>
                        <View style={styles.trashItemBody}>
                          <Text style={styles.trashItemTitle} numberOfLines={1}>
                            {membership.memberEmail || "Miembro compartido"}
                          </Text>
                          <Text style={styles.trashItemMeta} numberOfLines={1}>
                            {membership.agendaName} ·{" "}
                            {getShareRoleLabel(membership.role)}
                          </Text>
                        </View>
                        <Pressable
                          accessibilityLabel={`Quitar acceso a ${
                            membership.memberEmail || "este miembro"
                          }`}
                          accessibilityRole="button"
                          disabled={isSharingBusy}
                          style={[
                            styles.trashDeleteButton,
                            isSharingBusy && styles.disabledButton,
                          ]}
                          onPress={() => confirmRemoveShareMember(membership)}
                        >
                          <Ionicons name="close" size={17} color="#B42318" />
                        </Pressable>
                      </View>
                      <View style={styles.sharingMemberRoleRow}>
                        {SHARE_ROLE_OPTIONS.map((option) => {
                          const isSelected = membership.role === option.value;

                          return (
                            <Pressable
                              accessibilityLabel={`Cambiar permiso a ${option.label}`}
                              accessibilityRole="button"
                              accessibilityState={{
                                disabled: isSharingBusy || isSelected,
                                selected: isSelected,
                              }}
                              disabled={isSharingBusy || isSelected}
                              key={option.value}
                              style={[
                                styles.sharingMemberRoleButton,
                                isSelected &&
                                  styles.sharingMemberRoleButtonSelected,
                                isSharingBusy && styles.disabledButton,
                              ]}
                              onPress={() => {
                                void updateShareMemberRole(
                                  membership,
                                  option.value,
                                );
                              }}
                            >
                              <Ionicons
                                name={option.icon}
                                size={14}
                                color={isSelected ? "#FFFFFF" : primaryIconColor}
                              />
                              <Text
                                style={[
                                  styles.sharingMemberRoleText,
                                  isSelected &&
                                    styles.sharingMemberRoleTextSelected,
                                ]}
                                numberOfLines={1}
                              >
                                {option.label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {selectedAgendaOwnedInvites.length > 0 ? (
                <View style={styles.sharingPendingBlock}>
                  <Text style={styles.inputLabel}>Invitaciones enviadas</Text>
                  <View style={styles.sharingList}>
                    {selectedAgendaOwnedInvites.map((invite) => {
                      const status = getShareInviteStatus(invite);
                      const canResendInvite = canResendShareInvite(invite);

                      return (
                      <View key={invite.id} style={styles.sharingSentInviteCard}>
                        <View style={styles.sharingSentInviteHeader}>
                          <View style={styles.sharingSentInviteIcon}>
                            <Ionicons
                              name="paper-plane-outline"
                              size={18}
                              color="#FFFFFF"
                            />
                          </View>
                          <View style={styles.trashItemBody}>
                            <Text
                              style={styles.trashItemTitle}
                              numberOfLines={1}
                            >
                              {invite.inviteeEmail}
                            </Text>
                            <Text style={styles.trashItemMeta} numberOfLines={1}>
                              {status === "active"
                                ? "Esperando respuesta"
                                : canResendInvite
                                  ? "Puedes reenviarla"
                                  : getShareInviteStatusLabel(status)}{" "}
                              · {invite.agendaName}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.sharingSentStatusBadge,
                              status === "expired" &&
                                styles.sharingSentStatusBadgeExpired,
                              status === "revoked" &&
                                styles.sharingSentStatusBadgeRevoked,
                            ]}
                          >
                            <Text style={styles.sharingSentStatusText}>
                              {getShareInviteStatusLabel(status)}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.sharingNotificationDetails}>
                          <View style={styles.sharingNotificationPill}>
                            <Ionicons
                              name={
                                invite.role === "editor"
                                  ? "create-outline"
                                  : "eye-outline"
                              }
                              size={13}
                              color={primaryIconColor}
                            />
                            <Text
                              style={styles.sharingNotificationPillText}
                              numberOfLines={1}
                            >
                              {getShareRoleLabel(invite.role)}
                            </Text>
                          </View>
                          <View style={styles.sharingNotificationPill}>
                            <Ionicons
                              name="time-outline"
                              size={13}
                              color={primaryIconColor}
                            />
                            <Text
                              style={styles.sharingNotificationPillText}
                              numberOfLines={1}
                            >
                              {formatShareInviteStatusDetail(invite)}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.sharingSentActions}>
                          {canResendInvite ? (
                            <Pressable
                              accessibilityLabel={`Reenviar invitación a ${invite.inviteeEmail}`}
                              accessibilityRole="button"
                              disabled={isSharingBusy}
                              style={[
                                styles.sharingSentResendButton,
                                isSharingBusy && styles.disabledButton,
                              ]}
                              onPress={() => {
                                void resendShareInvite(invite);
                              }}
                            >
                              <Ionicons
                                name="paper-plane-outline"
                                size={16}
                                color="#27675C"
                              />
                              <Text style={styles.sharingSentResendText}>
                                Reenviar
                              </Text>
                            </Pressable>
                          ) : null}

                          {status === "active" ? (
                            <Pressable
                              accessibilityLabel={`Cancelar invitación a ${invite.inviteeEmail}`}
                              accessibilityRole="button"
                              disabled={isSharingBusy}
                              style={[
                                styles.sharingSentCancelButton,
                                isSharingBusy && styles.disabledButton,
                              ]}
                              onPress={() => {
                                void revokeShareInvite(invite.id);
                              }}
                            >
                              <Ionicons name="close" size={16} color="#B42318" />
                              <Text style={styles.sharingSentCancelText}>
                                Cancelar invitación
                              </Text>
                            </Pressable>
                          ) : null}
                        </View>
                      </View>
                    );
                    })}
                  </View>
                </View>
              ) : null}

              {selectedSharedAgenda ? (
                <View style={styles.sharingDangerZone}>
                  <View style={styles.trashItemBody}>
                    <Text style={styles.sharingDangerZoneTitle}>
                      Zona peligrosa
                    </Text>
                    <Text style={styles.sharingDangerZoneText}>
                      Borra esta agenda compartida para todos sus miembros. Tu
                      agenda privada no se tocará.
                    </Text>
                  </View>
                  <Pressable
                    accessibilityLabel={`Borrar ${selectedSharedAgenda.name}`}
                    accessibilityRole="button"
                    disabled={isSharingBusy}
                    style={[
                      styles.sharingDangerButton,
                      isSharingBusy && styles.disabledButton,
                    ]}
                    onPress={confirmDeleteSharedAgenda}
                  >
                    <Ionicons name="trash-outline" size={17} color="#B42318" />
                    <Text style={styles.sharingDangerButtonText}>
                      Borrar agenda
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
            ) : null}

            {joinedShareMemberships.length > 0 ? (
              <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <View>
                  <Text style={styles.sectionLabel}>Compartidas contigo</Text>
                  <Text style={styles.panelTitle}>Agendas aceptadas</Text>
                </View>
              </View>

              <View style={styles.sharingList}>
                  {joinedShareMemberships.map((membership) => {
                    const agendaMembers = shareMemberships.filter(
                      (agendaMembership) =>
                        agendaMembership.agendaId === membership.agendaId,
                    );
                    const otherMembers = agendaMembers.filter(
                      (agendaMembership) =>
                        agendaMembership.memberUserId !== userId,
                    );

                    return (
                      <View
                        key={`${membership.agendaId}-${membership.memberUserId}`}
                        style={styles.sharingAcceptedCard}
                      >
                        <View style={styles.sharingAcceptedHeader}>
                          <View style={styles.sharingItemIcon}>
                            <Ionicons
                              name="calendar-outline"
                              size={19}
                              color={primaryIconColor}
                            />
                          </View>
                          <View style={styles.trashItemBody}>
                            <Text
                              style={styles.trashItemTitle}
                              numberOfLines={1}
                            >
                              {membership.agendaName}
                            </Text>
                            <Text style={styles.trashItemMeta} numberOfLines={1}>
                              {membership.ownerEmail || "Agenda compartida"} ·{" "}
                              {getShareRoleLabel(membership.role)}
                            </Text>
                          </View>
                          <Pressable
                            accessibilityLabel={`Abrir ${membership.agendaName} en Agenda`}
                            accessibilityRole="button"
                            style={styles.trashRestoreButton}
                            onPress={() =>
                              openSharedAgendaInAgenda(membership.agendaId)
                            }
                          >
                            <Text style={styles.trashRestoreButtonText}>
                              Abrir
                            </Text>
                          </Pressable>
                        </View>

                        <View style={styles.sharingAcceptedMembers}>
                          <Text style={styles.sharingAcceptedMembersLabel}>
                            Miembros
                          </Text>
                          <ScrollView
                            contentContainerStyle={styles.sharingMemberPreviewRow}
                            horizontal
                            showsHorizontalScrollIndicator={false}
                          >
                            <View
                              style={[
                                styles.sharingMemberChip,
                                styles.sharingMemberChipOwner,
                              ]}
                            >
                              <Ionicons
                                name="shield-checkmark-outline"
                                size={12}
                                color={isDark ? "#93C5FD" : "#4D74B8"}
                              />
                              <Text
                                style={styles.sharingMemberChipText}
                                numberOfLines={1}
                              >
                                {membership.ownerEmail || "Propietario"}
                              </Text>
                            </View>
                            <View style={styles.sharingMemberChip}>
                              <Ionicons
                                name="person-outline"
                                size={12}
                                color={primaryIconColor}
                              />
                              <Text
                                style={styles.sharingMemberChipText}
                                numberOfLines={1}
                              >
                                Tú
                              </Text>
                            </View>
                            {otherMembers.map((agendaMembership) => (
                              <View
                                key={`${agendaMembership.agendaId}-${agendaMembership.memberUserId}`}
                                style={styles.sharingMemberChip}
                              >
                                <Ionicons
                                  name="person-outline"
                                  size={12}
                                  color={primaryIconColor}
                                />
                                <Text
                                  style={styles.sharingMemberChipText}
                                  numberOfLines={1}
                                >
                                  {agendaMembership.memberEmail ||
                                    "Miembro"}
                                </Text>
                              </View>
                            ))}
                          </ScrollView>
                        </View>

                        <Pressable
                          accessibilityLabel={`Salir de ${membership.agendaName}`}
                          accessibilityRole="button"
                          disabled={isSharingBusy}
                          style={[
                            styles.sharingLeaveButton,
                            isSharingBusy && styles.disabledButton,
                          ]}
                          onPress={() => confirmLeaveSharedAgenda(membership)}
                        >
                          <Ionicons
                            name="log-out-outline"
                            size={16}
                            color="#B42318"
                          />
                          <Text style={styles.sharingLeaveButtonText}>
                            Salir de esta agenda
                          </Text>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
            </View>
            ) : null}

            <View style={styles.infoPanel}>
              <Ionicons
                name="information-circle-outline"
                size={21}
                color="#4D74B8"
              />
              <Text style={styles.infoText}>
                Estas agendas son espacios separados de la agenda privada.
                Puedes abrirlas desde Agenda y cambiar entre ellas cuando quieras.
              </Text>
            </View>
              </>
            ) : null}

            {mode === "templates" ? (
              <>
            <View style={styles.subscreenHeader}>
              <Pressable
                accessibilityLabel="Volver a ajustes"
                style={styles.secondaryButton}
                onPress={closeSettingsScreen}
              >
                <Ionicons name="chevron-back" size={18} color={primaryIconColor} />
                <Text style={styles.secondaryButtonText}>Ajustes</Text>
              </Pressable>
            </View>

            {renderSettingsAgendaScopeSelector()}

            <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <View>
                  <Text style={styles.sectionLabel}>Plantillas</Text>
                  <Text style={styles.panelTitle}>
                    Atajos de eventos
                  </Text>
                </View>
                <Pressable
                  disabled={!canEditSelectedSettingsAgenda}
                  style={[
                    styles.secondaryButton,
                    !canEditSelectedSettingsAgenda && styles.disabledButton,
                  ]}
                  onPress={() =>
                    startNewTemplate(categories[0]?.id ?? FALLBACK_CATEGORY_ID)
                  }
                >
                  <Ionicons name="add" size={18} color={primaryIconColor} />
                  <Text style={styles.secondaryButtonText}>Nueva</Text>
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={styles.templateSettingsStrip}
                horizontal
                showsHorizontalScrollIndicator={false}
              >
                {eventTemplates.map((template) => {
                  const templateCategory =
                    categories.find(
                      (category) => category.id === template.categoryId,
                    ) ?? getFallbackCategory(categories);
                  const isSelected = editingTemplateId === template.id;

                  return (
                    <Pressable
                      key={template.id}
                      style={[
                        styles.templateSettingsCard,
                        isSelected && {
                          borderColor: templateCategory.color,
                          backgroundColor: isDark
                            ? "rgba(255,255,255,0.08)"
                            : templateCategory.tone,
                        },
                      ]}
                      onPress={() => selectTemplate(template)}
                    >
                      <View
                        style={[
                          styles.templateSettingsIcon,
                          { backgroundColor: templateCategory.color },
                        ]}
                      >
                        <Ionicons
                          name={template.icon}
                          size={19}
                          color="#FFFFFF"
                        />
                      </View>
                      <Text
                        style={styles.templateSettingsTitle}
                        numberOfLines={1}
                      >
                        {template.label}
                      </Text>
                      <Text
                        style={styles.templateSettingsMeta}
                        numberOfLines={1}
                      >
                        {template.tasks.length} tareas
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.templateEditor}>
                <Text style={styles.inputLabel}>
                  {selectedTemplate ? "Editar plantilla" : "Nueva plantilla"}
                </Text>
                <TextInput
                  onChangeText={(value) =>
                    setTemplateForm((currentForm) => ({
                      ...currentForm,
                      label: value,
                    }))
                  }
                  placeholder="Ej. Merienda, médico, cumple..."
                  placeholderTextColor="#9CA3AF"
                  style={styles.textInput}
                  value={templateForm.label}
                />
                <TextInput
                  onChangeText={(value) =>
                    setTemplateForm((currentForm) => ({
                      ...currentForm,
                      title: value,
                    }))
                  }
                  placeholder="Ej. Merienda, médico, cumple..."
                  placeholderTextColor="#9CA3AF"
                  style={styles.textInput}
                  value={templateForm.title}
                />
                <TextInput
                  onChangeText={(value) =>
                    setTemplateForm((currentForm) => ({
                      ...currentForm,
                      location: value,
                    }))
                  }
                  placeholder="Ej. casa, restaurante, consulta..."
                  placeholderTextColor="#9CA3AF"
                  style={styles.textInput}
                  value={templateForm.location}
                />
                <TextInput
                  multiline
                  onChangeText={(value) =>
                    setTemplateForm((currentForm) => ({
                      ...currentForm,
                      description: value,
                    }))
                  }
                  placeholder="Detalles, sitio, cosas que llevar..."
                  placeholderTextColor="#9CA3AF"
                  style={[styles.textInput, styles.templateDescriptionInput]}
                  textAlignVertical="top"
                  value={templateForm.description}
                />

                <View style={styles.fieldGroup}>
                  <Text style={styles.inputLabel}>Hora</Text>
                  <Pressable
                    accessibilityLabel="Seleccionar hora de la plantilla"
                    style={styles.timeSelectButton}
                    onPress={openTemplateTimePicker}
                  >
                    <Ionicons
                      name="time-outline"
                      size={18}
                      color={mutedIconColor}
                    />
                    <Text style={styles.timeSelectText}>
                      {templateForm.startTime}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.templateTaskComposer}>
                  <TextInput
                    multiline
                    onChangeText={(value) =>
                      setTemplateForm((currentForm) => ({
                        ...currentForm,
                        taskDraft: value,
                      }))
                    }
                    onSubmitEditing={addTemplateTask}
                    placeholder="Añadir tarea dentro del evento"
                    placeholderTextColor="#9CA3AF"
                    returnKeyType="done"
                    scrollEnabled={false}
                    style={styles.templateTaskInput}
                    textAlignVertical="top"
                    value={templateForm.taskDraft}
                  />
                  <Pressable
                    accessibilityLabel="Añadir tarea"
                    disabled={!templateForm.taskDraft.trim()}
                    style={[
                      styles.templateTaskAddButton,
                      !templateForm.taskDraft.trim() &&
                        styles.templateTaskAddButtonDisabled,
                    ]}
                    onPress={addTemplateTask}
                  >
                    <Ionicons name="add" size={20} color="#FFFFFF" />
                  </Pressable>
                </View>
                {templateForm.tasks.length === 0 ? (
                  <View style={styles.templateTaskEmptyBox}>
                    <Ionicons name="list-outline" size={18} color="#6B7280" />
                    <Text style={styles.templateTaskEmptyText}>
                      Puedes añadir tareas para que se creen con la plantilla.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.templateTaskList}>
                    {templateForm.tasks.map((task, index) => (
                      <View
                        key={`${task}-${index}`}
                        style={styles.templateTaskItem}
                      >
                        <TextInput
                          multiline
                          onChangeText={(value) =>
                            updateTemplateTask(index, value)
                          }
                          placeholder="Nombre de la tarea"
                          placeholderTextColor="#9CA3AF"
                          scrollEnabled={false}
                          style={styles.templateTaskItemInput}
                          value={task}
                        />
                        <Pressable
                          accessibilityLabel="Borrar tarea"
                          style={styles.templateTaskDeleteButton}
                          onPress={() => deleteTemplateTask(index)}
                        >
                          <Ionicons name="close" size={17} color="#B42318" />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                )}
                {templateError ? (
                  <Text style={styles.fieldError}>{templateError}</Text>
                ) : null}

                <View style={styles.templateQuickRows}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.templateOptionRow}>
                      {[
                        "15 min antes",
                        "30 min antes",
                        "1 hora antes",
                        "2 horas antes",
                        "3 horas antes",
                        "Sin aviso",
                      ].map((reminder) => {
                        const isSelected = templateForm.reminder === reminder;

                        return (
                          <Pressable
                            key={reminder}
                            style={[
                              styles.templateOptionChip,
                              isSelected && styles.templateOptionChipSelected,
                            ]}
                            onPress={() =>
                              setTemplateForm((currentForm) => ({
                                ...currentForm,
                                reminder,
                              }))
                            }
                          >
                            <Text
                              style={[
                                styles.templateOptionChipText,
                                isSelected &&
                                  styles.templateOptionChipTextSelected,
                              ]}
                            >
                              {reminder}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </ScrollView>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.templateOptionRow}>
                      {categories.map((category) => {
                        const isSelected =
                          templateForm.categoryId === category.id;

                        return (
                          <Pressable
                            key={category.id}
                            style={[
                              styles.templateOptionChip,
                              isSelected && {
                                backgroundColor: category.color,
                                borderColor: category.color,
                              },
                            ]}
                            onPress={() =>
                              setTemplateForm((currentForm) => ({
                                ...currentForm,
                                categoryId: category.id,
                              }))
                            }
                          >
                            <Text
                              style={[
                                styles.templateOptionChipText,
                                isSelected &&
                                  styles.templateOptionChipTextSelected,
                              ]}
                            >
                              {category.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </ScrollView>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.templateOptionRow}>
                      {CATEGORY_ICON_OPTIONS.map((icon) => {
                        const isSelected = templateForm.icon === icon;

                        return (
                          <Pressable
                            key={icon}
                            style={[
                              styles.iconOption,
                              isSelected && styles.iconOptionSelected,
                            ]}
                            onPress={() =>
                              setTemplateForm((currentForm) => ({
                                ...currentForm,
                                icon,
                              }))
                            }
                          >
                            <Ionicons
                              name={icon}
                              size={18}
                              color={isSelected ? "#FFFFFF" : primaryIconColor}
                            />
                          </Pressable>
                        );
                      })}
                    </View>
                  </ScrollView>
                </View>

                <View style={styles.actions}>
                  {selectedTemplate ? (
                    <Pressable
                      disabled={!canEditSelectedSettingsAgenda}
                      style={[
                        styles.deleteButton,
                        !canEditSelectedSettingsAgenda && styles.disabledButton,
                      ]}
                      onPress={() => confirmDeleteTemplate(selectedTemplate.id)}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={19}
                        color="#B42318"
                      />
                      <Text style={styles.deleteButtonText}>Borrar</Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    disabled={isLoading || !canEditSelectedSettingsAgenda}
                    style={[
                      styles.saveButton,
                      (isLoading || !canEditSelectedSettingsAgenda) &&
                        styles.saveButtonDisabled,
                    ]}
                    onPress={() => {
                      void saveTemplate();
                    }}
                  >
                    <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                    <Text style={styles.saveButtonText}>
                      {selectedTemplate
                        ? "Guardar plantilla"
                        : "Crear plantilla"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>

              </>
            ) : null}

            {mode === "categories" ? (
              <>
            <View style={styles.subscreenHeader}>
              <Pressable
                accessibilityLabel="Volver a ajustes"
                style={styles.secondaryButton}
                onPress={closeSettingsScreen}
              >
                <Ionicons name="chevron-back" size={18} color={primaryIconColor} />
                <Text style={styles.secondaryButtonText}>Ajustes</Text>
              </Pressable>
            </View>

            {renderSettingsAgendaScopeSelector()}

            <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <View>
                  <Text style={styles.sectionLabel}>Tus categorías</Text>
                  <Text style={styles.panelTitle}>Icono, color y contador</Text>
                </View>
                <Pressable
                  disabled={!canEditSelectedSettingsAgenda}
                  style={[
                    styles.secondaryButton,
                    !canEditSelectedSettingsAgenda && styles.disabledButton,
                  ]}
                  onPress={startNewCategory}
                >
                  <Ionicons name="add" size={18} color={primaryIconColor} />
                  <Text style={styles.secondaryButtonText}>Nueva</Text>
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={styles.categoryStrip}
                horizontal
                showsHorizontalScrollIndicator={false}
              >
                {categories.map((category) => {
                  const isSelected = editingCategoryId === category.id;
                  const eventCount = categoryCounts[category.id] ?? 0;

                  return (
                    <Pressable
                      key={category.id}
                      style={[
                        styles.categoryCard,
                        isSelected && {
                          backgroundColor: category.color,
                          borderColor: category.color,
                        },
                      ]}
                      onPress={() => selectCategory(category)}
                    >
                      <View
                        style={[
                          styles.categoryIcon,
                          {
                            backgroundColor: isSelected
                              ? "#FFFFFF"
                              : isDark
                                ? "rgba(255,255,255,0.08)"
                                : category.tone,
                          },
                        ]}
                      >
                        <Ionicons
                          name={category.icon}
                          size={24}
                          color={category.color}
                        />
                      </View>
                      <Text
                        style={[
                          styles.categoryName,
                          isSelected && styles.categoryNameSelected,
                        ]}
                        numberOfLines={2}
                      >
                        {category.label}
                      </Text>
                      <Text
                        style={[
                          styles.categoryCount,
                          isSelected && styles.categoryCountSelected,
                        ]}
                      >
                        {eventCount} {eventCount === 1 ? "evento" : "eventos"}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.panel}>
              <View style={styles.editorHeader}>
                <View
                  style={[
                    styles.editorPreviewIcon,
                    {
                      backgroundColor: isDark
                        ? "rgba(255,255,255,0.08)"
                        : categoryForm.tone,
                    },
                  ]}
                >
                  <Ionicons
                    name={categoryForm.icon}
                    size={24}
                    color={categoryForm.color}
                  />
                </View>
                <View style={styles.editorTitleBlock}>
                  <Text style={styles.sectionLabel}>
                    {selectedCategory ? "Editar categoría" : "Nueva categoría"}
                  </Text>
                  <Text style={styles.panelTitle} numberOfLines={1}>
                    {categoryForm.label.trim() || "Sin nombre"}
                  </Text>
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Nombre</Text>
                <TextInput
                  onChangeText={(value) => {
                    setCategoryForm((currentForm) => ({
                      ...currentForm,
                      label: value,
                    }));
                    setCategoryError("");
                  }}
                  placeholder="Ej. Viajes, salud, compras..."
                  placeholderTextColor="#9CA3AF"
                  style={[
                    styles.textInput,
                    categoryError && styles.textInputError,
                  ]}
                  value={categoryForm.label}
                />
                {categoryError ? (
                  <Text style={styles.fieldError}>{categoryError}</Text>
                ) : null}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Icono</Text>
                <View style={styles.iconGrid}>
                  {CATEGORY_ICON_OPTIONS.map((icon) => {
                    const isSelected = categoryForm.icon === icon;

                    return (
                      <Pressable
                        key={icon}
                        style={[
                          styles.iconOption,
                          isSelected && {
                            backgroundColor: categoryForm.color,
                            borderColor: categoryForm.color,
                          },
                        ]}
                        onPress={() =>
                          setCategoryForm((currentForm) => ({
                            ...currentForm,
                            icon,
                          }))
                        }
                      >
                        <Ionicons
                          name={icon}
                          size={19}
                          color={isSelected ? "#FFFFFF" : primaryIconColor}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Color</Text>
                <View style={styles.colorRow}>
                  {EVENT_COLORS.map((palette) => {
                    const isSelected = categoryForm.color === palette.color;

                    return (
                      <Pressable
                        key={palette.color}
                        style={[
                          styles.colorSwatchOuter,
                          isSelected && styles.colorSwatchOuterSelected,
                        ]}
                        onPress={() =>
                          selectPalette(palette.color, palette.tone)
                        }
                      >
                        <View
                          style={[
                            styles.colorSwatch,
                            { backgroundColor: palette.color },
                          ]}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {selectedCategory?.id === FALLBACK_CATEGORY_ID ? (
                <View style={styles.noticeBox}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={18}
                    color="#3D8B7D"
                  />
                  <Text style={styles.noticeText}>
                    Personal es la categoría segura de la agenda. Puedes cambiar
                    su aspecto, pero no borrarla.
                  </Text>
                </View>
              ) : null}

              <View style={styles.actions}>
                {selectedCategory &&
                selectedCategory.id !== FALLBACK_CATEGORY_ID ? (
                  <Pressable
                    disabled={!canEditSelectedSettingsAgenda}
                    style={[
                      styles.deleteButton,
                      !canEditSelectedSettingsAgenda && styles.disabledButton,
                    ]}
                    onPress={() => confirmDeleteCategory(selectedCategory.id)}
                  >
                    <Ionicons name="trash-outline" size={19} color="#B42318" />
                    <Text style={styles.deleteButtonText}>Borrar</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  disabled={isLoading || !canEditSelectedSettingsAgenda}
                  style={[
                    styles.saveButton,
                    (isLoading || !canEditSelectedSettingsAgenda) &&
                      styles.saveButtonDisabled,
                  ]}
                  onPress={() => {
                    void saveCategory();
                  }}
                >
                  <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                  <Text style={styles.saveButtonText}>
                    {selectedCategory ? "Guardar cambios" : "Crear categoría"}
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.infoPanel}>
              <Ionicons
                name="information-circle-outline"
                size={21}
                color="#4D74B8"
              />
              <Text style={styles.infoText}>
                Al borrar una categoría con eventos, esos eventos pasan
                automáticamente a Personal para no perder nada.
              </Text>
            </View>
              </>
            ) : null}
            </>
          )
        ) : (
          <View style={styles.lockedPanel}>
            <View style={styles.lockedIcon}>
              <Ionicons
                name="lock-closed-outline"
                size={25}
                color={primaryIconColor}
              />
            </View>
            <Text style={styles.lockedTitle}>Categorías privadas</Text>
            <Text style={styles.lockedText}>
              Inicia sesión desde Inicio para gestionar tus categorías, colores
              e iconos. Así evitamos mostrar datos locales de otra sesión.
            </Text>
          </View>
        )}
      </ScrollView>
      {appToast ? (() => {
        const toastPalette = TOAST_PALETTE[appToast.variant];

        return (
          <Animated.View
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            style={[
              styles.appToast,
              {
                backgroundColor: toastPalette.backgroundColor,
                opacity: toastOpacity,
                transform: [{ translateY: toastTranslateY }],
              },
            ]}
          >
            <View
              style={[
                styles.appToastIconWrap,
                { backgroundColor: toastPalette.iconBackgroundColor },
              ]}
            >
              <Ionicons
                name={appToast.icon}
                size={18}
                color={toastPalette.iconColor}
              />
            </View>
            <View style={styles.appToastTextBlock}>
              <Text style={styles.appToastTitle} numberOfLines={1}>
                {appToast.title}
              </Text>
              {appToast.message ? (
                <Text style={styles.appToastText} numberOfLines={1}>
                  {appToast.message}
                </Text>
              ) : null}
            </View>
            {appToast.action ? (
              <Pressable
                accessibilityLabel={`${appToast.action.label} en Agenda`}
                accessibilityRole="button"
                style={styles.appToastActionButton}
                onPress={() =>
                  openSharedAgendaInAgenda(appToast.action!.agendaScopeId)
                }
              >
                <Text style={styles.appToastActionText}>
                  {appToast.action.label}
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityLabel="Cerrar aviso"
              accessibilityRole="button"
              hitSlop={8}
              style={styles.appToastCloseButton}
              onPress={hideAppToast}
            >
              <Ionicons name="close" size={17} color="#FFFFFF" />
            </Pressable>
          </Animated.View>
        );
      })() : null}
      {isTemplateTimePickerOpen ? (
        <View style={styles.timePickerOverlay}>
          <Pressable
            style={styles.timePickerBackdrop}
            onPress={closeTemplateTimePicker}
          />
          <View style={styles.timePickerCard}>
            <View style={styles.timePickerHeader}>
              <View>
                <Text style={styles.timePickerSectionLabel}>
                  Hora del evento
                </Text>
                <Text style={styles.timePickerTitle}>
                  {timePickerHour}:{timePickerMinute}
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Cerrar selector de hora"
                style={styles.timePickerCloseButton}
                onPress={closeTemplateTimePicker}
              >
                <Ionicons name="close" size={22} color={primaryIconColor} />
              </Pressable>
            </View>

            <View style={styles.timePickerColumns}>
              <View style={styles.timePickerColumn}>
                <Text style={styles.timePickerInputLabel}>Hora</Text>
                <ScrollView
                  style={styles.timePickerScroll}
                  showsVerticalScrollIndicator={false}
                >
                  {HOURS.map((hour) => {
                    const isSelected = timePickerHour === hour;

                    return (
                      <Pressable
                        key={hour}
                        style={[
                          styles.timePickerOption,
                          isSelected && styles.timePickerOptionSelected,
                        ]}
                        onPress={() => setTimePickerHour(hour)}
                      >
                        <Text
                          style={[
                            styles.timePickerOptionText,
                            isSelected && styles.timePickerOptionTextSelected,
                          ]}
                        >
                          {hour}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.timePickerColumn}>
                <Text style={styles.timePickerInputLabel}>Minutos</Text>
                <ScrollView
                  style={styles.timePickerScroll}
                  showsVerticalScrollIndicator={false}
                >
                  {MINUTES.map((minute) => {
                    const isSelected = timePickerMinute === minute;

                    return (
                      <Pressable
                        key={minute}
                        style={[
                          styles.timePickerOption,
                          isSelected && styles.timePickerOptionSelected,
                        ]}
                        onPress={() => setTimePickerMinute(minute)}
                      >
                        <Text
                          style={[
                            styles.timePickerOptionText,
                            isSelected && styles.timePickerOptionTextSelected,
                          ]}
                        >
                          {minute}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </View>

            <Pressable
              style={styles.timePickerSaveButton}
              onPress={confirmTemplateTimePicker}
            >
              <Ionicons name="checkmark" size={20} color="#FFFFFF" />
              <Text style={styles.timePickerSaveButtonText}>
                Usar esta hora
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

export default function SettingsScreen() {
  return <SettingsScreenContent mode="main" />;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F7F5F0",
  },
  loadingScreen: {
    alignItems: "center",
    flex: 1,
    gap: 10,
    justifyContent: "center",
  },
  loadingText: {
    color: "#1F2A37",
    fontSize: 17,
    fontWeight: "800",
  },
  content: {
    paddingBottom: 36,
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  kicker: {
    color: "#7C6250",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0,
    marginBottom: 4,
    textTransform: "uppercase",
  },
  title: {
    color: "#1F2A37",
    fontSize: 32,
    fontWeight: "900",
    lineHeight: 38,
  },
  subtitle: {
    color: "#5F6B7A",
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 22,
    marginTop: 12,
  },
  accountPanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 18,
    padding: 16,
  },
  accountHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
  },
  accountIcon: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  accountTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  accountTitle: {
    color: "#172033",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 3,
  },
  accountText: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 19,
    marginTop: 4,
  },
  accountMetaGrid: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  accountMetaItem: {
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minHeight: 82,
    padding: 12,
  },
  accountMetaLabel: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "900",
    marginTop: 8,
    textTransform: "uppercase",
  },
  accountMetaValue: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "900",
    marginTop: 3,
  },
  accountActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  ghostButton: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 44,
  },
  ghostButtonText: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "900",
  },
  signOutButton: {
    alignItems: "center",
    backgroundColor: "#FEF3F2",
    borderColor: "#FECACA",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 44,
  },
  signOutButtonText: {
    color: "#B42318",
    fontSize: 13,
    fontWeight: "900",
  },
  disabledButton: {
    opacity: 0.62,
  },
  syncHealthPanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 14,
    padding: 16,
  },
  syncHealthHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
  },
  syncHealthIcon: {
    alignItems: "center",
    borderRadius: 8,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  syncHealthTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  syncHealthTitle: {
    color: "#172033",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 3,
  },
  syncHealthText: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 19,
    marginTop: 4,
  },
  syncCenterCard: {
    alignItems: "flex-start",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
    padding: 12,
  },
  syncCenterCardIcon: {
    alignItems: "center",
    borderRadius: 8,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  syncCenterCardBody: {
    flex: 1,
    minWidth: 0,
  },
  syncCenterCardTitle: {
    color: "#172033",
    fontSize: 15,
    fontWeight: "900",
  },
  syncCenterCardText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 18,
    marginTop: 4,
  },
  syncPendingList: {
    gap: 8,
    marginTop: 10,
  },
  syncPendingRow: {
    alignItems: "center",
    backgroundColor: "#FFF7E8",
    borderColor: "#FFE0AF",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 38,
    paddingHorizontal: 12,
  },
  syncPendingRowLabel: {
    color: "#6B4B16",
    fontSize: 12,
    fontWeight: "900",
    textTransform: "capitalize",
  },
  syncPendingRowCount: {
    color: "#B45309",
    fontSize: 13,
    fontWeight: "900",
  },
  syncHealthRows: {
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    gap: 9,
    marginTop: 14,
    padding: 12,
  },
  syncHealthRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between",
  },
  syncHealthLabel: {
    color: "#6B7280",
    flexShrink: 0,
    fontSize: 12,
    fontWeight: "800",
  },
  syncHealthValue: {
    color: "#172033",
    flex: 1,
    fontSize: 12,
    fontWeight: "900",
    textAlign: "right",
  },
  syncHealthActions: {
    flexDirection: "column",
    gap: 10,
    marginTop: 14,
  },
  syncHealthPrimaryButton: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 8,
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 10,
  },
  syncHealthPrimaryText: {
    color: "#FFFFFF",
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "900",
  },
  syncHealthSecondaryButton: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 10,
  },
  syncHealthSecondaryText: {
    color: "#172033",
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "900",
  },
  syncHealthDangerButton: {
    alignItems: "center",
    backgroundColor: "#FEF3F2",
    borderColor: "#FECACA",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 10,
  },
  syncHealthDangerText: {
    color: "#B42318",
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "900",
  },
  themeStatusBadge: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 34,
    paddingHorizontal: 10,
  },
  themeStatusText: {
    color: "#172033",
    fontSize: 12,
    fontWeight: "900",
  },
  themeOptionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
  },
  themeOption: {
    alignItems: "flex-start",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    gap: 6,
    minHeight: 92,
    padding: 11,
  },
  themeOptionSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  themeOptionTitle: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "900",
  },
  themeOptionTitleSelected: {
    color: "#FFFFFF",
  },
  themeOptionText: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "800",
  },
  themeOptionTextSelected: {
    color: "#D8DEE9",
  },
  summaryGrid: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  summaryCard: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minHeight: 76,
    padding: 13,
  },
  summaryValue: {
    color: "#1F2A37",
    fontSize: 24,
    fontWeight: "900",
  },
  summaryLabel: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 4,
  },
  dataPanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 18,
    padding: 16,
  },
  backupBox: {
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 14,
    padding: 13,
  },
  backupHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 11,
  },
  backupIcon: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  backupTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  backupTitle: {
    color: "#172033",
    fontSize: 15,
    fontWeight: "900",
  },
  backupText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
    marginTop: 3,
  },
  backupActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  backupButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 10,
  },
  backupImportButton: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  backupButtonText: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "900",
  },
  backupImportButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },
  backupStatus: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
    marginTop: 10,
  },
  tutorialHero: {
    alignItems: "flex-start",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    padding: 13,
  },
  tutorialHeroIcon: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  tutorialHeroTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  tutorialHeroText: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
    marginTop: 5,
  },
  tutorialStepList: {
    gap: 10,
    marginTop: 14,
  },
  tutorialStepCard: {
    alignItems: "flex-start",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 11,
    padding: 12,
  },
  tutorialStepIcon: {
    alignItems: "center",
    borderRadius: 8,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  tutorialStepBody: {
    flex: 1,
    minWidth: 0,
  },
  tutorialStepIndex: {
    color: "#8A6F5A",
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  tutorialStepTitle: {
    color: "#172033",
    fontSize: 15,
    fontWeight: "900",
    marginTop: 3,
  },
  tutorialStepText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
    marginTop: 4,
  },
  reminderInfoBox: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
    padding: 13,
  },
  reminderInfoIcon: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  reminderInfoBody: {
    flex: 1,
    minWidth: 0,
  },
  reminderInfoTitle: {
    color: "#172033",
    fontSize: 15,
    fontWeight: "900",
  },
  reminderInfoText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
    marginTop: 3,
  },
  reminderPreviewBox: {
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 14,
    padding: 13,
  },
  reminderActions: {
    gap: 10,
    marginTop: 14,
  },
  appToast: {
    alignItems: "center",
    backgroundColor: "#111827",
    borderColor: "rgba(255,255,255,0.16)",
    borderRadius: 18,
    borderWidth: 1,
    bottom: Platform.OS === "ios" ? 100 : 88,
    flexDirection: "row",
    gap: 12,
    left: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    position: "absolute",
    right: 16,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
    elevation: 12,
    zIndex: 40,
  },
  appToastIconWrap: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 999,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  appToastTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  appToastTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
  },
  appToastText: {
    color: "#D8DEE9",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2,
  },
  appToastActionButton: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.16)",
    borderColor: "rgba(255,255,255,0.22)",
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
    justifyContent: "center",
    minHeight: 32,
    paddingHorizontal: 12,
  },
  appToastActionText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
  },
  appToastCloseButton: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 999,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  trashCountBadge: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    height: 34,
    justifyContent: "center",
    minWidth: 34,
    paddingHorizontal: 10,
  },
  trashCountText: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "900",
  },
  trashViewHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  trashViewTitleBlock: {
    marginTop: 18,
  },
  trashViewText: {
    color: "#6B7280",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
    marginTop: 6,
  },
  trashScopeNotice: {
    alignItems: "flex-start",
    backgroundColor: "#FFF8EC",
    borderColor: "#F8E2BA",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    marginTop: 12,
    padding: 12,
  },
  trashScopeNoticeText: {
    color: "#7A4E16",
    flex: 1,
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
  },
  trashBulkActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  sharingHero: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
  },
  sharingHeroIcon: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  sharingHeroBody: {
    flex: 1,
    minWidth: 0,
  },
  sharingHeroText: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 19,
    marginTop: 6,
  },
  sharingReadinessBox: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    minHeight: 62,
    padding: 11,
  },
  sharingReadinessIcon: {
    alignItems: "center",
    borderRadius: 8,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  sharingReadinessBody: {
    flex: 1,
    minWidth: 0,
  },
  sharingReadinessTitle: {
    color: "#172033",
    fontSize: 14,
    fontWeight: "900",
  },
  sharingReadinessText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
    marginTop: 2,
  },
  sharingReadinessButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flexShrink: 0,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  sharingGuideList: {
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    marginTop: 14,
    padding: 12,
  },
  sharingGuideStep: {
    alignItems: "center",
    flexDirection: "row",
    gap: 9,
  },
  sharingGuideNumber: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 999,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  sharingGuideNumberText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
  },
  sharingGuideText: {
    color: "#374151",
    flex: 1,
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
  },
  sharingInviteBox: {
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    marginTop: 14,
    padding: 13,
  },
  sharingCreateRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  sharingCreateInput: {
    flex: 1,
  },
  sharingCreateButton: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 8,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  sharingWorkspaceCard: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#D8E3F7",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 11,
    padding: 12,
  },
  sharingWorkspaceIcon: {
    alignItems: "center",
    borderRadius: 14,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  sharingWorkspaceBody: {
    flex: 1,
    minWidth: 0,
  },
  sharingWorkspaceTitle: {
    color: "#172033",
    fontSize: 17,
    fontWeight: "900",
    marginTop: 2,
  },
  sharingWorkspaceMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 3,
  },
  sharingAgendaStrip: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 2,
  },
  sharingAgendaCard: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 42,
    paddingHorizontal: 11,
  },
  sharingAgendaCardSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  sharingAgendaDot: {
    borderRadius: 6,
    height: 10,
    width: 10,
  },
  sharingAgendaTitle: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "900",
    maxWidth: 150,
  },
  sharingAgendaTitleSelected: {
    color: "#FFFFFF",
  },
  sharingSelectedHint: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: -4,
  },
  sharingManageBox: {
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    marginTop: 14,
    padding: 12,
  },
  sharingBlockTitle: {
    color: "#374151",
    fontSize: 14,
    fontWeight: "900",
    marginTop: 16,
  },
  sharingAccessSummary: {
    backgroundColor: "#F7F9FC",
    borderColor: "#E2E8F0",
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    marginTop: 10,
    padding: 12,
  },
  sharingAccessSummaryHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  sharingAccessSummaryIcon: {
    alignItems: "center",
    backgroundColor: "#3D8B7D",
    borderRadius: 8,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  sharingAccessSummaryTitle: {
    color: "#172033",
    fontSize: 14,
    fontWeight: "900",
  },
  sharingAccessSummaryText: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2,
  },
  sharingAccessSummaryPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  sharingAccessSummaryPill: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E2E8F0",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    minHeight: 30,
    paddingHorizontal: 9,
  },
  sharingAccessSummaryPillText: {
    color: "#334155",
    fontSize: 12,
    fontWeight: "900",
  },
  sharingSectionTitle: {
    color: "#172033",
    fontSize: 15,
    fontWeight: "900",
  },
  sharingManageRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  sharingManageInput: {
    flex: 1,
  },
  sharingManageSaveButton: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 8,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  sharingDangerButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#FFF4F2",
    borderColor: "#FFD9D4",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    minHeight: 40,
    paddingHorizontal: 12,
  },
  sharingDangerButtonText: {
    color: "#B42318",
    fontSize: 13,
    fontWeight: "900",
  },
  sharingDangerZone: {
    alignItems: "flex-start",
    backgroundColor: "#FFF4F2",
    borderColor: "#FFD9D4",
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    marginTop: 16,
    padding: 12,
  },
  sharingDangerZoneTitle: {
    color: "#B42318",
    fontSize: 14,
    fontWeight: "900",
  },
  sharingDangerZoneText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
    marginTop: 3,
  },
  sharingRoleRow: {
    flexDirection: "row",
    gap: 8,
  },
  sharingRoleOption: {
    alignItems: "flex-start",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 76,
    padding: 10,
  },
  sharingRoleOptionSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  sharingRoleTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  sharingRoleTitle: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "900",
  },
  sharingRoleTitleSelected: {
    color: "#FFFFFF",
  },
  sharingRoleText: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "800",
    lineHeight: 15,
    marginTop: 3,
  },
  sharingRoleTextSelected: {
    color: "#D8DEE9",
  },
  sharingList: {
    gap: 8,
    marginTop: 14,
  },
  sharingItem: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    minHeight: 58,
    paddingHorizontal: 10,
  },
  sharingNotificationCard: {
    backgroundColor: "#FAF8F4",
    borderColor: "#D8E3F7",
    borderRadius: 8,
    borderWidth: 1,
    gap: 12,
    padding: 12,
  },
  sharingNotificationHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 10,
  },
  sharingNotificationIcon: {
    alignItems: "center",
    backgroundColor: "#4D74B8",
    borderRadius: 10,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  sharingNotificationBody: {
    flex: 1,
    minWidth: 0,
  },
  sharingNotificationTopRow: {
    alignItems: "center",
    flexDirection: "row",
    marginBottom: 4,
  },
  sharingNotificationBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#EAF0FB",
    borderColor: "#D8E3F7",
    borderRadius: 999,
    borderWidth: 1,
    color: "#4D74B8",
    fontSize: 11,
    fontWeight: "900",
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  sharingNotificationTitle: {
    color: "#172033",
    fontSize: 16,
    fontWeight: "900",
  },
  sharingNotificationText: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
    marginTop: 3,
  },
  sharingNotificationDetails: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  sharingNotificationPill: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    minHeight: 30,
    paddingHorizontal: 9,
  },
  sharingNotificationPillText: {
    color: "#172033",
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "900",
  },
  sharingNotificationAcceptButton: {
    alignItems: "center",
    backgroundColor: "#3D8B7D",
    borderRadius: 8,
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 44,
  },
  sharingNotificationAcceptText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
  },
  sharingSentInviteCard: {
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    padding: 10,
  },
  sharingSentInviteHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 9,
  },
  sharingSentInviteIcon: {
    alignItems: "center",
    backgroundColor: "#D28A2E",
    borderRadius: 8,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  sharingSentStatusBadge: {
    backgroundColor: "#FFF1DF",
    borderColor: "#F4D7B2",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  sharingSentStatusBadgeExpired: {
    backgroundColor: "#FFF4F2",
    borderColor: "#FFD9D4",
  },
  sharingSentStatusBadgeRevoked: {
    backgroundColor: "#F3F4F6",
    borderColor: "#E5E7EB",
  },
  sharingSentStatusText: {
    color: "#624514",
    fontSize: 11,
    fontWeight: "900",
  },
  sharingSentActions: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  sharingSentResendButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#E7F4F1",
    borderColor: "#CFE7E1",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 10,
  },
  sharingSentResendText: {
    color: "#27675C",
    fontSize: 12,
    fontWeight: "900",
  },
  sharingSentCancelButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#FFF4F2",
    borderColor: "#FFD9D4",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 10,
  },
  sharingSentCancelText: {
    color: "#B42318",
    fontSize: 12,
    fontWeight: "900",
  },
  sharingHistoryAgendaStrip: {
    gap: 8,
    paddingRight: 4,
    paddingTop: 12,
  },
  sharingHistoryAgendaChip: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    minHeight: 50,
    minWidth: 164,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  sharingHistoryAgendaChipSelected: {
    backgroundColor: "#172033",
    borderColor: "#172033",
  },
  sharingHistoryAgendaDot: {
    borderRadius: 7,
    height: 14,
    width: 14,
  },
  sharingHistoryAgendaTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  sharingHistoryAgendaTitle: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "900",
  },
  sharingHistoryAgendaTitleSelected: {
    color: "#FFFFFF",
  },
  sharingHistoryAgendaMeta: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2,
  },
  sharingHistoryAgendaMetaSelected: {
    color: "#DDE6F3",
  },
  sharingActivityList: {
    gap: 8,
    marginTop: 14,
  },
  sharingActivityCompactBox: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
    padding: 12,
  },
  sharingActivityCompactTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  sharingActivityCompactTitle: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "900",
  },
  sharingActivityCompactText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2,
  },
  sharingActivityHeaderActions: {
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 0,
    gap: 8,
  },
  sharingActivityToggleButton: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 36,
    paddingHorizontal: 10,
  },
  sharingActivityExpandInlineButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#F7F5F0",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: 10,
    minHeight: 34,
    paddingHorizontal: 10,
  },
  sharingActivityToggleText: {
    color: "#172033",
    fontSize: 12,
    fontWeight: "900",
  },
  sharingActivityFilterRow: {
    gap: 8,
    paddingRight: 4,
    paddingTop: 12,
  },
  sharingActivityFilterChip: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 34,
    paddingHorizontal: 10,
  },
  sharingActivityFilterChipSelected: {
    backgroundColor: "#172033",
    borderColor: "#172033",
  },
  sharingActivityFilterText: {
    color: "#172033",
    fontSize: 12,
    fontWeight: "900",
  },
  sharingActivityFilterCount: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "900",
  },
  sharingActivityFilterTextSelected: {
    color: "#FFFFFF",
  },
  sharingActivityItem: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 66,
    padding: 10,
  },
  sharingActivityIcon: {
    alignItems: "center",
    backgroundColor: "#4D74B8",
    borderRadius: 10,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  sharingActivityTitle: {
    color: "#172033",
    fontSize: 14,
    fontWeight: "900",
  },
  sharingActivityText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
    marginTop: 3,
  },
  sharingActivityTime: {
    color: "#8A6F5A",
    flexShrink: 0,
    fontSize: 11,
    fontWeight: "900",
    maxWidth: 82,
    textAlign: "right",
  },
  sharingAcceptedCard: {
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    padding: 10,
  },
  sharingAcceptedHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 9,
    minHeight: 38,
  },
  sharingAcceptedMembers: {
    borderTopColor: "#EFE7DC",
    borderTopWidth: 1,
    gap: 8,
    paddingTop: 10,
  },
  sharingAcceptedMembersLabel: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  sharingLeaveButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#FFF4F2",
    borderColor: "#FFD9D4",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    minHeight: 36,
    paddingHorizontal: 10,
  },
  sharingLeaveButtonText: {
    color: "#B42318",
    fontSize: 12,
    fontWeight: "900",
  },
  sharingMemberPreviewRow: {
    flexDirection: "row",
    gap: 6,
    paddingRight: 2,
  },
  sharingMemberChip: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 4,
    maxWidth: 160,
    minHeight: 28,
    paddingHorizontal: 9,
  },
  sharingMemberChipOwner: {
    backgroundColor: "#EAF0FB",
    borderColor: "#D8E3F7",
  },
  sharingMemberChipText: {
    color: "#172033",
    flexShrink: 1,
    fontSize: 11,
    fontWeight: "900",
  },
  sharingItemIcon: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  sharingMemberCard: {
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    padding: 10,
  },
  sharingMemberHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 9,
    minHeight: 38,
  },
  sharingMemberRoleRow: {
    flexDirection: "row",
    gap: 8,
  },
  sharingMemberRoleButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 36,
    paddingHorizontal: 8,
  },
  sharingMemberRoleButtonSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  sharingMemberRoleText: {
    color: "#172033",
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "900",
  },
  sharingMemberRoleTextSelected: {
    color: "#FFFFFF",
  },
  sharingPendingBlock: {
    borderTopColor: "#EFE7DC",
    borderTopWidth: 1,
    marginTop: 16,
    paddingTop: 14,
  },
  subscreenHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "flex-start",
    marginBottom: 12,
  },
  shareInboxBanner: {
    alignItems: "flex-start",
    backgroundColor: "#FFF4F2",
    borderColor: "#FFD9D4",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
    marginTop: 12,
    padding: 14,
  },
  shareInboxIcon: {
    alignItems: "center",
    backgroundColor: "#E05D5D",
    borderRadius: 8,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  shareInboxBody: {
    flex: 1,
    minWidth: 0,
  },
  shareInboxKicker: {
    color: "#B42318",
    fontSize: 12,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  shareInboxTitle: {
    color: "#172033",
    fontSize: 17,
    fontWeight: "900",
    marginTop: 2,
  },
  shareInboxText: {
    color: "#4B5563",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
    marginTop: 3,
  },
  shareInboxActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  shareInboxPrimaryButton: {
    alignItems: "center",
    backgroundColor: "#E05D5D",
    borderRadius: 8,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: 12,
  },
  shareInboxPrimaryText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },
  shareInboxSecondaryButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#FFD9D4",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: 12,
  },
  shareInboxSecondaryText: {
    color: "#B42318",
    fontSize: 13,
    fontWeight: "900",
  },
  settingsLinkList: {
    gap: 10,
    marginTop: 14,
  },
  settingsLinkItem: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 62,
    paddingHorizontal: 12,
  },
  settingsLinkIcon: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  settingsLinkBadge: {
    alignItems: "center",
    backgroundColor: "#E05D5D",
    borderRadius: 999,
    justifyContent: "center",
    minHeight: 26,
    minWidth: 26,
    paddingHorizontal: 8,
  },
  settingsLinkBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
  },
  trashEntry: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    minHeight: 62,
    paddingHorizontal: 12,
  },
  trashEntryIcon: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  emptySettingsBox: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
    padding: 13,
  },
  emptySettingsText: {
    color: "#6B7280",
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
  },
  trashList: {
    gap: 8,
    marginTop: 14,
  },
  trashItem: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 58,
    paddingHorizontal: 10,
  },
  trashItemBody: {
    flex: 1,
    minWidth: 0,
  },
  trashItemTitle: {
    color: "#172033",
    fontSize: 14,
    fontWeight: "900",
  },
  trashItemMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 3,
  },
  trashRestoreButton: {
    backgroundColor: "#E7F4F1",
    borderColor: "#CFE7E1",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  trashRestoreButtonText: {
    color: "#27675C",
    fontSize: 12,
    fontWeight: "900",
  },
  trashDeleteButton: {
    alignItems: "center",
    backgroundColor: "#FEF3F2",
    borderColor: "#FECACA",
    borderRadius: 8,
    borderWidth: 1,
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  templateSettingsStrip: {
    gap: 10,
    paddingTop: 14,
  },
  templateSettingsCard: {
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 104,
    padding: 12,
    width: 124,
  },
  templateSettingsIcon: {
    alignItems: "center",
    borderRadius: 8,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  templateSettingsTitle: {
    color: "#172033",
    fontSize: 14,
    fontWeight: "900",
    marginTop: 9,
  },
  templateSettingsMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 3,
  },
  templateEditor: {
    gap: 10,
    marginTop: 16,
  },
  templateTasksInput: {
    minHeight: 92,
  },
  templateDescriptionInput: {
    minHeight: 76,
  },
  templateQuickRows: {
    gap: 10,
  },
  templateOptionRow: {
    flexDirection: "row",
    gap: 8,
  },
  templateOptionChip: {
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  templateOptionChipSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  templateOptionChipText: {
    color: "#374151",
    fontSize: 12,
    fontWeight: "900",
  },
  templateOptionChipTextSelected: {
    color: "#FFFFFF",
  },
  settingsScopePanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    marginTop: 16,
    padding: 14,
  },
  settingsScopeHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  settingsScopeTitle: {
    color: "#172033",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 2,
  },
  settingsScopeBadge: {
    backgroundColor: "#E7F4F1",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  settingsScopeBadgeReadOnly: {
    backgroundColor: "#FFF1DF",
  },
  settingsScopeBadgeText: {
    color: "#3D8B7D",
    fontSize: 12,
    fontWeight: "900",
  },
  settingsScopeBadgeTextReadOnly: {
    color: "#D28A2E",
  },
  settingsScopeStrip: {
    flexDirection: "row",
    gap: 8,
    paddingRight: 4,
  },
  settingsScopeChip: {
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 38,
    justifyContent: "center",
    maxWidth: 180,
    paddingHorizontal: 12,
  },
  settingsScopeChipText: {
    color: "#374151",
    fontSize: 13,
    fontWeight: "900",
  },
  settingsScopeChipTextSelected: {
    color: "#FFFFFF",
  },
  settingsScopeDescription: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
  },
  iconOptionSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  panel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 16,
    padding: 16,
  },
  panelHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  panelHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  collapsibleHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  collapsibleHeaderActions: {
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 0,
    gap: 8,
  },
  collapsibleContent: {
    marginTop: 14,
  },
  collapsibleSummaryText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "900",
  },
  sectionLabel: {
    color: "#8A6F5A",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  panelTitle: {
    color: "#172033",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 3,
  },
  panelSubtitle: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2,
  },
  secondaryButton: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 10,
  },
  secondaryButtonText: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "900",
  },
  sharingRefreshButton: {
    flexShrink: 0,
    paddingHorizontal: 9,
  },
  iconButton: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 999,
    borderWidth: 1,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  categoryStrip: {
    gap: 10,
    paddingTop: 14,
  },
  categoryCard: {
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 116,
    padding: 12,
    width: 124,
  },
  categoryIcon: {
    alignItems: "center",
    borderRadius: 8,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  categoryName: {
    color: "#172033",
    fontSize: 14,
    fontWeight: "900",
    lineHeight: 18,
    marginTop: 10,
  },
  categoryNameSelected: {
    color: "#FFFFFF",
  },
  categoryCount: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 4,
  },
  categoryCountSelected: {
    color: "#FFFFFF",
    opacity: 0.9,
  },
  editorHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  editorPreviewIcon: {
    alignItems: "center",
    borderRadius: 8,
    height: 50,
    justifyContent: "center",
    width: 50,
  },
  editorTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    color: "#374151",
    fontSize: 14,
    fontWeight: "900",
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    color: "#111827",
    fontSize: 16,
    fontWeight: "800",
    minHeight: 50,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  textInputError: {
    borderColor: "#B42318",
  },
  timeSelectButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 13,
  },
  timeSelectText: {
    color: "#111827",
    fontSize: 18,
    fontWeight: "800",
  },
  timePickerCloseButton: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#ECE3D8",
    borderRadius: 15,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  fieldError: {
    color: "#B42318",
    fontSize: 13,
    fontWeight: "800",
    marginTop: 7,
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  iconOption: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  colorRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  colorSwatchOuter: {
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: 8,
    borderWidth: 2,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  colorSwatchOuterSelected: {
    borderColor: "#1F2A37",
  },
  colorSwatch: {
    borderRadius: 8,
    height: 30,
    width: 30,
  },
  noticeBox: {
    alignItems: "center",
    backgroundColor: "#E7F4F1",
    borderColor: "#CFE7E1",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    marginBottom: 16,
    padding: 12,
  },
  noticeText: {
    color: "#1F2A37",
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
  },

  templateTaskComposer: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: 10,
  },
  templateTaskInput: {
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    color: "#111827",
    flex: 1,
    fontSize: 15,
    fontWeight: "800",
    minHeight: 50,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  templateTaskAddButton: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 8,
    height: 50,
    justifyContent: "center",
    width: 50,
  },
  templateTaskAddButtonDisabled: {
    opacity: 0.45,
  },
  templateTaskEmptyBox: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
    padding: 12,
  },
  templateTaskEmptyText: {
    color: "#6B7280",
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
  },
  templateTaskList: {
    gap: 8,
    marginTop: 10,
  },
  templateTaskItem: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  templateTaskItemInput: {
    color: "#111827",
    flex: 1,
    fontSize: 14,
    fontWeight: "800",
    minHeight: 36,
  },
  templateTaskDeleteButton: {
    alignItems: "center",
    backgroundColor: "#FEF3F2",
    borderRadius: 999,
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  timePickerOverlay: {
    alignItems: "center",
    bottom: 0,
    flex: 1,
    justifyContent: "center",
    left: 0,
    paddingHorizontal: 20,
    position: "absolute",
    right: 0,
    top: 0,
    zIndex: 20,
  },
  timePickerBackdrop: {
    backgroundColor: "rgba(17, 24, 39, 0.52)",
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  timePickerCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    elevation: 12,
    maxWidth: 420,
    padding: 18,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    width: "100%",
  },
  timePickerHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  timePickerSectionLabel: {
    color: "#8A6F5A",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  timePickerTitle: {
    color: "#1F2A37",
    fontSize: 32,
    fontWeight: "800",
    lineHeight: 38,
    marginTop: 2,
  },
  timePickerColumns: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 18,
    marginTop: 18,
  },
  timePickerColumn: {
    flex: 1,
  },
  timePickerInputLabel: {
    color: "#374151",
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 8,
  },
  timePickerScroll: {
    maxHeight: 220,
  },
  timePickerOption: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    minHeight: 44,
    justifyContent: "center",
    marginBottom: 8,
  },
  timePickerOptionSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  timePickerOptionText: {
    color: "#374151",
    fontSize: 17,
    fontWeight: "800",
  },
  timePickerOptionTextSelected: {
    color: "#FFFFFF",
  },
  timePickerSaveButton: {
    alignItems: "center",
    backgroundColor: "#172033",
    borderRadius: 16,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 52,
  },
  timePickerSaveButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  deleteButton: {
    alignItems: "center",
    backgroundColor: "#FEF3F2",
    borderColor: "#FECACA",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: 14,
  },
  deleteButtonText: {
    color: "#B42318",
    fontSize: 14,
    fontWeight: "900",
  },
  saveButton: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 8,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: 14,
  },
  saveButtonDisabled: {
    opacity: 0.65,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
  infoPanel: {
    alignItems: "flex-start",
    backgroundColor: "#EAF0FB",
    borderColor: "#D8E3F7",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    marginTop: 16,
    padding: 14,
  },
  infoText: {
    color: "#1F2A37",
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 19,
  },
  lockedPanel: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 22,
  },
  lockedIcon: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  lockedTitle: {
    color: "#1F2A37",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 12,
  },
  lockedText: {
    color: "#6B7280",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
    marginTop: 6,
    textAlign: "center",
  },
});

type SettingsStyles = typeof styles;

const webStyleOverrides = StyleSheet.create({
  safeArea: {
    minHeight: "100%",
  },
  content: {
    alignSelf: "center",
    maxWidth: 760,
    paddingBottom: 116,
    paddingHorizontal: 16,
    paddingTop: 14,
    width: "100%",
  },
  appToast: {
    bottom: 86,
    left: 14,
    right: 14,
  },
});

function getDarkSettingsStyleColor(propertyName: string, color: string) {
  const normalizedColor = color.toUpperCase();
  const isTextColor = propertyName === "color";
  const isBorderColor = propertyName.toLowerCase().includes("border");
  const isBackgroundColor = propertyName.toLowerCase().includes("background");

  if (isTextColor) {
    if (
      ["#1F2A37", "#172033", "#111827", "#334155", "#374151"].includes(
        normalizedColor,
      )
    ) {
      return "#F8FAFC";
    }

    if (
      ["#5F6B7A", "#64748B", "#6B7280", "#7C6250", "#8A6F5A"].includes(
        normalizedColor,
      )
    ) {
      return "#CBD5E1";
    }

    if (["#27675C", "#3D8B7D"].includes(normalizedColor)) {
      return "#9FE3D3";
    }

    if (normalizedColor === "#4D74B8") {
      return "#93C5FD";
    }

    if (["#624514", "#6B4B16", "#B45309"].includes(normalizedColor)) {
      return "#FCD34D";
    }

    if (normalizedColor === "#D28A2E") {
      return "#FDBA74";
    }

    if (normalizedColor === "#B42318") {
      return "#FDA4AF";
    }

    return color;
  }

  if (isBorderColor) {
    if (
      [
        "#CFE7E1",
        "#D8E3F7",
        "#E2E8F0",
        "#E5E7EB",
        "#E8DFD3",
        "#ECE3D8",
        "#EFE7DC",
        "#FFD9D4",
        "#F4D7B2",
        "#FFE0AF",
        "#FECACA",
      ].includes(normalizedColor)
    ) {
      return "#273244";
    }

    if (["#1F2A37", "#172033"].includes(normalizedColor)) {
      return "#475569";
    }

    return color;
  }

  if (isBackgroundColor) {
    if (
      ["#F7F5F0", "#FAF8F4", "#F9F7F3", "#F7F3EC", "#F0EBE3"].includes(
        normalizedColor,
      )
    ) {
      return "#0F172A";
    }

    if (["#FFFFFF", "#F3F4F6", "#F7F9FC"].includes(normalizedColor)) {
      return "#111827";
    }

    if (["#1F2A37", "#172033"].includes(normalizedColor)) {
      return "#334155";
    }

    if (["#FEF3F2", "#FFF4F2"].includes(normalizedColor)) {
      return "#3B1717";
    }

    if (["#E7F4F1"].includes(normalizedColor)) {
      return "#12362F";
    }

    if (["#EAF0FB"].includes(normalizedColor)) {
      return "#12233F";
    }

    if (["#FFF1DF", "#FFF7E8"].includes(normalizedColor)) {
      return "#3B2A12";
    }
  }

  return color;
}

function createDarkSettingsStyleOverrides<T extends Record<string, unknown>>(
  baseStyles: T,
) {
  return Object.entries(baseStyles).reduce(
    (overrides, [styleName, styleValue]) => {
      if (
        !styleValue ||
        typeof styleValue !== "object" ||
        Array.isArray(styleValue)
      ) {
        return overrides;
      }

      const nextStyle = Object.entries(styleValue).reduce(
        (styleOverride, [propertyName, propertyValue]) => {
          if (typeof propertyValue !== "string") {
            return styleOverride;
          }

          const nextColor = getDarkSettingsStyleColor(
            propertyName,
            propertyValue,
          );

          if (nextColor === propertyValue) {
            return styleOverride;
          }

          return {
            ...styleOverride,
            [propertyName]: nextColor,
          };
        },
        {} as Record<string, string>,
      );

      if (Object.keys(nextStyle).length === 0) {
        return overrides;
      }

      return {
        ...overrides,
        [styleName]: nextStyle,
      };
    },
    {} as Partial<Record<keyof T, object>>,
  );
}

const darkStyleOverrides = StyleSheet.create(
  createDarkSettingsStyleOverrides(styles),
);

function getSettingsStyles(isDark: boolean): SettingsStyles {
  let mergedStyles: SettingsStyles = styles;

  if (isDark) {
    mergedStyles = Object.keys(styles).reduce((nextStyles, styleName) => {
      const key = styleName as keyof SettingsStyles;

      return {
        ...nextStyles,
        [key]: darkStyleOverrides[key]
          ? [styles[key], darkStyleOverrides[key]]
          : styles[key],
      };
    }, {} as SettingsStyles);
  }

  if (Platform.OS !== "web") {
    return mergedStyles;
  }

  const settingsWebStyleOverrides = webStyleOverrides as Partial<
    Record<keyof SettingsStyles, object>
  >;

  return Object.keys(mergedStyles).reduce((nextStyles, styleName) => {
    const key = styleName as keyof SettingsStyles;
    const webOverride = settingsWebStyleOverrides[key];

    return {
      ...nextStyles,
      [key]: webOverride ? [mergedStyles[key], webOverride] : mergedStyles[key],
    };
  }, {} as SettingsStyles);
}
