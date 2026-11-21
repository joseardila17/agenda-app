import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import type { Session } from "@supabase/supabase-js";
import { router, useLocalSearchParams } from "expo-router";
import { File, Paths } from "expo-file-system";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  Alert,
  Animated,
  AppState,
  type AppStateStatus,
  FlatList,
  type GestureResponderEvent,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import {
  RectButton,
  Swipeable,
} from "react-native-gesture-handler";

import { supabase } from "@/lib/supabase";
import { useAppTheme } from "@/lib/app-theme";

type AgendaEvent = {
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
  category: EventCategory;
  notificationId?: string;
  deletedAt?: string;
  updatedAt?: string;
};

type EventForm = {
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
  category: EventCategory;
};

type AgendaEventTask = {
  agendaId?: string;
  id: string;
  eventId: string;
  title: string;
  completed: boolean;
  sortOrder: number;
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
  category: EventCategory | null;
  notification_id: string | null;
  deleted_at: string | null;
  updated_at: string | null;
};

type AgendaEventTaskRow = {
  agenda_id: string | null;
  user_id: string;
  id: string;
  event_id: string;
  title: string;
  completed: boolean | null;
  sort_order: number | null;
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
type EventCategory = string;
type CategoryFilter = "all" | EventCategory;
type StatusFilter = "pending" | "all" | "completed";
type CategoryIcon = keyof typeof Ionicons.glyphMap;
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
type HabitForm = {
  title: string;
  icon: CategoryIcon;
  color: string;
  tone: string;
  frequency: HabitFrequency;
  weekdays: number[];
};
type HabitFormErrors = Partial<Record<"title", string>>;
type SearchScope = "day" | "week" | "all";
type ActiveTimePicker = "startTime" | "reminderCustomAt" | null;
type FormErrors = Partial<Record<"reminder" | "title", string>>;
type FormHints = Partial<Record<"reminder", string>>;
type UpcomingEvent = {
  event: AgendaEvent;
  occurrenceDate: Date;
};
type DayStripItem = {
  date: Date;
  dateKey: string;
  label: string;
  startsMonth: boolean;
};
type SmartSearchDateFilter = {
  endDate: Date;
  label: string;
  startDate: Date;
};
type SmartSearchIntent = {
  categoryIds: string[];
  cleanQuery: string;
  dateFilter?: SmartSearchDateFilter;
  labels: string[];
  overdueOnly: boolean;
  reminderFilter?: "with" | "without";
  statusFilter?: StatusFilter;
};
type DayDropZone = {
  dateKey: string;
  height: number;
  index: number;
  width: number;
  x: number;
  y: number;
};
type HourDropZone = {
  height: number;
  hour: number;
  time: string;
  width: number;
  x: number;
  y: number;
};
type QuickDragState = {
  eventId: string;
  mode: "day" | "hour";
  targetIndex: number | null;
  targetHour: number | null;
  x: number;
  y: number;
};

type SwipeableEventRowProps = {
  children: ReactNode;
  completed: boolean;
  enabled?: boolean;
  onComplete: () => void;
  onDelete: () => void;
};
type CompletionAnimatedRowProps = {
  children: ReactNode;
  completed: boolean;
};
type QuickDraggableEventProps = {
  children: ReactNode;
  dragEnabled?: boolean;
  event: AgendaEvent;
  isDragging: boolean;
  onDragCancel: () => void;
  onDragEnd: (pageX: number, pageY: number) => void;
  onDragMove: (pageX: number, pageY: number) => void;
  onDragStart: (event: AgendaEvent, pageX: number, pageY: number) => void;
  onOpen: () => void;
  variant?: "compact" | "plain";
};
type ReminderVisualState =
  | "completed"
  | "overdue"
  | "now"
  | "soon"
  | "today"
  | "future";
type ReminderVisualInfo = {
  color: string;
  icon: CategoryIcon;
  label: string;
  state: ReminderVisualState;
  tone: string;
};
type ReminderBadgeProps = {
  currentTime: Date;
  event: AgendaEvent;
  occurrenceDate: Date;
  variant?: "compact" | "detail" | "inline";
};
type EventTaskPillProps = {
  color: string;
  tasks: AgendaEventTask[];
  variant?: "compact" | "detail" | "inline";
};
type AgendaEmptyStateProps = {
  actionIcon?: CategoryIcon;
  actionLabel?: string;
  compact?: boolean;
  icon: CategoryIcon;
  onAction?: () => void;
  text: string;
  title: string;
};
type CategoryForm = {
  label: string;
  icon: CategoryIcon;
  color: string;
  tone: string;
};
type CategoryFormErrors = Partial<Record<"label", string>>;
type EventTemplate = {
  agendaId?: string;
  categoryId: EventCategory;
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

type DeletedEventUndo = {
  agendaId: string | null;
  ownerUserId?: string;
  scopeId: string;
  event: AgendaEvent;
  tasks: AgendaEventTask[];
};
type AppToastVariant = "success" | "info" | "warning" | "danger";
type AppToastAction = "open-shared-agenda" | "undo-delete";
type AppToast = {
  action?: AppToastAction;
  actionAgendaScopeId?: string;
  duration?: number;
  icon: CategoryIcon;
  id: string;
  message?: string;
  title: string;
  variant: AppToastVariant;
};
type AuthNoticeVariant = "success" | "info" | "warning";
type AuthNoticeAction = "resend-confirmation";
type AuthNotice = {
  action?: AuthNoticeAction;
  icon: CategoryIcon;
  message: string;
  title: string;
  variant: AuthNoticeVariant;
};
type AuthErrorLike = {
  code?: string;
  message: string;
  status?: number;
};
type SyncArea = "categories" | "events" | "habits" | "tasks" | "templates";
type AgendaSyncState = {
  lastSyncedAt?: string;
  pendingByArea: Record<SyncArea, number>;
  updatedAt?: string;
};
type EventSyncConflict = {
  localEvents: AgendaEvent[];
  localTasks: AgendaEventTask[];
  remoteEvents: AgendaEvent[];
  remoteTasks: AgendaEventTask[];
  userId: string;
};
type RecurrenceSeriesAction = {
  action: "delete" | "edit";
  eventId: string;
  occurrenceDateKey: string;
  source: "detail" | "list" | "modal";
};
type RecurrenceActionScope = "occurrence" | "future" | "series";
type SuggestedFreeSlot = {
  label: string;
  time: string;
};
type AgendaScreenVariant = "agenda" | "summary";
type AgendaDayViewMode = "complete" | "compact";
type ShareRole = "viewer" | "editor";
type AgendaSharedAgendaRow = {
  id: string;
  owner_user_id: string;
  owner_email: string | null;
  name: string | null;
  color: string | null;
  created_at: string | null;
  updated_at: string | null;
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
type NewAgendaSharedActivity = {
  action: string;
  agendaId: string;
  detail?: string;
  entityId?: string;
  entityType?: string;
  metadata?: Record<string, unknown>;
  title: string;
};
type SharedRealtimeRecord = Record<string, unknown>;
type SharedRealtimePayload = {
  eventType: "DELETE" | "INSERT" | "UPDATE" | "*";
  new: SharedRealtimeRecord;
  old: SharedRealtimeRecord;
  table: string;
};
type AgendaScope = {
  agendaId: string | null;
  canEdit: boolean;
  color: string;
  description: string;
  id: string;
  label: string;
  memberCount?: number;
  ownerEmail: string;
  ownerUserId: string;
  role: "personal" | "owner" | ShareRole;
};

const WEEK_DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MONTH_FORMATTER = new Intl.DateTimeFormat("es-ES", { month: "long" });
const CALENDAR_MONTH_OPTIONS = Array.from({ length: 12 }, (_, index) => ({
  label: MONTH_FORMATTER.format(new Date(2026, index, 1)),
  value: index,
}));
const DAY_FORMATTER = new Intl.DateTimeFormat("es-ES", { day: "numeric" });
const FULL_DATE_FORMATTER = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "long",
  weekday: "long",
});
const TIME_FORMATTER = new Intl.DateTimeFormat("es-ES", {
  hour: "2-digit",
  minute: "2-digit",
});
const SYNC_TIMESTAMP_FORMATTER = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  month: "short",
});
const UPCOMING_DATE_FORMATTER = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  weekday: "short",
});
const HOURS = Array.from({ length: 24 }, (_, index) =>
  String(index).padStart(2, "0"),
);
const MINUTES = Array.from({ length: 60 }, (_, index) =>
  String(index).padStart(2, "0"),
);
const EVENTS_STORAGE_KEY = "agenda-app/events";
const EVENTS_STORAGE_FILE = "agenda-events.json";
const CATEGORIES_STORAGE_KEY = "agenda-app/categories";
const CATEGORIES_STORAGE_FILE = "agenda-categories.json";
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
const FALLBACK_CATEGORY_ID = "personal";
const PERSONAL_AGENDA_SCOPE_ID = "personal";
const TIMELINE_HOUR_SLOT_HEIGHT = 72;
const DAY_STRIP_GAP = 8;
const DAY_STRIP_SIDE_DAYS = 365 * 30;
const DAY_STRIP_TOTAL_DAYS = DAY_STRIP_SIDE_DAYS * 2 + 1;
const UPCOMING_WINDOW_DAYS = 10;
const SEARCH_RESULTS_LIMIT = 12;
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

const SEARCH_SCOPES: { label: string; value: SearchScope }[] = [
  { label: "Día", value: "day" },
  { label: "Semana", value: "week" },
  { label: "Todos", value: "all" },
];

const STATUS_FILTERS: { label: string; value: StatusFilter }[] = [
  { label: "Pendientes", value: "pending" },
  { label: "Todos", value: "all" },
  { label: "Completados", value: "completed" },
];
const HABIT_FREQUENCY_OPTIONS: {
  description: string;
  label: string;
  value: HabitFrequency;
}[] = [
  {
    description: "Todos los días",
    label: "Diario",
    value: "daily",
  },
  {
    description: "De lunes a viernes",
    label: "Entre semana",
    value: "weekdays",
  },
  {
    description: "Elige días concretos",
    label: "Personalizado",
    value: "custom",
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
  "book-outline",
  "restaurant-outline",
  "medical-outline",
  "cart-outline",
];

const HABIT_ICON_OPTIONS: CategoryIcon[] = [
  "checkmark-circle-outline",
  "fitness-outline",
  "book-outline",
  "heart-outline",
  "sunny-outline",
  "moon-outline",
  "sparkles-outline",
  "water-outline",
  "walk-outline",
  "nutrition-outline",
  "bed-outline",
  "journal-outline",
];

const DEFAULT_EVENT_CATEGORIES: AgendaCategory[] = [
  {
    color: "#F07F8F",
    icon: "heart-outline",
    id: FALLBACK_CATEGORY_ID,
    isDefault: true,
    label: "Personal",
    sortOrder: 0,
    tone: "#FFF0F3",
  },
  {
    color: "#7C9CFF",
    icon: "calendar-outline",
    id: "cita",
    isDefault: true,
    label: "Cita",
    sortOrder: 1,
    tone: "#EEF3FF",
  },
  {
    color: "#55C7B0",
    icon: "briefcase-outline",
    id: "trabajo",
    isDefault: true,
    label: "Trabajo/estudio",
    sortOrder: 2,
    tone: "#E9FAF6",
  },
  {
    color: "#F2B15E",
    icon: "home-outline",
    id: "casa",
    isDefault: true,
    label: "Casa",
    sortOrder: 3,
    tone: "#FFF3E3",
  },
  {
    color: "#B889E8",
    icon: "gift-outline",
    id: "cumpleanos",
    isDefault: true,
    label: "Cumpleaños",
    sortOrder: 4,
    tone: "#F6EDFF",
  },
  {
    color: "#65C9DC",
    icon: "notifications-outline",
    id: "recordatorio",
    isDefault: true,
    label: "Recordatorio",
    sortOrder: 5,
    tone: "#EAF9FC",
  },
];

const DEFAULT_EVENT_TEMPLATES: EventTemplate[] = [
  {
    categoryId: "cita",
    description: "Revisar hora, dirección y llevar lo necesario.",
    icon: "medical-outline",
    id: "medico",
    isDefault: true,
    label: "Médico",
    location: "",
    reminder: "1 hora antes",
    sortOrder: 0,
    startTime: "10:00",
    tasks: [
      "Confirmar hora de la cita",
      "Llevar tarjeta sanitaria o documentación",
      "Anotar síntomas o preguntas",
      "Revisar dirección y tiempo de llegada",
    ],
    title: "Cita médica",
  },
  {
    categoryId: "casa",
    description: "Lista rápida para no olvidarse de nada importante.",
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
      "Apuntar productos básicos",
      "Añadir capricho o plan especial",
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
      "Revisar documentación",
      "Preparar maleta",
      "Confirmar reservas",
      "Mirar horarios y transporte",
      "Cargar móvil y batería externa",
    ],
    title: "Viaje",
  },
  {
    categoryId: "cumpleanos",
    description: "Preparar cumpleaños con regalo, felicitación y plan.",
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
      "Preparar felicitación",
      "Confirmar plan o reserva",
      "Llevar velas o detalle",
    ],
    title: "Cumpleaños",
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

const REMINDER_OPTIONS = [
  "Sin aviso",
  "15 min antes",
  "30 min antes",
  "1 hora antes",
  "2 horas antes",
  "3 horas antes",
  "Libre",
];
const RECURRENCE_OPTIONS: { label: string; value: Recurrence }[] = [
  { label: "Nunca", value: "none" },
  { label: "Cada día", value: "daily" },
  { label: "Cada semana", value: "weekly" },
  { label: "Cada mes", value: "monthly" },
];

const RECURRENCE_WEEK_DAYS = [
  { label: "L", value: 1 },
  { label: "M", value: 2 },
  { label: "X", value: 3 },
  { label: "J", value: 4 },
  { label: "V", value: 5 },
  { label: "S", value: 6 },
  { label: "D", value: 0 },
];
const SMART_SEARCH_WEEK_DAYS = [
  { label: "Lunes", terms: ["lunes"], value: 1 },
  { label: "Martes", terms: ["martes"], value: 2 },
  { label: "Miércoles", terms: ["miercoles"], value: 3 },
  { label: "Jueves", terms: ["jueves"], value: 4 },
  { label: "Viernes", terms: ["viernes"], value: 5 },
  { label: "Sábado", terms: ["sabado"], value: 6 },
  { label: "Domingo", terms: ["domingo"], value: 0 },
];

const RECURRENCE_END_OPTIONS = [
  { label: "Sin fin", months: null },
  { label: "1 mes", months: 1 },
  { label: "3 meses", months: 3 },
  { label: "6 meses", months: 6 },
  { label: "1 año", months: 12 },
];

const RECURRENCE_LABELS: Record<Recurrence, string> = {
  none: "No se repite",
  daily: "Cada día",
  weekly: "Cada semana",
  monthly: "Cada mes",
};

const RECURRENCE_END_FORMATTER = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
});

const REMINDER_OFFSETS_IN_MINUTES: Record<string, number | null> = {
  "Sin aviso": null,
  "15 min antes": 15,
  "30 min antes": 30,
  "1 hora antes": 60,
  "2 horas antes": 120,
  "3 horas antes": 180,
};
const CUSTOM_REMINDER_OPTION = "Libre";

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

function getAuthNoticePalette(variant: AuthNoticeVariant, isDark: boolean) {
  if (isDark) {
    const darkPalettes: Record<
      AuthNoticeVariant,
      {
        backgroundColor: string;
        borderColor: string;
        iconBackgroundColor: string;
        iconColor: string;
        messageColor: string;
        titleColor: string;
      }
    > = {
      success: {
        backgroundColor: "#102B25",
        borderColor: "#2F6F63",
        iconBackgroundColor: "#3D8B7D",
        iconColor: "#FFFFFF",
        messageColor: "#CFE7E1",
        titleColor: "#F8FAFC",
      },
      info: {
        backgroundColor: "#172033",
        borderColor: "#334C7A",
        iconBackgroundColor: "#4D74B8",
        iconColor: "#FFFFFF",
        messageColor: "#D7E3F8",
        titleColor: "#F8FAFC",
      },
      warning: {
        backgroundColor: "#3B2A12",
        borderColor: "#8A5E1D",
        iconBackgroundColor: "#D28A2E",
        iconColor: "#FFFFFF",
        messageColor: "#F8DFC0",
        titleColor: "#F8FAFC",
      },
    };

    return darkPalettes[variant];
  }

  const lightPalettes: Record<
    AuthNoticeVariant,
    {
      backgroundColor: string;
      borderColor: string;
      iconBackgroundColor: string;
      iconColor: string;
      messageColor: string;
      titleColor: string;
    }
  > = {
    success: {
      backgroundColor: "#E7F4F1",
      borderColor: "#B8DDD5",
      iconBackgroundColor: "#3D8B7D",
      iconColor: "#FFFFFF",
      messageColor: "#24564D",
      titleColor: "#12362F",
    },
    info: {
      backgroundColor: "#EAF0FB",
      borderColor: "#CAD8F1",
      iconBackgroundColor: "#4D74B8",
      iconColor: "#FFFFFF",
      messageColor: "#334C7A",
      titleColor: "#172033",
    },
    warning: {
      backgroundColor: "#FFF1DF",
      borderColor: "#F2CB98",
      iconBackgroundColor: "#D28A2E",
      iconColor: "#FFFFFF",
      messageColor: "#6F4A16",
      titleColor: "#3B2A12",
    },
  };

  return lightPalettes[variant];
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const DEFAULT_CATEGORY_BY_ID = DEFAULT_EVENT_CATEGORIES.reduce(
  (categories, category) => ({
    ...categories,
    [category.id]: category,
  }),
  {} as Record<string, AgendaCategory>,
);

type BrowserLocalStorage = {
  getItem: (key: string) => string | null;
  removeItem?: (key: string) => void;
  setItem: (key: string, value: string) => void;
};

type ConfirmDialogOptions = {
  confirmText: string;
  message: string;
  onConfirm: () => void;
  title: string;
};

function showConfirmDialog({
  confirmText,
  message,
  onConfirm,
  title,
}: ConfirmDialogOptions) {
  if (Platform.OS === "web") {
    const browserConfirm = (
      globalThis as { confirm?: (text: string) => boolean }
    ).confirm;

    if (!browserConfirm || browserConfirm(`${title}\n\n${message}`)) {
      onConfirm();
    }

    return;
  }

  Alert.alert(title, message, [
    { text: "Cancelar", style: "cancel" },
    {
      text: confirmText,
      style: "destructive",
      onPress: onConfirm,
    },
  ]);
}

function createDefaultCategories() {
  return DEFAULT_EVENT_CATEGORIES.map((category) => ({ ...category }));
}

function refreshDefaultCategoryPalette(category: AgendaCategory) {
  const defaultCategory = DEFAULT_CATEGORY_BY_ID[category.id];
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

function sortHabits(habits: AgendaHabit[]) {
  return [...habits].sort((firstHabit, secondHabit) => {
    if (firstHabit.sortOrder !== secondHabit.sortOrder) {
      return firstHabit.sortOrder - secondHabit.sortOrder;
    }

    return firstHabit.title.localeCompare(secondHabit.title, "es");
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

function getCategoriesById(categories: AgendaCategory[]) {
  return categories.reduce(
    (categoryMap, category) => ({
      ...categoryMap,
      [category.id]: category,
    }),
    {} as Record<string, AgendaCategory>,
  );
}

function getCategoryById(
  categoryId: string,
  categoriesById: Record<string, AgendaCategory>,
) {
  return (
    categoriesById[categoryId] ??
    categoriesById[FALLBACK_CATEGORY_ID] ??
    DEFAULT_CATEGORY_BY_ID[FALLBACK_CATEGORY_ID] ??
    DEFAULT_EVENT_CATEGORIES[0]
  );
}

function getEventCategory(
  event: Pick<AgendaEvent, "category">,
  categoriesById: Record<string, AgendaCategory>,
) {
  return getCategoryById(event.category, categoriesById);
}

function startOfWeek(date: Date) {
  const weekStart = new Date(date);
  const day = weekStart.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  weekStart.setDate(weekStart.getDate() + diff);
  weekStart.setHours(0, 0, 0, 0);
  return weekStart;
}

function addDays(date: Date, days: number) {
  const nextDate = new Date(date);
  nextDate.setDate(date.getDate() + days);
  return nextDate;
}

function addMonths(date: Date, months: number) {
  const nextDate = new Date(date);
  nextDate.setMonth(date.getMonth() + months);
  return nextDate;
}

function addMonthsKeepingDay(date: Date, months: number) {
  const targetMonthStart = new Date(
    date.getFullYear(),
    date.getMonth() + months,
    1,
  );
  const lastDayOfTargetMonth = new Date(
    targetMonthStart.getFullYear(),
    targetMonthStart.getMonth() + 1,
    0,
  ).getDate();
  const nextDate = new Date(targetMonthStart);
  nextDate.setDate(Math.min(date.getDate(), lastDayOfTargetMonth));
  nextDate.setHours(
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
  );
  return nextDate;
}

function getDateInMonthKeepingDay(date: Date, month: number, year: number) {
  const lastDayOfTargetMonth = new Date(year, month + 1, 0).getDate();
  const nextDate = new Date(date);
  nextDate.setFullYear(year, month, Math.min(date.getDate(), lastDayOfTargetMonth));
  return nextDate;
}

function startOfMonth(date: Date) {
  const monthStart = new Date(date);
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  return monthStart;
}

function getWeekDayLabel(date: Date) {
  return WEEK_DAYS[getWeekDayIndex(date)];
}

function getWeekDayIndex(date: Date) {
  const day = date.getDay();
  return day === 0 ? 6 : day - 1;
}

function getMonthDates(date: Date) {
  const monthStart = startOfMonth(date);
  const daysInMonth = new Date(
    monthStart.getFullYear(),
    monthStart.getMonth() + 1,
    0,
  ).getDate();

  return Array.from({ length: daysInMonth }, (_, index) =>
    addDays(monthStart, index),
  );
}

function getDayStripDates(startDate: Date, dayCount: number) {
  const normalizedStartDate = new Date(startDate);
  normalizedStartDate.setHours(0, 0, 0, 0);

  return Array.from({ length: dayCount }, (_, index) =>
    addDays(normalizedStartDate, index),
  );
}

function getDayStripScrollOffset(
  days: { date: Date }[],
  date: Date,
  itemWidth: number,
  gap: number,
) {
  const itemStep = itemWidth + gap;
  const selectedWeekStart = startOfWeek(date);
  const selectedWeekIndex = days.findIndex((day) =>
    isSameDay(day.date, selectedWeekStart),
  );
  const selectedDayIndex = days.findIndex((day) => isSameDay(day.date, date));
  const targetIndex =
    selectedWeekIndex >= 0 ? selectedWeekIndex : Math.max(0, selectedDayIndex);

  return Math.max(0, targetIndex * itemStep);
}

function getDayStripVisibleIndexRange(
  offsetX: number,
  visibleWidth: number,
  itemWidth: number,
  gap: number,
  totalDays: number,
) {
  const itemStep = itemWidth + gap;
  const firstVisibleIndex = Math.max(0, Math.floor(offsetX / itemStep));
  const lastVisibleIndex = Math.min(
    totalDays - 1,
    Math.max(
      firstVisibleIndex,
      Math.floor(Math.max(0, offsetX + visibleWidth - 1) / itemStep),
    ),
  );

  return { firstVisibleIndex, lastVisibleIndex };
}

function isDayStripWeekAligned(
  days: { date: Date }[],
  date: Date,
  offsetX: number,
  itemWidth: number,
  gap: number,
) {
  const targetOffset = getDayStripScrollOffset(days, date, itemWidth, gap);
  return Math.abs(targetOffset - offsetX) <= 3;
}

function getVisibleDayStripMonthLabel(days: { date: Date }[]) {
  const visibleMonths = days.reduce(
    (months, day) => {
      const monthStart = startOfMonth(day.date);
      const monthKey = `${monthStart.getFullYear()}-${monthStart.getMonth()}`;

      if (months.some((month) => month.key === monthKey)) {
        return months;
      }

      return [...months, { date: monthStart, key: monthKey }];
    },
    [] as { date: Date; key: string }[],
  );

  if (visibleMonths.length === 0) {
    return "";
  }

  if (visibleMonths.length === 1) {
    return formatMonthYear(visibleMonths[0].date);
  }

  const sameYear = visibleMonths.every(
    (month) => month.date.getFullYear() === visibleMonths[0].date.getFullYear(),
  );

  if (sameYear) {
    const monthNames = visibleMonths
      .map((month) => MONTH_FORMATTER.format(month.date))
      .join(" / ");
    return `${monthNames} ${visibleMonths[0].date.getFullYear()}`;
  }

  return visibleMonths
    .map((month) => formatMonthYear(month.date))
    .join(" / ");
}

function isSameDay(firstDate: Date, secondDate: Date) {
  return firstDate.toDateString() === secondDate.toDateString();
}

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatWeekRange(weekStart: Date) {
  const weekEnd = addDays(weekStart, 6);
  const startMonth = MONTH_FORMATTER.format(weekStart);
  const endMonth = MONTH_FORMATTER.format(weekEnd);
  const startDay = DAY_FORMATTER.format(weekStart);
  const endDay = DAY_FORMATTER.format(weekEnd);

  if (startMonth === endMonth) {
    return `${startDay}-${endDay} de ${startMonth}`;
  }

  return `${startDay} de ${startMonth} - ${endDay} de ${endMonth}`;
}

function formatMonthYear(date: Date) {
  return `${MONTH_FORMATTER.format(date)} ${date.getFullYear()}`;
}

function getOccurrenceStartForDate(event: AgendaEvent, date: Date) {
  const occurrenceDate = new Date(date);
  const { hour, minute } = splitTime(event.startTime);
  occurrenceDate.setHours(Number(hour), Number(minute), 0, 0);
  return occurrenceDate;
}

function getMinutesFromTime(time: string) {
  const { hour, minute } = splitTime(time);
  return Number(hour) * 60 + Number(minute);
}

function formatMinutesAsTime(totalMinutes: number) {
  const hour = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function getFreeSlotLabel(totalMinutes: number) {
  if (totalMinutes < 12 * 60) {
    return "Mañana";
  }

  if (totalMinutes < 16 * 60) {
    return "Mediodía";
  }

  if (totalMinutes < 20 * 60) {
    return "Tarde";
  }

  return "Noche";
}

function getSuggestedFreeSlots(
  date: Date,
  dayEvents: AgendaEvent[],
  currentTime: Date,
): SuggestedFreeSlot[] {
  const occupiedMinutes = new Set(
    dayEvents.map((event) => getMinutesFromTime(event.startTime)),
  );
  const candidateMinutes = new Set([
    8 * 60,
    9 * 60,
    10 * 60,
    12 * 60,
    15 * 60,
    17 * 60,
    18 * 60,
    20 * 60,
  ]);

  dayEvents.forEach((event) => {
    const eventMinutes = getMinutesFromTime(event.startTime);
    candidateMinutes.add(eventMinutes - 60);
    candidateMinutes.add(eventMinutes + 60);
  });

  const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
  const isToday = isSameDay(date, currentTime);

  return Array.from(candidateMinutes)
    .filter((minutes) => minutes >= 7 * 60 && minutes <= 21 * 60)
    .filter((minutes) => !occupiedMinutes.has(minutes))
    .filter((minutes) => !isToday || minutes > currentMinutes + 15)
    .sort((firstMinutes, secondMinutes) => firstMinutes - secondMinutes)
    .slice(0, 3)
    .map((minutes) => ({
      label: getFreeSlotLabel(minutes),
      time: formatMinutesAsTime(minutes),
    }));
}

function getReminderVisualInfo(
  event: AgendaEvent,
  occurrenceDate: Date,
  currentTime: Date,
): ReminderVisualInfo {
  const minutesUntil = Math.ceil(
    (occurrenceDate.getTime() - currentTime.getTime()) / (60 * 1000),
  );
  const eventTime = TIME_FORMATTER.format(occurrenceDate);

  if (event.completed) {
    return {
      color: "#3D8B7D",
      icon: "checkmark-circle-outline",
      label: "Completado",
      state: "completed",
      tone: "#E7F4F1",
    };
  }

  if (occurrenceDate < currentTime && !isSameDay(occurrenceDate, currentTime)) {
    return {
      color: "#B42318",
      icon: "alert-circle-outline",
      label: "Atrasado",
      state: "overdue",
      tone: "#FFF1F0",
    };
  }

  if (isSameDay(occurrenceDate, currentTime)) {
    if (minutesUntil <= -5) {
      return {
        color: "#B42318",
        icon: "alert-circle-outline",
        label: `Pendiente desde ${eventTime}`,
        state: "overdue",
        tone: "#FFF1F0",
      };
    }

    if (minutesUntil <= 0) {
      return {
        color: "#B42318",
        icon: "flash-outline",
        label: "Ahora",
        state: "now",
        tone: "#FFF1F0",
      };
    }

    if (minutesUntil <= 15) {
      return {
        color: "#B42318",
        icon: "alarm-outline",
        label: `En ${minutesUntil} min`,
        state: "soon",
        tone: "#FFF1F0",
      };
    }

    if (minutesUntil <= 60) {
      return {
        color: "#D28A2E",
        icon: "time-outline",
        label: `En ${minutesUntil} min`,
        state: "soon",
        tone: "#FFF1DF",
      };
    }

    return {
      color: event.color,
      icon: "today-outline",
      label: `Hoy ${eventTime}`,
      state: "today",
      tone: event.tone,
    };
  }

  if (isSameDay(occurrenceDate, addDays(currentTime, 1))) {
    return {
      color: event.color,
      icon: "sunny-outline",
      label: `Mañana ${eventTime}`,
      state: "future",
      tone: event.tone,
    };
  }

  return {
    color: event.color,
    icon: "calendar-outline",
    label: `${UPCOMING_DATE_FORMATTER.format(occurrenceDate)} · ${eventTime}`,
    state: "future",
    tone: event.tone,
  };
}

function getReminderBadgeLabel(
  reminderInfo: ReminderVisualInfo,
  variant: ReminderBadgeProps["variant"] = "compact",
) {
  if (
    variant !== "detail" &&
    reminderInfo.state === "overdue" &&
    reminderInfo.label.startsWith("Pendiente desde ")
  ) {
    return reminderInfo.label.replace("Pendiente desde ", "Desde ");
  }

  return reminderInfo.label;
}

function createEmptyForm(date: Date): EventForm {
  return {
    title: "",
    description: "",
    location: "",
    completed: false,
    dateKey: toDateKey(date),
    startTime: "09:00",
    color: EVENT_COLORS[0].color,
    tone: EVENT_COLORS[0].tone,
    reminder: REMINDER_OPTIONS[1],
    reminderCustomAt: undefined,
    recurrence: "none",
    recurrenceInterval: 1,
    recurrenceWeekdays: [date.getDay()],
    recurrenceEndDate: undefined,
    recurrenceSkippedDates: [],
    category: "personal",
  };
}

function splitTime(time: string) {
  const [hour = "09", minute = "00"] = time.split(":");

  return {
    hour: hour.padStart(2, "0"),
    minute: minute.padStart(2, "0"),
  };
}

function formatTimelineHour(hour: number) {
  return `${String(hour).padStart(2, "0")}:00`;
}

function getDateWithTime(date: Date, time: string) {
  const nextDate = new Date(date);
  const { hour, minute } = splitTime(time);
  nextDate.setHours(Number(hour), Number(minute), 0, 0);
  return nextDate;
}

function getEventStartFromParts(dateKey: string, startTime: string) {
  return getDateWithTime(parseDateKey(dateKey), startTime);
}

function getReminderCustomDate(value?: string) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getDefaultCustomReminderDate(dateKey: string, startTime: string) {
  const eventStartDate = getEventStartFromParts(dateKey, startTime);
  const reminderDate = new Date(eventStartDate);
  reminderDate.setHours(reminderDate.getHours() - 2);
  return reminderDate;
}

function serializeReminderCustomDate(date: Date) {
  return date.toISOString();
}

function getReminderCustomDateKey(value?: string, dateKey = toDateKey(new Date())) {
  const date = getReminderCustomDate(value);
  return date ? toDateKey(date) : dateKey;
}

function getReminderCustomTime(value?: string, fallbackTime = "09:00") {
  const date = getReminderCustomDate(value);

  if (!date) {
    return fallbackTime;
  }

  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");
  return `${hour}:${minute}`;
}

function clampReminderCustomDate(reminderDate: Date, eventStartDate: Date) {
  return reminderDate > eventStartDate ? new Date(eventStartDate) : reminderDate;
}

function buildReminderCustomAt(
  dateKey: string,
  time: string,
  eventDateKey: string,
  eventStartTime: string,
) {
  const customDate = getEventStartFromParts(dateKey, time);
  const eventStartDate = getEventStartFromParts(eventDateKey, eventStartTime);
  return serializeReminderCustomDate(
    clampReminderCustomDate(customDate, eventStartDate),
  );
}

function getCustomReminderAdjustmentMessage(eventStartTime: string) {
  return `El aviso no puede quedar despues del evento. Lo he ajustado a las ${eventStartTime}.`;
}

function getReminderDisplayLabel(
  reminder: string,
  reminderCustomAt?: string,
) {
  if (reminder !== CUSTOM_REMINDER_OPTION) {
    return reminder;
  }

  const reminderDate = getReminderCustomDate(reminderCustomAt);

  if (!reminderDate) {
    return "Aviso libre";
  }

  return `Aviso libre · ${UPCOMING_DATE_FORMATTER.format(
    reminderDate,
  )} ${getReminderCustomTime(reminderCustomAt)}`;
}

function parseDateKey(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfDay(date: Date) {
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  return dayStart;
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

function isValidRecurrence(value: unknown): value is Recurrence {
  return (
    value === "none" ||
    value === "daily" ||
    value === "weekly" ||
    value === "monthly"
  );
}

function isValidEventCategory(value: unknown): value is EventCategory {
  return typeof value === "string" && value.trim().length > 0;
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
        .filter((weekday) => Number.isInteger(weekday) && weekday >= 0 && weekday <= 6),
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
    agendaId:
      typeof candidate.agendaId === "string" ? candidate.agendaId : undefined,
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

function createEmptyCategoryForm(): CategoryForm {
  return {
    label: "",
    icon: "star-outline",
    color: EVENT_COLORS[0].color,
    tone: EVENT_COLORS[0].tone,
  };
}

function createEmptyHabitForm(): HabitForm {
  return {
    title: "",
    icon: "checkmark-circle-outline",
    color: EVENT_COLORS[2].color,
    tone: EVENT_COLORS[2].tone,
    frequency: "daily",
    weekdays: [1, 2, 3, 4, 5],
  };
}

function normalizeAgendaCategoryList(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }

  const normalizedCategories = value
    .map((category) => normalizeAgendaCategory(category))
    .filter((category): category is AgendaCategory => category !== null);

  return normalizedCategories.length === value.length
    ? sortCategories(normalizedCategories)
    : null;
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
    title: candidate.title.trim() || "Hábito",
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
    tasks: candidate.tasks.filter((task): task is string => typeof task === "string"),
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

function normalizeAgendaEvent(value: unknown): AgendaEvent | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as Partial<AgendaEvent>;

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
    agendaId:
      typeof candidate.agendaId === "string" ? candidate.agendaId : undefined,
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
    recurrenceEndDate: normalizeRecurrenceEndDate(
      candidate.recurrenceEndDate,
    ),
    recurrenceSkippedDates: normalizeDateKeyList(
      candidate.recurrenceSkippedDates,
    ),
    category: isValidEventCategory(candidate.category)
      ? candidate.category
      : "personal",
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
    agendaId:
      typeof candidate.agendaId === "string" ? candidate.agendaId : undefined,
    id: candidate.id,
    eventId: candidate.eventId,
    title: candidate.title,
    completed:
      typeof candidate.completed === "boolean" ? candidate.completed : false,
    sortOrder:
      typeof candidate.sortOrder === "number" ? candidate.sortOrder : 999,
  };
}

function eventOccursOnDate(event: AgendaEvent, date: Date) {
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
    return isSameDay(occurrenceDate, eventDate);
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

function habitAppliesOnDate(habit: AgendaHabit, date: Date) {
  if (habit.archived) {
    return false;
  }

  if (habit.frequency === "daily") {
    return true;
  }

  const weekday = date.getDay();

  if (habit.frequency === "weekdays") {
    return weekday >= 1 && weekday <= 5;
  }

  return habit.weekdays.includes(weekday);
}

function isHabitCompletedOnDate(habit: AgendaHabit, date: Date) {
  return habit.completedDates.includes(toDateKey(date));
}

function getHabitCompletionStatsForRange(
  habits: AgendaHabit[],
  startDate: Date,
  days: number,
) {
  let completed = 0;
  let total = 0;

  Array.from({ length: days }, (_, index) => addDays(startDate, index)).forEach(
    (date) => {
      habits.forEach((habit) => {
        if (!habitAppliesOnDate(habit, date)) {
          return;
        }

        total += 1;

        if (isHabitCompletedOnDate(habit, date)) {
          completed += 1;
        }
      });
    },
  );

  return { completed, total };
}

function getEventStartDate(event: AgendaEvent) {
  const date = parseDateKey(event.dateKey);
  const { hour, minute } = splitTime(event.startTime);
  date.setHours(Number(hour), Number(minute), 0, 0);
  return date;
}

function getNextOccurrenceStart(event: AgendaEvent, fromDate = new Date()) {
  const firstOccurrence = getEventStartDate(event);

  if (event.recurrence === "none") {
    return firstOccurrence > fromDate ? firstOccurrence : null;
  }

  const searchEndDate = event.recurrenceEndDate
    ? parseDateKey(event.recurrenceEndDate)
    : addDays(fromDate, 365 * 3);
  const candidate = startOfDay(fromDate > firstOccurrence ? fromDate : firstOccurrence);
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

function getRecurrenceSummaryLabel(
  event: Pick<
    AgendaEvent,
    | "dateKey"
    | "recurrence"
    | "recurrenceEndDate"
    | "recurrenceInterval"
    | "recurrenceWeekdays"
  >,
) {
  if (event.recurrence === "none") {
    return RECURRENCE_LABELS.none;
  }

  const interval = normalizeRecurrenceInterval(event.recurrenceInterval);
  const intervalText =
    event.recurrence === "daily"
      ? interval === 1
        ? "Cada día"
        : `Cada ${interval} días`
      : event.recurrence === "weekly"
        ? interval === 1
          ? "Cada semana"
          : `Cada ${interval} semanas`
        : interval === 1
          ? "Cada mes"
          : `Cada ${interval} meses`;
  const weekdayText =
    event.recurrence === "weekly"
      ? (
          event.recurrenceWeekdays.length > 0
            ? event.recurrenceWeekdays
            : [parseDateKey(event.dateKey).getDay()]
        )
          .map(
            (weekday) =>
              RECURRENCE_WEEK_DAYS.find((day) => day.value === weekday)
                ?.label,
          )
          .filter(Boolean)
          .join(", ")
      : "";
  const endText = event.recurrenceEndDate
    ? ` · hasta ${RECURRENCE_END_FORMATTER.format(
        parseDateKey(event.recurrenceEndDate),
      )}`
    : "";

  return `${intervalText}${weekdayText ? ` · ${weekdayText}` : ""}${endText}`;
}

function getEventTaskStats(tasks: AgendaEventTask[]) {
  const completed = tasks.filter((task) => task.completed).length;
  const total = tasks.length;

  return {
    completed,
    pending: total - completed,
    total,
  };
}

function getEventTaskStatsLabel(tasks: AgendaEventTask[]) {
  const stats = getEventTaskStats(tasks);

  if (stats.total === 0) {
    return "Sin tareas";
  }

  if (stats.pending === 0) {
    return `${stats.total} ${stats.total === 1 ? "tarea" : "tareas"} hechas`;
  }

  return `${stats.completed}/${stats.total} hechas`;
}

function normalizeSearchText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function normalizeSearchPhrase(value: string) {
  return normalizeSearchText(value)
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasSearchTerm(normalizedQuery: string, term: string) {
  const normalizedTerm = normalizeSearchPhrase(term);

  if (!normalizedTerm) {
    return false;
  }

  return new RegExp(`(^|\\s)${escapeRegExp(normalizedTerm)}(?=\\s|$)`).test(
    normalizedQuery,
  );
}

function removeSearchTerms(normalizedQuery: string, terms: string[]) {
  return terms
    .reduce((nextQuery, term) => {
      const normalizedTerm = normalizeSearchPhrase(term);

      if (!normalizedTerm) {
        return nextQuery;
      }

      return nextQuery.replace(
        new RegExp(`(^|\\s)${escapeRegExp(normalizedTerm)}(?=\\s|$)`, "g"),
        " ",
      );
    }, normalizedQuery)
    .replace(/\s+/g, " ")
    .trim();
}

function createSmartDateFilter(label: string, startDate: Date, endDate: Date) {
  return {
    label,
    startDate: startOfDay(startDate),
    endDate: startOfDay(endDate),
  };
}

function endOfMonth(date: Date) {
  const monthEnd = addMonths(startOfMonth(date), 1);
  monthEnd.setDate(monthEnd.getDate() - 1);
  return monthEnd;
}

function getCategorySearchTerms(category: AgendaCategory) {
  const label = normalizeSearchPhrase(category.label);
  const id = normalizeSearchPhrase(category.id);
  const labelWords = label.split(" ").filter((word) => word.length >= 4);
  const aliases =
    category.id === "cumpleanos"
      ? ["cumple", "cumples", "cumpleanos"]
      : category.id === "recordatorio"
        ? ["recordatorio", "recordatorios"]
        : [];

  return Array.from(new Set([label, id, ...labelWords, ...aliases])).filter(
    Boolean,
  );
}

function parseSmartSearchQuery(
  searchQuery: string,
  categories: AgendaCategory[],
  today: Date,
  currentWeekStart: Date,
): SmartSearchIntent {
  let normalizedQuery = normalizeSearchPhrase(searchQuery);
  const labels: string[] = [];
  let dateFilter: SmartSearchDateFilter | undefined;
  let statusFilter: StatusFilter | undefined;
  let reminderFilter: SmartSearchIntent["reminderFilter"];
  let overdueOnly = false;

  const consumeTerms = (
    terms: string[],
    label: string,
    onMatch: () => void,
  ) => {
    if (!terms.some((term) => hasSearchTerm(normalizedQuery, term))) {
      return false;
    }

    onMatch();
    labels.push(label);
    normalizedQuery = removeSearchTerms(normalizedQuery, terms);
    return true;
  };

  consumeTerms(["pasado manana"], "Pasado mañana", () => {
    const targetDate = addDays(today, 2);
    dateFilter = createSmartDateFilter("Pasado mañana", targetDate, targetDate);
  });

  if (!dateFilter) {
    consumeTerms(["manana"], "Mañana", () => {
      const targetDate = addDays(today, 1);
      dateFilter = createSmartDateFilter("Mañana", targetDate, targetDate);
    });
  }

  if (!dateFilter) {
    consumeTerms(["hoy"], "Hoy", () => {
      dateFilter = createSmartDateFilter("Hoy", today, today);
    });
  }

  if (!dateFilter) {
    consumeTerms(["proxima semana", "semana que viene"], "Próxima semana", () => {
      const nextWeekStart = addDays(currentWeekStart, 7);
      dateFilter = createSmartDateFilter(
        "Próxima semana",
        nextWeekStart,
        addDays(nextWeekStart, 6),
      );
    });
  }

  if (!dateFilter) {
    consumeTerms(["esta semana", "semana actual"], "Esta semana", () => {
      dateFilter = createSmartDateFilter(
        "Esta semana",
        currentWeekStart,
        addDays(currentWeekStart, 6),
      );
    });
  }

  if (!dateFilter) {
    consumeTerms(["fin de semana", "finde"], "Fin de semana", () => {
      dateFilter = createSmartDateFilter(
        "Fin de semana",
        addDays(currentWeekStart, 5),
        addDays(currentWeekStart, 6),
      );
    });
  }

  if (!dateFilter) {
    consumeTerms(["este mes", "mes actual"], "Este mes", () => {
      dateFilter = createSmartDateFilter(
        "Este mes",
        startOfMonth(today),
        endOfMonth(today),
      );
    });
  }

  if (!dateFilter) {
    const weekdayMatch = SMART_SEARCH_WEEK_DAYS.find((weekday) =>
      weekday.terms.some((term) => hasSearchTerm(normalizedQuery, term)),
    );

    if (weekdayMatch) {
      const weekDayIndex = weekdayMatch.value === 0 ? 6 : weekdayMatch.value - 1;
      const targetDate = addDays(currentWeekStart, weekDayIndex);
      dateFilter = createSmartDateFilter(
        weekdayMatch.label,
        targetDate,
        targetDate,
      );
      labels.push(weekdayMatch.label);
      normalizedQuery = removeSearchTerms(normalizedQuery, weekdayMatch.terms);
    }
  }

  consumeTerms(["atrasado", "atrasados", "vencido", "vencidos"], "Atrasados", () => {
    statusFilter = "pending";
    overdueOnly = true;
  });

  if (!statusFilter) {
    consumeTerms(
      ["pendiente", "pendientes", "por hacer", "sin completar"],
      "Pendientes",
      () => {
        statusFilter = "pending";
      },
    );
  }

  if (!statusFilter) {
    consumeTerms(
      ["completado", "completados", "completada", "hecho", "hechos", "hecha", "terminado", "terminados"],
      "Completados",
      () => {
        statusFilter = "completed";
      },
    );
  }

  consumeTerms(["sin aviso", "sin recordatorio"], "Sin aviso", () => {
    reminderFilter = "without";
  });

  if (!reminderFilter) {
    consumeTerms(["con aviso", "con recordatorio"], "Con aviso", () => {
      reminderFilter = "with";
    });
  }

  const categoryIds: string[] = [];

  categories.forEach((category) => {
    const categoryTerms = getCategorySearchTerms(category);

    if (categoryTerms.some((term) => hasSearchTerm(normalizedQuery, term))) {
      categoryIds.push(category.id);
      labels.push(category.label);
      normalizedQuery = removeSearchTerms(normalizedQuery, categoryTerms);
    }
  });

  return {
    categoryIds,
    cleanQuery: normalizedQuery,
    dateFilter,
    labels: Array.from(new Set(labels)),
    overdueOnly,
    reminderFilter,
    statusFilter,
  };
}

function createCategoryId(label: string) {
  const baseId =
    normalizeSearchText(label)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "categoria";

  return `${baseId}-${Date.now()}`;
}

function eventMatchesSearch(
  event: AgendaEvent,
  searchQuery: string,
  categoriesById: Record<string, AgendaCategory> = DEFAULT_CATEGORY_BY_ID,
  tasks: AgendaEventTask[] = [],
) {
  const normalizedQuery = normalizeSearchText(searchQuery);

  if (!normalizedQuery) {
    return true;
  }

  const categoryLabel = getEventCategory(event, categoriesById).label;
  const taskText = tasks.map((task) => task.title).join(" ");
  const searchableText = normalizeSearchText(
    `${event.title} ${event.description} ${event.location} ${categoryLabel} ${getReminderDisplayLabel(event.reminder, event.reminderCustomAt)} ${taskText} ${
      event.completed ? "completado hecho terminado" : "pendiente"
    }`,
  );

  return searchableText.includes(normalizedQuery);
}

function eventMatchesStatusFilter(
  event: AgendaEvent,
  statusFilter: StatusFilter,
) {
  if (statusFilter === "all") {
    return true;
  }

  return statusFilter === "completed" ? event.completed : !event.completed;
}

function ReminderBadge({
  currentTime,
  event,
  occurrenceDate,
  variant = "compact",
}: ReminderBadgeProps) {
  const styles = useAgendaStyles();
  const { isDark } = useAppTheme();
  const reminderInfo = getReminderVisualInfo(event, occurrenceDate, currentTime);
  const isDetail = variant === "detail";
  const isInline = variant === "inline";
  const reminderLabel = getReminderBadgeLabel(reminderInfo, variant);

  return (
    <View
      style={[
        styles.visualReminderBadge,
        isDetail && styles.visualReminderBadgeDetail,
        isInline && styles.visualReminderBadgeInline,
        {
          backgroundColor: isDark
            ? "rgba(255,255,255,0.08)"
            : reminderInfo.tone,
          borderColor: reminderInfo.color,
        },
      ]}
    >
      <Ionicons
        name={reminderInfo.icon}
        size={isDetail ? 17 : 13}
        color={reminderInfo.color}
      />
      <Text
        style={[
          styles.visualReminderText,
          isDetail && styles.visualReminderTextDetail,
          { color: reminderInfo.color },
        ]}
        numberOfLines={isDetail ? 2 : 1}
      >
        {reminderLabel}
      </Text>
    </View>
  );
}

function EventTaskPill({
  color,
  tasks,
  variant = "compact",
}: EventTaskPillProps) {
  const styles = useAgendaStyles();

  if (tasks.length === 0) {
    return null;
  }

  const isDetail = variant === "detail";
  const isInline = variant === "inline";

  return (
    <View
      style={[
        styles.eventTaskPill,
        isDetail && styles.eventTaskPillDetail,
        isInline && styles.eventTaskPillInline,
      ]}
    >
      <Ionicons
        name="checkbox-outline"
        size={isDetail ? 17 : 13}
        color={color}
      />
      <Text
        style={[
          styles.eventTaskPillText,
          isDetail && styles.eventTaskPillTextDetail,
          { color },
        ]}
        numberOfLines={1}
      >
        {getEventTaskStatsLabel(tasks)}
      </Text>
    </View>
  );
}

function AgendaEmptyState({
  actionIcon = "add",
  actionLabel,
  compact = false,
  icon,
  onAction,
  text,
  title,
}: AgendaEmptyStateProps) {
  const styles = useAgendaStyles();
  const { isDark } = useAppTheme();

  return (
    <View
      style={[
        styles.agendaEmptyState,
        compact && styles.agendaEmptyStateCompact,
      ]}
    >
      <View style={styles.agendaEmptyIcon}>
        <Ionicons
          name={icon}
          size={compact ? 23 : 27}
          color={isDark ? "#F8FAFC" : "#172033"}
        />
      </View>
      <Text style={styles.agendaEmptyTitle}>{title}</Text>
      <Text style={styles.agendaEmptyText}>{text}</Text>
      {actionLabel && onAction ? (
        <Pressable style={styles.agendaEmptyAction} onPress={onAction}>
          <Ionicons name={actionIcon} size={16} color="#FFFFFF" />
          <Text style={styles.agendaEmptyActionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function CompletionAnimatedRow({
  children,
  completed,
}: CompletionAnimatedRowProps) {
  const styles = useAgendaStyles();
  const checkAnimation = useRef(new Animated.Value(0)).current;
  const rowScale = useRef(new Animated.Value(1)).current;
  const previousCompletedRef = useRef(completed);

  useEffect(() => {
    if (previousCompletedRef.current === completed) {
      return;
    }

    previousCompletedRef.current = completed;

    Animated.sequence([
      Animated.timing(rowScale, {
        duration: 90,
        toValue: 0.985,
        useNativeDriver: true,
      }),
      Animated.spring(rowScale, {
        damping: 13,
        mass: 0.7,
        stiffness: 220,
        toValue: 1,
        useNativeDriver: true,
      }),
    ]).start();

    if (!completed) {
      checkAnimation.setValue(0);
      return;
    }

    checkAnimation.setValue(0);
    Animated.sequence([
      Animated.spring(checkAnimation, {
        damping: 11,
        mass: 0.7,
        stiffness: 210,
        toValue: 1,
        useNativeDriver: true,
      }),
      Animated.delay(460),
      Animated.timing(checkAnimation, {
        duration: 220,
        toValue: 0,
        useNativeDriver: true,
      }),
    ]).start();
  }, [checkAnimation, completed, rowScale]);

  const checkScale = checkAnimation.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [0.55, 1.12, 1],
  });

  return (
    <Animated.View
      style={[
        styles.completionAnimatedWrap,
        { transform: [{ scale: rowScale }] },
      ]}
    >
      {children}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.completionCheckBadge,
          {
            opacity: checkAnimation,
            transform: [{ scale: checkScale }],
          },
        ]}
      >
        <Ionicons name="checkmark" size={18} color="#FFFFFF" />
      </Animated.View>
    </Animated.View>
  );
}

function SwipeableEventRow({
  children,
  completed,
  enabled = true,
  onComplete,
  onDelete,
}: SwipeableEventRowProps) {
  const styles = useAgendaStyles();
  const swipeableRef = useRef<Swipeable>(null);

  const runAction = (action: () => void) => {
    swipeableRef.current?.close();
    action();
  };

  const renderLeftActions = () => (
    <View style={[styles.swipeActionPane, styles.swipeActionPaneLeft]}>
      <RectButton
        style={[styles.swipeActionButton, styles.swipeCompleteButton]}
        onPress={() => runAction(onComplete)}
      >
        <Ionicons
          name={completed ? "return-down-back-outline" : "checkmark-outline"}
          size={20}
          color="#FFFFFF"
        />
        <Text style={styles.swipeActionText}>
          {completed ? "Pendiente" : "Completar"}
        </Text>
      </RectButton>
    </View>
  );

  const renderRightActions = () => (
    <View style={[styles.swipeActionPane, styles.swipeActionPaneRight]}>
      <RectButton
        style={[styles.swipeActionButton, styles.swipeDeleteButton]}
        onPress={() => runAction(onDelete)}
      >
        <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
        <Text style={styles.swipeActionText}>Borrar</Text>
      </RectButton>
    </View>
  );

  if (!enabled) {
    return (
      <View style={styles.swipeRow}>
        <CompletionAnimatedRow completed={completed}>
          {children}
        </CompletionAnimatedRow>
      </View>
    );
  }

  return (
    <View style={styles.swipeRow}>
      <Swipeable
        ref={swipeableRef}
        friction={2}
        leftThreshold={42}
        overshootLeft={false}
        overshootRight={false}
        renderLeftActions={renderLeftActions}
        renderRightActions={renderRightActions}
        rightThreshold={42}
      >
        <CompletionAnimatedRow completed={completed}>
          {children}
        </CompletionAnimatedRow>
      </Swipeable>
    </View>
  );
}

function QuickDraggableEvent({
  children,
  dragEnabled = true,
  event,
  isDragging,
  onDragCancel,
  onDragEnd,
  onDragMove,
  onDragStart,
  onOpen,
  variant = "compact",
}: QuickDraggableEventProps) {
  const styles = useAgendaStyles();
  const isDraggingRef = useRef(false);
  const ignoreNextPressRef = useRef(false);
  const scaleAnimation = useRef(new Animated.Value(1)).current;

  const animateScale = useCallback(
    (value: number) => {
      Animated.spring(scaleAnimation, {
        damping: 16,
        mass: 0.8,
        stiffness: 220,
        toValue: value,
        useNativeDriver: true,
      }).start();
    },
    [scaleAnimation],
  );

  useEffect(() => {
    if (!isDragging) {
      animateScale(1);
    }
  }, [animateScale, isDragging]);

  const getTouchPosition = useCallback((gestureEvent: GestureResponderEvent) => {
    const touch =
      gestureEvent.nativeEvent.touches?.[0] ??
      gestureEvent.nativeEvent.changedTouches?.[0];

    return {
      pageX: touch?.pageX ?? gestureEvent.nativeEvent.pageX,
      pageY: touch?.pageY ?? gestureEvent.nativeEvent.pageY,
    };
  }, []);

  const handlePressIn = useCallback(() => {
    if (!isDraggingRef.current) {
      animateScale(0.97);
    }
  }, [animateScale]);

  const handlePressOut = useCallback(() => {
    if (!isDraggingRef.current) {
      animateScale(1);
    }
  }, [animateScale]);

  const handlePress = useCallback(() => {
    if (ignoreNextPressRef.current) {
      ignoreNextPressRef.current = false;
      return;
    }

    onOpen();
  }, [onOpen]);

  const handleLongPress = useCallback(
    (gestureEvent: GestureResponderEvent) => {
      if (!dragEnabled) {
        return;
      }

      const { pageX, pageY } = getTouchPosition(gestureEvent);

      isDraggingRef.current = true;
      ignoreNextPressRef.current = true;
      animateScale(1.04);
      onDragStart(event, pageX, pageY);
    },
    [animateScale, dragEnabled, event, getTouchPosition, onDragStart],
  );

  const handleTouchMove = useCallback(
    (gestureEvent: GestureResponderEvent) => {
      if (!isDraggingRef.current) {
        return;
      }

      const { pageX, pageY } = getTouchPosition(gestureEvent);
      onDragMove(pageX, pageY);
    },
    [getTouchPosition, onDragMove],
  );

  const handleTouchEnd = useCallback(
    (gestureEvent: GestureResponderEvent) => {
      if (!isDraggingRef.current) {
        return;
      }

      const { pageX, pageY } = getTouchPosition(gestureEvent);

      isDraggingRef.current = false;
      ignoreNextPressRef.current = true;
      animateScale(1);
      onDragEnd(pageX, pageY);
    },
    [animateScale, getTouchPosition, onDragEnd],
  );

  const handleTouchCancel = useCallback(() => {
    if (!isDraggingRef.current) {
      return;
    }

    isDraggingRef.current = false;
    ignoreNextPressRef.current = true;
    animateScale(1);
    onDragCancel();
  }, [animateScale, onDragCancel]);

  return (
    <Pressable
      accessibilityHint={
        !dragEnabled
          ? "Toca para abrir el detalle."
          : variant === "plain"
          ? "Toca para editar. Mantén pulsado para moverlo a otra hora."
          : "Toca para editar. Mantén pulsado para moverlo a otro día."
      }
      accessibilityLabel="Evento de vista rápida"
      accessibilityRole="button"
      delayLongPress={280}
      hitSlop={6}
      onLongPress={dragEnabled ? handleLongPress : undefined}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onTouchCancel={handleTouchCancel}
      onTouchEnd={handleTouchEnd}
      onTouchMove={handleTouchMove}
      style={styles.compactEventTouchArea}
    >
      <Animated.View
        style={[
          variant === "compact" && styles.compactEvent,
          variant === "compact" &&
            event.completed &&
            styles.compactEventCompleted,
          variant === "compact" && isDragging && styles.compactEventDragging,
          variant === "plain" && styles.draggablePlainEvent,
          variant === "plain" &&
            isDragging &&
            styles.draggablePlainEventDragging,
          { transform: [{ scale: scaleAnimation }] },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}



type DraggableBottomSheetProps = {
  animationKey?: string | number | boolean | null;
  canClose?: () => boolean;
  children: ReactNode;
  onClose: () => void;
  style?: object | object[];
};

function DraggableBottomSheet({
  animationKey,
  canClose,
  children,
  onClose,
  style,
}: DraggableBottomSheetProps) {
  const styles = useAgendaStyles();
  const translateY = useRef(new Animated.Value(34)).current;
  const sheetOpacity = useRef(new Animated.Value(0)).current;
  const sheetScale = useRef(new Animated.Value(0.98)).current;
  const startYRef = useRef(0);

  useEffect(() => {
    translateY.stopAnimation();
    sheetOpacity.stopAnimation();
    sheetScale.stopAnimation();
    translateY.setValue(34);
    sheetOpacity.setValue(0);
    sheetScale.setValue(0.98);

    Animated.parallel([
      Animated.spring(translateY, {
        damping: 20,
        mass: 0.75,
        stiffness: 190,
        toValue: 0,
        useNativeDriver: true,
      }),
      Animated.spring(sheetScale, {
        damping: 18,
        mass: 0.75,
        stiffness: 190,
        toValue: 1,
        useNativeDriver: true,
      }),
      Animated.timing(sheetOpacity, {
        duration: 170,
        toValue: 1,
        useNativeDriver: true,
      }),
    ]).start();
  }, [animationKey, sheetOpacity, sheetScale, translateY]);

  const closeWithMotion = useCallback(() => {
    if (canClose && !canClose()) {
      Animated.spring(translateY, {
        damping: 18,
        mass: 0.8,
        stiffness: 170,
        toValue: 0,
        useNativeDriver: true,
      }).start();
      return;
    }

    translateY.stopAnimation();
    sheetOpacity.stopAnimation();
    sheetScale.stopAnimation();
    sheetScale.setValue(1);

    Animated.timing(sheetOpacity, {
      duration: 170,
      toValue: 0,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        onClose();
      }
    });
  }, [canClose, onClose, sheetOpacity, sheetScale, translateY]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gestureState) =>
        Math.abs(gestureState.dy) > 6,
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        translateY.stopAnimation((value) => {
          startYRef.current = value;
        });
      },
      onPanResponderMove: (_event, gestureState) => {
        const nextY = Math.max(-120, startYRef.current + gestureState.dy);
        translateY.setValue(nextY);
      },
      onPanResponderRelease: (_event, gestureState) => {
        if (gestureState.dy > 130 || gestureState.vy > 1.05) {
          closeWithMotion();
          return;
        }

        Animated.spring(translateY, {
          damping: 18,
          mass: 0.8,
          stiffness: 170,
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateY, {
          damping: 18,
          mass: 0.8,
          stiffness: 170,
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
    }),
  ).current;

  return (
    <Animated.View
      style={[
        styles.draggableSheet,
        style,
        {
          opacity: sheetOpacity,
          transform: [{ translateY }, { scale: sheetScale }],
        },
      ]}
    >
      <View
        accessibilityLabel="Arrastrar modal"
        accessibilityRole="adjustable"
        style={styles.sheetDragHandleArea}
        {...panResponder.panHandlers}
      >
        <View style={styles.modalHandle} />
      </View>
      {children}
    </Animated.View>
  );
}

function getAllSearchResultEvents(events: AgendaEvent[]) {
  const now = new Date();

  return events
    .map((event) => ({
      event,
      occurrenceDate:
        getNextOccurrenceStart(event, now) ?? getEventStartDate(event),
    }))
    .sort((firstItem, secondItem) => {
      const firstIsFuture = firstItem.occurrenceDate >= now;
      const secondIsFuture = secondItem.occurrenceDate >= now;

      if (firstIsFuture !== secondIsFuture) {
        return firstIsFuture ? -1 : 1;
      }

      return (
        firstItem.occurrenceDate.getTime() - secondItem.occurrenceDate.getTime()
      );
    });
}

function getEventOccurrencesBetween(
  events: AgendaEvent[],
  startDate: Date,
  endDate: Date,
) {
  const occurrences: UpcomingEvent[] = [];
  const cursor = new Date(startDate);
  cursor.setHours(0, 0, 0, 0);
  const finalDate = new Date(endDate);
  finalDate.setHours(0, 0, 0, 0);

  while (cursor <= finalDate) {
    events.forEach((event) => {
      if (eventOccursOnDate(event, cursor)) {
        const occurrenceDate = new Date(cursor);
        const { hour, minute } = splitTime(event.startTime);
        occurrenceDate.setHours(Number(hour), Number(minute), 0, 0);
        occurrences.push({ event, occurrenceDate });
      }
    });

    cursor.setDate(cursor.getDate() + 1);
  }

  return occurrences.sort(
    (firstItem, secondItem) =>
      firstItem.occurrenceDate.getTime() - secondItem.occurrenceDate.getTime(),
  );
}

function getNotificationDate(event: AgendaEvent) {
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

async function ensureNotificationPermissions() {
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

async function cancelEventNotification(notificationId?: string) {
  if (!notificationId || Platform.OS === "web") {
    return;
  }

  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.warn("No se pudo cancelar la notificación local", error);
  }
}

async function scheduleEventNotification(
  event: AgendaEvent,
  category = getEventCategory(event, DEFAULT_CATEGORY_BY_ID),
) {
  if (Platform.OS === "web") {
    return undefined;
  }

  const notificationDate = getNotificationDate(event);

  if (!notificationDate) {
    return undefined;
  }

  const hasPermissions = await ensureNotificationPermissions();

  if (!hasPermissions) {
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
    console.warn("No se pudo programar la notificación local", error);
    return undefined;
  }
}

async function playCompletionFeedback(completed: boolean) {
  if (Platform.OS === "web") {
    return;
  }

  try {
    if (completed) {
      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      );
      return;
    }

    await Haptics.selectionAsync();
  } catch (error) {
    console.warn("No se pudo reproducir la vibración de completado", error);
  }
}

async function playAgendaActionFeedback(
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
    console.warn("No se pudo reproducir la vibración de la agenda", error);
  }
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

function getEventsFile(userId?: string | null) {
  return new File(
    Paths.document,
    getScopedStorageFileName(EVENTS_STORAGE_FILE, userId),
  );
}

function getCategoriesFile(userId?: string | null) {
  return new File(
    Paths.document,
    getScopedStorageFileName(CATEGORIES_STORAGE_FILE, userId),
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

function getPendingSyncLabel(syncState: AgendaSyncState) {
  const pendingAreas = SYNC_AREAS.filter(
    (area) => syncState.pendingByArea[area] > 0,
  );

  if (pendingAreas.length === 0) {
    return "Todo está al día";
  }

  return `Pendiente: ${pendingAreas
    .map((area) => SYNC_AREA_LABELS[area])
    .join(", ")}`;
}

function getPendingSyncItems(syncState: AgendaSyncState) {
  return SYNC_AREAS.map((area) => ({
    area,
    count: syncState.pendingByArea[area],
    label: SYNC_AREA_LABELS[area],
  })).filter((item) => item.count > 0);
}

function formatSyncTimestamp(value?: string) {
  if (!value) {
    return "Aún sin sincronizar";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Última sincronización guardada";
  }

  return `Última sync ${SYNC_TIMESTAMP_FORMATTER.format(date)}`;
}

function touchAgendaEvent(event: AgendaEvent, updatedAt = new Date().toISOString()) {
  return {
    ...event,
    updatedAt,
  };
}

function cloneAgendaEvent(event: AgendaEvent) {
  return {
    ...event,
    recurrenceSkippedDates: [...event.recurrenceSkippedDates],
    recurrenceWeekdays: [...event.recurrenceWeekdays],
  };
}

function cloneAgendaTask(task: AgendaEventTask) {
  return { ...task };
}

function getAgendaEventSignature(event: AgendaEvent) {
  return JSON.stringify({
    category: event.category,
    color: event.color,
    completed: event.completed,
    dateKey: event.dateKey,
    deletedAt: event.deletedAt ?? null,
    description: event.description,
    id: event.id,
    location: event.location,
    recurrence: event.recurrence,
    recurrenceEndDate: event.recurrenceEndDate ?? null,
    recurrenceInterval: event.recurrenceInterval,
    recurrenceSkippedDates: [...event.recurrenceSkippedDates].sort(),
    recurrenceWeekdays: [...event.recurrenceWeekdays].sort(),
    reminder: event.reminder,
    reminderCustomAt: event.reminderCustomAt ?? null,
    startTime: event.startTime,
    title: event.title,
    tone: event.tone,
  });
}

function areAgendaEventListsDifferent(
  firstEvents: AgendaEvent[],
  secondEvents: AgendaEvent[],
) {
  const firstSignatures = new Map(
    firstEvents.map((event) => [event.id, getAgendaEventSignature(event)]),
  );
  const secondSignatures = new Map(
    secondEvents.map((event) => [event.id, getAgendaEventSignature(event)]),
  );

  if (firstSignatures.size !== secondSignatures.size) {
    return true;
  }

  return Array.from(firstSignatures.entries()).some(
    ([eventId, signature]) => secondSignatures.get(eventId) !== signature,
  );
}

function hasRemoteEventsChangedSince(
  remoteEvents: AgendaEvent[],
  lastSyncedAt?: string,
) {
  if (!lastSyncedAt) {
    return remoteEvents.length > 0;
  }

  const lastSyncTime = new Date(lastSyncedAt).getTime();

  if (Number.isNaN(lastSyncTime)) {
    return remoteEvents.length > 0;
  }

  return remoteEvents.some((event) => {
    if (!event.updatedAt) {
      return true;
    }

    const eventUpdateTime = new Date(event.updatedAt).getTime();
    return Number.isNaN(eventUpdateTime) || eventUpdateTime > lastSyncTime;
  });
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

function normalizeAgendaEventList(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }

  const normalizedEvents = value
    .map((event) => normalizeAgendaEvent(event))
    .filter((event): event is AgendaEvent => event !== null);

  return normalizedEvents.length === value.length ? normalizedEvents : null;
}

function normalizeAgendaEventTaskList(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }

  const normalizedTasks = value
    .map((task) => normalizeAgendaEventTask(task))
    .filter((task): task is AgendaEventTask => task !== null);

  return normalizedTasks.length === value.length
    ? normalizedTasks.sort((firstTask, secondTask) => {
        if (firstTask.eventId !== secondTask.eventId) {
          return firstTask.eventId.localeCompare(secondTask.eventId);
        }

        return firstTask.sortOrder - secondTask.sortOrder;
      })
    : null;
}

async function canUseLegacyStoredDataForUser(userId?: string | null) {
  return Boolean(userId && (await loadStoredDataOwner()) === userId);
}

async function scopedStoredDataExists(
  storageKey: string,
  storageFile: string,
  userId?: string | null,
) {
  if (!userId) {
    return false;
  }

  try {
    if (Platform.OS === "web") {
      const localStorage = (
        globalThis as { localStorage?: BrowserLocalStorage }
      ).localStorage;

      const storedValue = localStorage?.getItem(
        getScopedStorageKey(storageKey, userId),
      );

      return storedValue !== undefined && storedValue !== null;
    }

    return new File(
      Paths.document,
      getScopedStorageFileName(storageFile, userId),
    ).exists;
  } catch {
    return false;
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

      const parsedEvents: unknown = JSON.parse(storedEvents);
      return normalizeAgendaEventList(parsedEvents);
    }

    let eventsFile = getEventsFile(userId);

    if (!eventsFile.exists && (await canUseLegacyStoredDataForUser(userId))) {
      eventsFile = getEventsFile();
    }

    if (!eventsFile.exists) {
      return null;
    }

    const storedEvents = await eventsFile.text();
    const parsedEvents: unknown = JSON.parse(storedEvents);

    return normalizeAgendaEventList(parsedEvents);
  } catch (error) {
    console.warn("No se pudieron cargar los eventos locales", error);
    return null;
  }
}

function saveStoredEvents(events: AgendaEvent[], userId?: string | null) {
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
        saveStoredDataOwner(userId);
      }
      return;
    }

    const eventsFile = getEventsFile(userId);

    if (!eventsFile.exists) {
      eventsFile.create({ intermediates: true, overwrite: true });
    }

    eventsFile.write(serializedEvents);
    if (userId) {
      saveStoredDataOwner(userId);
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

      const parsedTasks: unknown = JSON.parse(storedTasks);
      return normalizeAgendaEventTaskList(parsedTasks);
    }

    let tasksFile = getEventTasksFile(userId);

    if (!tasksFile.exists && (await canUseLegacyStoredDataForUser(userId))) {
      tasksFile = getEventTasksFile();
    }

    if (!tasksFile.exists) {
      return null;
    }

    const storedTasks = await tasksFile.text();
    const parsedTasks: unknown = JSON.parse(storedTasks);

    return normalizeAgendaEventTaskList(parsedTasks);
  } catch (error) {
    console.warn("No se pudieron cargar las tareas locales", error);
    return null;
  }
}

function saveStoredEventTasks(tasks: AgendaEventTask[], userId?: string | null) {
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
        saveStoredDataOwner(userId);
      }
      return;
    }

    const tasksFile = getEventTasksFile(userId);

    if (!tasksFile.exists) {
      tasksFile.create({ intermediates: true, overwrite: true });
    }

    tasksFile.write(serializedTasks);
    if (userId) {
      saveStoredDataOwner(userId);
    }
  } catch (error) {
    console.warn("No se pudieron guardar las tareas locales", error);
  }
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

      const parsedCategories: unknown = JSON.parse(storedCategories);
      return normalizeAgendaCategoryList(parsedCategories);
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

    const storedCategories = await categoriesFile.text();
    const parsedCategories: unknown = JSON.parse(storedCategories);

    return normalizeAgendaCategoryList(parsedCategories);
  } catch (error) {
    console.warn("No se pudieron cargar las categorías locales", error);
    return null;
  }
}

function saveStoredCategories(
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
        saveStoredDataOwner(userId);
      }
      return;
    }

    const categoriesFile = getCategoriesFile(userId);

    if (!categoriesFile.exists) {
      categoriesFile.create({ intermediates: true, overwrite: true });
    }

    categoriesFile.write(serializedCategories);
    if (userId) {
      saveStoredDataOwner(userId);
    }
  } catch (error) {
    console.warn("No se pudieron guardar las categorías locales", error);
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

      const parsedTemplates: unknown = JSON.parse(storedTemplates);
      return normalizeEventTemplateList(parsedTemplates);
    }

    let templatesFile = getEventTemplatesFile(userId);

    if (!templatesFile.exists && (await canUseLegacyStoredDataForUser(userId))) {
      templatesFile = getEventTemplatesFile();
    }

    if (!templatesFile.exists) {
      return null;
    }

    const storedTemplates = await templatesFile.text();
    const parsedTemplates: unknown = JSON.parse(storedTemplates);

    return normalizeEventTemplateList(parsedTemplates);
  } catch (error) {
    console.warn("No se pudieron cargar las plantillas locales", error);
    return null;
  }
}

function saveStoredEventTemplates(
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
        saveStoredDataOwner(userId);
      }
      return;
    }

    const templatesFile = getEventTemplatesFile(userId);

    if (!templatesFile.exists) {
      templatesFile.create({ intermediates: true, overwrite: true });
    }

    templatesFile.write(serializedTemplates);
    if (userId) {
      saveStoredDataOwner(userId);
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

      const parsedHabits: unknown = JSON.parse(storedHabits);
      return normalizeAgendaHabitList(parsedHabits);
    }

    let habitsFile = getHabitsFile(userId);

    if (!habitsFile.exists && (await canUseLegacyStoredDataForUser(userId))) {
      habitsFile = getHabitsFile();
    }

    if (!habitsFile.exists) {
      return null;
    }

    const storedHabits = await habitsFile.text();
    const parsedHabits: unknown = JSON.parse(storedHabits);

    return normalizeAgendaHabitList(parsedHabits);
  } catch (error) {
    console.warn("No se pudieron cargar los hábitos locales", error);
    return null;
  }
}

function saveStoredHabits(habits: AgendaHabit[], userId?: string | null) {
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
        saveStoredDataOwner(userId);
      }
      return;
    }

    const habitsFile = getHabitsFile(userId);

    if (!habitsFile.exists) {
      habitsFile.create({ intermediates: true, overwrite: true });
    }

    habitsFile.write(serializedHabits);
    if (userId) {
      saveStoredDataOwner(userId);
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

function saveStoredDataOwner(userId: string) {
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

async function canUseStoredPersonalDataForUser(userId?: string | null) {
  if (!userId) {
    return false;
  }

  if (await canUseLegacyStoredDataForUser(userId)) {
    return true;
  }

  return (
    (await scopedStoredDataExists(EVENTS_STORAGE_KEY, EVENTS_STORAGE_FILE, userId)) ||
    (await scopedStoredDataExists(
      EVENT_TASKS_STORAGE_KEY,
      EVENT_TASKS_STORAGE_FILE,
      userId,
    )) ||
    (await scopedStoredDataExists(
      CATEGORIES_STORAGE_KEY,
      CATEGORIES_STORAGE_FILE,
      userId,
    )) ||
    (await scopedStoredDataExists(
      EVENT_TEMPLATES_STORAGE_KEY,
      EVENT_TEMPLATES_STORAGE_FILE,
      userId,
    )) ||
    (await scopedStoredDataExists(HABITS_STORAGE_KEY, HABITS_STORAGE_FILE, userId))
  );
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

      const parsedSyncState: unknown = JSON.parse(storedSyncState);
      return normalizeSyncState(parsedSyncState);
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

    const storedSyncState = await syncStateFile.text();
    const parsedSyncState: unknown = JSON.parse(storedSyncState);

    return normalizeSyncState(parsedSyncState);
  } catch (error) {
    console.warn("No se pudo cargar el estado local de sincronizacion", error);
    return null;
  }
}

function saveStoredSyncState(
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
        saveStoredDataOwner(userId);
      }
      return;
    }

    const syncStateFile = getSyncStateFile(userId);

    if (!syncStateFile.exists) {
      syncStateFile.create({ intermediates: true, overwrite: true });
    }

    syncStateFile.write(serializedSyncState);
    if (userId) {
      saveStoredDataOwner(userId);
    }
  } catch (error) {
    console.warn("No se pudo guardar el estado local de sincronizacion", error);
  }
}

function eventToRow(
  event: AgendaEvent,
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

function rowToEvent(row: AgendaEventRow): AgendaEvent {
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
    category: isValidEventCategory(row.category) ? row.category : "personal",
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
  agendaId: string | null = task.agendaId ?? null,
): AgendaEventTaskRow {
  return {
    agenda_id: agendaId,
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
    agendaId: row.agenda_id ?? undefined,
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

function isValidShareRole(value: unknown): value is ShareRole {
  return value === "viewer" || value === "editor";
}

function createPersonalAgendaScope(userId?: string): AgendaScope {
  return {
    agendaId: null,
    canEdit: true,
    color: "#F07F8F",
    description: "Privada",
    id: PERSONAL_AGENDA_SCOPE_ID,
    label: "Mi agenda",
    ownerEmail: "",
    ownerUserId: userId ?? "",
    role: "personal",
  };
}

function getSharedMemberCountLabel(memberCount = 0) {
  if (memberCount === 0) {
    return "Sin miembros";
  }

  return `${memberCount} ${memberCount === 1 ? "miembro" : "miembros"}`;
}

function getAgendaScopeRoleLabel(scope: AgendaScope) {
  if (scope.role === "personal") {
    return "Privada";
  }

  if (scope.role === "owner") {
    return "Propietario";
  }

  return scope.canEdit ? "Puede editar" : "Solo ver";
}

function getAgendaScopeIcon(scope: AgendaScope): CategoryIcon {
  if (scope.role === "personal") {
    return "person-outline";
  }

  if (scope.role === "viewer") {
    return "lock-closed-outline";
  }

  return scope.role === "owner" ? "people-outline" : "create-outline";
}

function getAgendaScopeMeta(scope: AgendaScope) {
  if (scope.role === "personal") {
    return "Privada · solo tú";
  }

  if (scope.role === "owner") {
    return `Tuya · ${getSharedMemberCountLabel(scope.memberCount)}`;
  }

  const owner = scope.ownerEmail || "agenda compartida";

  return scope.canEdit
    ? `Puede editar · ${owner}`
    : `Solo ver · ${owner}`;
}

function getAgendaScopeDestinationLabel(scope: AgendaScope) {
  if (scope.role === "personal") {
    return "Solo tú verás estos eventos.";
  }

  if (!scope.canEdit) {
    return "Puedes verla, pero no guardar cambios.";
  }

  if (scope.role === "owner") {
    return "Los cambios se sincronizan con los miembros.";
  }

  const owner = scope.ownerEmail || "la persona propietaria";

  return `Los cambios se sincronizan con la agenda de ${owner}.`;
}

function getAgendaScopeToastMessage(scope: AgendaScope) {
  if (scope.role === "personal") {
    return "Los nuevos eventos se guardarán solo en tu agenda.";
  }

  if (!scope.canEdit) {
    return `${scope.label} está en modo solo ver.`;
  }

  return `Los nuevos eventos se guardarán en ${scope.label}.`;
}

function rowToOwnedAgendaScope(
  row: AgendaSharedAgendaRow,
  memberCount = 0,
): AgendaScope {
  return {
    agendaId: row.id,
    canEdit: true,
    color: row.color ?? "#F07F8F",
    description: `Tuya · ${getSharedMemberCountLabel(memberCount)}`,
    id: row.id,
    label: row.name?.trim() || "Agenda compartida",
    memberCount,
    ownerEmail: row.owner_email ?? "",
    ownerUserId: row.owner_user_id,
    role: "owner",
  };
}

function rowToJoinedAgendaScope(row: AgendaShareMembershipRow): AgendaScope {
  const role = isValidShareRole(row.role) ? row.role : "viewer";

  return {
    agendaId: row.agenda_id,
    canEdit: role === "editor",
    color: "#7C9CFF",
    description:
      role === "editor"
        ? `Puede editar · ${row.owner_email ?? "compartida"}`
        : `Solo ver · ${row.owner_email ?? "compartida"}`,
    id: row.agenda_id,
    label: row.agenda_name?.trim() || "Agenda compartida",
    ownerEmail: row.owner_email ?? "",
    ownerUserId: row.owner_user_id,
    role,
  };
}

async function loadSupabaseAgendaScopes(userId: string) {
  const agendaColumns =
    "id,owner_user_id,owner_email,name,color,created_at,updated_at";
  const membershipColumns =
    "agenda_id,agenda_name,owner_user_id,owner_email,member_user_id,member_email,role,created_at,updated_at";

  const [agendasResult, membershipsResult] = await Promise.all([
    supabase
      .from("agenda_shared_agendas")
      .select(agendaColumns)
      .eq("owner_user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("agenda_shared_memberships")
      .select(membershipColumns)
      .eq("member_user_id", userId)
      .order("updated_at", { ascending: false }),
  ]);

  const firstError = agendasResult.error ?? membershipsResult.error;

  if (firstError) {
    throw firstError;
  }

  const ownedAgendaRows = (agendasResult.data ?? []) as AgendaSharedAgendaRow[];
  const memberCountsByAgendaId = new Map<string, number>();

  if (ownedAgendaRows.length > 0) {
    const { data: membersData, error: membersError } = await supabase
      .from("agenda_shared_memberships")
      .select("agenda_id")
      .in(
        "agenda_id",
        ownedAgendaRows.map((agenda) => agenda.id),
      );

    if (membersError) {
      console.warn(
        "No se pudo cargar el número de miembros de las agendas compartidas",
        membersError,
      );
    } else {
      ((membersData ?? []) as { agenda_id: string }[]).forEach((membership) => {
        memberCountsByAgendaId.set(
          membership.agenda_id,
          (memberCountsByAgendaId.get(membership.agenda_id) ?? 0) + 1,
        );
      });
    }
  }

  const ownedScopes = ownedAgendaRows.map((agenda) =>
    rowToOwnedAgendaScope(agenda, memberCountsByAgendaId.get(agenda.id) ?? 0),
  );
  const joinedScopes = ((
    membershipsResult.data ?? []
  ) as AgendaShareMembershipRow[])
    .filter((membership) => membership.owner_user_id !== userId)
    .map(rowToJoinedAgendaScope);
  const scopesById = new Map<string, AgendaScope>();

  [...ownedScopes, ...joinedScopes].forEach((scope) => {
    if (!scopesById.has(scope.id)) {
      scopesById.set(scope.id, scope);
    }
  });

  return Array.from(scopesById.values());
}

async function createSupabaseSharedActivity(
  activity: NewAgendaSharedActivity,
  userId: string,
  userEmail: string,
) {
  const { error } = await supabase.from("agenda_shared_activity").insert({
    agenda_id: activity.agendaId,
    user_id: userId,
    user_email: userEmail.trim().toLowerCase(),
    action: activity.action,
    entity_type: activity.entityType ?? "agenda",
    entity_id: activity.entityId ?? null,
    title: activity.title,
    detail: activity.detail ?? "",
    metadata: activity.metadata ?? {},
  });

  if (error) {
    throw error;
  }
}

function getSharedRealtimeString(
  record: SharedRealtimeRecord,
  key: string,
) {
  const value = record[key];

  return typeof value === "string" ? value : "";
}

function getSharedActivityToastTitle(action: string) {
  if (action.includes("created") || action.includes("accepted")) {
    return "Novedad en agenda compartida";
  }

  if (action.includes("updated") || action.includes("moved")) {
    return "Agenda compartida actualizada";
  }

  if (action.includes("deleted") || action.includes("trash")) {
    return "Cambios en agenda compartida";
  }

  return "Actividad compartida";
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

  return sortCategories(((data ?? []) as AgendaCategoryRow[]).map(rowToCategory));
}

async function saveSupabaseCategory(
  category: AgendaCategory,
  userId: string,
  agendaId: string | null = category.agendaId ?? null,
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
      { onConflict: "user_id,scope_key,id" },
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

async function saveSupabaseHabit(habit: AgendaHabit, userId: string) {
  const { error } = await supabase
    .from("agenda_habits")
    .upsert(habitToRow(habit, userId));

  if (error) {
    throw error;
  }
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

async function deleteSupabaseHabit(habitId: string, userId: string) {
  const { error } = await supabase
    .from("agenda_habits")
    .delete()
    .eq("id", habitId)
    .eq("user_id", userId);

  if (error) {
    throw error;
  }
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
  const categoriesById = getCategoriesById(refreshedCategories);
  const defaultCategories = createDefaultCategories();
  const missingCategories =
    categories.length === 0
      ? defaultCategories
      : defaultCategories.filter(
          (category) =>
            category.id === FALLBACK_CATEGORY_ID && !categoriesById[category.id],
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

async function saveSupabaseEvent(
  event: AgendaEvent,
  userId: string,
  agendaId: string | null = event.agendaId ?? null,
) {
  const { error } = await supabase
    .from("agenda_events")
    .upsert(eventToRow(event, userId, agendaId));

  if (error) {
    throw error;
  }
}

async function saveSupabaseEvents(
  events: AgendaEvent[],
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
    .select("agenda_id,user_id,id,event_id,title,completed,sort_order")
    .eq("user_id", userId)
    .filter("agenda_id", agendaId ? "eq" : "is", agendaId)
    .order("event_id", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) {
    throw error;
  }

  return ((data ?? []) as AgendaEventTaskRow[]).map(rowToEventTask);
}

async function loadSupabaseSharedAgendaSnapshot(
  ownerUserId: string,
  agendaId: string,
  canEdit: boolean,
) {
  const [remoteCategories, remoteTemplates, remoteEvents, remoteTasks] =
    await Promise.all([
      loadSupabaseCategories(ownerUserId, agendaId),
      loadSupabaseEventTemplates(ownerUserId, agendaId),
      loadSupabaseEvents(ownerUserId, agendaId),
      loadSupabaseEventTasks(ownerUserId, agendaId),
    ]);
  const categories = await ensureDefaultCategories(
    remoteCategories,
    canEdit ? ownerUserId : undefined,
    canEdit ? agendaId : null,
  );
  const shouldSeedTemplates =
    remoteCategories.length === 0 && remoteTemplates.length === 0;
  const templates = await ensureDefaultEventTemplates(
    shouldSeedTemplates ? [] : remoteTemplates,
    shouldSeedTemplates && canEdit ? ownerUserId : undefined,
    agendaId,
    shouldSeedTemplates,
  );

  return {
    categories,
    events: remoteEvents,
    tasks: remoteTasks,
    templates,
  };
}

async function saveSupabaseEventTasks(
  tasks: AgendaEventTask[],
  userId: string,
  agendaId: string | null = null,
) {
  if (tasks.length === 0) {
    return;
  }

  const { error } = await supabase
    .from("agenda_event_tasks")
    .upsert(tasks.map((task) => eventTaskToRow(task, userId, agendaId)));

  if (error) {
    throw error;
  }
}

async function replaceSupabaseEventTasks(
  eventId: string,
  tasks: AgendaEventTask[],
  userId: string,
  agendaId: string | null = null,
) {
  const { error: deleteError } = await supabase
    .from("agenda_event_tasks")
    .delete()
    .eq("event_id", eventId)
    .eq("user_id", userId)
    .filter("agenda_id", agendaId ? "eq" : "is", agendaId);

  if (deleteError) {
    throw deleteError;
  }

  await saveSupabaseEventTasks(tasks, userId, agendaId);
}

export function AgendaScreen({
  variant = "agenda",
}: {
  variant?: AgendaScreenVariant;
}) {
  const { isDark } = useAppTheme();
  const styles = useMemo(() => getAgendaStyles(isDark), [isDark]);
  const isSummaryScreen = variant === "summary";
  const routeParams = useLocalSearchParams<{
    agendaDate?: string;
    agendaJump?: string;
    agendaNotice?: string;
    agendaScope?: string;
    agendaScopeJump?: string;
  }>();
  const { width: windowWidth } = useWindowDimensions();
  const primaryIconColor = isDark ? "#F8FAFC" : "#1F2A37";
  const mutedIconColor = isDark ? "#94A3B8" : "#9CA3AF";
  const agendaScrollRef = useRef<ScrollView>(null);
  const modalScrollRef = useRef<ScrollView>(null);
  const dayStripScrollRef = useRef<FlatList<DayStripItem>>(null);
  const modalDayStripScrollRef = useRef<ScrollView>(null);
  const modalScrollOffsetRef = useRef(0);
  const agendaDaySectionYRef = useRef(0);
  const pendingAgendaJumpScrollRef = useRef(false);
  const dayStripScrollOffsetRef = useRef(0);
  const dayStripViewportWidthRef = useRef(0);
  const hasInitializedDayStripLayoutRef = useRef(false);
  const isDayStripProgrammaticScrollRef = useRef(false);
  const dayStripProgrammaticScrollTimeoutRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHandledAgendaDateParamRef = useRef<string | null>(null);
  const lastHandledAgendaScopeParamRef = useRef<string | null>(null);
  const lastSelectedStripFocusKeyRef = useRef<string | null>(null);
  const previousEventModalVisibleRef = useRef(false);
  const previousFormMonthKeyRef = useRef("");
  const dayStripButtonWidth = useMemo(() => {
    const availableWidth = Math.min(windowWidth, 430) - 36;
    return Math.floor(
      Math.max(
        40,
        Math.min(52, (availableWidth - DAY_STRIP_GAP * 6 - 8) / 7),
      ),
    );
  }, [windowWidth]);
  const modalDayStripButtonWidth = useMemo(() => {
    const availableWidth = Math.min(windowWidth, 400) - 36;
    return Math.floor(Math.max(40, Math.min(50, (availableWidth - 42) / 7)));
  }, [windowWidth]);
  const initialNow = useMemo(() => new Date(), []);
  const todayRef = useRef(initialNow);
  const [today, setToday] = useState(initialNow);
  const [currentTime, setCurrentTime] = useState(initialNow);
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDayIndex, setSelectedDayIndex] = useState(() => {
    return getWeekDayIndex(initialNow);
  });
  const [events, setEvents] = useState<AgendaEvent[]>([]);
  const [categories, setCategories] = useState(() => createDefaultCategories());
  const [eventTasks, setEventTasks] = useState<AgendaEventTask[]>([]);
  const [eventTemplates, setEventTemplates] = useState(() =>
    createDefaultEventTemplates(),
  );
  const [habits, setHabits] = useState(() => createDefaultHabits());
  const [hasLoadedStoredEvents, setHasLoadedStoredEvents] = useState(false);
  const [hasLoadedStoredCategories, setHasLoadedStoredCategories] =
    useState(false);
  const [hasLoadedStoredTasks, setHasLoadedStoredTasks] = useState(false);
  const [hasLoadedStoredTemplates, setHasLoadedStoredTemplates] =
    useState(false);
  const [hasLoadedStoredHabits, setHasLoadedStoredHabits] = useState(false);
  const [syncStatus, setSyncStatus] = useState("Cargando local...");
  const [syncState, setSyncState] = useState(createEmptySyncState);
  const [hasLoadedSyncState, setHasLoadedSyncState] = useState(false);
  const [isRetryingSync, setIsRetryingSync] = useState(false);
  const [eventSyncConflict, setEventSyncConflict] =
    useState<EventSyncConflict | null>(null);
  const [isResolvingEventSyncConflict, setIsResolvingEventSyncConflict] =
    useState(false);
  const [recurrenceSeriesAction, setRecurrenceSeriesAction] =
    useState<RecurrenceSeriesAction | null>(null);
  const [isResolvingRecurrenceAction, setIsResolvingRecurrenceAction] =
    useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [hasLoadedSession, setHasLoadedSession] = useState(false);
  const [sharedAgendaScopes, setSharedAgendaScopes] = useState<AgendaScope[]>(
    [],
  );
  const [selectedAgendaScopeId, setSelectedAgendaScopeId] = useState(
    PERSONAL_AGENDA_SCOPE_ID,
  );
  const [isLoadingAgendaScopes, setIsLoadingAgendaScopes] = useState(false);
  const [isRefreshingSharedAgenda, setIsRefreshingSharedAgenda] =
    useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authConfirmPassword, setAuthConfirmPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState<AuthNotice | null>(null);
  const [authFieldErrors, setAuthFieldErrors] = useState<{email?: string; password?: string; confirmPassword?: string}>({});
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isResendingConfirmation, setIsResendingConfirmation] =
    useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isEventModalVisible, setIsEventModalVisible] = useState(false);
  const [isEventDetailVisible, setIsEventDetailVisible] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedEventOccurrenceDate, setSelectedEventOccurrenceDate] =
    useState<Date | null>(null);
  const [agendaDayViewMode, setAgendaDayViewMode] =
    useState<AgendaDayViewMode>("complete");
  const [isDayDetailVisible, setIsDayDetailVisible] = useState(false);
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [isFiltersExpanded, setIsFiltersExpanded] = useState(false);
  const [isQuickMoveExpanded, setIsQuickMoveExpanded] = useState(false);
  const [isCategoryManagerVisible, setIsCategoryManagerVisible] =
    useState(false);
  const [isHabitModalVisible, setIsHabitModalVisible] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null,
  );
  const [categoryForm, setCategoryForm] = useState(createEmptyCategoryForm);
  const [categoryFormErrors, setCategoryFormErrors] =
    useState<CategoryFormErrors>({});
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [habitForm, setHabitForm] = useState(createEmptyHabitForm);
  const [habitFormErrors, setHabitFormErrors] = useState<HabitFormErrors>({});
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [quickDrag, setQuickDrag] = useState<QuickDragState | null>(null);
  const [isDayOrganizeMode, setIsDayOrganizeMode] = useState(false);
  const [lastDeletedEvent, setLastDeletedEvent] =
    useState<DeletedEventUndo | null>(null);
  const [appToast, setAppToast] = useState<AppToast | null>(null);
  const [pendingDeleteEventId, setPendingDeleteEventId] = useState<string | null>(null);
  const [isDeleteConfirmVisible, setIsDeleteConfirmVisible] = useState(false);
  const [isDiscardConfirmVisible, setIsDiscardConfirmVisible] =
    useState(false);
  const [isSignOutConfirmVisible, setIsSignOutConfirmVisible] = useState(false);
  const [isSyncTooltipVisible, setIsSyncTooltipVisible] = useState(false);

  const deleteConfirmOpacity = useRef(new Animated.Value(0)).current;
  const deleteConfirmScale = useRef(new Animated.Value(0.9)).current;
  const discardConfirmOpacity = useRef(new Animated.Value(0)).current;
  const discardConfirmScale = useRef(new Animated.Value(0.9)).current;
  const signOutConfirmOpacity = useRef(new Animated.Value(0)).current;
  const signOutConfirmScale = useRef(new Animated.Value(0.9)).current;
  const eventDetailFadeOpacity = useRef(new Animated.Value(0)).current;
  const eventModalFadeOpacity = useRef(new Animated.Value(0)).current;
  const habitModalFadeOpacity = useRef(new Animated.Value(0)).current;
  const dayDetailFadeOpacity = useRef(new Animated.Value(0)).current;
  const filtersFadeOpacity = useRef(new Animated.Value(0)).current;
  const dayStripMonthTranslateY = useRef(new Animated.Value(0)).current;
  const syncTooltipOpacity = useRef(new Animated.Value(0)).current;
  const syncTooltipScale = useRef(new Animated.Value(0.9)).current;
  const syncTooltipTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sharedRealtimeRefreshTimeoutRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);
  const sharedRealtimeNoticeSignatureRef = useRef<string | null>(null);
  const sharedRealtimeChannelSequenceRef = useRef(0);
  const sharedActivityRealtimeChannelSequenceRef = useRef(0);
  const activeAgendaIdRef = useRef<string | null>(null);
  const selectedAgendaScopeIdRef = useRef(PERSONAL_AGENDA_SCOPE_ID);
  const agendaScopesRef = useRef<AgendaScope[]>([]);
  const quickDragRef = useRef<QuickDragState | null>(null);
  const quickDropTargetRefs = useRef<Record<string, View | null>>({});
  const quickDropZonesRef = useRef<DayDropZone[]>([]);
  const timelineDropTargetRefs = useRef<Record<string, View | null>>({});
  const timelineDropZonesRef = useRef<HourDropZone[]>([]);
  const eventFormSnapshotRef = useRef<string | null>(null);
  const undoDeleteTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastTranslateY = useRef(new Animated.Value(18)).current;
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAutoSyncAttemptAtRef = useRef(0);
  const retryPendingSyncRef = useRef<
    ((options?: { automatic?: boolean }) => Promise<void>) | null
  >(null);

  const refreshAppClock = useCallback(() => {
    const nextTime = new Date();
    const previousToday = todayRef.current;

    setCurrentTime(nextTime);

    if (isSameDay(previousToday, nextTime)) {
      return;
    }

    todayRef.current = nextTime;
    setToday(nextTime);
    setCalendarMonthDate((currentMonthDate) =>
      isSameDay(currentMonthDate, startOfMonth(previousToday))
        ? startOfMonth(nextTime)
        : currentMonthDate,
    );

    if (
      weekOffset === 0 &&
      selectedDayIndex === getWeekDayIndex(previousToday)
    ) {
      setSelectedDayIndex(getWeekDayIndex(nextTime));
      setIsDayStripReturnVisible(false);
    }
  }, [selectedDayIndex, weekOffset]);


  useEffect(() => {
    if (isDeleteConfirmVisible) {
      Animated.parallel([
        Animated.timing(deleteConfirmOpacity, {
          duration: 200,
          toValue: 1,
          useNativeDriver: true,
        }),
        Animated.timing(deleteConfirmScale, {
          duration: 200,
          toValue: 1,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      deleteConfirmOpacity.setValue(0);
      deleteConfirmScale.setValue(0.9);
    }
  }, [isDeleteConfirmVisible, deleteConfirmOpacity, deleteConfirmScale]);

  useEffect(() => {
    if (isDiscardConfirmVisible) {
      Animated.parallel([
        Animated.timing(discardConfirmOpacity, {
          duration: 200,
          toValue: 1,
          useNativeDriver: true,
        }),
        Animated.timing(discardConfirmScale, {
          duration: 200,
          toValue: 1,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      discardConfirmOpacity.setValue(0);
      discardConfirmScale.setValue(0.9);
    }
  }, [
    isDiscardConfirmVisible,
    discardConfirmOpacity,
    discardConfirmScale,
  ]);

  useEffect(() => {
    if (isSignOutConfirmVisible) {
      Animated.parallel([
        Animated.timing(signOutConfirmOpacity, {
          duration: 200,
          toValue: 1,
          useNativeDriver: true,
        }),
        Animated.timing(signOutConfirmScale, {
          duration: 200,
          toValue: 1,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      signOutConfirmOpacity.setValue(0);
      signOutConfirmScale.setValue(0.9);
    }
  }, [isSignOutConfirmVisible, signOutConfirmOpacity, signOutConfirmScale]);

  useEffect(() => {
    if (isSyncTooltipVisible) {
      Animated.parallel([
        Animated.timing(syncTooltipOpacity, {
          duration: 200,
          toValue: 1,
          useNativeDriver: true,
        }),
        Animated.timing(syncTooltipScale, {
          duration: 200,
          toValue: 1,
          useNativeDriver: true,
        }),
      ]).start();

      syncTooltipTimeoutRef.current = setTimeout(() => {
        closeSyncTooltip();
      }, 4500);
    } else {
      syncTooltipOpacity.setValue(0);
      syncTooltipScale.setValue(0.9);
    }

    return () => {
      if (syncTooltipTimeoutRef.current) {
        clearTimeout(syncTooltipTimeoutRef.current);
      }
    };
  }, [isSyncTooltipVisible, syncTooltipOpacity, syncTooltipScale]);

  function closeSyncTooltip() {
    if (syncTooltipTimeoutRef.current) {
      clearTimeout(syncTooltipTimeoutRef.current);
      syncTooltipTimeoutRef.current = null;
    }
    setIsSyncTooltipVisible(false);
  }

  const personalAgendaScope = useMemo(
    () => createPersonalAgendaScope(session?.user.id),
    [session?.user.id],
  );
  const agendaScopes = useMemo(
    () => [personalAgendaScope, ...sharedAgendaScopes],
    [personalAgendaScope, sharedAgendaScopes],
  );
  const activeAgendaScope = useMemo(
    () =>
      agendaScopes.find((scope) => scope.id === selectedAgendaScopeId) ??
      personalAgendaScope,
    [agendaScopes, personalAgendaScope, selectedAgendaScopeId],
  );
  const activeAgendaId = activeAgendaScope.agendaId;
  const activeAgendaOwnerUserId =
    activeAgendaScope.ownerUserId || session?.user.id;
  const isPersonalAgendaSelected = activeAgendaId === null;
  const canEditActiveAgenda =
    isPersonalAgendaSelected || activeAgendaScope.canEdit;
  const sharedRealtimeAgendaIds = useMemo(
    () =>
      sharedAgendaScopes
        .map((scope) => scope.agendaId)
        .filter((agendaId): agendaId is string => typeof agendaId === "string")
        .sort(),
    [sharedAgendaScopes],
  );
  const sharedRealtimeAgendaKey = sharedRealtimeAgendaIds.join("|");

  useEffect(() => {
    activeAgendaIdRef.current = activeAgendaId;
    selectedAgendaScopeIdRef.current = selectedAgendaScopeId;
    agendaScopesRef.current = agendaScopes;
  }, [activeAgendaId, agendaScopes, selectedAgendaScopeId]);

  function showReadOnlyAgendaToast() {
    showAppToast({
      icon: "lock-closed-outline",
      message: "Esta agenda compartida es de solo lectura.",
      title: "No puedes editar aquí",
      variant: "warning",
    });
    void playAgendaActionFeedback("warning");
  }

  function canWriteActiveAgenda() {
    if (canEditActiveAgenda) {
      return true;
    }

    showReadOnlyAgendaToast();
    return false;
  }

  async function recordSharedAgendaActivity(
    activity: Omit<NewAgendaSharedActivity, "agendaId">,
  ) {
    const agendaId = activeAgendaId;
    const actorUserId = session?.user.id;

    if (!agendaId || !actorUserId) {
      return;
    }

    try {
      await createSupabaseSharedActivity(
        {
          ...activity,
          agendaId,
        },
        actorUserId,
        session.user.email ?? "",
      );
    } catch (error) {
      console.warn("No se pudo registrar la actividad compartida", error);
    }
  }

  const markPendingSync = useCallback((areas: SyncArea[]) => {
    if (areas.length === 0) {
      return;
    }

    const uniqueAreas = Array.from(new Set(areas));

    setSyncState((currentState) => ({
      ...currentState,
      pendingByArea: uniqueAreas.reduce(
        (pendingByArea, area) => ({
          ...pendingByArea,
          [area]: pendingByArea[area] + 1,
        }),
        { ...currentState.pendingByArea },
      ),
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const clearPendingSync = useCallback((areas: SyncArea[] = SYNC_AREAS) => {
    const uniqueAreas = Array.from(new Set(areas));
    const syncedAt = new Date().toISOString();

    setSyncState((currentState) => ({
      ...currentState,
      lastSyncedAt: syncedAt,
      pendingByArea: uniqueAreas.reduce(
        (pendingByArea, area) => ({
          ...pendingByArea,
          [area]: 0,
        }),
        { ...currentState.pendingByArea },
      ),
      updatedAt: syncedAt,
    }));
  }, []);

  const recordSyncSuccess = useCallback((areas: SyncArea[] = SYNC_AREAS) => {
    clearPendingSync(areas);
    setSyncStatus("Sincronizado");
  }, [clearPendingSync]);

  const recordSyncPending = useCallback((areas: SyncArea[]) => {
    if (selectedAgendaScopeIdRef.current !== PERSONAL_AGENDA_SCOPE_ID) {
      setSyncStatus("Necesita conexión");
      return;
    }

    markPendingSync(areas);
    setSyncStatus("Cambios pendientes");
  }, [markPendingSync]);

  async function retryPendingSync(options: { automatic?: boolean } = {}) {
    const userId = session?.user.id;
    const pendingCount = getPendingSyncCount(syncStateRef.current);

    if (!isPersonalAgendaSelected) {
      closeSyncTooltip();
      await refreshActiveSharedAgenda({ showToast: true });
      return;
    }

    if (!userId) {
      showAppToast({
        icon: "lock-closed-outline",
        message: "Inicia sesión para subir los cambios guardados en local.",
        title: "Sin cuenta activa",
        variant: "warning",
      });
      return;
    }

    if (pendingCount === 0) {
      return;
    }

    if (isRetryingSync) {
      return;
    }

    setIsRetryingSync(true);
    setSyncStatus("Sincronizando...");

    try {
      await saveSupabaseCategories(categoriesRef.current, userId);
      await saveSupabaseEventTemplates(eventTemplatesRef.current, userId);
      await saveSupabaseHabits(habitsRef.current, userId);
      await saveSupabaseEvents(eventsRef.current, userId);
      await saveSupabaseEventTasks(eventTasksRef.current, userId);
      saveStoredDataOwner(userId);
      recordSyncSuccess();
      closeSyncTooltip();
      if (!options.automatic) {
        showAppToast({
          icon: "cloud-done-outline",
          message: "Los cambios locales ya están guardados en Supabase.",
          title: "Agenda sincronizada",
          variant: "success",
        });
      } else {
        showAppToast({
          icon: "cloud-done-outline",
          message: "Se han subido los cambios que estaban pendientes.",
          title: "Sincronización recuperada",
          variant: "success",
        });
      }
    } catch (error) {
      console.warn("No se pudo reintentar la sincronizacion", error);
      setSyncStatus("Cambios pendientes");
      if (!options.automatic) {
        showAppToast({
          icon: "cloud-offline-outline",
          message: "La agenda sigue guardada en este móvil. Reintenta cuando haya conexión.",
          title: "Sincronización pendiente",
          variant: "warning",
        });
      }
    } finally {
      setIsRetryingSync(false);
    }
  }

  retryPendingSyncRef.current = retryPendingSync;

  async function resolveEventSyncConflict(source: "cloud" | "device") {
    if (!eventSyncConflict || isResolvingEventSyncConflict) {
      return;
    }

    const conflict = eventSyncConflict;
    const useDevice = source === "device";
    const nextEvents = useDevice
      ? conflict.localEvents.map(cloneAgendaEvent)
      : conflict.remoteEvents.map(cloneAgendaEvent);
    const nextTasks = useDevice
      ? conflict.localTasks.map(cloneAgendaTask)
      : conflict.remoteTasks.map(cloneAgendaTask);

    setIsResolvingEventSyncConflict(true);
    setSyncStatus("Sincronizando...");

    try {
      if (useDevice) {
        await saveSupabaseEvents(nextEvents, conflict.userId);
        await saveSupabaseEventTasks(nextTasks, conflict.userId);
      }

      setEvents(nextEvents);
      setEventTasks(nextTasks);
      saveStoredEvents(nextEvents, conflict.userId);
      saveStoredEventTasks(nextTasks, conflict.userId);
      saveStoredDataOwner(conflict.userId);
      setEventSyncConflict(null);
      recordSyncSuccess(["events", "tasks"]);
      showAppToast({
        icon: useDevice ? "phone-portrait-outline" : "cloud-done-outline",
        message: useDevice
          ? "Se ha subido la versión de este móvil."
          : "Se ha usado la versión guardada en Supabase.",
        title: "Conflicto resuelto",
        variant: "success",
      });
    } catch (error) {
      console.warn("No se pudo resolver el conflicto de eventos", error);
      recordSyncPending(["events", "tasks"]);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "No se pudo cerrar el conflicto. Los datos siguen guardados en este móvil.",
        title: "Conflicto pendiente",
        variant: "warning",
      });
    } finally {
      setIsResolvingEventSyncConflict(false);
    }
  }

  async function persistRecurringParentSkip(
    parentEvent: AgendaEvent,
    occurrenceDateKey: string,
    toast?: Omit<AppToast, "id">,
  ) {
    if (!canWriteActiveAgenda()) {
      return parentEvent;
    }

    let updatedParent = touchAgendaEvent({
      ...parentEvent,
      notificationId: undefined,
      recurrenceSkippedDates: normalizeDateKeyList([
        ...parentEvent.recurrenceSkippedDates,
        occurrenceDateKey,
      ]),
    });
    const userId = activeAgendaOwnerUserId;

    await cancelEventNotification(parentEvent.notificationId);

    const notificationId = updatedParent.completed
      ? undefined
      : await scheduleEventNotification(
          updatedParent,
          getCategoryForEvent(updatedParent),
        );
    updatedParent = { ...updatedParent, notificationId };

    setEvents((currentEvents) =>
      currentEvents.map((event) =>
        event.id === parentEvent.id ? updatedParent : event,
      ),
    );

    if (toast) {
      showAppToast(toast);
    }

    setSyncStatus("Sincronizando...");

    try {
      if (!userId) {
        setSyncStatus("Modo local");
        return updatedParent;
      }

      await saveSupabaseEvent(updatedParent, userId, activeAgendaId);
      recordSyncSuccess(["events"]);
    } catch (error) {
      console.warn("No se pudo guardar la excepción recurrente", error);
      recordSyncPending(["events"]);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "El cambio queda guardado en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
    }

    return updatedParent;
  }

  async function detachRecurringOccurrenceForEdit(
    event: AgendaEvent,
    occurrenceDateKey: string,
  ) {
    if (!canWriteActiveAgenda()) {
      return;
    }

    const occurrenceDate = parseDateKey(occurrenceDateKey);
    const userId = activeAgendaOwnerUserId;
    let detachedEvent: AgendaEvent = touchAgendaEvent({
      ...event,
      agendaId: activeAgendaId ?? undefined,
      completed: false,
      dateKey: occurrenceDateKey,
      deletedAt: undefined,
      id: generateId(),
      notificationId: undefined,
      recurrence: "none",
      recurrenceEndDate: undefined,
      recurrenceInterval: 1,
      recurrenceSkippedDates: [],
      recurrenceWeekdays: [occurrenceDate.getDay()],
    });
    const detachedTasks = getTasksForEvent(event.id).map((task, index) => ({
      ...task,
      agendaId: activeAgendaId ?? undefined,
      completed: false,
      eventId: detachedEvent.id,
      id: generateId(),
      sortOrder: index,
    }));
    const notificationId = await scheduleEventNotification(
      detachedEvent,
      getCategoryForEvent(detachedEvent),
    );
    detachedEvent = { ...detachedEvent, notificationId };

    setEvents((currentEvents) => [...currentEvents, detachedEvent]);
    setEventTasks((currentTasks) => [...currentTasks, ...detachedTasks]);
    openEditEventModal(detachedEvent, detachedTasks);
    setSyncStatus("Sincronizando...");

    try {
      if (!userId) {
        setSyncStatus("Modo local");
        return;
      }

      await saveSupabaseEvent(detachedEvent, userId, activeAgendaId);
      await saveSupabaseEventTasks(detachedTasks, userId, activeAgendaId);
      recordSyncSuccess(["events", "tasks"]);
    } catch (error) {
      console.warn("No se pudo guardar la ocurrencia separada", error);
      recordSyncPending(["events", "tasks"]);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "La ocurrencia queda guardada en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
    }
  }

  async function splitRecurringSeriesFromDate(
    event: AgendaEvent,
    occurrenceDateKey: string,
    action: RecurrenceSeriesAction["action"],
    source: RecurrenceSeriesAction["source"],
  ) {
    if (!canWriteActiveAgenda()) {
      return;
    }

    const occurrenceDate = parseDateKey(occurrenceDateKey);
    const seriesStartDate = parseDateKey(event.dateKey);
    const startsAtFirstOccurrence =
      getDaysBetween(seriesStartDate, occurrenceDate) <= 0;

    if (startsAtFirstOccurrence) {
      if (action === "edit") {
        openEditEventModal(event);
        return;
      }

      requestDeleteEvent(event.id, source, undefined, true);
      return;
    }

    const userId = activeAgendaOwnerUserId;
    const parentEndDateKey = toDateKey(addDays(occurrenceDate, -1));
    let updatedParent: AgendaEvent = touchAgendaEvent({
      ...event,
      notificationId: undefined,
      recurrenceEndDate: parentEndDateKey,
    });

    await cancelEventNotification(event.notificationId);

    const parentNotificationId = updatedParent.completed
      ? undefined
      : await scheduleEventNotification(
          updatedParent,
          getCategoryForEvent(updatedParent),
        );
    updatedParent = { ...updatedParent, notificationId: parentNotificationId };

    if (action === "delete") {
      setEvents((currentEvents) =>
        currentEvents.map((item) =>
          item.id === event.id ? updatedParent : item,
        ),
      );

      if (source === "detail") {
        closeEventDetail();
      }

      void playAgendaActionFeedback("warning");
      showAppToast({
        icon: "return-down-forward-outline",
        message: `La serie termina el ${UPCOMING_DATE_FORMATTER.format(
          parseDateKey(parentEndDateKey),
        )}.`,
        title: "Repeticiones futuras borradas",
        variant: "warning",
      });
      setSyncStatus("Sincronizando...");

      try {
        if (!userId) {
          setSyncStatus("Modo local");
          return;
        }

        await saveSupabaseEvent(updatedParent, userId, activeAgendaId);
        recordSyncSuccess(["events"]);
      } catch (error) {
        console.warn("No se pudo partir la serie recurrente", error);
        recordSyncPending(["events"]);
        showAppToast({
          icon: "cloud-offline-outline",
          message: "El cambio queda guardado en local.",
          title: "Sin conexión con la nube",
          variant: "warning",
        });
      }

      return;
    }

    let futureEvent: AgendaEvent = touchAgendaEvent({
      ...event,
      agendaId: activeAgendaId ?? undefined,
      completed: false,
      dateKey: occurrenceDateKey,
      deletedAt: undefined,
      id: generateId(),
      notificationId: undefined,
      recurrenceSkippedDates: [],
    });
    const futureTasks = getTasksForEvent(event.id).map((task, index) => ({
      ...task,
      agendaId: activeAgendaId ?? undefined,
      completed: false,
      eventId: futureEvent.id,
      id: generateId(),
      sortOrder: index,
    }));
    const futureNotificationId = await scheduleEventNotification(
      futureEvent,
      getCategoryForEvent(futureEvent),
    );
    futureEvent = { ...futureEvent, notificationId: futureNotificationId };

    setEvents((currentEvents) => [
      ...currentEvents.map((item) =>
        item.id === event.id ? updatedParent : item,
      ),
      futureEvent,
    ]);
    setEventTasks((currentTasks) => [...currentTasks, ...futureTasks]);

    void playAgendaActionFeedback("success");
    showAppToast({
      icon: "git-branch-outline",
      message: "Se ha creado una nueva serie desde esta fecha.",
      title: "Repetición dividida",
      variant: "success",
    });
    setSyncStatus("Sincronizando...");

    try {
      if (!userId) {
        setSyncStatus("Modo local");
        openEditEventModal(futureEvent, futureTasks);
        return;
      }

      await saveSupabaseEvents([updatedParent, futureEvent], userId, activeAgendaId);
      await saveSupabaseEventTasks(futureTasks, userId, activeAgendaId);
      recordSyncSuccess(["events", "tasks"]);
    } catch (error) {
      console.warn("No se pudo guardar la nueva serie recurrente", error);
      recordSyncPending(["events", "tasks"]);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "La división queda guardada en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
    }

    openEditEventModal(futureEvent, futureTasks);
  }

  async function resolveRecurrenceSeriesAction(scope: RecurrenceActionScope) {
    if (!recurrenceSeriesAction || isResolvingRecurrenceAction) {
      return;
    }

    const action = recurrenceSeriesAction;
    const event = eventsRef.current.find((item) => item.id === action.eventId);

    if (!event) {
      setRecurrenceSeriesAction(null);
      return;
    }

    setIsResolvingRecurrenceAction(true);

    try {
      if (scope === "series") {
        setRecurrenceSeriesAction(null);

        if (action.action === "edit") {
          openEditEventModal(event);
          return;
        }

        requestDeleteEvent(event.id, action.source, undefined, true);
        return;
      }

      setRecurrenceSeriesAction(null);

      if (scope === "future") {
        await splitRecurringSeriesFromDate(
          event,
          action.occurrenceDateKey,
          action.action,
          action.source,
        );
        return;
      }

      if (action.action === "edit") {
        await persistRecurringParentSkip(
          event,
          action.occurrenceDateKey,
          {
            icon: "copy-outline",
            message: "Se editará como evento independiente.",
            title: "Ocurrencia separada",
            variant: "info",
          },
        );
        await detachRecurringOccurrenceForEdit(event, action.occurrenceDateKey);
        return;
      }

      await persistRecurringParentSkip(
        event,
        action.occurrenceDateKey,
        {
          icon: "calendar-clear-outline",
          message: FULL_DATE_FORMATTER.format(
            parseDateKey(action.occurrenceDateKey),
          ),
          title: "Ocurrencia omitida",
          variant: "warning",
        },
      );
      closeEventDetail();
    } finally {
      setIsResolvingRecurrenceAction(false);
    }
  }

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

  const showAppToastRef = useRef(showAppToast);

  useEffect(() => {
    showAppToastRef.current = showAppToast;
  });

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
      if (dayStripProgrammaticScrollTimeoutRef.current) {
        clearTimeout(dayStripProgrammaticScrollTimeoutRef.current);
      }
    };
  }, []);

  const [activeCategoryFilter, setActiveCategoryFilter] =
    useState<CategoryFilter>("all");
  const [activeStatusFilter, setActiveStatusFilter] =
    useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchScope, setSearchScope] = useState<SearchScope>("week");
  const [isDayStripReturnVisible, setIsDayStripReturnVisible] =
    useState(false);
  const [form, setForm] = useState(() => createEmptyForm(today));
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [formHints, setFormHints] = useState<FormHints>({});
  const [formTasks, setFormTasks] = useState<AgendaEventTask[]>([]);
  const [taskDraft, setTaskDraft] = useState("");
  const [calendarMonthDate, setCalendarMonthDate] = useState(() =>
    startOfMonth(today),
  );
  const [calendarPreviewDateKey, setCalendarPreviewDateKey] = useState(() =>
    toDateKey(today),
  );
  const [isCalendarPickerVisible, setIsCalendarPickerVisible] =
    useState(false);
  const [calendarPickerYear, setCalendarPickerYear] = useState(() =>
    String(today.getFullYear()),
  );
  const [isSummaryWeekPickerVisible, setIsSummaryWeekPickerVisible] =
    useState(false);
  const [summaryWeekPickerYear, setSummaryWeekPickerYear] = useState(() =>
    String(today.getFullYear()),
  );
  const [isFormDatePickerVisible, setIsFormDatePickerVisible] =
    useState(false);
  const [formDatePickerYear, setFormDatePickerYear] = useState(() =>
    String(today.getFullYear()),
  );
  const [activeTimeField, setActiveTimeField] = useState<ActiveTimePicker>(
    null,
  );
  const [timePickerHour, setTimePickerHour] = useState("09");
  const [timePickerMinute, setTimePickerMinute] = useState("00");
  const eventsRef = useRef(events);
  const categoriesRef = useRef(categories);
  const eventTasksRef = useRef(eventTasks);
  const eventTemplatesRef = useRef(eventTemplates);
  const habitsRef = useRef(habits);
  const syncStateRef = useRef(syncState);

  const closeSharedAgendaEditingSurfaces = useCallback(() => {
    setIsEventModalVisible(false);
    setIsEventDetailVisible(false);
    setIsDayDetailVisible(false);
    setActiveTimeField(null);
    setEditingEventId(null);
    setSelectedEventId(null);
    setFormErrors({});
    setFormHints({});
  }, []);

  const applySharedAgendaScopes = useCallback(
    (nextScopes: AgendaScope[], options: { notify?: boolean } = {}) => {
      const shouldNotify = options.notify !== false;
      const currentScopeId = selectedAgendaScopeIdRef.current;
      const previousScope = agendaScopesRef.current.find(
        (scope) => scope.id === currentScopeId,
      );
      const nextScope = nextScopes.find((scope) => scope.id === currentScopeId);

      setSharedAgendaScopes(nextScopes);

      if (currentScopeId === PERSONAL_AGENDA_SCOPE_ID) {
        return;
      }

      if (!nextScope) {
        closeSharedAgendaEditingSurfaces();
        setLastDeletedEvent(null);
        setSelectedAgendaScopeId(PERSONAL_AGENDA_SCOPE_ID);
        setSyncStatus("Sincronizado");

        if (shouldNotify) {
          showAppToastRef.current({
            icon: "people-outline",
            message: previousScope?.label ?? "Has vuelto a tu agenda privada.",
            title: "Ya no tienes acceso",
            variant: "warning",
          });
          void playAgendaActionFeedback("warning");
        }
        return;
      }

      if (
        previousScope &&
        (previousScope.role !== nextScope.role ||
          previousScope.canEdit !== nextScope.canEdit)
      ) {
        if (previousScope.canEdit && !nextScope.canEdit) {
          closeSharedAgendaEditingSurfaces();
        }

        if (shouldNotify) {
          showAppToastRef.current({
            icon: getAgendaScopeIcon(nextScope),
            message: `${nextScope.label} · ${getAgendaScopeRoleLabel(nextScope)}`,
            title: "Permisos actualizados",
            variant: nextScope.canEdit ? "info" : "warning",
          });
          void playAgendaActionFeedback(
            nextScope.canEdit ? "selection" : "warning",
          );
        }
      }
    },
    [closeSharedAgendaEditingSurfaces],
  );

  useEffect(() => {
    eventsRef.current = events;
  }, [events]);

  useEffect(() => {
    categoriesRef.current = categories;
  }, [categories]);

  useEffect(() => {
    eventTasksRef.current = eventTasks;
  }, [eventTasks]);

  useEffect(() => {
    eventTemplatesRef.current = eventTemplates;
  }, [eventTemplates]);

  useEffect(() => {
    habitsRef.current = habits;
  }, [habits]);

  useEffect(() => {
    syncStateRef.current = syncState;
  }, [syncState]);

  useEffect(() => {
    if (!hasLoadedSession) {
      return;
    }

    let isMounted = true;

    async function hydrateEvents() {
      const userId = session?.user.id;
      const canUseStoredData = await canUseStoredPersonalDataForUser(userId);
      const storedEvents = canUseStoredData
        ? await loadStoredEvents(userId)
        : null;

      if (!isMounted) {
        return;
      }

      if (storedEvents) {
        setEvents(storedEvents);
      }

      setHasLoadedStoredEvents(true);
      setSyncStatus(canUseStoredData ? "Local cargado" : "Cargando nube...");
    }

    hydrateEvents();

    return () => {
      isMounted = false;
    };
  }, [hasLoadedSession, session?.user.id, today]);

  useEffect(() => {
    setCalendarPickerYear(String(calendarMonthDate.getFullYear()));
  }, [calendarMonthDate]);

  useEffect(() => {
    if (!hasLoadedSession) {
      return;
    }

    let isMounted = true;

    async function hydrateCategories() {
      const canUseStoredData = await canUseStoredPersonalDataForUser(
        session?.user.id,
      );
      const storedCategories = canUseStoredData
        ? await loadStoredCategories(session?.user.id)
        : null;

      if (!isMounted) {
        return;
      }

      if (storedCategories) {
        setCategories(await ensureDefaultCategories(storedCategories));
      }

      setHasLoadedStoredCategories(true);
    }

    hydrateCategories();

    return () => {
      isMounted = false;
    };
  }, [hasLoadedSession, session?.user.id]);

  useEffect(() => {
    if (!hasLoadedSession) {
      return;
    }

    let isMounted = true;

    async function hydrateEventTasks() {
      const canUseStoredData = await canUseStoredPersonalDataForUser(
        session?.user.id,
      );
      const storedTasks = canUseStoredData
        ? await loadStoredEventTasks(session?.user.id)
        : null;

      if (!isMounted) {
        return;
      }

      if (storedTasks) {
        setEventTasks(storedTasks);
      }

      setHasLoadedStoredTasks(true);
    }

    hydrateEventTasks();

    return () => {
      isMounted = false;
    };
  }, [hasLoadedSession, session?.user.id]);

  useEffect(() => {
    if (!hasLoadedSession) {
      return;
    }

    let isMounted = true;

    async function hydrateEventTemplates() {
      const canUseStoredData = await canUseStoredPersonalDataForUser(
        session?.user.id,
      );
      const storedTemplates = canUseStoredData
        ? await loadStoredEventTemplates(session?.user.id)
        : null;

      if (!isMounted) {
        return;
      }

      setEventTemplates(
        await ensureDefaultEventTemplates(
          storedTemplates ?? createDefaultEventTemplates(),
        ),
      );
      setHasLoadedStoredTemplates(true);
    }

    hydrateEventTemplates();

    return () => {
      isMounted = false;
    };
  }, [hasLoadedSession, session?.user.id]);

  useEffect(() => {
    if (!hasLoadedSession) {
      return;
    }

    let isMounted = true;

    async function hydrateHabits() {
      const canUseStoredData = await canUseStoredPersonalDataForUser(
        session?.user.id,
      );
      const storedHabits = canUseStoredData
        ? await loadStoredHabits(session?.user.id)
        : null;

      if (!isMounted) {
        return;
      }

      setHabits(
        await ensureDefaultHabits(storedHabits ?? createDefaultHabits()),
      );
      setHasLoadedStoredHabits(true);
    }

    hydrateHabits();

    return () => {
      isMounted = false;
    };
  }, [hasLoadedSession, session?.user.id]);

  useEffect(() => {
    if (!hasLoadedSession) {
      return;
    }

    let isMounted = true;

    async function hydrateSyncState() {
      const storedSyncState = await loadStoredSyncState(session?.user.id);

      if (!isMounted) {
        return;
      }

      if (storedSyncState) {
        setSyncState(storedSyncState);
      }

      setHasLoadedSyncState(true);
    }

    hydrateSyncState();

    return () => {
      isMounted = false;
    };
  }, [hasLoadedSession, session?.user.id]);

  useFocusEffect(
    useCallback(() => {
      if (!hasLoadedSession || !isPersonalAgendaSelected) {
        return undefined;
      }

      let isActive = true;

      async function refreshStoredData() {
        const userId = session?.user.id;
        const canUseStoredData = await canUseStoredPersonalDataForUser(
          userId,
        );

        if (!isActive || !canUseStoredData) {
          return;
        }

        const [
          storedCategories,
          storedEvents,
          storedTasks,
          storedTemplates,
          storedHabits,
        ] = await Promise.all([
          loadStoredCategories(userId),
          loadStoredEvents(userId),
          loadStoredEventTasks(userId),
          loadStoredEventTemplates(userId),
          loadStoredHabits(userId),
        ]);

        if (!isActive) {
          return;
        }

        if (storedCategories) {
          setCategories(await ensureDefaultCategories(storedCategories));
        }

        if (storedEvents) {
          setEvents(storedEvents);
        }

        if (storedTasks) {
          setEventTasks(storedTasks);
        }

        if (storedTemplates) {
          setEventTemplates(await ensureDefaultEventTemplates(storedTemplates));
        }

        if (storedHabits) {
          setHabits(await ensureDefaultHabits(storedHabits));
        }
      }

      void refreshStoredData();

      return () => {
        isActive = false;
      };
    }, [hasLoadedSession, isPersonalAgendaSelected, session?.user.id]),
  );

  useFocusEffect(
    useCallback(() => {
      refreshAppClock();
    }, [refreshAppClock]),
  );

  useFocusEffect(
    useCallback(() => {
      const userId = session?.user.id;

      if (typeof userId !== "string") {
        return undefined;
      }

      const authenticatedUserId = userId;
      let isActive = true;

      async function refreshAgendaScopes() {
        try {
          const nextScopes = await loadSupabaseAgendaScopes(authenticatedUserId);

          if (!isActive) {
            return;
          }

          applySharedAgendaScopes(nextScopes);
        } catch (error) {
          console.warn("No se pudieron refrescar las agendas compartidas", error);
        }
      }

      void refreshAgendaScopes();

      return () => {
        isActive = false;
      };
    }, [applySharedAgendaScopes, session?.user.id]),
  );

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
    const userId = session?.user.id;

    if (typeof userId !== "string") {
      setSharedAgendaScopes([]);
      setSelectedAgendaScopeId(PERSONAL_AGENDA_SCOPE_ID);
      return;
    }

    const authenticatedUserId = userId;
    let isMounted = true;

    async function hydrateAgendaScopes() {
      setIsLoadingAgendaScopes(true);

      try {
        const nextScopes = await loadSupabaseAgendaScopes(authenticatedUserId);

        if (!isMounted) {
          return;
        }

        applySharedAgendaScopes(nextScopes, { notify: false });
      } catch (error) {
        console.warn("No se pudieron cargar las agendas compartidas", error);
        if (isMounted) {
          setSharedAgendaScopes([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingAgendaScopes(false);
        }
      }
    }

    hydrateAgendaScopes();

    return () => {
      isMounted = false;
    };
  }, [applySharedAgendaScopes, session?.user.id]);

  useEffect(() => {
    const userId = session?.user.id;

    if (
      !hasLoadedStoredEvents ||
      !hasLoadedStoredCategories ||
      !hasLoadedStoredTasks ||
      !hasLoadedStoredTemplates ||
      !hasLoadedStoredHabits ||
      !hasLoadedSyncState ||
      eventSyncConflict ||
      !isPersonalAgendaSelected ||
      typeof userId !== "string"
    ) {
      return;
    }

    const authenticatedUserId = userId;

    let isMounted = true;

    async function syncAuthenticatedEvents() {
      setSyncStatus("Sincronizando...");

      try {
        const storedDataOwner = await loadStoredDataOwner();
        const canUseLocalCache = storedDataOwner === authenticatedUserId;
        const localEvents = eventsRef.current.map((event) => ({ ...event }));
        const localTasks = eventTasksRef.current.map((task) => ({ ...task }));
        const localCategories = categoriesRef.current.map((category) => ({
          ...category,
        }));
        const localTemplates = eventTemplatesRef.current.map((template) => ({
          ...template,
          tasks: [...template.tasks],
        }));
        const localHabits = habitsRef.current.map((habit) => ({
          ...habit,
          completedDates: [...habit.completedDates],
          weekdays: [...habit.weekdays],
        }));
        const hasLocalData =
          localEvents.length > 0 ||
          localTasks.length > 0 ||
          localCategories.some((category) => !category.isDefault) ||
          localTemplates.some((template) => !template.isDefault) ||
          localHabits.some(
            (habit) =>
              habit.completedDates.length > 0 ||
              !DEFAULT_HABITS.some(
                (defaultHabit) => defaultHabit.id === habit.id,
              ),
          );
        const remoteCategories =
          await loadSupabaseCategories(authenticatedUserId);
        const nextCategories = await ensureDefaultCategories(
          remoteCategories.length > 0
            ? remoteCategories
            : canUseLocalCache
              ? categoriesRef.current
              : createDefaultCategories(),
          authenticatedUserId,
        );
        const remoteEvents = await loadSupabaseEvents(authenticatedUserId);
        const remoteTasks = await loadSupabaseEventTasks(authenticatedUserId);
        const remoteTemplates =
          await loadSupabaseEventTemplates(authenticatedUserId);
        const shouldInitializeRemoteTemplates =
          remoteCategories.length === 0 && remoteTemplates.length === 0;
        const nextTemplates = await ensureDefaultEventTemplates(
          remoteTemplates.length > 0
            ? remoteTemplates
            : shouldInitializeRemoteTemplates && canUseLocalCache
              ? eventTemplatesRef.current
              : [],
          shouldInitializeRemoteTemplates && !canUseLocalCache
            ? authenticatedUserId
            : undefined,
          null,
          shouldInitializeRemoteTemplates && !canUseLocalCache,
        );
        const remoteHabits = await loadSupabaseHabits(authenticatedUserId);
        const nextHabits = await ensureDefaultHabits(
          remoteHabits.length > 0
            ? remoteHabits
            : canUseLocalCache
              ? habitsRef.current
              : createDefaultHabits(),
          authenticatedUserId,
        );

        if (!isMounted) {
          return;
        }

        const currentSyncState = syncStateRef.current;

        const hasPendingLocalEventChanges =
          canUseLocalCache &&
          remoteEvents.length > 0 &&
          (currentSyncState.pendingByArea.events > 0 ||
            currentSyncState.pendingByArea.tasks > 0) &&
          areAgendaEventListsDifferent(localEvents, remoteEvents);

        if (hasPendingLocalEventChanges) {
          const cloudAlsoChanged = hasRemoteEventsChangedSince(
            remoteEvents,
            currentSyncState.lastSyncedAt,
          );

          if (cloudAlsoChanged) {
            setEventSyncConflict({
              localEvents,
              localTasks,
              remoteEvents,
              remoteTasks,
              userId: authenticatedUserId,
            });
            setSyncStatus("Conflicto de sincronización");
            void playAgendaActionFeedback("warning");
            showAppToastRef.current({
              icon: "git-compare-outline",
              message:
                "Hay cambios en este móvil y en Supabase. Elige qué versión usar.",
              title: "Revisa la sincronización",
              variant: "warning",
            });
            return;
          }

          setCategories(nextCategories);
          setEventTemplates(nextTemplates);
          setHabits(nextHabits);
          saveStoredCategories(nextCategories, authenticatedUserId);
          saveStoredEventTemplates(nextTemplates, authenticatedUserId);
          saveStoredHabits(nextHabits, authenticatedUserId);
          await saveSupabaseCategories(nextCategories, authenticatedUserId);
          await saveSupabaseEventTemplates(nextTemplates, authenticatedUserId);
          await saveSupabaseHabits(nextHabits, authenticatedUserId);
          await saveSupabaseEvents(localEvents, authenticatedUserId);
          await saveSupabaseEventTasks(localTasks, authenticatedUserId);
          saveStoredDataOwner(authenticatedUserId);
          recordSyncSuccess();
          return;
        }

        setCategories(nextCategories);
        setEventTemplates(nextTemplates);
        setHabits(nextHabits);
        saveStoredCategories(nextCategories, authenticatedUserId);
        saveStoredEventTemplates(nextTemplates, authenticatedUserId);
        saveStoredHabits(nextHabits, authenticatedUserId);
        if (remoteHabits.length === 0) {
          await saveSupabaseHabits(nextHabits, authenticatedUserId);
        }

        if (remoteEvents.length > 0) {
          setEvents(remoteEvents);
          saveStoredEvents(remoteEvents, authenticatedUserId);
          if (remoteTasks.length > 0) {
            setEventTasks(remoteTasks);
            saveStoredEventTasks(remoteTasks, authenticatedUserId);
          } else if (canUseLocalCache) {
            await saveSupabaseEventTasks(
              eventTasksRef.current,
              authenticatedUserId,
            );
          } else {
            setEventTasks([]);
            saveStoredEventTasks([], authenticatedUserId);
          }
          if (remoteTemplates.length === 0) {
            await saveSupabaseEventTemplates(
              nextTemplates,
              authenticatedUserId,
            );
          }
          saveStoredDataOwner(authenticatedUserId);
          if (!canUseLocalCache && hasLocalData) {
            showAppToastRef.current({
              icon: "shield-checkmark-outline",
              message:
                "Se ha cargado esta cuenta desde Supabase. Para mover datos, usa Exportar/Importar JSON en Ajustes.",
              title: "Datos locales protegidos",
              variant: "info",
            });
          }
          recordSyncSuccess();
          return;
        }

        await saveSupabaseCategories(nextCategories, authenticatedUserId);
        await saveSupabaseEventTemplates(nextTemplates, authenticatedUserId);
        await saveSupabaseHabits(nextHabits, authenticatedUserId);
        if (canUseLocalCache) {
          await saveSupabaseEvents(eventsRef.current, authenticatedUserId);
          await saveSupabaseEventTasks(
            eventTasksRef.current,
            authenticatedUserId,
          );
          if (remoteTasks.length > 0) {
            setEventTasks(remoteTasks);
            saveStoredEventTasks(remoteTasks, authenticatedUserId);
          }
        } else {
          setEvents([]);
          setEventTasks([]);
          saveStoredEvents([], authenticatedUserId);
          saveStoredEventTasks([], authenticatedUserId);

          if (hasLocalData) {
            showAppToastRef.current({
              icon: "shield-checkmark-outline",
              message:
                "No se han mezclado datos de otra cuenta. Para trasladarlos, usa Exportar/Importar JSON en Ajustes.",
              title: "Datos locales protegidos",
              variant: "info",
            });
          }
        }
        saveStoredDataOwner(authenticatedUserId);
        recordSyncSuccess();
      } catch (error) {
        console.warn(
          "No se pudieron sincronizar los eventos con Supabase",
          error,
        );
        recordSyncPending(SYNC_AREAS);
      }
    }

    syncAuthenticatedEvents();

    return () => {
      isMounted = false;
    };
  }, [
    hasLoadedStoredCategories,
    hasLoadedStoredEvents,
    hasLoadedStoredHabits,
    hasLoadedStoredTasks,
    hasLoadedStoredTemplates,
    hasLoadedSyncState,
    isPersonalAgendaSelected,
    eventSyncConflict,
    recordSyncPending,
    recordSyncSuccess,
    session?.user.id,
  ]);

  const refreshAgendaScopesSilently = useCallback(async () => {
    const userId = session?.user.id;

    if (typeof userId !== "string") {
      return;
    }

    try {
      const nextScopes = await loadSupabaseAgendaScopes(userId);

      applySharedAgendaScopes(nextScopes);
    } catch (error) {
      console.warn("No se pudieron refrescar las agendas compartidas", error);
    }
  }, [applySharedAgendaScopes, session?.user.id]);

  const refreshActiveSharedAgenda = useCallback(
    async (options: { showToast?: boolean } = {}) => {
      if (
        isPersonalAgendaSelected ||
        !activeAgendaId ||
        !activeAgendaOwnerUserId ||
        !hasLoadedStoredEvents ||
        !hasLoadedStoredCategories ||
        !hasLoadedStoredTasks ||
        !hasLoadedStoredTemplates ||
        isRefreshingSharedAgenda
      ) {
        return false;
      }

      setIsRefreshingSharedAgenda(true);
      setSyncStatus(
        options.showToast ? "Actualizando compartida..." : "Cargando compartida...",
      );

      try {
        const snapshot = await loadSupabaseSharedAgendaSnapshot(
          activeAgendaOwnerUserId,
          activeAgendaId,
          canEditActiveAgenda,
        );

        setCategories(snapshot.categories);
        setEventTemplates(snapshot.templates);
        setEvents(snapshot.events);
        setEventTasks(snapshot.tasks);
        setActiveCategoryFilter("all");
        setSyncStatus(canEditActiveAgenda ? "Agenda compartida" : "Solo ver");

        if (options.showToast) {
          showAppToastRef.current({
            icon: "sync-outline",
            message: activeAgendaScope.label,
            title: "Agenda actualizada",
            variant: "success",
          });
          void playAgendaActionFeedback("success");
        }

        return true;
      } catch (error) {
        console.warn("No se pudo actualizar la agenda compartida", error);
        setSyncStatus("Modo local");
        void refreshAgendaScopesSilently();

        if (options.showToast) {
          showAppToastRef.current({
            icon: "cloud-offline-outline",
            message: "No se pudo traer la última versión. Revisa la conexión.",
            title: "Agenda no actualizada",
            variant: "warning",
          });
          void playAgendaActionFeedback("warning");
        }

        return false;
      } finally {
        setIsRefreshingSharedAgenda(false);
      }
    },
    [
      activeAgendaId,
      activeAgendaOwnerUserId,
      activeAgendaScope.label,
      canEditActiveAgenda,
      hasLoadedStoredCategories,
      hasLoadedStoredEvents,
      hasLoadedStoredTasks,
      hasLoadedStoredTemplates,
      isPersonalAgendaSelected,
      isRefreshingSharedAgenda,
      refreshAgendaScopesSilently,
    ],
  );

  const scheduleActiveSharedAgendaRealtimeRefresh = useCallback(() => {
    if (sharedRealtimeRefreshTimeoutRef.current) {
      clearTimeout(sharedRealtimeRefreshTimeoutRef.current);
    }

    sharedRealtimeRefreshTimeoutRef.current = setTimeout(() => {
      sharedRealtimeRefreshTimeoutRef.current = null;
      void refreshActiveSharedAgenda();
    }, 650);
  }, [refreshActiveSharedAgenda]);

  useEffect(() => {
    return () => {
      if (sharedRealtimeRefreshTimeoutRef.current) {
        clearTimeout(sharedRealtimeRefreshTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isPersonalAgendaSelected || !activeAgendaId) {
      return undefined;
    }

    removeSupabaseRealtimeChannelsByPrefix("agenda-shared-live");
    sharedRealtimeChannelSequenceRef.current += 1;
    const channelSequence = `${sharedRealtimeChannelSequenceRef.current}:${Date.now()}`;
    const channels: ReturnType<typeof supabase.channel>[] = [];
    const handleSharedRealtimeChange = (payload: unknown) => {
      const change = payload as SharedRealtimePayload;

      if (
        change.table === "agenda_shared_agendas" ||
        change.table === "agenda_shared_memberships"
      ) {
        void refreshAgendaScopesSilently();
      }

      if (
        change.table === "agenda_shared_agendas" &&
        change.eventType === "DELETE"
      ) {
        setSelectedAgendaScopeId(PERSONAL_AGENDA_SCOPE_ID);
        showAppToastRef.current({
          icon: "people-outline",
          message: "La agenda compartida ya no está disponible.",
          title: "Agenda eliminada",
          variant: "warning",
        });
        return;
      }

      scheduleActiveSharedAgendaRealtimeRefresh();
    };
    const sharedAgendaTables = [
      "agenda_events",
      "agenda_event_tasks",
      "agenda_categories",
      "agenda_event_templates",
      "agenda_shared_memberships",
      "agenda_shared_invites",
      "agenda_shared_activity",
    ];

    const subscribeToSharedRealtime = (
      table: string,
      filter: string,
      index: number,
    ) => {
      const channel = supabase
        .channel(
          `agenda-shared-live:${activeAgendaId}:${channelSequence}:${index}:${table}`,
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            filter,
            schema: "public",
            table,
          },
          handleSharedRealtimeChange,
        );

      channel.subscribe((status, error) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.warn("Realtime de agenda compartida no disponible", error);
        }
      });
      channels.push(channel);
    };

    sharedAgendaTables.forEach((table, index) => {
      subscribeToSharedRealtime(
        table,
        `agenda_id=eq.${activeAgendaId}`,
        index,
      );
    });
    subscribeToSharedRealtime(
      "agenda_shared_agendas",
      `id=eq.${activeAgendaId}`,
      sharedAgendaTables.length,
    );

    return () => {
      channels.forEach((channel) => {
        void supabase.removeChannel(channel);
      });
    };
  }, [
    activeAgendaId,
    isPersonalAgendaSelected,
    refreshAgendaScopesSilently,
    scheduleActiveSharedAgendaRealtimeRefresh,
  ]);

  useEffect(() => {
    const userId = session?.user.id;

    if (typeof userId !== "string" || sharedRealtimeAgendaIds.length === 0) {
      return undefined;
    }

    removeSupabaseRealtimeChannelsByPrefix("agenda-shared-activity");
    sharedActivityRealtimeChannelSequenceRef.current += 1;
    const channel = supabase
      .channel(
        `agenda-shared-activity:${userId}:${sharedActivityRealtimeChannelSequenceRef.current}:${Date.now()}`,
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "agenda_shared_activity",
        },
        (payload: unknown) => {
          const change = payload as SharedRealtimePayload;
          const record = change.new;
          const actorUserId = getSharedRealtimeString(record, "user_id");
          const changedAgendaId = getSharedRealtimeString(record, "agenda_id");

          if (
            !changedAgendaId ||
            !sharedRealtimeAgendaIds.includes(changedAgendaId) ||
            actorUserId === userId ||
            changedAgendaId === activeAgendaIdRef.current
          ) {
            return;
          }

          const signature =
            getSharedRealtimeString(record, "id") ||
            `${changedAgendaId}-${getSharedRealtimeString(record, "created_at")}`;

          if (sharedRealtimeNoticeSignatureRef.current === signature) {
            return;
          }

          sharedRealtimeNoticeSignatureRef.current = signature;

          const targetScope = agendaScopesRef.current.find(
            (scope) => scope.agendaId === changedAgendaId,
          );
          const action = getSharedRealtimeString(record, "action");
          const title = getSharedRealtimeString(record, "title");
          const actorEmail = getSharedRealtimeString(record, "user_email");

          showAppToastRef.current(
            {
              action: targetScope ? "open-shared-agenda" : undefined,
              actionAgendaScopeId: targetScope?.id,
              duration: 5600,
              icon: "people-outline",
              message: `${targetScope?.label ?? "Agenda compartida"}${
                title ? ` · ${title}` : ""
              }${actorEmail ? ` · ${actorEmail}` : ""}`,
              title: getSharedActivityToastTitle(action),
              variant: "info",
            },
            5600,
          );
        },
      );

    channel.subscribe((status, error) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.warn("Realtime de actividad compartida no disponible", error);
      }
    });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [session?.user.id, sharedRealtimeAgendaIds, sharedRealtimeAgendaKey]);

  useFocusEffect(
    useCallback(() => {
      if (!isPersonalAgendaSelected) {
        void refreshActiveSharedAgenda();
      }
    }, [isPersonalAgendaSelected, refreshActiveSharedAgenda]),
  );

  useEffect(() => {
    if (
      isPersonalAgendaSelected ||
      !activeAgendaId ||
      !activeAgendaOwnerUserId ||
      !hasLoadedStoredEvents ||
      !hasLoadedStoredCategories ||
      !hasLoadedStoredTasks ||
      !hasLoadedStoredTemplates
    ) {
      return;
    }

    const sharedAgendaOwnerUserId = activeAgendaOwnerUserId;
    const sharedAgendaId = activeAgendaId;
    let isMounted = true;

    async function loadSelectedSharedAgenda() {
      setIsRefreshingSharedAgenda(true);
      setSyncStatus("Cargando compartida...");

      try {
        const snapshot = await loadSupabaseSharedAgendaSnapshot(
          sharedAgendaOwnerUserId,
          sharedAgendaId,
          canEditActiveAgenda,
        );

        if (!isMounted) {
          return;
        }

        setCategories(snapshot.categories);
        setEventTemplates(snapshot.templates);
        setEvents(snapshot.events);
        setEventTasks(snapshot.tasks);
        setActiveCategoryFilter("all");
        setSyncStatus(canEditActiveAgenda ? "Agenda compartida" : "Solo ver");
      } catch (error) {
        console.warn("No se pudo cargar la agenda compartida", error);
        if (isMounted) {
          setSyncStatus("Modo local");
          showAppToastRef.current({
            icon: "cloud-offline-outline",
            message: "No se pudo abrir la agenda compartida. Revisa la conexión.",
            title: "Agenda no cargada",
            variant: "warning",
          });
        }
      } finally {
        if (isMounted) {
          setIsRefreshingSharedAgenda(false);
        }
      }
    }

    loadSelectedSharedAgenda();

    return () => {
      isMounted = false;
    };
  }, [
    activeAgendaId,
    activeAgendaOwnerUserId,
    canEditActiveAgenda,
    hasLoadedStoredCategories,
    hasLoadedStoredEvents,
    hasLoadedStoredTasks,
    hasLoadedStoredTemplates,
    isPersonalAgendaSelected,
  ]);

  useEffect(() => {
    const userId = session?.user.id;

    if (
      !hasLoadedStoredEvents ||
      !isPersonalAgendaSelected ||
      typeof userId !== "string"
    ) {
      return;
    }

    saveStoredEvents(events, userId);
  }, [events, hasLoadedStoredEvents, isPersonalAgendaSelected, session?.user.id]);

  useEffect(() => {
    const userId = session?.user.id;

    if (
      !hasLoadedStoredCategories ||
      !isPersonalAgendaSelected ||
      typeof userId !== "string"
    ) {
      return;
    }

    saveStoredCategories(categories, userId);
  }, [
    categories,
    hasLoadedStoredCategories,
    isPersonalAgendaSelected,
    session?.user.id,
  ]);

  useEffect(() => {
    const userId = session?.user.id;

    if (
      !hasLoadedStoredTasks ||
      !isPersonalAgendaSelected ||
      typeof userId !== "string"
    ) {
      return;
    }

    saveStoredEventTasks(eventTasks, userId);
  }, [
    eventTasks,
    hasLoadedStoredTasks,
    isPersonalAgendaSelected,
    session?.user.id,
  ]);

  useEffect(() => {
    const userId = session?.user.id;

    if (
      !hasLoadedStoredTemplates ||
      !isPersonalAgendaSelected ||
      typeof userId !== "string"
    ) {
      return;
    }

    saveStoredEventTemplates(eventTemplates, userId);
  }, [
    eventTemplates,
    hasLoadedStoredTemplates,
    isPersonalAgendaSelected,
    session?.user.id,
  ]);

  useEffect(() => {
    const userId = session?.user.id;

    if (!hasLoadedStoredHabits || typeof userId !== "string") {
      return;
    }

    saveStoredHabits(habits, userId);
  }, [habits, hasLoadedStoredHabits, session?.user.id]);

  useEffect(() => {
    const userId = session?.user.id;

    if (!hasLoadedSyncState || typeof userId !== "string") {
      return;
    }

    saveStoredSyncState(syncState, userId);
  }, [hasLoadedSyncState, session?.user.id, syncState]);

  useEffect(() => {
    if (Platform.OS !== "android") {
      return;
    }

    Notifications.setNotificationChannelAsync("default", {
      name: "Recordatorios",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      refreshAppClock();
    }, 60 * 1000);

    return () => {
      clearInterval(timer);
    };
  }, [refreshAppClock]);

  useEffect(() => {
    return () => {
      if (undoDeleteTimeoutRef.current) {
        clearTimeout(undoDeleteTimeoutRef.current);
      }
    };
  }, []);

  const currentWeekStart = useMemo(
    () => addDays(startOfWeek(today), weekOffset * 7),
    [today, weekOffset],
  );
  const selectedWeekContextLabel = formatWeekRange(currentWeekStart);
  const visibleEvents = useMemo(
    () => events.filter((event) => !event.deletedAt),
    [events],
  );
  const getVisibleEventsForDate = useCallback(
    (date: Date) =>
      visibleEvents
        .filter((event) => eventOccursOnDate(event, date))
        .filter(
          (event) =>
            (activeCategoryFilter === "all" ||
              event.category === activeCategoryFilter) &&
            eventMatchesStatusFilter(event, activeStatusFilter),
        )
        .sort((firstEvent, secondEvent) =>
          firstEvent.startTime.localeCompare(secondEvent.startTime),
        ),
    [activeCategoryFilter, activeStatusFilter, visibleEvents],
  );
  const categoriesById = useMemo(() => getCategoriesById(categories), [
    categories,
  ]);
  const calendarDays = useMemo(() => {
    const firstCalendarDay = startOfWeek(startOfMonth(calendarMonthDate));

    return Array.from({ length: 42 }, (_, index) => {
      const date = addDays(firstCalendarDay, index);
      const dateKey = toDateKey(date);
      const dayEvents = getVisibleEventsForDate(date);
      const completedCount = dayEvents.filter((event) => event.completed).length;
      const pendingCount = dayEvents.length - completedCount;
      const eventIndicatorColors = dayEvents.slice(0, 3).map((event) => {
        const fallbackCategory =
          categoriesById[event.category] ??
          categoriesById[FALLBACK_CATEGORY_ID] ??
          DEFAULT_CATEGORY_BY_ID[FALLBACK_CATEGORY_ID];

        return event.color || fallbackCategory.color;
      });
      const overdueCount = dayEvents.filter((event) => {
        if (event.completed) {
          return false;
        }

        return (
          getReminderVisualInfo(
            event,
            getOccurrenceStartForDate(event, date),
            currentTime,
          ).state === "overdue"
        );
      }).length;

      return {
        completedCount,
        date,
        dateKey,
        eventCount: dayEvents.length,
        eventIndicatorColors,
        events: dayEvents,
        isCurrentMonth: date.getMonth() === calendarMonthDate.getMonth(),
        overdueCount,
        pendingCount,
      };
    });
  }, [
    calendarMonthDate,
    categoriesById,
    currentTime,
    getVisibleEventsForDate,
  ]);

  const calendarPreviewDay = useMemo(
    () =>
      calendarDays.find((day) => day.dateKey === calendarPreviewDateKey) ??
      calendarDays.find((day) => isSameDay(day.date, today)) ??
      calendarDays[0],
    [calendarDays, calendarPreviewDateKey, today],
  );
  const calendarPreviewDate = calendarPreviewDay?.date ?? today;
  const calendarPreviewPendingCount = calendarPreviewDay?.pendingCount ?? 0;
  const calendarPreviewCompletedCount = calendarPreviewDay?.completedCount ?? 0;
  const calendarPreviewOverdueCount = calendarPreviewDay?.overdueCount ?? 0;

  const weekDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = addDays(currentWeekStart, index);
        const dateKey = toDateKey(date);

        return {
          label: WEEK_DAYS[index],
          date,
          dateKey,
          events: getVisibleEventsForDate(date),
        };
      }),
    [currentWeekStart, getVisibleEventsForDate],
  );
  const getCategory = useCallback(
    (categoryId: string) => getCategoryById(categoryId, categoriesById),
    [categoriesById],
  );
  const getCategoryForEvent = useCallback(
    (event: Pick<AgendaEvent, "category">) =>
      getEventCategory(event, categoriesById),
    [categoriesById],
  );
  const tasksByEventId = useMemo(
    () =>
      eventTasks.reduce(
        (groupedTasks, task) => {
          const currentTasks = groupedTasks[task.eventId] ?? [];

          return {
            ...groupedTasks,
            [task.eventId]: [...currentTasks, task].sort(
              (firstTask, secondTask) =>
                firstTask.sortOrder - secondTask.sortOrder,
            ),
          };
        },
        {} as Record<string, AgendaEventTask[]>,
      ),
    [eventTasks],
  );
  const getTasksForEvent = useCallback(
    (eventId: string) => tasksByEventId[eventId] ?? [],
    [tasksByEventId],
  );
  const selectedDay = weekDays[selectedDayIndex];
  const selectedMonthStart = useMemo(
    () => startOfMonth(selectedDay.date),
    [selectedDay.date],
  );
  const selectedMonthLabel = formatMonthYear(selectedMonthStart);
  const selectedMonthDays = useMemo(
    () =>
      getMonthDates(selectedDay.date).map((date) => ({
        label: getWeekDayLabel(date),
        date,
        dateKey: toDateKey(date),
        events: getVisibleEventsForDate(date),
      })),
    [getVisibleEventsForDate, selectedDay.date],
  );
  const dayStripStartDate = useMemo(
    () => addDays(today, -DAY_STRIP_SIDE_DAYS),
    [today],
  );
  const dayStripDays = useMemo(
    () =>
      getDayStripDates(dayStripStartDate, DAY_STRIP_TOTAL_DAYS).map(
        (date, index, dates) => ({
          label: getWeekDayLabel(date),
          date,
          dateKey: toDateKey(date),
          startsMonth:
            date.getDate() === 1 ||
            (index > 0 && date.getMonth() !== dates[index - 1].getMonth()),
        }),
      ),
    [dayStripStartDate],
  );
  const selectedWeekDayStripIndex = useMemo(
    () =>
      Math.max(
        0,
        dayStripDays.findIndex((day) =>
          isSameDay(day.date, startOfWeek(selectedDay.date)),
        ),
      ),
    [dayStripDays, selectedDay.date],
  );
  const selectedWeekDayStripOffset =
    selectedWeekDayStripIndex * (dayStripButtonWidth + DAY_STRIP_GAP);
  const selectedMonthEvents = useMemo(
    () => selectedMonthDays.flatMap((day) => day.events),
    [selectedMonthDays],
  );
  const selectedMonthCompletedEvents = selectedMonthEvents.filter(
    (event) => event.completed,
  ).length;
  const selectedMonthPendingEvents =
    selectedMonthEvents.length - selectedMonthCompletedEvents;
  const formDate = useMemo(() => parseDateKey(form.dateKey), [form.dateKey]);
  useEffect(() => {
    setFormDatePickerYear(String(formDate.getFullYear()));
  }, [formDate]);
  const formEventStartDate = useMemo(
    () => getEventStartFromParts(form.dateKey, form.startTime),
    [form.dateKey, form.startTime],
  );
  const formMonthStart = useMemo(() => startOfMonth(formDate), [formDate]);
  const formMonthLabel = formatMonthYear(formMonthStart);
  const formMonthDays = useMemo(
    () =>
      getMonthDates(formMonthStart).map((date) => ({
        label: getWeekDayLabel(date),
        date,
        dateKey: toDateKey(date),
      })),
    [formMonthStart],
  );
  const formReminderCustomDate = useMemo(
    () =>
      getReminderCustomDate(form.reminderCustomAt) ??
      getDefaultCustomReminderDate(form.dateKey, form.startTime),
    [form.dateKey, form.reminderCustomAt, form.startTime],
  );
  const reminderCustomMonthStart = useMemo(
    () => startOfMonth(formReminderCustomDate),
    [formReminderCustomDate],
  );
  const reminderCustomMonthLabel = formatMonthYear(reminderCustomMonthStart);
  const reminderCustomMonthDays = useMemo(
    () =>
      getMonthDates(reminderCustomMonthStart).map((date) => ({
        date,
        dateKey: toDateKey(date),
        isAfterEvent: date > startOfDay(formEventStartDate),
        label: getWeekDayLabel(date),
      })),
    [formEventStartDate, reminderCustomMonthStart],
  );
  const [visibleDayStripMonthLabel, setVisibleDayStripMonthLabel] = useState(
    selectedMonthLabel,
  );
  useEffect(() => {
    setSummaryWeekPickerYear(String(currentWeekStart.getFullYear()));
  }, [currentWeekStart]);

  const beginDayStripProgrammaticScroll = useCallback(() => {
    isDayStripProgrammaticScrollRef.current = true;
    setIsDayStripReturnVisible(false);

    if (dayStripProgrammaticScrollTimeoutRef.current) {
      clearTimeout(dayStripProgrammaticScrollTimeoutRef.current);
    }

    dayStripProgrammaticScrollTimeoutRef.current = setTimeout(() => {
      isDayStripProgrammaticScrollRef.current = false;
      dayStripProgrammaticScrollTimeoutRef.current = null;
    }, 420);
  }, []);

  const updateVisibleDayStripMonthLabel = useCallback(
    (offsetX: number, visibleWidth: number) => {
      if (visibleWidth <= 0) {
        return;
      }

      const { firstVisibleIndex, lastVisibleIndex } =
        getDayStripVisibleIndexRange(
          offsetX,
          visibleWidth,
          dayStripButtonWidth,
          DAY_STRIP_GAP,
          dayStripDays.length,
        );
      const nextLabel = getVisibleDayStripMonthLabel(
        dayStripDays.slice(firstVisibleIndex, lastVisibleIndex + 1),
      );

      if (!nextLabel) {
        return;
      }

      setVisibleDayStripMonthLabel((currentLabel) => {
        if (currentLabel === nextLabel) {
          return currentLabel;
        }

        dayStripMonthTranslateY.stopAnimation();
        dayStripMonthTranslateY.setValue(5);
        Animated.timing(dayStripMonthTranslateY, {
          duration: 170,
          toValue: 0,
          useNativeDriver: true,
        }).start();

        return nextLabel;
      });

      const shouldShowReturn =
        !isDayStripProgrammaticScrollRef.current &&
        !isDayStripWeekAligned(
          dayStripDays,
          selectedDay.date,
          offsetX,
          dayStripButtonWidth,
          DAY_STRIP_GAP,
        );

      setIsDayStripReturnVisible((currentValue) =>
        currentValue === shouldShowReturn ? currentValue : shouldShowReturn,
      );
    },
    [
      dayStripButtonWidth,
      dayStripDays,
      dayStripMonthTranslateY,
      selectedDay.date,
    ],
  );

  const scrollDayStripToSelectedWeek = useCallback(
    (animated = true) => {
      const weekStart = startOfWeek(selectedDay.date);
      const weekEnd = addDays(weekStart, 6);
      const hasFullWeek =
        dayStripDays.some((day) => isSameDay(day.date, weekStart)) &&
        dayStripDays.some((day) => isSameDay(day.date, weekEnd));

      if (!hasFullWeek) {
        return false;
      }

      const nextOffset = getDayStripScrollOffset(
        dayStripDays,
        selectedDay.date,
        dayStripButtonWidth,
        DAY_STRIP_GAP,
      );
      beginDayStripProgrammaticScroll();
      dayStripScrollOffsetRef.current = nextOffset;
      updateVisibleDayStripMonthLabel(
        nextOffset,
        dayStripViewportWidthRef.current,
      );
      dayStripScrollRef.current?.scrollToOffset({
        animated,
        offset: nextOffset,
      });

      return true;
    },
    [
      beginDayStripProgrammaticScroll,
      dayStripButtonWidth,
      dayStripDays,
      selectedDay.date,
      updateVisibleDayStripMonthLabel,
    ],
  );

  useEffect(() => {
    const selectedDateKey = selectedDay.dateKey;

    if (lastSelectedStripFocusKeyRef.current === selectedDateKey) {
      return;
    }

    const weekStart = startOfWeek(selectedDay.date);
    const weekEnd = addDays(weekStart, 6);
    const hasFullWeek =
      dayStripDays.some((day) => isSameDay(day.date, weekStart)) &&
      dayStripDays.some((day) => isSameDay(day.date, weekEnd));

    if (!hasFullWeek) {
      return;
    }

    const isSelectedWeekAligned = isDayStripWeekAligned(
      dayStripDays,
      selectedDay.date,
      dayStripScrollOffsetRef.current,
      dayStripButtonWidth,
      DAY_STRIP_GAP,
    );

    lastSelectedStripFocusKeyRef.current = selectedDateKey;

    if (isSelectedWeekAligned) {
      updateVisibleDayStripMonthLabel(
        dayStripScrollOffsetRef.current,
        dayStripViewportWidthRef.current,
      );
      return;
    }

    const timeout = setTimeout(() => {
      scrollDayStripToSelectedWeek(true);
    }, 80);

    return () => {
      clearTimeout(timeout);
    };
  }, [
    dayStripButtonWidth,
    dayStripDays,
    scrollDayStripToSelectedWeek,
    selectedDay.date,
    selectedDay.dateKey,
    updateVisibleDayStripMonthLabel,
  ]);

  const returnToSelectedDayStripWeek = useCallback(() => {
    void playAgendaActionFeedback("selection");

    if (scrollDayStripToSelectedWeek(true)) {
      return;
    }

    lastSelectedStripFocusKeyRef.current = null;
  }, [scrollDayStripToSelectedWeek]);

  useEffect(() => {
    const formMonthKey = toDateKey(formMonthStart);
    const didOpen = isEventModalVisible && !previousEventModalVisibleRef.current;
    const didMonthChange =
      isEventModalVisible && previousFormMonthKeyRef.current !== formMonthKey;

    previousEventModalVisibleRef.current = isEventModalVisible;
    previousFormMonthKeyRef.current = formMonthKey;

    if (!isEventModalVisible || (!didOpen && !didMonthChange)) {
      return;
    }

    const timeout = setTimeout(() => {
      modalDayStripScrollRef.current?.scrollTo({
        animated: true,
        x: getDayStripScrollOffset(
          formMonthDays,
          formDate,
          modalDayStripButtonWidth,
          7,
        ),
      });
    }, 100);

    return () => {
      clearTimeout(timeout);
    };
  }, [
    formDate,
    formMonthStart,
    formMonthDays,
    isEventModalVisible,
    modalDayStripButtonWidth,
  ]);

  const selectedDayAllEvents = useMemo(
    () =>
      visibleEvents
        .filter((event) => eventOccursOnDate(event, selectedDay.date))
        .sort((firstEvent, secondEvent) =>
          firstEvent.startTime.localeCompare(secondEvent.startTime),
        ),
    [selectedDay.date, visibleEvents],
  );
  const selectedDayFreeSlots = useMemo(
    () =>
      getSuggestedFreeSlots(
        selectedDay.date,
        selectedDayAllEvents,
        currentTime,
      ),
    [currentTime, selectedDay.date, selectedDayAllEvents],
  );
  const isSelectedDayToday = isSameDay(selectedDay.date, today);
  const canOrganizeSelectedDay =
    canEditActiveAgenda && selectedDay.events.length > 0;
  const isAgendaDayCompact = agendaDayViewMode === "compact";
  const selectedDayCurrentHour = isSameDay(selectedDay.date, currentTime)
    ? currentTime.getHours()
    : null;
  const selectedDayNowLineTop =
    selectedDayCurrentHour === null
      ? 0
      : Math.min(
          TIMELINE_HOUR_SLOT_HEIGHT + 8,
          12 + (currentTime.getMinutes() / 60) * TIMELINE_HOUR_SLOT_HEIGHT,
        );
  const selectedDayEventsByHour = useMemo(() => {
    return selectedDay.events.reduce(
      (eventsByHour, event) => {
        const { hour } = splitTime(event.startTime);
        const hourKey = Number(hour);

        return {
          ...eventsByHour,
          [hourKey]: [...(eventsByHour[hourKey] ?? []), event],
        };
      },
      {} as Record<number, AgendaEvent[]>,
    );
  }, [selectedDay.events]);
  const selectedDayTimelineHours = useMemo(() => {
    const eventHours = selectedDay.events.map(({ startTime }) =>
      Number(splitTime(startTime).hour),
    );
    const anchorHours = [
      ...eventHours,
      ...(selectedDayCurrentHour !== null ? [selectedDayCurrentHour] : []),
    ];

    if (anchorHours.length === 0) {
      return Array.from({ length: 10 }, (_, index) => index + 8);
    }

    const startHour = Math.max(0, Math.min(...anchorHours) - 1);
    const endHour = Math.min(
      23,
      Math.max(Math.max(...anchorHours) + 1, startHour + 5),
    );

    return Array.from(
      { length: endHour - startHour + 1 },
      (_, index) => startHour + index,
    );
  }, [selectedDay.events, selectedDayCurrentHour]);
  const activeHabits = useMemo(
    () => habits.filter((habit) => !habit.archived),
    [habits],
  );
  const habitWeekStats = useMemo(
    () => getHabitCompletionStatsForRange(activeHabits, currentWeekStart, 7),
    [activeHabits, currentWeekStart],
  );
  const habitWeekPercent =
    habitWeekStats.total > 0
      ? Math.round((habitWeekStats.completed / habitWeekStats.total) * 100)
      : 0;
  const summaryHabitItems = useMemo(
    () =>
      activeHabits
        .map((habit) => {
          const days = Array.from({ length: 7 }, (_, index) => {
            const date = addDays(currentWeekStart, index);
            const applies = habitAppliesOnDate(habit, date);

            return {
              applies,
              completed: applies && isHabitCompletedOnDate(habit, date),
              date,
              label: WEEK_DAYS[index],
            };
          });

          return {
            completedCount: days.filter((day) => day.completed).length,
            days,
            habit,
            totalCount: days.filter((day) => day.applies).length,
          };
        })
        .filter((item) => item.totalCount > 0),
    [activeHabits, currentWeekStart],
  );

  useEffect(() => {
    if (!isDayOrganizeMode || canOrganizeSelectedDay) {
      return;
    }

    quickDragRef.current = null;
    setQuickDrag(null);
    setIsDayOrganizeMode(false);
  }, [canOrganizeSelectedDay, isDayOrganizeMode]);

  const activeQuickDragEventId = quickDrag?.eventId ?? null;
  const quickDragEvent = quickDrag
    ? visibleEvents.find((event) => event.id === quickDrag.eventId)
    : undefined;
  const totalEvents = weekDays.reduce(
    (total, day) => total + day.events.length,
    0,
  );
  const activityWeekDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = addDays(currentWeekStart, index);
        const dayEvents = visibleEvents
          .filter((event) => eventOccursOnDate(event, date))
          .sort((firstEvent, secondEvent) =>
            firstEvent.startTime.localeCompare(secondEvent.startTime),
          );

        return {
          completedEvents: dayEvents.filter((event) => event.completed).length,
          date,
          events: dayEvents,
          habitCompletedCount: activeHabits.filter(
            (habit) =>
              habitAppliesOnDate(habit, date) &&
              isHabitCompletedOnDate(habit, date),
          ).length,
          habitTotalCount: activeHabits.filter((habit) =>
            habitAppliesOnDate(habit, date),
          ).length,
          label: WEEK_DAYS[index],
        };
      }),
    [activeHabits, currentWeekStart, visibleEvents],
  );
  const allWeekOccurrences = useMemo(
    () =>
      getEventOccurrencesBetween(
        visibleEvents,
        currentWeekStart,
        addDays(currentWeekStart, 6),
      ),
    [currentWeekStart, visibleEvents],
  );
  const weekSummaryEvents = useMemo(() => {
    const categoryFilteredEvents = visibleEvents.filter(
      (event) =>
        activeCategoryFilter === "all" ||
        event.category === activeCategoryFilter,
    );

    return getEventOccurrencesBetween(
      categoryFilteredEvents,
      currentWeekStart,
      addDays(currentWeekStart, 6),
    );
  }, [activeCategoryFilter, currentWeekStart, visibleEvents]);
  const completedWeekEvents = weekSummaryEvents.filter(
    ({ event }) => event.completed,
  ).length;
  const pendingWeekEvents = weekSummaryEvents.length - completedWeekEvents;
  const weekCompletionRatio =
    weekSummaryEvents.length > 0
      ? completedWeekEvents / weekSummaryEvents.length
      : 0;
  const activityWeekCompletedEvents = allWeekOccurrences.filter(
    ({ event }) => event.completed,
  ).length;
  const activityWeekPendingEvents =
    allWeekOccurrences.length - activityWeekCompletedEvents;
  const uniqueWeekEventIds = useMemo(
    () => Array.from(new Set(allWeekOccurrences.map(({ event }) => event.id))),
    [allWeekOccurrences],
  );
  const activityWeekTasks = useMemo(
    () => uniqueWeekEventIds.flatMap((eventId) => getTasksForEvent(eventId)),
    [getTasksForEvent, uniqueWeekEventIds],
  );
  const activityWeekCompletedTasks = activityWeekTasks.filter(
    (task) => task.completed,
  ).length;
  const activityMaxDayEvents = Math.max(
    1,
    ...activityWeekDays.map((day) => day.events.length),
  );
  const activityWeekBars = activityWeekDays.map((day) => ({
    ...day,
    barHeight: Math.max(12, (day.events.length / activityMaxDayEvents) * 52),
  }));
  const busiestActivityDay = activityWeekDays.reduce(
    (busiestDay, day) =>
      day.events.length > busiestDay.events.length ? day : busiestDay,
    activityWeekDays[0],
  );
  const topActivityCategory = useMemo(() => {
    const categoryCounts = allWeekOccurrences.reduce(
      (counts, { event }) => ({
        ...counts,
        [event.category]: (counts[event.category] ?? 0) + 1,
      }),
      {} as Record<string, number>,
    );
    const topCategoryEntry = Object.entries(categoryCounts).sort(
      (firstCategory, secondCategory) =>
        secondCategory[1] - firstCategory[1],
    )[0];

    if (!topCategoryEntry) {
      return {
        category: getCategory(FALLBACK_CATEGORY_ID),
        count: 0,
      };
    }

    return {
      category: getCategory(topCategoryEntry[0]),
      count: topCategoryEntry[1],
    };
  }, [allWeekOccurrences, getCategory]);
  const activityWeekCompletionPercent =
    allWeekOccurrences.length > 0
      ? Math.round(
          (activityWeekCompletedEvents / allWeekOccurrences.length) * 100,
        )
      : 0;
  const todayOccurrences = useMemo(
    () => getEventOccurrencesBetween(visibleEvents, currentTime, currentTime),
    [currentTime, visibleEvents],
  );
  const todayCompletedEvents = todayOccurrences.filter(
    ({ event }) => event.completed,
  ).length;
  const todayPendingEvents = todayOccurrences.length - todayCompletedEvents;
  const todayCompletionRatio =
    todayOccurrences.length > 0
      ? todayCompletedEvents / todayOccurrences.length
      : 0;
  const todayCompletionPercent = Math.round(todayCompletionRatio * 100);
  const nextTodayOccurrence =
    todayOccurrences.find(
      ({ event, occurrenceDate }) =>
        !event.completed && occurrenceDate >= currentTime,
    ) ??
    todayOccurrences.find(({ event }) => !event.completed) ??
    todayOccurrences[0] ??
    null;
  const todayReminderInfo = nextTodayOccurrence
    ? getReminderVisualInfo(
        nextTodayOccurrence.event,
        nextTodayOccurrence.occurrenceDate,
        currentTime,
      )
    : null;
  const overdueReminderCount = useMemo(() => {
    return getEventOccurrencesBetween(
      visibleEvents,
      addDays(currentTime, -1),
      currentTime,
    )
      .filter(({ event, occurrenceDate }) => {
        if (event.completed) {
          return false;
        }

        return (
          getReminderVisualInfo(event, occurrenceDate, currentTime).state ===
          "overdue"
        );
      }).length;
  }, [currentTime, visibleEvents]);
  const todaySummaryLabel =
    todayOccurrences.length === 0
      ? "Sin planes guardados para hoy"
      : `${todayOccurrences.length} planes · ${todayPendingEvents} pendientes`;
  const activityInsight = (() => {
    if (allWeekOccurrences.length === 0) {
      return "Semana ligera: todavía no hay planes guardados.";
    }

    if (overdueReminderCount > 0) {
      return `${overdueReminderCount} ${
        overdueReminderCount === 1 ? "plan atrasado" : "planes atrasados"
      } esperan atención.`;
    }

    if (
      activityWeekTasks.length > 0 &&
      activityWeekCompletedTasks === activityWeekTasks.length
    ) {
      return "Checklist semanal completada. Buena señal.";
    }

    if (busiestActivityDay.events.length >= 3) {
      return `${busiestActivityDay.label} concentra ${busiestActivityDay.events.length} planes esta semana.`;
    }

    if (topActivityCategory.count > 1) {
      return `${topActivityCategory.category.label} es tu categoría más activa.`;
    }

    return `${activityWeekPendingEvents} pendientes y ${activityWeekCompletedEvents} completados esta semana.`;
  })();
  const activeFilterLabel =
    activeCategoryFilter === "all"
      ? "Todo"
      : getCategory(activeCategoryFilter).label;
  const activeStatusLabel =
    STATUS_FILTERS.find((filter) => filter.value === activeStatusFilter)
      ?.label ?? "Pendientes";
  const activeViewFilterLabel = `${activeStatusLabel} · ${activeFilterLabel}`;
  const hasSearchText = normalizeSearchText(searchQuery).length > 0;
  const smartSearch = useMemo(
    () =>
      parseSmartSearchQuery(
        searchQuery,
        categories,
        currentTime,
        startOfWeek(currentTime),
      ),
    [categories, currentTime, searchQuery],
  );
  const hasSmartSearchIntent = smartSearch.labels.length > 0;
  const upcomingWindowEnd = useMemo(
    () => addDays(today, UPCOMING_WINDOW_DAYS - 1),
    [today],
  );
  const upcomingEvents = useMemo(() => {
    return getEventOccurrencesBetween(
      visibleEvents,
      today,
      upcomingWindowEnd,
    ).filter(({ occurrenceDate }) => occurrenceDate >= today);
  }, [visibleEvents, today, upcomingWindowEnd]);
  const scopedOccurrences = useMemo(() => {
    const categoryFilteredEvents = visibleEvents.filter(
      (event) =>
        (activeCategoryFilter === "all" ||
          event.category === activeCategoryFilter) &&
        eventMatchesStatusFilter(event, activeStatusFilter) &&
        (!smartSearch.statusFilter ||
          eventMatchesStatusFilter(event, smartSearch.statusFilter)) &&
        (smartSearch.categoryIds.length === 0 ||
          smartSearch.categoryIds.includes(event.category)) &&
        (!smartSearch.reminderFilter ||
          (smartSearch.reminderFilter === "with"
            ? event.reminder !== "Sin aviso"
            : event.reminder === "Sin aviso")),
    );

    if (smartSearch.dateFilter) {
      return getEventOccurrencesBetween(
        categoryFilteredEvents,
        smartSearch.dateFilter.startDate,
        smartSearch.dateFilter.endDate,
      );
    }

    if (searchScope === "day") {
      return getEventOccurrencesBetween(
        categoryFilteredEvents,
        selectedDay.date,
        selectedDay.date,
      );
    }

    if (searchScope === "week") {
      return getEventOccurrencesBetween(
        categoryFilteredEvents,
        currentWeekStart,
        addDays(currentWeekStart, 6),
      );
    }

    return getAllSearchResultEvents(categoryFilteredEvents);
  }, [
    activeCategoryFilter,
    activeStatusFilter,
    currentWeekStart,
    smartSearch,
    visibleEvents,
    searchScope,
    selectedDay.date,
  ]);

  const listResults = useMemo(() => {
    const textQuery = smartSearch.cleanQuery;
    const filtered = textQuery
      ? scopedOccurrences.filter(({ event }) =>
          eventMatchesSearch(
            event,
            textQuery,
            categoriesById,
            getTasksForEvent(event.id),
          ),
        )
      : scopedOccurrences;

    return filtered
      .filter(
        ({ event, occurrenceDate }) =>
          !smartSearch.overdueOnly ||
          (!event.completed && occurrenceDate < currentTime),
      )
      .slice(0, SEARCH_RESULTS_LIMIT);
  }, [
    categoriesById,
    currentTime,
    getTasksForEvent,
    scopedOccurrences,
    smartSearch,
  ]);
  const selectedDetailEvent = selectedEventId
    ? visibleEvents.find((event) => event.id === selectedEventId) ?? null
    : null;
  const selectedDetailOccurrenceDate = selectedDetailEvent
    ? selectedEventOccurrenceDate ??
      getNextOccurrenceStart(selectedDetailEvent, currentTime) ??
      getEventStartDate(selectedDetailEvent)
    : null;
  const selectedDetailReminderInfo =
    selectedDetailEvent && selectedDetailOccurrenceDate
      ? getReminderVisualInfo(
          selectedDetailEvent,
          selectedDetailOccurrenceDate,
          currentTime,
        )
      : null;
  const selectedDetailTasks = selectedDetailEvent
    ? getTasksForEvent(selectedDetailEvent.id)
    : [];
  const selectedDetailTaskStats = getEventTaskStats(selectedDetailTasks);
  const selectedDetailTaskProgress =
    selectedDetailTaskStats.total > 0
      ? selectedDetailTaskStats.completed / selectedDetailTaskStats.total
      : 0;
  const selectedDetailCategory = selectedDetailEvent
    ? getCategoryForEvent(selectedDetailEvent)
    : getCategory(FALLBACK_CATEGORY_ID);
  const searchScopeLabel =
    SEARCH_SCOPES.find((scope) => scope.value === searchScope)?.label ??
    "Semana";
  const smartSearchLabel = hasSmartSearchIntent
    ? smartSearch.labels.join(" · ")
    : searchScopeLabel;

  const hasActiveFilters = useMemo(() => {
    return (
      hasSearchText ||
      activeStatusFilter !== "all" ||
      activeCategoryFilter !== "all" ||
      searchScope !== "week"
    );
  }, [
    hasSearchText,
    activeStatusFilter,
    activeCategoryFilter,
    searchScope,
  ]);

  const filtersTriggerSubtitle = useMemo(() => {
    const parts = [
      smartSearchLabel,
      activeStatusLabel,
      activeFilterLabel,
    ];
    if (hasSearchText) {
      parts.push("Búsqueda");
    }
    return parts.join(" · ");
  }, [
    smartSearchLabel,
    activeStatusLabel,
    activeFilterLabel,
    hasSearchText,
  ]);
  const pendingSyncCount = useMemo(
    () => getPendingSyncCount(syncState),
    [syncState],
  );
  const hasPendingSync = pendingSyncCount > 0;
  const pendingSyncItems = useMemo(
    () => getPendingSyncItems(syncState),
    [syncState],
  );
  const syncDisplayStatus = !isPersonalAgendaSelected
    ? activeAgendaScope.label
    : hasPendingSync
      ? `${pendingSyncCount} ${
          pendingSyncCount === 1 ? "cambio pendiente" : "cambios pendientes"
        }`
      : syncStatus;
  const syncDisplayHint = !isPersonalAgendaSelected
    ? activeAgendaScope.description
    : hasPendingSync
      ? getPendingSyncLabel(syncState)
      : formatSyncTimestamp(syncState.lastSyncedAt);
  const syncIconName: CategoryIcon = !isPersonalAgendaSelected
    ? "people-outline"
    : hasPendingSync
      ? "cloud-upload-outline"
      : syncStatus === "Sincronizado"
      ? "cloud-done-outline"
      : syncStatus === "Modo local"
        ? "cloud-offline-outline"
        : "sync-outline";
  const syncIconColor = !isPersonalAgendaSelected
    ? activeAgendaScope.color
    : hasPendingSync
      ? "#D28A2E"
      : syncStatus === "Sincronizado"
      ? "#3D8B7D"
      : syncStatus === "Modo local"
        ? "#D28A2E"
        : "#4D74B8";
  const activeAgendaDestinationLabel =
    getAgendaScopeDestinationLabel(activeAgendaScope);
  const activeAgendaScopeKicker = canEditActiveAgenda
    ? "Se guardará en"
    : "Estás viendo";
  const activeAgendaMembersLabel =
    activeAgendaScope.role === "personal"
      ? "Privada"
      : getSharedMemberCountLabel(activeAgendaScope.memberCount);

  useEffect(() => {
    if (
      !hasLoadedSession ||
      !hasLoadedSyncState ||
      !session ||
      !isPersonalAgendaSelected ||
      !hasPendingSync ||
      eventSyncConflict ||
      isRetryingSync
    ) {
      return undefined;
    }

    const tryAutomaticSync = () => {
      const now = Date.now();

      if (now - lastAutoSyncAttemptAtRef.current < 12000) {
        return;
      }

      lastAutoSyncAttemptAtRef.current = now;
      void retryPendingSyncRef.current?.({ automatic: true });
    };

    tryAutomaticSync();

    const subscription = AppState.addEventListener(
      "change",
      (nextState: AppStateStatus) => {
        if (nextState === "active") {
          tryAutomaticSync();
        }
      },
    );

    return () => subscription.remove();
  }, [
    eventSyncConflict,
    hasLoadedSession,
    hasLoadedSyncState,
    hasPendingSync,
    isPersonalAgendaSelected,
    isRetryingSync,
    session,
  ]);

  useFocusEffect(
    useCallback(() => {
      if (
        !hasLoadedSession ||
        !hasLoadedSyncState ||
        !session ||
        !isPersonalAgendaSelected ||
        !hasPendingSync ||
        eventSyncConflict ||
        isRetryingSync
      ) {
        return undefined;
      }

      const now = Date.now();

      if (now - lastAutoSyncAttemptAtRef.current >= 12000) {
        lastAutoSyncAttemptAtRef.current = now;
        void retryPendingSyncRef.current?.({ automatic: true });
      }

      return undefined;
    }, [
      eventSyncConflict,
      hasLoadedSession,
      hasLoadedSyncState,
      hasPendingSync,
      isPersonalAgendaSelected,
      isRetryingSync,
      session,
    ]),
  );

  const eventSyncConflictLocalCount =
    eventSyncConflict?.localEvents.filter((event) => !event.deletedAt).length ??
    0;
  const eventSyncConflictRemoteCount =
    eventSyncConflict?.remoteEvents.filter((event) => !event.deletedAt)
      .length ?? 0;
  const eventSyncConflictLocalUpdatedCount =
    eventSyncConflict?.localEvents.filter((event) => event.updatedAt).length ??
    0;
  const recurrenceActionEvent = recurrenceSeriesAction
    ? visibleEvents.find((event) => event.id === recurrenceSeriesAction.eventId)
    : undefined;
  const recurrenceActionDate = recurrenceSeriesAction
    ? parseDateKey(recurrenceSeriesAction.occurrenceDateKey)
    : null;

  const measureQuickDropTargets = useCallback(() => {
    const measuredZones: DayDropZone[] = [];
    let pendingMeasurements = weekDays.length;

    if (pendingMeasurements === 0) {
      quickDropZonesRef.current = measuredZones;
      return;
    }

    weekDays.forEach((day, index) => {
      const targetRef = quickDropTargetRefs.current[day.dateKey];

      if (!targetRef) {
        pendingMeasurements -= 1;

        if (pendingMeasurements === 0) {
          quickDropZonesRef.current = measuredZones;
        }

        return;
      }

      targetRef.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          measuredZones.push({
            dateKey: day.dateKey,
            height,
            index,
            width,
            x,
            y,
          });
        }

        pendingMeasurements -= 1;

        if (pendingMeasurements === 0) {
          quickDropZonesRef.current = measuredZones;
        }
      });
    });
  }, [weekDays]);

  const measureTimelineDropTargets = useCallback(() => {
    const measuredZones: HourDropZone[] = [];
    let pendingMeasurements = selectedDayTimelineHours.length;

    if (pendingMeasurements === 0) {
      timelineDropZonesRef.current = measuredZones;
      return;
    }

    selectedDayTimelineHours.forEach((hour) => {
      const time = formatTimelineHour(hour);
      const targetRef = timelineDropTargetRefs.current[time];

      if (!targetRef) {
        pendingMeasurements -= 1;

        if (pendingMeasurements === 0) {
          timelineDropZonesRef.current = measuredZones;
        }

        return;
      }

      targetRef.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          measuredZones.push({
            height,
            hour,
            time,
            width,
            x,
            y,
          });
        }

        pendingMeasurements -= 1;

        if (pendingMeasurements === 0) {
          timelineDropZonesRef.current = measuredZones;
        }
      });
    });
  }, [selectedDayTimelineHours]);

  useEffect(() => {
    if (!activeQuickDragEventId) {
      quickDropZonesRef.current = [];
      timelineDropZonesRef.current = [];
      return;
    }

    const frame = requestAnimationFrame(() => {
      if (quickDragRef.current?.mode === "hour") {
        measureTimelineDropTargets();
        return;
      }

      measureQuickDropTargets();
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [
    activeQuickDragEventId,
    measureQuickDropTargets,
    measureTimelineDropTargets,
  ]);

  function goToToday() {
    const currentDay = today.getDay();
    beginDayStripProgrammaticScroll();
    setWeekOffset(0);
    setSelectedDayIndex(currentDay === 0 ? 6 : currentDay - 1);
    setCalendarMonthDate(startOfMonth(today));
  }

  function selectAgendaScope(scope: AgendaScope) {
    if (activeAgendaScope.id === scope.id) {
      return;
    }

    if (undoDeleteTimeoutRef.current) {
      clearTimeout(undoDeleteTimeoutRef.current);
      undoDeleteTimeoutRef.current = null;
    }

    setLastDeletedEvent(null);
    setSelectedAgendaScopeId(scope.id);
    setActiveCategoryFilter("all");
    void playAgendaActionFeedback("selection");
    showAppToast({
      icon: getAgendaScopeIcon(scope),
      message: getAgendaScopeToastMessage(scope),
      title:
        scope.role === "personal" ? "Mi agenda" : "Agenda compartida activa",
      variant: scope.canEdit ? "info" : "warning",
    });
  }

  function moveSummaryWeek(direction: number) {
    setWeekOffset((currentOffset) => currentOffset + direction);
    setIsDayStripReturnVisible(false);
    void playAgendaActionFeedback("selection");
  }

  function selectSummaryWeekDate(date: Date) {
    const targetWeekStart = startOfWeek(date);
    const currentWeek = startOfWeek(today);
    const daysDiff = Math.round(
      (targetWeekStart.getTime() - currentWeek.getTime()) /
        (24 * 60 * 60 * 1000),
    );

    setWeekOffset(Math.round(daysDiff / 7));
    setIsSummaryWeekPickerVisible(false);
    setIsDayStripReturnVisible(false);
    void playAgendaActionFeedback("selection");
  }

  function selectSummaryWeekMonthAndYear(month: number, year: number) {
    const nextWeekDate = new Date(year, month, 1);

    setSummaryWeekPickerYear(String(year));
    selectSummaryWeekDate(nextWeekDate);
  }

  function getSummaryWeekPickerYearOrCurrent() {
    const normalizedYear = Number(summaryWeekPickerYear.trim());

    return Number.isInteger(normalizedYear) &&
      normalizedYear >= 1900 &&
      normalizedYear <= 2100
      ? normalizedYear
      : currentWeekStart.getFullYear();
  }

  function applySummaryWeekPickerYear() {
    const normalizedYear = Number(summaryWeekPickerYear.trim());

    if (
      !Number.isInteger(normalizedYear) ||
      normalizedYear < 1900 ||
      normalizedYear > 2100
    ) {
      showAppToast({
        icon: "alert-circle-outline",
        message: "Escribe un año entre 1900 y 2100 para saltar de semana.",
        title: "Año no válido",
        variant: "warning",
      });
      setSummaryWeekPickerYear(String(currentWeekStart.getFullYear()));
      return;
    }

    selectSummaryWeekMonthAndYear(currentWeekStart.getMonth(), normalizedYear);
  }

  function moveSummaryWeekPickerYear(yearOffset: number) {
    const currentYear = Number(summaryWeekPickerYear.trim());
    const baseYear = Number.isInteger(currentYear)
      ? currentYear
      : currentWeekStart.getFullYear();

    setSummaryWeekPickerYear(
      String(Math.min(2100, Math.max(1900, baseYear + yearOffset))),
    );
  }

  function openCalendar() {
    setCalendarMonthDate(startOfMonth(selectedDay.date));
    setCalendarPreviewDateKey(selectedDay.dateKey);
    setCalendarPickerYear(String(selectedDay.date.getFullYear()));
    setIsCalendarPickerVisible(false);
    setIsCalendarVisible(true);
    void playAgendaActionFeedback("selection");
  }

  function openSearchPanel(nextScope: SearchScope = searchScope) {
    setSearchScope(nextScope);
    filtersFadeOpacity.stopAnimation();
    filtersFadeOpacity.setValue(0);
    setIsFiltersExpanded(true);
    Animated.timing(filtersFadeOpacity, {
      duration: 180,
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }

  function finishCloseFiltersPanel() {
    filtersFadeOpacity.setValue(0);
    setIsFiltersExpanded(false);
  }

  function closeFiltersPanel(afterClose?: () => void) {
    if (!isFiltersExpanded) {
      finishCloseFiltersPanel();
      afterClose?.();
      return;
    }

    filtersFadeOpacity.stopAnimation();
    Animated.timing(filtersFadeOpacity, {
      duration: 180,
      toValue: 0,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        finishCloseFiltersPanel();
        afterClose?.();
      }
    });
  }

  function changeCalendarMonth(months: number) {
    const nextMonthDate = addMonths(calendarMonthDate, months);

    setCalendarMonthDate(nextMonthDate);
    setCalendarPreviewDateKey(toDateKey(startOfMonth(nextMonthDate)));
  }

  function selectCalendarMonthAndYear(month: number, year: number) {
    const nextMonthDate = startOfMonth(new Date(year, month, 1));

    setCalendarMonthDate(nextMonthDate);
    setCalendarPreviewDateKey(toDateKey(nextMonthDate));
    setCalendarPickerYear(String(year));
    void playAgendaActionFeedback("selection");
  }

  function applyCalendarPickerYear() {
    const normalizedYear = Number(calendarPickerYear.trim());

    if (
      !Number.isInteger(normalizedYear) ||
      normalizedYear < 1900 ||
      normalizedYear > 2100
    ) {
      showAppToast({
        icon: "alert-circle-outline",
        message: "Escribe un año entre 1900 y 2100 para saltar en el calendario.",
        title: "Año no válido",
        variant: "warning",
      });
      setCalendarPickerYear(String(calendarMonthDate.getFullYear()));
      return;
    }

    selectCalendarMonthAndYear(calendarMonthDate.getMonth(), normalizedYear);
    setIsCalendarPickerVisible(false);
  }

  function getCalendarPickerYearOrCurrent() {
    const normalizedYear = Number(calendarPickerYear.trim());

    return Number.isInteger(normalizedYear) &&
      normalizedYear >= 1900 &&
      normalizedYear <= 2100
      ? normalizedYear
      : calendarMonthDate.getFullYear();
  }

  function moveCalendarPickerYear(yearOffset: number) {
    const currentYear = Number(calendarPickerYear.trim());
    const baseYear = Number.isInteger(currentYear)
      ? currentYear
      : calendarMonthDate.getFullYear();

    selectCalendarMonthAndYear(
      calendarMonthDate.getMonth(),
      Math.min(2100, Math.max(1900, baseYear + yearOffset)),
    );
  }

  function previewCalendarDate(date: Date) {
    setCalendarPreviewDateKey(toDateKey(date));
    if (
      date.getMonth() !== calendarMonthDate.getMonth() ||
      date.getFullYear() !== calendarMonthDate.getFullYear()
    ) {
      setCalendarMonthDate(startOfMonth(date));
    }
  }

  function goToCalendarDate(date: Date) {
    const targetWeekStart = startOfWeek(date);
    const currentWeek = startOfWeek(today);
    const daysDiff = Math.round(
      (targetWeekStart.getTime() - currentWeek.getTime()) /
        (24 * 60 * 60 * 1000),
    );
    const dayIndex = date.getDay() === 0 ? 6 : date.getDay() - 1;

    setWeekOffset(Math.round(daysDiff / 7));
    setSelectedDayIndex(dayIndex);
    setIsCalendarPickerVisible(false);
    setIsCalendarVisible(false);
  }

  function showEventModalWithFade() {
    eventModalFadeOpacity.stopAnimation();
    eventModalFadeOpacity.setValue(0);
    setIsEventModalVisible(true);
    Animated.timing(eventModalFadeOpacity, {
      duration: 180,
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }

  function showHabitModalWithFade() {
    habitModalFadeOpacity.stopAnimation();
    habitModalFadeOpacity.setValue(0);
    setIsHabitModalVisible(true);
    Animated.timing(habitModalFadeOpacity, {
      duration: 180,
      toValue: 1,
      useNativeDriver: true,
    }).start();
    void playAgendaActionFeedback("selection");
  }

  function getEventFormSnapshot(
    snapshotForm: EventForm,
    snapshotTasks: AgendaEventTask[],
    snapshotTaskDraft: string,
    snapshotEditingEventId: string | null,
  ) {
    return JSON.stringify({
      editingEventId: snapshotEditingEventId,
      form: snapshotForm,
      taskDraft: snapshotTaskDraft,
      tasks: snapshotTasks.map((task) => ({
        completed: task.completed,
        title: task.title,
      })),
    });
  }

  function hasUnsavedEventModalChanges() {
    if (!isEventModalVisible || !eventFormSnapshotRef.current) {
      return false;
    }

    return (
      eventFormSnapshotRef.current !==
      getEventFormSnapshot(form, formTasks, taskDraft, editingEventId)
    );
  }

  function requestEventModalClose() {
    Keyboard.dismiss();

    if (!hasUnsavedEventModalChanges()) {
      return true;
    }

    setIsDiscardConfirmVisible(true);
    void playAgendaActionFeedback("warning");
    return false;
  }

  function openNewEventModal(date = selectedDay.date, startTime?: string) {
    if (!canWriteActiveAgenda()) {
      return;
    }

    const defaultCategory = getCategory(FALLBACK_CATEGORY_ID);
    const emptyForm = createEmptyForm(date);
    const nextForm = {
      ...emptyForm,
      category: defaultCategory.id,
      color: defaultCategory.color,
      startTime: startTime ?? emptyForm.startTime,
      tone: defaultCategory.tone,
    };

    setIsDayDetailVisible(false);
    setIsEventDetailVisible(false);
    setSelectedEventOccurrenceDate(null);
    setEditingEventId(null);
    setForm(nextForm);
    setFormErrors({});
    setFormHints({});
    setIsFormDatePickerVisible(false);
    setFormTasks([]);
    setTaskDraft("");
    eventFormSnapshotRef.current = getEventFormSnapshot(
      nextForm,
      [],
      "",
      null,
    );
    void playAgendaActionFeedback("selection");
    showEventModalWithFade();
  }

  function openEventDetail(event: AgendaEvent, occurrenceDate?: Date) {
    eventDetailFadeOpacity.stopAnimation();
    eventDetailFadeOpacity.setValue(0);
    setSelectedEventId(event.id);
    setSelectedEventOccurrenceDate(
      occurrenceDate ??
        getNextOccurrenceStart(event, currentTime) ??
        getEventStartDate(event),
    );
    setIsEventDetailVisible(true);
    void playAgendaActionFeedback("selection");
    Animated.timing(eventDetailFadeOpacity, {
      duration: 180,
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }

  function finishCloseEventDetail() {
    eventDetailFadeOpacity.setValue(0);
    setIsEventDetailVisible(false);
    setSelectedEventId(null);
    setSelectedEventOccurrenceDate(null);
  }

  function closeEventDetail() {
    if (!isEventDetailVisible) {
      finishCloseEventDetail();
      return;
    }

    eventDetailFadeOpacity.stopAnimation();
    Animated.timing(eventDetailFadeOpacity, {
      duration: 180,
      toValue: 0,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        finishCloseEventDetail();
      }
    });
  }

  function editSelectedDetailEvent() {
    if (!selectedDetailEvent) {
      return;
    }

    if (
      selectedDetailEvent.recurrence !== "none" &&
      selectedDetailOccurrenceDate
    ) {
      setRecurrenceSeriesAction({
        action: "edit",
        eventId: selectedDetailEvent.id,
        occurrenceDateKey: toDateKey(selectedDetailOccurrenceDate),
        source: "detail",
      });
      return;
    }

    eventDetailFadeOpacity.setValue(0);
    setIsEventDetailVisible(false);
    openEditEventModal(selectedDetailEvent);
  }

  async function toggleSelectedDetailEventCompleted() {
    if (!selectedDetailEvent) {
      return;
    }

    await toggleEventCompleted(selectedDetailEvent.id);
  }

  function deleteSelectedDetailEvent() {
    if (!selectedDetailEvent) {
      return;
    }

    requestDeleteEvent(
      selectedDetailEvent.id,
      "detail",
      selectedDetailOccurrenceDate ?? undefined,
    );
  }

  function duplicateSelectedDetailEvent() {
    if (!selectedDetailEvent) {
      return;
    }

    duplicateEvent(selectedDetailEvent);
    closeEventDetail();
  }

  function openEditEventModal(
    event: AgendaEvent,
    taskOverride?: AgendaEventTask[],
  ) {
    if (!canWriteActiveAgenda()) {
      return;
    }

    const nextForm = {
      title: event.title,
      description:
        event.description === "Sin notas por ahora." ? "" : event.description,
      location: event.location,
      completed: event.completed,
      dateKey: event.dateKey,
      startTime: event.startTime,
      color: event.color,
      tone: event.tone,
      reminder: event.reminder,
      reminderCustomAt: event.reminderCustomAt,
      recurrence: event.recurrence,
      recurrenceInterval: event.recurrenceInterval,
      recurrenceWeekdays: event.recurrenceWeekdays,
      recurrenceEndDate: event.recurrenceEndDate,
      recurrenceSkippedDates: event.recurrenceSkippedDates,
      category: event.category,
    };
    const nextTasks = taskOverride ?? getTasksForEvent(event.id);

    setIsDayDetailVisible(false);
    setIsEventDetailVisible(false);
    setEditingEventId(event.id);
    setForm(nextForm);
    setFormErrors({});
    setFormHints({});
    setIsFormDatePickerVisible(false);
    setFormTasks(nextTasks);
    setTaskDraft("");
    setActiveTimeField(null);
    eventFormSnapshotRef.current = getEventFormSnapshot(
      nextForm,
      nextTasks,
      "",
      event.id,
    );
    void playAgendaActionFeedback("selection");
    showEventModalWithFade();
  }

  function finishCloseEventModal() {
    eventModalFadeOpacity.setValue(0);
    eventFormSnapshotRef.current = null;
    setIsEventModalVisible(false);
    setActiveTimeField(null);
    setIsFormDatePickerVisible(false);
    setEditingEventId(null);
    setIsDeleteConfirmVisible(false);
    setIsDiscardConfirmVisible(false);
    setIsSignOutConfirmVisible(false);
    setFormErrors({});
    setFormHints({});
    setFormTasks([]);
    setTaskDraft("");
  }

  function closeEventModalWithoutPrompt() {
    if (!isEventModalVisible) {
      finishCloseEventModal();
      return;
    }

    eventModalFadeOpacity.stopAnimation();
    Animated.timing(eventModalFadeOpacity, {
      duration: 180,
      toValue: 0,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        finishCloseEventModal();
      }
    });
  }

  function closeEventModal() {
    if (!requestEventModalClose()) {
      return;
    }

    closeEventModalWithoutPrompt();
  }

  function cancelDiscardEventChanges() {
    setIsDiscardConfirmVisible(false);
  }

  function confirmDiscardEventChanges() {
    eventFormSnapshotRef.current = null;
    setIsDiscardConfirmVisible(false);
    closeEventModalWithoutPrompt();
  }

  const selectAgendaDate = useCallback((date: Date) => {
    const targetWeekStart = startOfWeek(date);
    const currentWeek = startOfWeek(today);
    const daysDiff = Math.round(
      (targetWeekStart.getTime() - currentWeek.getTime()) /
        (24 * 60 * 60 * 1000),
    );
    const dayIndex = date.getDay() === 0 ? 6 : date.getDay() - 1;

    setWeekOffset(Math.round(daysDiff / 7));
    setSelectedDayIndex(dayIndex);
  }, [today]);

  const scrollToAgendaDaySection = useCallback(() => {
    const targetY = Math.max(0, agendaDaySectionYRef.current - 12);

    requestAnimationFrame(() => {
      agendaScrollRef.current?.scrollTo({
        animated: true,
        y: targetY,
      });
    });
  }, []);

  useEffect(() => {
    const agendaDateParam =
      typeof routeParams.agendaDate === "string"
        ? routeParams.agendaDate
        : undefined;
    const agendaJumpParam =
      typeof routeParams.agendaJump === "string"
        ? routeParams.agendaJump
        : "";
    const agendaJumpKey = `${agendaDateParam ?? ""}-${agendaJumpParam}`;

    if (
      isSummaryScreen ||
      !agendaDateParam ||
      agendaJumpKey === lastHandledAgendaDateParamRef.current ||
      !/^\d{4}-\d{2}-\d{2}$/.test(agendaDateParam)
    ) {
      return;
    }

    lastHandledAgendaDateParamRef.current = agendaJumpKey;
    pendingAgendaJumpScrollRef.current = true;
    beginDayStripProgrammaticScroll();
    selectAgendaDate(parseDateKey(agendaDateParam));

    setTimeout(() => {
      pendingAgendaJumpScrollRef.current = false;
      scrollToAgendaDaySection();
    }, 120);
  }, [
    beginDayStripProgrammaticScroll,
    isSummaryScreen,
    routeParams.agendaDate,
    routeParams.agendaJump,
    scrollToAgendaDaySection,
    selectAgendaDate,
  ]);

  useEffect(() => {
    const agendaScopeParam =
      typeof routeParams.agendaScope === "string"
        ? routeParams.agendaScope
        : undefined;
    const agendaScopeJumpParam =
      typeof routeParams.agendaScopeJump === "string"
        ? routeParams.agendaScopeJump
        : "";
    const agendaNoticeParam =
      typeof routeParams.agendaNotice === "string"
        ? routeParams.agendaNotice
        : "";
    const agendaScopeKey = `${agendaScopeParam ?? ""}-${agendaScopeJumpParam}-${agendaNoticeParam}`;

    if (
      isSummaryScreen ||
      !agendaScopeParam ||
      agendaScopeKey === lastHandledAgendaScopeParamRef.current
    ) {
      return;
    }

    const targetScope = agendaScopes.find(
      (scope) => scope.id === agendaScopeParam,
    );

    if (!targetScope) {
      return;
    }

    lastHandledAgendaScopeParamRef.current = agendaScopeKey;
    setSelectedAgendaScopeId(targetScope.id);
    setActiveCategoryFilter("all");
    void playAgendaActionFeedback("selection");
    showAppToastRef.current({
      icon: targetScope.role === "personal" ? "person-outline" : "people-outline",
      message:
        agendaNoticeParam === "invite-accepted"
          ? `Ya estás en ${targetScope.label}.`
          : targetScope.description,
      title:
        agendaNoticeParam === "invite-accepted"
          ? "Invitación aceptada"
          : targetScope.label,
      variant: agendaNoticeParam === "invite-accepted" ? "success" : "info",
    });
  }, [
    agendaScopes,
    isSummaryScreen,
    routeParams.agendaNotice,
    routeParams.agendaScope,
    routeParams.agendaScopeJump,
  ]);

  function openAgendaForDate(date: Date) {
    const dateKey = toDateKey(date);

    void playAgendaActionFeedback("selection");
    router.push({
      pathname: "/",
      params: {
        agendaDate: dateKey,
        agendaJump: `${Date.now()}`,
      },
    });
  }

  function moveFormMonth(monthOffset: number) {
    updateForm("dateKey", toDateKey(addMonthsKeepingDay(formDate, monthOffset)));
  }

  function selectFormMonthAndYear(month: number, year: number) {
    const nextDate = getDateInMonthKeepingDay(formDate, month, year);

    updateForm("dateKey", toDateKey(nextDate));
    setFormDatePickerYear(String(year));
    void playAgendaActionFeedback("selection");
  }

  function getFormDatePickerYearOrCurrent() {
    const normalizedYear = Number(formDatePickerYear.trim());

    return Number.isInteger(normalizedYear) &&
      normalizedYear >= 1900 &&
      normalizedYear <= 2100
      ? normalizedYear
      : formDate.getFullYear();
  }

  function applyFormDatePickerYear() {
    const normalizedYear = Number(formDatePickerYear.trim());

    if (
      !Number.isInteger(normalizedYear) ||
      normalizedYear < 1900 ||
      normalizedYear > 2100
    ) {
      showAppToast({
        icon: "alert-circle-outline",
        message: "Escribe un año entre 1900 y 2100 para elegir la fecha del evento.",
        title: "Año no válido",
        variant: "warning",
      });
      setFormDatePickerYear(String(formDate.getFullYear()));
      return;
    }

    selectFormMonthAndYear(formDate.getMonth(), normalizedYear);
    setIsFormDatePickerVisible(false);
  }

  function moveFormDatePickerYear(yearOffset: number) {
    const currentYear = Number(formDatePickerYear.trim());
    const baseYear = Number.isInteger(currentYear)
      ? currentYear
      : formDate.getFullYear();

    selectFormMonthAndYear(
      formDate.getMonth(),
      Math.min(2100, Math.max(1900, baseYear + yearOffset)),
    );
  }

  function selectDayFromStrip(date: Date) {
    selectAgendaDate(date);
    void playAgendaActionFeedback("selection");
  }

  function finishCloseDayDetail() {
    dayDetailFadeOpacity.setValue(0);
    setIsDayDetailVisible(false);
  }

  function closeDayDetail() {
    if (!isDayDetailVisible) {
      finishCloseDayDetail();
      return;
    }

    dayDetailFadeOpacity.stopAnimation();
    Animated.timing(dayDetailFadeOpacity, {
      duration: 180,
      toValue: 0,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        finishCloseDayDetail();
      }
    });
  }

  function toggleDayOrganizeMode() {
    if (!canOrganizeSelectedDay) {
      showReadOnlyAgendaToast();
      return;
    }

    if (isDayOrganizeMode) {
      if (quickDragRef.current?.mode === "hour") {
        cancelQuickDrag();
      }

      setIsDayOrganizeMode(false);
      void playAgendaActionFeedback("selection");
      return;
    }

    setAgendaDayViewMode("complete");
    setIsDayOrganizeMode(true);
    void playAgendaActionFeedback("selection");
    showAppToast({
      icon: "swap-vertical-outline",
      message: "Mantén pulsado un evento y suéltalo sobre otra hora.",
      title: "Modo mover activado",
      variant: "info",
    });
    requestAnimationFrame(measureTimelineDropTargets);
  }

  function openNewHabitModal() {
    setEditingHabitId(null);
    setHabitForm(createEmptyHabitForm());
    setHabitFormErrors({});
    void playAgendaActionFeedback("selection");
    showHabitModalWithFade();
  }

  function openEditHabitModal(habit: AgendaHabit) {
    setEditingHabitId(habit.id);
    setHabitForm({
      title: habit.title,
      icon: habit.icon,
      color: habit.color,
      tone: habit.tone,
      frequency: habit.frequency,
      weekdays:
        habit.weekdays.length > 0
          ? habit.weekdays
          : [selectedDay.date.getDay()],
    });
    setHabitFormErrors({});
    void playAgendaActionFeedback("selection");
    showHabitModalWithFade();
  }

  function finishCloseHabitModal() {
    habitModalFadeOpacity.setValue(0);
    setIsHabitModalVisible(false);
    setEditingHabitId(null);
    setHabitFormErrors({});
  }

  function closeHabitModal() {
    if (!isHabitModalVisible) {
      finishCloseHabitModal();
      return;
    }

    habitModalFadeOpacity.stopAnimation();
    Animated.timing(habitModalFadeOpacity, {
      duration: 180,
      toValue: 0,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        finishCloseHabitModal();
      }
    });
  }

  function updateHabitForm(field: keyof HabitForm, value: HabitForm[typeof field]) {
    setHabitForm((currentForm) => ({ ...currentForm, [field]: value }));
    if (field === "title") {
      setHabitFormErrors((currentErrors) => ({
        ...currentErrors,
        title: undefined,
      }));
    }
  }

  function selectHabitColor(color: string, tone: string) {
    setHabitForm((currentForm) => ({ ...currentForm, color, tone }));
  }

  function toggleHabitWeekday(weekday: number) {
    setHabitForm((currentForm) => {
      const hasWeekday = currentForm.weekdays.includes(weekday);
      const nextWeekdays = hasWeekday
        ? currentForm.weekdays.filter((day) => day !== weekday)
        : [...currentForm.weekdays, weekday];

      return {
        ...currentForm,
        weekdays: nextWeekdays.length > 0 ? nextWeekdays : [weekday],
      };
    });
  }

  async function persistHabitChange(
    habit: AgendaHabit,
    successToast?: Omit<AppToast, "id">,
  ) {
    const userId = session?.user.id;

    if (successToast) {
      showAppToast(successToast);
    }

    if (!userId) {
      setSyncStatus("Modo local");
      return;
    }

    setSyncStatus("Sincronizando...");

    try {
      await saveSupabaseHabit(habit, userId);
      recordSyncSuccess(["habits"]);
    } catch (error) {
      console.warn("No se pudo sincronizar el hábito con Supabase", error);
      recordSyncPending(["habits"]);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "El hábito queda guardado en este dispositivo.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
    }
  }

  async function saveHabit() {
    const title = habitForm.title.trim();

    if (!title) {
      setHabitFormErrors({ title: "Ponle un nombre al hábito." });
      showAppToast({
        icon: "alert-circle-outline",
        message: "Añade un nombre antes de guardar.",
        title: "Falta completar el hábito",
        variant: "danger",
      });
      return;
    }

    const existingHabit = editingHabitId
      ? habits.find((habit) => habit.id === editingHabitId)
      : undefined;
    const nextHabit: AgendaHabit = {
      id: editingHabitId ?? generateId(),
      title,
      icon: habitForm.icon,
      color: habitForm.color,
      tone: habitForm.tone,
      frequency: habitForm.frequency,
      weekdays:
        habitForm.frequency === "custom" ? habitForm.weekdays : [],
      completedDates: existingHabit?.completedDates ?? [],
      sortOrder: existingHabit?.sortOrder ?? habits.length,
      archived: false,
    };

    setHabits((currentHabits) =>
      sortHabits(
        editingHabitId
          ? currentHabits.map((habit) =>
              habit.id === editingHabitId ? nextHabit : habit,
            )
          : [...currentHabits, nextHabit],
      ),
    );
    closeHabitModal();
    void playAgendaActionFeedback(editingHabitId ? "light" : "success");
    await persistHabitChange(nextHabit, {
      icon: "repeat-outline",
      message: nextHabit.title,
      title: editingHabitId ? "Hábito actualizado" : "Hábito creado",
      variant: "success",
    });
  }

  function deleteEditingHabit() {
    if (!editingHabitId) {
      return;
    }

    const habit = habits.find((item) => item.id === editingHabitId);

    if (!habit) {
      return;
    }

    showConfirmDialog({
      confirmText: "Borrar",
      message: "El hábito se eliminará de la rutina y de la nube.",
      onConfirm: async () => {
        const userId = session?.user.id;

        setHabits((currentHabits) =>
          currentHabits.filter((item) => item.id !== habit.id),
        );
        closeHabitModal();
        void playAgendaActionFeedback("warning");

        if (!userId) {
          setSyncStatus("Modo local");
          showAppToast({
            icon: "trash-outline",
            message: habit.title,
            title: "Hábito borrado",
            variant: "warning",
          });
          return;
        }

        setSyncStatus("Sincronizando...");

        try {
          await deleteSupabaseHabit(habit.id, userId);
          recordSyncSuccess(["habits"]);
          showAppToast({
            icon: "trash-outline",
            message: habit.title,
            title: "Hábito borrado",
            variant: "warning",
          });
        } catch (error) {
          console.warn("No se pudo borrar el hábito en Supabase", error);
          recordSyncPending(["habits"]);
          showAppToast({
            icon: "cloud-offline-outline",
            message:
              "Se ha quitado de este móvil. Revisa la sincronización cuando vuelva la conexión.",
            title: "Borrado local",
            variant: "warning",
          });
        }
      },
      title: "Borrar hábito",
    });
  }

  function toggleHabitCompletedForWeek(
    habit: AgendaHabit,
    days: { applies: boolean; date: Date }[],
  ) {
    const dateKeys = days
      .filter((day) => day.applies)
      .map((day) => toDateKey(day.date));

    if (dateKeys.length === 0) {
      return;
    }

    const completedDateKeys = new Set(habit.completedDates);
    const isFullWeekCompleted = dateKeys.every((dateKey) =>
      completedDateKeys.has(dateKey),
    );

    if (isFullWeekCompleted) {
      dateKeys.forEach((dateKey) => completedDateKeys.delete(dateKey));
    } else {
      dateKeys.forEach((dateKey) => completedDateKeys.add(dateKey));
    }

    const nextHabit = {
      ...habit,
      completedDates: Array.from(completedDateKeys),
    };

    setHabits((currentHabits) =>
      currentHabits.map((item) =>
        item.id === nextHabit.id ? nextHabit : item,
      ),
    );
    void playAgendaActionFeedback(isFullWeekCompleted ? "selection" : "success");
    void persistHabitChange(nextHabit, {
      icon: isFullWeekCompleted
        ? "return-down-back-outline"
        : "checkmark-circle-outline",
      message: nextHabit.title,
      title: isFullWeekCompleted ? "Semana reabierta" : "Semana completada",
      variant: isFullWeekCompleted ? "info" : "success",
    });
  }

  function toggleHabitCompletedForDate(habit: AgendaHabit, date: Date) {
    const dateKey = toDateKey(date);
    const wasCompleted = habit.completedDates.includes(dateKey);
    const nextHabit = {
      ...habit,
      completedDates: wasCompleted
        ? habit.completedDates.filter((completedDate) => completedDate !== dateKey)
        : [...habit.completedDates, dateKey],
    };

    setHabits((currentHabits) =>
      currentHabits.map((item) =>
        item.id === nextHabit.id ? nextHabit : item,
      ),
    );
    void playAgendaActionFeedback(wasCompleted ? "selection" : "success");
    void persistHabitChange(nextHabit, {
      icon: wasCompleted ? "return-down-back-outline" : "checkmark-circle-outline",
      message: nextHabit.title,
      title: wasCompleted ? "Hábito reabierto" : "Hábito completado",
      variant: wasCompleted ? "info" : "success",
    });
  }

  function getQuickDropTargetIndex(pageX: number, pageY: number) {
    return (
      quickDropZonesRef.current.find(
        (zone) =>
          pageX >= zone.x &&
          pageX <= zone.x + zone.width &&
          pageY >= zone.y &&
          pageY <= zone.y + zone.height,
      )?.index ?? null
    );
  }

  function getTimelineDropTargetHour(pageX: number, pageY: number) {
    return (
      timelineDropZonesRef.current.find(
        (zone) =>
          pageX >= zone.x &&
          pageX <= zone.x + zone.width &&
          pageY >= zone.y &&
          pageY <= zone.y + zone.height,
      )?.hour ?? null
    );
  }

  function startQuickDrag(
    event: AgendaEvent,
    pageX: number,
    pageY: number,
  ) {
    Keyboard.dismiss();
    void playAgendaActionFeedback("light");

    const nextDrag = {
      eventId: event.id,
      mode: "day" as const,
      targetIndex: null,
      targetHour: null,
      x: pageX,
      y: pageY,
    };

    quickDragRef.current = nextDrag;
    setQuickDrag(nextDrag);
    setIsDayDetailVisible(false);

    requestAnimationFrame(measureQuickDropTargets);
  }

  function startTimelineHourDrag(
    event: AgendaEvent,
    pageX: number,
    pageY: number,
  ) {
    if (!isDayOrganizeMode) {
      return;
    }

    Keyboard.dismiss();
    void playAgendaActionFeedback("light");

    const nextDrag = {
      eventId: event.id,
      mode: "hour" as const,
      targetHour: null,
      targetIndex: null,
      x: pageX,
      y: pageY,
    };

    quickDragRef.current = nextDrag;
    setQuickDrag(nextDrag);

    requestAnimationFrame(measureTimelineDropTargets);
  }

  function updateQuickDrag(pageX: number, pageY: number) {
    const currentDrag = quickDragRef.current;

    if (!currentDrag) {
      return;
    }

    const isHourDrag = currentDrag.mode === "hour";
    const nextDrag = {
      ...currentDrag,
      targetHour: isHourDrag
        ? getTimelineDropTargetHour(pageX, pageY)
        : null,
      targetIndex: isHourDrag ? null : getQuickDropTargetIndex(pageX, pageY),
      x: pageX,
      y: pageY,
    };

    quickDragRef.current = nextDrag;
    setQuickDrag(nextDrag);
  }

  function cancelQuickDrag() {
    quickDragRef.current = null;
    setQuickDrag(null);
  }

  async function finishQuickDrag(pageX: number, pageY: number) {
    const currentDrag = quickDragRef.current;

    if (!currentDrag) {
      return;
    }

    const targetIndex =
      getQuickDropTargetIndex(pageX, pageY) ?? currentDrag.targetIndex;
    const targetHour =
      getTimelineDropTargetHour(pageX, pageY) ?? currentDrag.targetHour;
    const eventId = currentDrag.eventId;

    quickDragRef.current = null;
    setQuickDrag(null);

    if (currentDrag.mode === "hour") {
      if (targetHour === null) {
        return;
      }

      await moveEventToTime(
        eventId,
        selectedDay.date,
        formatTimelineHour(targetHour),
      );
      return;
    }

    if (targetIndex === null) {
      return;
    }

    const targetDay = weekDays[targetIndex];

    if (!targetDay) {
      return;
    }

    await moveEventToDate(eventId, targetDay.date);
  }

  async function moveEventToTime(
    eventId: string,
    targetDate: Date,
    targetTime: string,
  ) {
    if (!canWriteActiveAgenda()) {
      return;
    }

    const currentEvent = events.find((event) => event.id === eventId);

    if (!currentEvent) {
      return;
    }

    const targetDateKey = toDateKey(targetDate);

    if (
      currentEvent.dateKey === targetDateKey &&
      currentEvent.startTime === targetTime
    ) {
      return;
    }

    await cancelEventNotification(currentEvent.notificationId);

    const movedEvent: AgendaEvent = touchAgendaEvent({
      ...currentEvent,
      agendaId: activeAgendaId ?? undefined,
      dateKey: targetDateKey,
      notificationId: undefined,
      startTime: targetTime,
    });
    const notificationId = movedEvent.completed
      ? undefined
      : await scheduleEventNotification(
          movedEvent,
          getCategoryForEvent(movedEvent),
        );
    const savedEvent = { ...movedEvent, notificationId };
    const userId = activeAgendaOwnerUserId;

    setEvents((currentEvents) =>
      currentEvents.map((event) => (event.id === eventId ? savedEvent : event)),
    );
    showAppToast({
      icon: "time-outline",
      message: `${savedEvent.title} · ${targetTime}`,
      title: "Hora actualizada",
      variant: "success",
    });
    setSyncStatus("Sincronizando...");

    try {
      if (!userId) {
        setSyncStatus("Modo local");
        return;
      }

      await saveSupabaseEvent(savedEvent, userId, activeAgendaId);
      recordSyncSuccess(["events"]);
      void recordSharedAgendaActivity({
        action: "event_time_updated",
        detail: `${savedEvent.title} se ha movido a las ${targetTime}.`,
        entityId: savedEvent.id,
        entityType: "event",
        metadata: { eventTitle: savedEvent.title, startTime: targetTime },
        title: "Hora actualizada",
      });
    } catch (error) {
      console.warn("No se pudo mover el evento en Supabase", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "El cambio queda guardado en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      recordSyncPending(["events"]);
    }
  }

  async function moveEventToDate(eventId: string, targetDate: Date) {
    if (!canWriteActiveAgenda()) {
      return;
    }

    const currentEvent = events.find((event) => event.id === eventId);

    if (!currentEvent) {
      return;
    }

    const targetDateKey = toDateKey(targetDate);

    if (currentEvent.dateKey === targetDateKey) {
      setSelectedDayIndex(targetDate.getDay() === 0 ? 6 : targetDate.getDay() - 1);
      return;
    }

    await cancelEventNotification(currentEvent.notificationId);

    const movedEvent: AgendaEvent = touchAgendaEvent({
      ...currentEvent,
      agendaId: activeAgendaId ?? undefined,
      dateKey: targetDateKey,
      notificationId: undefined,
    });
    const notificationId = movedEvent.completed
      ? undefined
      : await scheduleEventNotification(
          movedEvent,
          getCategoryForEvent(movedEvent),
        );
    const savedEvent = { ...movedEvent, notificationId };
    const targetDayIndex = targetDate.getDay() === 0 ? 6 : targetDate.getDay() - 1;
    const userId = activeAgendaOwnerUserId;

    setEvents((currentEvents) =>
      currentEvents.map((event) => (event.id === eventId ? savedEvent : event)),
    );
    setSelectedDayIndex(targetDayIndex);
    showAppToast({
      icon: "swap-horizontal-outline",
      message: `${savedEvent.title} · ${FULL_DATE_FORMATTER.format(targetDate)}`,
      title: "Evento movido",
      variant: "success",
    });
    setSyncStatus("Sincronizando...");

    try {
      if (!userId) {
        setSyncStatus("Modo local");
        return;
      }

      await saveSupabaseEvent(savedEvent, userId, activeAgendaId);
      recordSyncSuccess(["events"]);
      void recordSharedAgendaActivity({
        action: "event_moved",
        detail: `${savedEvent.title} se ha movido a ${FULL_DATE_FORMATTER.format(targetDate)}.`,
        entityId: savedEvent.id,
        entityType: "event",
        metadata: {
          dateKey: savedEvent.dateKey,
          eventTitle: savedEvent.title,
          startTime: savedEvent.startTime,
        },
        title: "Evento movido",
      });
    } catch (error) {
      console.warn("No se pudo mover el evento en Supabase", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "El cambio queda guardado en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      recordSyncPending(["events"]);
    }
  }

  function resetFilters() {
    setSearchQuery("");
    setSearchScope("week");
    setActiveStatusFilter("all");
    setActiveCategoryFilter("all");
  }

  function validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  function validatePassword(password: string): boolean {
    return password.length >= 6;
  }

  function normalizeAuthEmail(email: string) {
    return email.trim().toLowerCase();
  }

  function isEmailNotConfirmedError(error: AuthErrorLike): boolean {
    const message = error.message.toLowerCase();
    const code = error.code?.toLowerCase() ?? "";

    return (
      code === "email_not_confirmed" ||
      message.includes("email not confirmed") ||
      message.includes("email_not_confirmed") ||
      message.includes("not confirmed") ||
      message.includes("no confirmado")
    );
  }

  function isAuthRateLimitError(error: AuthErrorLike): boolean {
    const message = error.message.toLowerCase();
    const code = error.code?.toLowerCase() ?? "";

    return (
      error.status === 429 ||
      code.includes("rate_limit") ||
      message.includes("rate limit") ||
      message.includes("over_email_send_rate_limit") ||
      message.includes("too many")
    );
  }

  function showAuthNotice(notice: AuthNotice) {
    setAuthNotice(notice);
    AccessibilityInfo.announceForAccessibility(
      `${notice.title}. ${notice.message}`,
    );
  }

  function getErrorMessage(error: AuthErrorLike): string {
    const message = error.message.toLowerCase();
    const code = error.code?.toLowerCase() ?? "";

    if (isEmailNotConfirmedError(error)) {
      return "Tu cuenta está creada, pero falta confirmar el correo.";
    }

    if (code === "weak_password" || message.includes("weak password")) {
      return "La contraseña no cumple los requisitos mínimos.";
    }

    if (message.includes("invalid login credentials")) {
      return "Correo o contraseña incorrectos. Si acabas de crear la cuenta, revisa primero tu correo.";
    }

    if (message.includes("user not found")) {
      return "No existe una cuenta con este correo.";
    }

    if (message.includes("email taken") || message.includes("user already registered")) {
      return "Ya existe una cuenta con este correo. ¿Quieres iniciar sesión?";
    }

    if (code === "signup_disabled" || message.includes("signups not allowed")) {
      return "El registro está desactivado en Supabase.";
    }

    if (message.includes("network") || message.includes("fetch")) {
      return "No se pudo conectar con Supabase. Comprueba tu internet.";
    }

    if (isAuthRateLimitError(error)) {
      return "Supabase limita los intentos seguidos. Espera aproximadamente un minuto y vuelve a probar.";
    }

    return "No se pudo completar la acción. Inténtalo de nuevo en unos segundos.";
  }

  function clearAuthErrors() {
    setAuthError("");
    setAuthNotice(null);
    setAuthFieldErrors({});
  }

  function switchAuthMode(mode: "login" | "register") {
    setAuthMode(mode);
    clearAuthErrors();
    setAuthEmail("");
    setAuthPassword("");
    setAuthConfirmPassword("");
    setConfirmationEmail("");
  }

  async function signIn() {
    clearAuthErrors();
    const errors: {email?: string; password?: string} = {};
    const trimmedEmail = normalizeAuthEmail(authEmail);

    if (!trimmedEmail) {
      errors.email = "El correo es obligatorio";
    } else if (!validateEmail(trimmedEmail)) {
      errors.email = "Introduce un correo válido";
    }

    if (!authPassword) {
      errors.password = "La contraseña es obligatoria";
    }

    if (Object.keys(errors).length > 0) {
      setAuthFieldErrors(errors);
      setIsAuthLoading(false);
      return;
    }

    setIsAuthLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: authPassword,
      });

      if (error) {
        if (isEmailNotConfirmedError(error)) {
          setConfirmationEmail(trimmedEmail);
          showAuthNotice({
            action: "resend-confirmation",
            icon: "mail-unread-outline",
            message:
              "Abre el enlace que Supabase ha enviado a tu correo. Después vuelve a la app e inicia sesión.",
            title: "Confirma tu correo",
            variant: "warning",
          });
          return;
        }

        setAuthError(getErrorMessage(error));
      }
    } catch (error) {
      console.warn("No se pudo iniciar sesión", error);
      setAuthError(
        "No se pudo conectar con Supabase. Comprueba tu internet e inténtalo de nuevo.",
      );
    } finally {
      setIsAuthLoading(false);
    }
  }

  async function signUp() {
    clearAuthErrors();
    const errors: {email?: string; password?: string; confirmPassword?: string} = {};
    const trimmedEmail = normalizeAuthEmail(authEmail);

    if (!trimmedEmail) {
      errors.email = "El correo es obligatorio";
    } else if (!validateEmail(trimmedEmail)) {
      errors.email = "Introduce un correo válido";
    }

    if (!authPassword) {
      errors.password = "La contraseña es obligatoria";
    } else if (!validatePassword(authPassword)) {
      errors.password = "Mínimo 6 caracteres";
    }

    if (!authConfirmPassword) {
      errors.confirmPassword = "Confirma la contraseña";
    } else if (authPassword !== authConfirmPassword) {
      errors.confirmPassword = "Las contraseñas no coinciden";
    }

    if (Object.keys(errors).length > 0) {
      setAuthFieldErrors(errors);
      setIsAuthLoading(false);
      return;
    }

    setIsAuthLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password: authPassword,
      });

      if (error) {
        if (isAuthRateLimitError(error)) {
          setAuthError("");
          void playAgendaActionFeedback("warning");
          showAuthNotice({
            action: "resend-confirmation",
            icon: "time-outline",
            message:
              "Supabase solo permite pedir otro enlace cada poco tiempo. Espera alrededor de un minuto antes de reenviarlo.",
            title: "Espera antes de reenviar",
            variant: "warning",
          });
          return;
        }

        setAuthError(getErrorMessage(error));
        return;
      }

      setAuthError("");
      setAuthFieldErrors({});
      setAuthEmail(trimmedEmail);

      if (data.session) {
        void playAgendaActionFeedback("success");
        showAuthNotice({
          icon: "checkmark-circle-outline",
          message: "Tu cuenta está lista. Entrando en la agenda...",
          title: "Cuenta creada",
          variant: "success",
        });
        return;
      }

      setAuthMode("login");
      setAuthPassword("");
      setAuthConfirmPassword("");
      setConfirmationEmail(trimmedEmail);
      void playAgendaActionFeedback("success");
      showAuthNotice({
        action: "resend-confirmation",
        icon: "mail-unread-outline",
        message:
          "Te hemos enviado un enlace de confirmación. Ábrelo desde tu correo y luego inicia sesión aquí.",
        title: "Revisa tu correo",
        variant: "info",
      });
    } catch (error) {
      console.warn("No se pudo crear la cuenta", error);
      setAuthError(
        "No se pudo conectar con Supabase. Comprueba tu internet e inténtalo de nuevo.",
      );
    } finally {
      setIsAuthLoading(false);
    }
  }

  async function resendConfirmationEmail() {
    const targetEmail = normalizeAuthEmail(confirmationEmail || authEmail);

    if (!targetEmail || !validateEmail(targetEmail)) {
      setAuthFieldErrors((currentErrors) => ({
        ...currentErrors,
        email: "Introduce el correo de la cuenta",
      }));
      return;
    }

    setIsResendingConfirmation(true);
    setAuthError("");

    try {
      const { error } = await supabase.auth.resend({
        email: targetEmail,
        type: "signup",
      });

      if (error) {
        setAuthError(getErrorMessage(error));
        return;
      }

      setAuthEmail(targetEmail);
      setConfirmationEmail(targetEmail);
      void playAgendaActionFeedback("success");
      showAuthNotice({
        action: "resend-confirmation",
        icon: "mail-outline",
        message:
          "Hemos enviado otro enlace de confirmación. Revisa la bandeja de entrada y spam.",
        title: "Correo reenviado",
        variant: "success",
      });
    } catch (error) {
      console.warn("No se pudo reenviar el correo de confirmación", error);
      setAuthError(
        "No se pudo reenviar el correo. Comprueba tu internet e inténtalo de nuevo.",
      );
    } finally {
      setIsResendingConfirmation(false);
    }
  }

  function confirmSignOut() {
    showConfirmDialog({
      title: "Cerrar sesión",
      message: "¿Seguro que quieres cerrar sesión?",
      confirmText: "Cerrar sesión",
      onConfirm: () => {
        void signOut();
      },
    });
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null);
    setSyncStatus("Modo local");
  }

  function updateForm(field: keyof EventForm, value: string) {
    setForm((currentForm) => {
      if (field === "dateKey") {
        const previousWeekday = parseDateKey(currentForm.dateKey).getDay();
        const nextWeekday = parseDateKey(value).getDay();
        const shouldMoveSingleWeekday =
          currentForm.recurrence === "weekly" &&
          currentForm.recurrenceWeekdays.length === 1 &&
          currentForm.recurrenceWeekdays[0] === previousWeekday;

        const nextForm = {
          ...currentForm,
          dateKey: value,
          recurrenceWeekdays: shouldMoveSingleWeekday
            ? [nextWeekday]
            : currentForm.recurrenceWeekdays,
        };

        if (nextForm.reminder === CUSTOM_REMINDER_OPTION) {
          const currentReminderDate =
            getReminderCustomDate(nextForm.reminderCustomAt) ??
            getDefaultCustomReminderDate(nextForm.dateKey, nextForm.startTime);
          const eventStartDate = getEventStartFromParts(
            nextForm.dateKey,
            nextForm.startTime,
          );

          return {
            ...nextForm,
            reminderCustomAt: serializeReminderCustomDate(
              clampReminderCustomDate(currentReminderDate, eventStartDate),
            ),
          };
        }

        return nextForm;
      }

      if (field === "startTime") {
        const nextForm = { ...currentForm, startTime: value };

        if (nextForm.reminder !== CUSTOM_REMINDER_OPTION) {
          return nextForm;
        }

        const currentReminderDate =
          getReminderCustomDate(nextForm.reminderCustomAt) ??
          getDefaultCustomReminderDate(nextForm.dateKey, nextForm.startTime);
        const eventStartDate = getEventStartFromParts(
          nextForm.dateKey,
          nextForm.startTime,
        );

        return {
          ...nextForm,
          reminderCustomAt: serializeReminderCustomDate(
            clampReminderCustomDate(currentReminderDate, eventStartDate),
          ),
        };
      }

      if (field === "reminder") {
        if (value === CUSTOM_REMINDER_OPTION) {
          return {
            ...currentForm,
            reminder: value,
            reminderCustomAt:
              currentForm.reminderCustomAt ??
              serializeReminderCustomDate(
                getDefaultCustomReminderDate(
                  currentForm.dateKey,
                  currentForm.startTime,
                ),
              ),
          };
        }

        return {
          ...currentForm,
          reminder: value,
          reminderCustomAt: undefined,
        };
      }

      return { ...currentForm, [field]: value };
    });
    setFormErrors((currentErrors) => {
      if (field === "title") {
        return { ...currentErrors, title: undefined };
      }

      if (field === "startTime") {
        return currentErrors;
      }

      if (field === "reminder") {
        return { ...currentErrors, reminder: undefined };
      }

      return currentErrors;
    });
    if (field === "reminder" || field === "dateKey" || field === "startTime") {
      setFormHints((currentHints) => ({
        ...currentHints,
        reminder: undefined,
      }));
    }
  }

  function selectReminderCustomDate(date: Date) {
    const currentTime = getReminderCustomTime(
      form.reminderCustomAt,
      form.startTime,
    );
    const requestedReminderDate = getEventStartFromParts(
      toDateKey(date),
      currentTime,
    );
    const eventStartDate = getEventStartFromParts(form.dateKey, form.startTime);
    const wasAdjusted = requestedReminderDate > eventStartDate;
    const adjustedMessage = getCustomReminderAdjustmentMessage(form.startTime);

    setForm((currentForm) => {
      const nextCustomAt = buildReminderCustomAt(
        toDateKey(date),
        getReminderCustomTime(
          currentForm.reminderCustomAt,
          currentForm.startTime,
        ),
        currentForm.dateKey,
        currentForm.startTime,
      );

      return {
        ...currentForm,
        reminder: CUSTOM_REMINDER_OPTION,
        reminderCustomAt: nextCustomAt,
      };
    });
    setFormErrors((currentErrors) => ({ ...currentErrors, reminder: undefined }));
    setFormHints((currentHints) => ({
      ...currentHints,
      reminder: wasAdjusted ? adjustedMessage : undefined,
    }));

    if (wasAdjusted) {
      showAppToast({
        icon: "alert-circle-outline",
        message: adjustedMessage,
        title: "Aviso ajustado",
        variant: "warning",
      });
    }
  }

  function moveReminderCustomMonth(monthOffset: number) {
    setForm((currentForm) => {
      const currentCustomDate =
        getReminderCustomDate(currentForm.reminderCustomAt) ??
        getDefaultCustomReminderDate(
          currentForm.dateKey,
          currentForm.startTime,
        );
      const nextMonthDate = addMonthsKeepingDay(currentCustomDate, monthOffset);
      const nextCustomAt = buildReminderCustomAt(
        toDateKey(nextMonthDate),
        getReminderCustomTime(currentForm.reminderCustomAt, currentForm.startTime),
        currentForm.dateKey,
        currentForm.startTime,
      );

      return {
        ...currentForm,
        reminder: CUSTOM_REMINDER_OPTION,
        reminderCustomAt: nextCustomAt,
      };
    });
  }

  function selectColor(color: string, tone: string) {
    setForm((currentForm) => ({ ...currentForm, color, tone }));
  }

  function selectCategory(category: AgendaCategory) {
    setForm((currentForm) => ({
      ...currentForm,
      category: category.id,
      color: category.color,
      tone: category.tone,
    }));
  }

  function isEventTemplateSelected(template: EventTemplate) {
    const templateCategory = getCategory(template.categoryId);

    return (
      form.title === template.title &&
      form.description === template.description &&
      form.location === template.location &&
      form.startTime === template.startTime &&
      form.reminder === template.reminder &&
      form.category === templateCategory.id &&
      formTasks.length === template.tasks.length &&
      formTasks.every((task, index) => task.title === template.tasks[index])
    );
  }

  function resetTemplateDraft() {
    const defaultCategory = getCategory(FALLBACK_CATEGORY_ID);

    setForm({
      ...createEmptyForm(parseDateKey(form.dateKey)),
      category: defaultCategory.id,
      color: defaultCategory.color,
      tone: defaultCategory.tone,
    });
    setFormTasks([]);
    setTaskDraft("");
    setFormErrors({});
    setFormHints({});
  }

  function applyEventTemplate(template: EventTemplate) {
    if (isEventTemplateSelected(template)) {
      resetTemplateDraft();
      return;
    }

    const templateCategory = getCategory(template.categoryId);

    setForm((currentForm) => ({
      ...currentForm,
      title: template.title,
      description: template.description,
      location: template.location,
      startTime: template.startTime ?? currentForm.startTime,
      category: templateCategory.id,
      color: templateCategory.color,
      tone: templateCategory.tone,
      reminder: template.reminder,
      reminderCustomAt: undefined,
    }));
    setFormTasks(
      template.tasks.map((title, index) => ({
        id: generateId(),
        eventId: editingEventId ?? "draft",
        title,
        completed: false,
        sortOrder: index,
      })),
    );
    setTaskDraft("");
    setFormErrors({});
    setFormHints({});
  }

  function addFormTask() {
    const title = taskDraft.trim();

    if (!title) {
      return;
    }

    setFormTasks((currentTasks) => [
      ...currentTasks,
      {
        id: generateId(),
        eventId: editingEventId ?? "draft",
        title,
        completed: false,
        sortOrder: currentTasks.length,
      },
    ]);
    setTaskDraft("");
  }

  function updateFormTaskTitle(taskId: string, title: string) {
    setFormTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === taskId ? { ...task, title } : task,
      ),
    );
  }

  function toggleFormTask(taskId: string) {
    setFormTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === taskId
          ? { ...task, completed: !task.completed }
          : task,
      ),
    );
  }

  function deleteFormTask(taskId: string) {
    setFormTasks((currentTasks) =>
      currentTasks
        .filter((task) => task.id !== taskId)
        .map((task, index) => ({ ...task, sortOrder: index })),
    );
  }

  function openCategoryManager(_categoryId?: string) {
    router.push("/explore");
  }

  function closeCategoryManager() {
    setIsCategoryManagerVisible(false);
    setEditingCategoryId(null);
    setCategoryForm(createEmptyCategoryForm());
    setCategoryFormErrors({});
  }

  function selectCategoryPalette(color: string, tone: string) {
    setCategoryForm((currentForm) => ({ ...currentForm, color, tone }));
  }

  async function saveCategory() {
    if (!canWriteActiveAgenda()) {
      return;
    }

    const label = categoryForm.label.trim();

    if (!label) {
      setCategoryFormErrors({ label: "Ponle un nombre a la categoría." });
      return;
    }

    const existingCategory = editingCategoryId
      ? categories.find((category) => category.id === editingCategoryId)
      : undefined;
    const nextCategory: AgendaCategory = {
      agendaId: activeAgendaId ?? undefined,
      id: existingCategory?.id ?? createCategoryId(label),
      label,
      icon: categoryForm.icon,
      color: categoryForm.color,
      tone: categoryForm.tone,
      sortOrder: existingCategory?.sortOrder ?? categories.length,
      isDefault: existingCategory?.isDefault ?? false,
    };
    const userId = activeAgendaOwnerUserId;

    setCategories((currentCategories) => {
      if (existingCategory) {
        return sortCategories(
          currentCategories.map((category) =>
            category.id === existingCategory.id ? nextCategory : category,
          ),
        );
      }

      return sortCategories([...currentCategories, nextCategory]);
    });

    const nextEvents = existingCategory
      ? events.map((event) =>
          event.category === existingCategory.id
            ? touchAgendaEvent({
                ...event,
                color: nextCategory.color,
                tone: nextCategory.tone,
              })
            : event,
        )
      : events;

    if (existingCategory) {
      setEvents(nextEvents);
    }

    closeCategoryManager();
    showAppToast({
      icon: existingCategory ? "pricetag-outline" : "add-circle-outline",
      message: nextCategory.label,
      title: existingCategory ? "Categoría actualizada" : "Categoría creada",
      variant: "success",
    });
    setSyncStatus("Sincronizando...");

    try {
      if (!userId) {
        setSyncStatus("Modo local");
        return;
      }

      await saveSupabaseCategory(nextCategory, userId, activeAgendaId);
      if (existingCategory) {
        await saveSupabaseEvents(nextEvents, userId, activeAgendaId);
      }
      recordSyncSuccess(existingCategory ? ["categories", "events"] : ["categories"]);
    } catch (error) {
      console.warn("No se pudo guardar la categoría en Supabase", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "Se ha guardado en este dispositivo.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      recordSyncPending(existingCategory ? ["categories", "events"] : ["categories"]);
    }
  }

  async function deleteCategory(categoryId: string) {
    if (!canWriteActiveAgenda()) {
      return;
    }

    if (categoryId === FALLBACK_CATEGORY_ID) {
      return;
    }

    const userId = activeAgendaOwnerUserId;
    const fallback = getCategory(FALLBACK_CATEGORY_ID);
    const reassignedEvents = events.map((event) =>
      event.category === categoryId
        ? {
            ...event,
            category: fallback.id,
            color: fallback.color,
            tone: fallback.tone,
            updatedAt: new Date().toISOString(),
          }
        : event,
    );
    const reassignedTemplates = eventTemplates.map((template) =>
      template.categoryId === categoryId
        ? { ...template, categoryId: fallback.id }
        : template,
    );
    const changedTemplates = reassignedTemplates.filter(
      (template, index) => template.categoryId !== eventTemplates[index]?.categoryId,
    );

    setCategories((currentCategories) =>
      currentCategories.filter((category) => category.id !== categoryId),
    );
    setEvents(reassignedEvents);
    setEventTemplates(reassignedTemplates);

    if (activeCategoryFilter === categoryId) {
      setActiveCategoryFilter("all");
    }

    if (form.category === categoryId) {
      setForm((currentForm) => ({
        ...currentForm,
        category: fallback.id,
        color: fallback.color,
        tone: fallback.tone,
      }));
    }

    if (editingCategoryId === categoryId) {
      closeCategoryManager();
    }

    showAppToast({
      icon: "trash-outline",
      message: "Los eventos y plantillas se han reasignado a Personal.",
      title: "Categoría eliminada",
      variant: "warning",
    });
    setSyncStatus("Sincronizando...");

    try {
      if (!userId) {
        setSyncStatus("Modo local");
        return;
      }

      await deleteSupabaseCategory(categoryId, userId, activeAgendaId);
      await saveSupabaseEvents(reassignedEvents, userId, activeAgendaId);
      await saveSupabaseEventTemplates(changedTemplates, userId, activeAgendaId);
      recordSyncSuccess(["categories", "events", "templates"]);
    } catch (error) {
      console.warn("No se pudo borrar la categoría en Supabase", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "El cambio queda guardado en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      recordSyncPending(["categories", "events", "templates"]);
    }
  }

  function selectRecurrence(recurrence: Recurrence) {
    setForm((currentForm) => ({
      ...currentForm,
      recurrence,
      recurrenceInterval: recurrence === "none" ? 1 : currentForm.recurrenceInterval,
      recurrenceWeekdays:
        recurrence === "weekly" && currentForm.recurrenceWeekdays.length === 0
          ? [parseDateKey(currentForm.dateKey).getDay()]
          : currentForm.recurrenceWeekdays,
      recurrenceEndDate:
        recurrence === "none" ? undefined : currentForm.recurrenceEndDate,
    }));
  }

  function changeRecurrenceInterval(delta: number) {
    setForm((currentForm) => ({
      ...currentForm,
      recurrenceInterval: normalizeRecurrenceInterval(
        currentForm.recurrenceInterval + delta,
      ),
    }));
  }

  function toggleRecurrenceWeekday(weekday: number) {
    setForm((currentForm) => {
      const hasWeekday = currentForm.recurrenceWeekdays.includes(weekday);
      const nextWeekdays = hasWeekday
        ? currentForm.recurrenceWeekdays.filter((day) => day !== weekday)
        : [...currentForm.recurrenceWeekdays, weekday];

      return {
        ...currentForm,
        recurrenceWeekdays:
          nextWeekdays.length > 0
            ? nextWeekdays
            : [parseDateKey(currentForm.dateKey).getDay()],
      };
    });
  }

  function setRecurrenceEnd(months: number | null) {
    setForm((currentForm) => ({
      ...currentForm,
      recurrenceEndDate:
        months === null
          ? undefined
          : toDateKey(addMonths(parseDateKey(currentForm.dateKey), months)),
    }));
  }

  function openTimePicker() {
    Keyboard.dismiss();
    setIsFormDatePickerVisible(false);
    const selectedTime = splitTime(form.startTime);
    setActiveTimeField("startTime");
    setTimePickerHour(selectedTime.hour);
    setTimePickerMinute(selectedTime.minute);
  }

  function openReminderTimePicker() {
    Keyboard.dismiss();
    setIsFormDatePickerVisible(false);
    const selectedTime = splitTime(
      getReminderCustomTime(form.reminderCustomAt, form.startTime),
    );
    setActiveTimeField("reminderCustomAt");
    setTimePickerHour(selectedTime.hour);
    setTimePickerMinute(selectedTime.minute);
  }

  function closeTimePicker() {
    setActiveTimeField(null);
  }

  function nudgeModalScrollForNotes() {
    setTimeout(() => {
      modalScrollRef.current?.scrollTo({
        animated: true,
        y: modalScrollOffsetRef.current + 86,
      });
    }, 140);
  }

  function confirmTimePicker() {
    if (!activeTimeField) {
      return;
    }

    const selectedTime = `${timePickerHour}:${timePickerMinute}`;

    if (activeTimeField === "reminderCustomAt") {
      const reminderDateKey = getReminderCustomDateKey(
        form.reminderCustomAt,
        form.dateKey,
      );
      const requestedReminderDate = getEventStartFromParts(
        reminderDateKey,
        selectedTime,
      );
      const eventStartDate = getEventStartFromParts(
        form.dateKey,
        form.startTime,
      );
      const wasAdjusted = requestedReminderDate > eventStartDate;
      const adjustedMessage = getCustomReminderAdjustmentMessage(form.startTime);
      setForm((currentForm) => ({
        ...currentForm,
        reminder: CUSTOM_REMINDER_OPTION,
        reminderCustomAt: buildReminderCustomAt(
          reminderDateKey,
          selectedTime,
          currentForm.dateKey,
          currentForm.startTime,
        ),
      }));
      setFormErrors((currentErrors) => ({
        ...currentErrors,
        reminder: undefined,
      }));
      setFormHints((currentHints) => ({
        ...currentHints,
        reminder: wasAdjusted ? adjustedMessage : undefined,
      }));

      if (wasAdjusted) {
        showAppToast({
          icon: "alert-circle-outline",
          message: adjustedMessage,
          title: "Hora ajustada",
          variant: "warning",
        });
      }

      setActiveTimeField(null);
      return;
    }

    updateForm("startTime", selectedTime);
    setActiveTimeField(null);
  }

  async function saveEvent() {
    if (!canWriteActiveAgenda()) {
      return;
    }

    const title = form.title.trim();
    const nextErrors: FormErrors = {};

    if (!title) {
      nextErrors.title = "Ponle un título al evento.";
    }

    const eventStartDate = getEventStartFromParts(form.dateKey, form.startTime);
    const customReminderDate =
      form.reminder === CUSTOM_REMINDER_OPTION
        ? getReminderCustomDate(form.reminderCustomAt)
        : null;

    if (form.reminder === CUSTOM_REMINDER_OPTION) {
      if (!customReminderDate) {
        nextErrors.reminder = "Elige fecha y hora para el aviso.";
      } else if (customReminderDate > eventStartDate) {
        nextErrors.reminder = "El aviso no puede ser despues del evento.";
      }
    }

    if (nextErrors.title || nextErrors.reminder) {
      setFormErrors(nextErrors);
      showAppToast({
        icon: "alert-circle-outline",
        message:
          nextErrors.title ?? "Revisa el recordatorio libre antes de guardar.",
        title: "Falta completar el evento",
        variant: "danger",
      });
      return;
    }

    const isEditingEvent = Boolean(editingEventId);
    const selectedCategory = getCategory(form.category);

    let savedEvent: AgendaEvent = touchAgendaEvent({
      agendaId: activeAgendaId ?? undefined,
      id: editingEventId ?? `${Date.now()}`,
      title,
      description: form.description.trim() || "Sin notas por ahora.",
      location: form.location.trim(),
      completed: form.completed,
      dateKey: form.dateKey,
      startTime: form.startTime.trim() || "09:00",
      color: form.color,
      tone: form.tone,
      reminder: form.reminder,
      reminderCustomAt:
        form.reminder === CUSTOM_REMINDER_OPTION
          ? form.reminderCustomAt
          : undefined,
      recurrence: form.recurrence,
      recurrenceInterval:
        form.recurrence === "none" ? 1 : form.recurrenceInterval,
      recurrenceWeekdays:
        form.recurrence === "weekly" ? form.recurrenceWeekdays : [],
      recurrenceEndDate:
        form.recurrence === "none" ? undefined : form.recurrenceEndDate,
      recurrenceSkippedDates:
        form.recurrence === "none" ? [] : form.recurrenceSkippedDates,
      category: selectedCategory.id,
    });

    const userId = activeAgendaOwnerUserId;

    const previousEvent = editingEventId
      ? events.find((event) => event.id === editingEventId)
      : undefined;

    await cancelEventNotification(previousEvent?.notificationId);
    const notificationId = await scheduleEventNotification(
      savedEvent,
      getCategoryForEvent(savedEvent),
    );
    savedEvent = { ...savedEvent, notificationId };
    const savedTasks = formTasks
      .map((task, index) => ({
        ...task,
        agendaId: activeAgendaId ?? undefined,
        eventId: savedEvent.id,
        title: task.title.trim(),
        sortOrder: index,
      }))
      .filter((task) => task.title.length > 0);

    setEvents((currentEvents) => {
      if (!editingEventId) {
        return [...currentEvents, savedEvent];
      }

      return currentEvents.map((event) =>
        event.id === editingEventId ? savedEvent : event,
      );
    });
    setEventTasks((currentTasks) => [
      ...currentTasks.filter((task) => task.eventId !== savedEvent.id),
      ...savedTasks,
    ]);
    eventFormSnapshotRef.current = null;
    closeEventModalWithoutPrompt();
    void playAgendaActionFeedback(isEditingEvent ? "light" : "success");
    showAppToast({
      icon: isEditingEvent ? "checkmark-done-outline" : "calendar-outline",
      message: savedEvent.title,
      title: isEditingEvent ? "Evento actualizado" : "Evento creado",
      variant: "success",
    });
    setSyncStatus("Sincronizando...");

    try {
      if (!userId) {
        setSyncStatus("Modo local");
        return;
      }

      await saveSupabaseEvent(savedEvent, userId, activeAgendaId);
      await replaceSupabaseEventTasks(
        savedEvent.id,
        savedTasks,
        userId,
        activeAgendaId,
      );
      recordSyncSuccess(["events", "tasks"]);
      void recordSharedAgendaActivity({
        action: isEditingEvent ? "event_updated" : "event_created",
        detail: `${savedEvent.title} · ${savedEvent.startTime}`,
        entityId: savedEvent.id,
        entityType: "event",
        metadata: {
          dateKey: savedEvent.dateKey,
          eventTitle: savedEvent.title,
          startTime: savedEvent.startTime,
          taskCount: savedTasks.length,
        },
        title: isEditingEvent ? "Evento actualizado" : "Evento creado",
      });
    } catch (error) {
      console.warn("No se pudo guardar el evento en Supabase", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "El evento se ha guardado en este dispositivo.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      recordSyncPending(["events", "tasks"]);
    }
  }

  function deleteEditingEvent() {
    if (!editingEventId) {
      return;
    }

    requestDeleteEvent(editingEventId, "modal");
  }

  function requestDeleteEvent(
    eventId: string,
    source: "detail" | "modal" | "list" = "list",
    occurrenceDate?: Date,
    forceSeries = false,
  ) {
    if (!canWriteActiveAgenda()) {
      return;
    }

    const event = events.find((item) => item.id === eventId);

    if (
      event &&
      !forceSeries &&
      event.recurrence !== "none" &&
      occurrenceDate
    ) {
      setRecurrenceSeriesAction({
        action: "delete",
        eventId,
        occurrenceDateKey: toDateKey(occurrenceDate),
        source,
      });
      return;
    }

    showConfirmDialog({
      title: "Borrar evento",
      message: "Este evento se eliminará de la agenda.",
      confirmText: "Borrar",
      onConfirm: () => {
        if (source === "detail") {
          closeEventDetail();
        }

        if (source === "modal") {
          closeEventDetail();
          closeEventModalWithoutPrompt();
        }

        void deleteEventById(eventId);
      },
    });
  }

  async function confirmDeleteEvent() {
    if (!pendingDeleteEventId) {
      return;
    }

    const deletedEventId = pendingDeleteEventId;
    setIsDeleteConfirmVisible(false);
    setPendingDeleteEventId(null);
    closeEventDetail();
    closeEventModalWithoutPrompt();
    await deleteEventById(deletedEventId);
  }

  function cancelDeleteEvent() {
    setIsDeleteConfirmVisible(false);
    setPendingDeleteEventId(null);
  }

  async function deleteEventById(eventId: string) {
    if (!canWriteActiveAgenda()) {
      return;
    }

    const deletedEvent = events.find((event) => event.id === eventId);
    const userId = activeAgendaOwnerUserId;

    if (!deletedEvent) {
      return;
    }

    const deletedAt = new Date().toISOString();
    const deletedTasks = getTasksForEvent(eventId);
    const trashedEvent: AgendaEvent = touchAgendaEvent({
      ...deletedEvent,
      agendaId: activeAgendaId ?? undefined,
      deletedAt,
      notificationId: undefined,
    });

    await cancelEventNotification(deletedEvent?.notificationId);
    setEvents((currentEvents) =>
      currentEvents.map((event) =>
        event.id === eventId ? trashedEvent : event,
      ),
    );
    setLastDeletedEvent({
      agendaId: activeAgendaId,
      ownerUserId: userId,
      scopeId: activeAgendaScope.id,
      event: deletedEvent,
      tasks: deletedTasks,
    });
    if (undoDeleteTimeoutRef.current) {
      clearTimeout(undoDeleteTimeoutRef.current);
    }
    undoDeleteTimeoutRef.current = setTimeout(() => {
      setLastDeletedEvent(null);
      undoDeleteTimeoutRef.current = null;
    }, 6000);
    void playAgendaActionFeedback("warning");
    showAppToast({
      action: "undo-delete",
      duration: 6000,
      icon: "trash-outline",
      message: deletedEvent.title,
      title: "Evento movido a papelera",
      variant: "warning",
    });
    setSyncStatus("Sincronizando...");

    try {
      if (!userId) {
        setSyncStatus("Modo local");
        return;
      }

      await saveSupabaseEvent(trashedEvent, userId, activeAgendaId);
      recordSyncSuccess(["events"]);
      void recordSharedAgendaActivity({
        action: "event_deleted",
        detail: `${deletedEvent.title} se ha movido a la papelera.`,
        entityId: deletedEvent.id,
        entityType: "event",
        metadata: {
          eventTitle: deletedEvent.title,
        },
        title: "Evento borrado",
      });
    } catch (error) {
      console.warn("No se pudo borrar el evento en Supabase", error);
      showAppToast({
        action: "undo-delete",
        duration: 6000,
        icon: "cloud-offline-outline",
        message: "Se ha borrado solo en este dispositivo.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      recordSyncPending(["events"]);
    }
  }

  async function undoDeleteEvent() {
    if (!lastDeletedEvent) {
      return;
    }

    if (!canWriteActiveAgenda()) {
      return;
    }

    const isSameAgendaUndo =
      lastDeletedEvent.scopeId === activeAgendaScope.id &&
      lastDeletedEvent.agendaId === activeAgendaId &&
      lastDeletedEvent.ownerUserId === activeAgendaOwnerUserId;

    if (!isSameAgendaUndo) {
      if (undoDeleteTimeoutRef.current) {
        clearTimeout(undoDeleteTimeoutRef.current);
        undoDeleteTimeoutRef.current = null;
      }

      setLastDeletedEvent(null);
      showAppToast({
        icon: "information-circle-outline",
        message: "Vuelve a la agenda donde se borró para restaurarlo.",
        title: "Deshacer no disponible",
        variant: "info",
      });
      return;
    }

    const restoredEvent: AgendaEvent = touchAgendaEvent({
      ...lastDeletedEvent.event,
      agendaId: lastDeletedEvent.agendaId ?? undefined,
      deletedAt: undefined,
    });
    const restoredTasks = lastDeletedEvent.tasks.map((task) => ({
      ...task,
      agendaId: lastDeletedEvent.agendaId ?? undefined,
    }));
    const userId = lastDeletedEvent.ownerUserId;

    if (undoDeleteTimeoutRef.current) {
      clearTimeout(undoDeleteTimeoutRef.current);
      undoDeleteTimeoutRef.current = null;
    }

    setLastDeletedEvent(null);
    setEvents((currentEvents) =>
      currentEvents.some((event) => event.id === restoredEvent.id)
        ? currentEvents.map((event) =>
            event.id === restoredEvent.id ? restoredEvent : event,
          )
        : [...currentEvents, restoredEvent],
    );
    setEventTasks((currentTasks) => {
      const currentTaskIds = new Set(currentTasks.map((task) => task.id));
      return [
        ...currentTasks,
        ...restoredTasks.filter((task) => !currentTaskIds.has(task.id)),
      ];
    });
    showAppToast({
      icon: "return-down-back-outline",
      message: restoredEvent.title,
      title: "Evento restaurado",
      variant: "success",
    });
    void playAgendaActionFeedback("success");
    setSyncStatus("Sincronizando...");

    try {
      if (!userId) {
        setSyncStatus("Modo local");
        return;
      }

      await saveSupabaseEvent(restoredEvent, userId, lastDeletedEvent.agendaId);
      await saveSupabaseEventTasks(
        restoredTasks,
        userId,
        lastDeletedEvent.agendaId,
      );
      recordSyncSuccess(["events", "tasks"]);
      void recordSharedAgendaActivity({
        action: "event_restored",
        detail: `${restoredEvent.title} vuelve a estar en la agenda.`,
        entityId: restoredEvent.id,
        entityType: "event",
        metadata: {
          eventTitle: restoredEvent.title,
        },
        title: "Evento restaurado",
      });
    } catch (error) {
      console.warn("No se pudo restaurar el evento en Supabase", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "La restauración queda guardada en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      recordSyncPending(["events", "tasks"]);
    }
  }

  function generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  function duplicateEvent(event: AgendaEvent) {
    if (!canWriteActiveAgenda()) {
      return;
    }

    const newEvent: AgendaEvent = touchAgendaEvent({
      ...event,
      agendaId: activeAgendaId ?? undefined,
      id: generateId(),
      completed: false,
      deletedAt: undefined,
      notificationId: undefined,
    });
    const duplicatedTasks = getTasksForEvent(event.id).map((task, index) => ({
      ...task,
      agendaId: activeAgendaId ?? undefined,
      id: generateId(),
      eventId: newEvent.id,
      completed: false,
      sortOrder: index,
    }));

    setEvents((currentEvents) => [...currentEvents, newEvent]);
    setEventTasks((currentTasks) => [...currentTasks, ...duplicatedTasks]);
    void playAgendaActionFeedback("light");
    showAppToast({
      icon: "copy-outline",
      message: newEvent.title,
      title: "Evento duplicado",
      variant: "success",
    });
    setSyncStatus("Sincronizando...");

    const userId = activeAgendaOwnerUserId;
    if (!userId) {
      setSyncStatus("Modo local");
      return;
    }

    scheduleEventNotification(newEvent, getCategoryForEvent(newEvent)).then(
      async (notificationId) => {
        const eventWithNotification = { ...newEvent, notificationId };
        setEvents((current) =>
          current.map((eventItem) =>
            eventItem.id === newEvent.id ? eventWithNotification : eventItem,
          ),
        );

        try {
          await saveSupabaseEvent(eventWithNotification, userId, activeAgendaId);
          await saveSupabaseEventTasks(
            duplicatedTasks,
            userId,
            activeAgendaId,
          );
          recordSyncSuccess(["events", "tasks"]);
          void recordSharedAgendaActivity({
            action: "event_created",
            detail: `${eventWithNotification.title} se ha duplicado.`,
            entityId: eventWithNotification.id,
            entityType: "event",
            metadata: {
              eventTitle: eventWithNotification.title,
              sourceEventId: event.id,
              taskCount: duplicatedTasks.length,
            },
            title: "Evento duplicado",
          });
        } catch (error) {
          console.warn("No se pudo duplicar el evento en Supabase", error);
          showAppToast({
            icon: "cloud-offline-outline",
            message: "El duplicado queda guardado en local.",
            title: "Sin conexión con la nube",
            variant: "warning",
          });
          recordSyncPending(["events", "tasks"]);
        }
      },
    ).catch(() => {
        showAppToast({
          icon: "cloud-offline-outline",
          message: "No se pudo programar el aviso, pero el evento se creó.",
          title: "Aviso no programado",
          variant: "warning",
        });
        recordSyncPending(["events", "tasks"]);
    });
  }

  async function toggleEventTaskCompleted(taskId: string) {
    if (!canWriteActiveAgenda()) {
      return;
    }

    const currentTask = eventTasks.find((task) => task.id === taskId);

    if (!currentTask) {
      return;
    }

    const updatedTask = {
      ...currentTask,
      agendaId: activeAgendaId ?? undefined,
      completed: !currentTask.completed,
    };
    const userId = activeAgendaOwnerUserId;

    if (Platform.OS !== "web") {
      void Haptics.selectionAsync().catch(() => undefined);
    }

    setEventTasks((currentTasks) =>
      currentTasks.map((task) => (task.id === taskId ? updatedTask : task)),
    );
    setSyncStatus("Sincronizando...");

    try {
      if (!userId) {
        setSyncStatus("Modo local");
        return;
      }

      await saveSupabaseEventTasks([updatedTask], userId, activeAgendaId);
      recordSyncSuccess(["tasks"]);
    } catch (error) {
      console.warn("No se pudo guardar la tarea en Supabase", error);
      recordSyncPending(["tasks"]);
    }
  }

  async function toggleEventCompleted(eventId: string) {
    if (!canWriteActiveAgenda()) {
      return;
    }

    const current = events.find((event) => event.id === eventId);

    if (!current) {
      return;
    }

    const nextCompleted = !current.completed;
    void playCompletionFeedback(nextCompleted);

    const draft: AgendaEvent = { ...current, completed: nextCompleted };

    await cancelEventNotification(current.notificationId);

    let notificationId: string | undefined;
    if (!nextCompleted) {
      notificationId = await scheduleEventNotification(
        draft,
        getCategoryForEvent(draft),
      );
    }

    const updated: AgendaEvent = touchAgendaEvent({
      ...draft,
      agendaId: activeAgendaId ?? undefined,
      notificationId: nextCompleted ? undefined : notificationId,
    });

    const userId = activeAgendaOwnerUserId;

    setEvents((currentEvents) =>
      currentEvents.map((event) => (event.id === eventId ? updated : event)),
    );
    showAppToast({
      icon: nextCompleted ? "checkmark-circle-outline" : "refresh-outline",
      message: updated.title,
      title: nextCompleted ? "Evento completado" : "Evento reabierto",
      variant: nextCompleted ? "success" : "info",
    });
    setSyncStatus("Sincronizando...");

    try {
      if (!userId) {
        setSyncStatus("Modo local");
        return;
      }

      await saveSupabaseEvent(updated, userId, activeAgendaId);
      recordSyncSuccess(["events"]);
      void recordSharedAgendaActivity({
        action: nextCompleted ? "event_completed" : "event_reopened",
        detail: `${updated.title} se ha ${
          nextCompleted ? "completado" : "reabierto"
        }.`,
        entityId: updated.id,
        entityType: "event",
        metadata: {
          completed: nextCompleted,
          eventTitle: updated.title,
        },
        title: nextCompleted ? "Evento completado" : "Evento reabierto",
      });
    } catch (error) {
      console.warn("No se pudo guardar el evento en Supabase", error);
      showAppToast({
        icon: "cloud-offline-outline",
        message: "El cambio queda guardado en local.",
        title: "Sin conexión con la nube",
        variant: "warning",
      });
      recordSyncPending(["events"]);
    }
  }

  if (!hasLoadedSession) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.authLoadingContainer}>
          <View style={styles.authLoadingIcon}>
            <Ionicons name="calendar" size={48} color={primaryIconColor} />
          </View>
          <Text style={styles.authLoadingText}>Agenda</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!session) {
    const isLogin = authMode === "login";
    const primaryAction = isLogin ? signIn : signUp;
    const primaryButtonText = isAuthLoading
      ? (isLogin ? "Entrando..." : "Creando cuenta...")
      : (isLogin ? "Entrar" : "Crear cuenta");
    const authNoticePalette = authNotice
      ? getAuthNoticePalette(authNotice.variant, isDark)
      : null;

    return (
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.authContainer}
        >
          <ScrollView
            contentContainerStyle={styles.authScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Header con Logo */}
            <View style={styles.authHeader}>
              <View style={styles.authLogoContainer}>
                <Ionicons name="calendar" size={40} color={primaryIconColor} />
              </View>
              <Text style={styles.authBrand}>Agenda</Text>
              <Text style={styles.authTagline}>
                Tu planning semanal, siempre contigo
              </Text>
            </View>

            {/* Toggle entre Login/Register */}
            <View style={styles.authToggle}>
              <Pressable
                onPress={() => switchAuthMode("login")}
                style={[
                  styles.authToggleButton,
                  isLogin && styles.authToggleButtonActive,
                ]}
              >
                <Text
                  style={[
                    styles.authToggleText,
                    isLogin && styles.authToggleTextActive,
                  ]}
                >
                  Iniciar sesión
                </Text>
              </Pressable>
              <Pressable
                onPress={() => switchAuthMode("register")}
                style={[
                  styles.authToggleButton,
                  !isLogin && styles.authToggleButtonActive,
                ]}
              >
                <Text
                  style={[
                    styles.authToggleText,
                    !isLogin && styles.authToggleTextActive,
                  ]}
                >
                  Crear cuenta
                </Text>
              </Pressable>
            </View>

            {/* Formulario */}
            <View style={styles.authForm}>
              {/* Correo */}
              <View style={styles.authInputGroup}>
                <Text style={styles.authInputLabel}>Correo</Text>
                <View
                  style={[
                    styles.authInputContainer,
                    authFieldErrors.email && styles.authInputContainerError,
                  ]}
                >
                  <Ionicons
                    name="mail-outline"
                    size={20}
                    color={authFieldErrors.email ? "#B42318" : "#9CA3AF"}
                    style={styles.authInputIcon}
                  />
                  <TextInput
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isAuthLoading}
                    keyboardType="email-address"
                    onChangeText={(text) => {
                      setAuthEmail(text);
                      setConfirmationEmail("");
                      setAuthError("");
                      setAuthNotice(null);
                      if (authFieldErrors.email) {
                        setAuthFieldErrors((prev) => ({ ...prev, email: undefined }));
                      }
                    }}
                    placeholder="tu@correo.com"
                    placeholderTextColor="#9CA3AF"
                    returnKeyType="next"
                    style={styles.authInput}
                    textContentType="emailAddress"
                    value={authEmail}
                  />
                </View>
                {authFieldErrors.email ? (
                  <Text style={styles.authInputError}>{authFieldErrors.email}</Text>
                ) : null}
              </View>

              {/* Contraseña */}
              <View style={styles.authInputGroup}>
                <Text style={styles.authInputLabel}>Contraseña</Text>
                <View
                  style={[
                    styles.authInputContainer,
                    authFieldErrors.password && styles.authInputContainerError,
                  ]}
                >
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color={authFieldErrors.password ? "#B42318" : "#9CA3AF"}
                    style={styles.authInputIcon}
                  />
                  <TextInput
                    editable={!isAuthLoading}
                    onChangeText={(text) => {
                      setAuthPassword(text);
                      setAuthError("");
                      setAuthNotice(null);
                      if (authFieldErrors.password) {
                        setAuthFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    placeholder="Mínimo 6 caracteres"
                    placeholderTextColor="#9CA3AF"
                    returnKeyType={isLogin ? "done" : "next"}
                    secureTextEntry={!showPassword}
                    style={styles.authInput}
                    textContentType={isLogin ? "password" : "newPassword"}
                    value={authPassword}
                  />
                  <Pressable
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.authInputEye}
                  >
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={20}
                      color="#9CA3AF"
                    />
                  </Pressable>
                </View>
                {authFieldErrors.password ? (
                  <Text style={styles.authInputError}>{authFieldErrors.password}</Text>
                ) : null}
              </View>

              {/* Confirmar contraseña (solo registro) */}
              {!isLogin && (
                <View style={styles.authInputGroup}>
                  <Text style={styles.authInputLabel}>Confirmar contraseña</Text>
                  <View
                    style={[
                      styles.authInputContainer,
                      authFieldErrors.confirmPassword && styles.authInputContainerError,
                    ]}
                  >
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={20}
                      color={authFieldErrors.confirmPassword ? "#B42318" : "#9CA3AF"}
                      style={styles.authInputIcon}
                    />
                    <TextInput
                      editable={!isAuthLoading}
                      onChangeText={(text) => {
                        setAuthConfirmPassword(text);
                        setAuthError("");
                        setAuthNotice(null);
                        if (authFieldErrors.confirmPassword) {
                          setAuthFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                        }
                      }}
                      placeholder="Repite tu contraseña"
                      placeholderTextColor="#9CA3AF"
                      returnKeyType="done"
                      secureTextEntry={!showConfirmPassword}
                      style={styles.authInput}
                      textContentType="newPassword"
                      value={authConfirmPassword}
                    />
                    <Pressable
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                      style={styles.authInputEye}
                    >
                      <Ionicons
                        name={showConfirmPassword ? "eye-off-outline" : "eye-outline"}
                        size={20}
                        color="#9CA3AF"
                      />
                    </Pressable>
                  </View>
                  {authFieldErrors.confirmPassword ? (
                    <Text style={styles.authInputError}>{authFieldErrors.confirmPassword}</Text>
                  ) : null}
                </View>
              )}

              {authNotice && authNoticePalette ? (
                <View
                  style={[
                    styles.authNoticeContainer,
                    {
                      backgroundColor: authNoticePalette.backgroundColor,
                      borderColor: authNoticePalette.borderColor,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.authNoticeIconWrap,
                      {
                        backgroundColor:
                          authNoticePalette.iconBackgroundColor,
                      },
                    ]}
                  >
                    <Ionicons
                      name={authNotice.icon}
                      size={19}
                      color={authNoticePalette.iconColor}
                    />
                  </View>
                  <View style={styles.authNoticeTextBlock}>
                    <Text
                      style={[
                        styles.authNoticeTitle,
                        { color: authNoticePalette.titleColor },
                      ]}
                    >
                      {authNotice.title}
                    </Text>
                    <Text
                      style={[
                        styles.authNoticeText,
                        { color: authNoticePalette.messageColor },
                      ]}
                    >
                      {authNotice.message}
                    </Text>
                    {authNotice.action === "resend-confirmation" ? (
                      <Pressable
                        disabled={isResendingConfirmation}
                        style={[
                          styles.authNoticeActionButton,
                          isResendingConfirmation &&
                            styles.authNoticeActionButtonDisabled,
                        ]}
                        onPress={resendConfirmationEmail}
                      >
                        <Text style={styles.authNoticeActionText}>
                          {isResendingConfirmation
                            ? "Enviando..."
                            : "Reenviar correo"}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ) : null}

              {/* Error general */}
              {authError ? (
                <View style={styles.authErrorContainer}>
                  <Ionicons name="alert-circle" size={18} color="#B42318" />
                  <Text style={styles.authErrorText}>{authError}</Text>
                </View>
              ) : null}

              {/* Botón principal */}
              <Pressable
                disabled={isAuthLoading}
                onPress={primaryAction}
                style={({ pressed }) => [
                  styles.authPrimaryButton,
                  pressed && styles.authPrimaryButtonPressed,
                  isAuthLoading && styles.authPrimaryButtonDisabled,
                ]}
              >
                <Text style={styles.authPrimaryButtonText}>{primaryButtonText}</Text>
              </Pressable>

              {/* Info adicional */}
              <Text style={styles.authInfoText}>
                {isLogin
                  ? "¿No tienes cuenta? Pulsa 'Crear cuenta' arriba"
                  : "¿Ya tienes cuenta? Pulsa 'Iniciar sesión' arriba"}
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  const quickDragTargetZone =
    quickDrag?.mode !== "day" ||
    quickDrag.targetIndex === null ||
    quickDrag.targetIndex === undefined
      ? null
      : quickDropZonesRef.current.find(
          (zone) => zone.index === quickDrag.targetIndex,
        ) ?? null;
  const quickDragHourTargetZone =
    quickDrag?.mode !== "hour" ||
    quickDrag.targetHour === null ||
    quickDrag.targetHour === undefined
      ? null
      : timelineDropZonesRef.current.find(
          (zone) => zone.hour === quickDrag.targetHour,
        ) ?? null;

  return (
    <AgendaStylesContext.Provider value={styles}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          ref={agendaScrollRef}
          contentContainerStyle={styles.content}
          scrollEnabled={!quickDrag}
          showsVerticalScrollIndicator={false}
        >
        <View style={styles.header}>
          <View style={styles.headerTitleBlock}>
            <Text style={styles.kicker}>
              {isSummaryScreen
                ? `${activityWeekCompletionPercent}% completado esta semana`
                : `${pendingWeekEvents} pendientes esta semana`}
            </Text>
            <Text style={styles.title} numberOfLines={1}>
              {isSummaryScreen ? "Resumen" : "Tu agenda"}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <View>
              <Pressable
                accessibilityLabel="Estado de sincronización"
                accessibilityRole="button"
                accessibilityState={{ expanded: isSyncTooltipVisible }}
                hitSlop={6}
                style={styles.syncIconButton}
                onPress={() => setIsSyncTooltipVisible(!isSyncTooltipVisible)}
              >
                <Ionicons
                  name={syncIconName}
                  size={20}
                  color={syncIconColor}
                />
              </Pressable>

              {isSyncTooltipVisible && (
                <Pressable
                  style={styles.syncTooltipOverlay}
                  onPress={closeSyncTooltip}
                >
                  <Animated.View
                    style={[
                      styles.syncTooltip,
                      {
                        opacity: syncTooltipOpacity,
                        transform: [{ scale: syncTooltipScale }],
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.syncTooltipDot,
                        { backgroundColor: syncIconColor },
                      ]}
                    />
                    <View style={styles.syncTooltipTextBlock}>
                      <Text style={styles.syncTooltipText}>
                        {syncDisplayStatus}
                      </Text>
                      <Text style={styles.syncTooltipHint} numberOfLines={2}>
                        {syncDisplayHint}
                      </Text>
                      {hasPendingSync ? (
                        <View style={styles.syncPendingList}>
                          {pendingSyncItems.map((item) => (
                            <View key={item.area} style={styles.syncPendingItem}>
                              <Text style={styles.syncPendingLabel}>
                                {item.label}
                              </Text>
                              <Text style={styles.syncPendingCount}>
                                {item.count}
                              </Text>
                            </View>
                          ))}
                        </View>
                      ) : null}
                      {hasPendingSync && session ? (
                        <Pressable
                          accessibilityLabel="Reintentar sincronización"
                          accessibilityRole="button"
                          accessibilityState={{ disabled: isRetryingSync }}
                          disabled={isRetryingSync}
                          onPress={() => {
                            void retryPendingSync();
                          }}
                          style={[
                            styles.syncRetryButton,
                            isRetryingSync && styles.syncRetryButtonDisabled,
                          ]}
                        >
                          <Ionicons
                            name="refresh-outline"
                            size={14}
                            color="#FFFFFF"
                          />
                          <Text style={styles.syncRetryButtonText}>
                            {isRetryingSync ? "Subiendo..." : "Reintentar"}
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </Animated.View>
                </Pressable>
              )}
            </View>
            <Pressable
              accessibilityLabel="Cerrar sesión"
              accessibilityRole="button"
              hitSlop={6}
              style={styles.iconHeaderButton}
              onPress={confirmSignOut}
            >
              <Ionicons name="log-out-outline" size={20} color={primaryIconColor} />
            </Pressable>
          </View>
        </View>

        {!isSummaryScreen && agendaScopes.length > 1 ? (
          <View style={styles.agendaScopePanel}>
            <View style={styles.agendaScopePanelHeader}>
              <Text style={styles.agendaScopePanelLabel}>Agenda seleccionada</Text>
              <View
                style={[
                  styles.agendaScopePanelBadge,
                  !canEditActiveAgenda &&
                    styles.agendaScopePanelBadgeReadOnly,
                ]}
              >
                <Ionicons
                  name={getAgendaScopeIcon(activeAgendaScope)}
                  size={12}
                  color={
                    canEditActiveAgenda
                      ? activeAgendaScope.color
                      : "#B42318"
                  }
                />
                <Text
                  style={[
                    styles.agendaScopePanelBadgeText,
                    !canEditActiveAgenda &&
                      styles.agendaScopePanelBadgeTextReadOnly,
                  ]}
                  numberOfLines={1}
                >
                  {getAgendaScopeRoleLabel(activeAgendaScope)}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.activeAgendaScopeCard,
                !canEditActiveAgenda && styles.activeAgendaScopeCardReadOnly,
              ]}
            >
              <View
                style={[
                  styles.activeAgendaScopeIcon,
                  { backgroundColor: activeAgendaScope.color },
                ]}
              >
                <Ionicons
                  name={getAgendaScopeIcon(activeAgendaScope)}
                  size={22}
                  color="#FFFFFF"
                />
              </View>
              <View style={styles.activeAgendaScopeTextBlock}>
                <Text style={styles.activeAgendaScopeKicker}>
                  {activeAgendaScopeKicker}
                </Text>
                <Text style={styles.activeAgendaScopeTitle} numberOfLines={1}>
                  {activeAgendaScope.label}
                </Text>
                <Text
                  style={styles.activeAgendaScopeDescription}
                  numberOfLines={2}
                >
                  {activeAgendaDestinationLabel}
                </Text>
                <View style={styles.activeAgendaScopePillRow}>
                  <View style={styles.activeAgendaScopePill}>
                    <Ionicons
                      name={canEditActiveAgenda ? "create-outline" : "eye-outline"}
                      size={13}
                      color={
                        canEditActiveAgenda
                          ? isDark
                            ? "#9FE3D3"
                            : "#27675C"
                          : isDark
                            ? "#FDA4AF"
                            : "#B42318"
                      }
                    />
                    <Text
                      style={[
                        styles.activeAgendaScopePillText,
                        !canEditActiveAgenda &&
                          styles.activeAgendaScopePillTextReadOnly,
                      ]}
                      numberOfLines={1}
                    >
                      {getAgendaScopeRoleLabel(activeAgendaScope)}
                    </Text>
                  </View>
                  <View style={styles.activeAgendaScopePill}>
                    <Ionicons
                      name={
                        activeAgendaScope.role === "personal"
                          ? "person-outline"
                          : "people-outline"
                      }
                      size={13}
                      color={isDark ? "#CBD5E1" : "#4B5563"}
                    />
                    <Text
                      style={styles.activeAgendaScopePillText}
                      numberOfLines={1}
                    >
                      {activeAgendaMembersLabel}
                    </Text>
                  </View>
                </View>
              </View>
              {activeAgendaScope.role === "owner" ? (
                <Pressable
                  accessibilityLabel="Gestionar agenda compartida"
                  accessibilityRole="button"
                  style={styles.activeAgendaScopeManageButton}
                  onPress={() => {
                    router.push("/settings/sharing");
                  }}
                >
                  <Ionicons
                    name="settings-outline"
                    size={16}
                    color={primaryIconColor}
                  />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              contentContainerStyle={styles.agendaScopeContent}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              {agendaScopes.map((scope) => {
                const isSelected = activeAgendaScope.id === scope.id;
                const scopeMeta = getAgendaScopeMeta(scope);
                const scopeIcon = getAgendaScopeIcon(scope);

                return (
                  <Pressable
                    accessibilityLabel={`Abrir ${scope.label}. ${scopeMeta}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    key={scope.id}
                    style={[
                      styles.agendaScopeChip,
                      isSelected && styles.agendaScopeChipSelected,
                    ]}
                    onPress={() => selectAgendaScope(scope)}
                  >
                    <View
                      style={[
                        styles.agendaScopeDot,
                        { backgroundColor: scope.color },
                      ]}
                    >
                      <Ionicons
                        name={scopeIcon}
                        size={14}
                        color="#FFFFFF"
                      />
                    </View>
                    <View style={styles.agendaScopeTextBlock}>
                      <Text
                        style={[
                          styles.agendaScopeTitle,
                          isSelected && styles.agendaScopeTitleSelected,
                        ]}
                        numberOfLines={1}
                      >
                        {scope.label}
                      </Text>
                      <Text
                        style={[
                          styles.agendaScopeMeta,
                          isSelected && styles.agendaScopeMetaSelected,
                          !scope.canEdit &&
                            scope.role !== "personal" &&
                            styles.agendaScopeMetaReadOnly,
                          isSelected &&
                            !scope.canEdit &&
                            scope.role !== "personal" &&
                            styles.agendaScopeMetaSelected,
                        ]}
                        numberOfLines={1}
                      >
                        {scopeMeta}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
              {isLoadingAgendaScopes ? (
                <View style={styles.agendaScopeLoadingChip}>
                  <Ionicons
                    name="sync-outline"
                    size={15}
                    color={mutedIconColor}
                  />
                  <Text style={styles.agendaScopeLoadingText}>
                    Cargando
                  </Text>
                </View>
              ) : null}
            </ScrollView>
          </View>
        ) : null}

        {isSummaryScreen ? (
          <View style={styles.summaryHero}>
            <View style={styles.summaryHeroIcon}>
              <Ionicons name="analytics-outline" size={22} color="#FFFFFF" />
            </View>
            <View style={styles.summaryHeroTextBlock}>
              <Text style={styles.summaryHeroTitle}>Semana en foco</Text>
              <Text style={styles.summaryHeroText} numberOfLines={2}>
                {formatWeekRange(currentWeekStart)} · {allWeekOccurrences.length}{" "}
                {allWeekOccurrences.length === 1 ? "plan" : "planes"} ·{" "}
                {activeHabits.length} hábitos activos
              </Text>
            </View>
          </View>
        ) : null}

        {!isSummaryScreen ? (
          <>
        <View style={styles.todayHero}>
          <View style={styles.todayHeroHeader}>
            <View style={styles.todayHeroTitleBlock}>
              <View style={styles.todayHeroKickerRow}>
                <Text style={styles.sectionLabel}>Hoy</Text>
                <View style={styles.todayWeekBadge}>
                  <Ionicons
                    name="calendar-number-outline"
                    size={13}
                    color={primaryIconColor}
                  />
                  <Text style={styles.todayWeekBadgeText} numberOfLines={1}>
                    {selectedWeekContextLabel}
                  </Text>
                </View>
              </View>
              <Text style={styles.todayHeroTitle}>
                {FULL_DATE_FORMATTER.format(currentTime)}
              </Text>
              <Text style={styles.todayHeroSummary} numberOfLines={1}>
                {todaySummaryLabel}
              </Text>
            </View>
            <View style={styles.todayHeroBadges}>
              {overdueReminderCount > 0 ? (
                <View style={styles.todayOverdueBadge}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={14}
                    color="#B42318"
                  />
                  <Text style={styles.todayOverdueText}>
                    {overdueReminderCount}{" "}
                    {overdueReminderCount === 1 ? "atrasado" : "atrasados"}
                  </Text>
                </View>
              ) : null}
              <View style={styles.todayProgressBadge}>
                <Text style={styles.todayProgressValue}>
                  {todayCompletionPercent}%
                </Text>
                <Text style={styles.todayProgressLabel}>Hecho</Text>
              </View>
            </View>
          </View>

          <Pressable
            accessibilityLabel={
              nextTodayOccurrence
                ? "Abrir próximo evento de hoy"
                : canEditActiveAgenda
                  ? "Crear evento para hoy"
                  : "Agenda compartida de solo lectura"
            }
            accessibilityRole="button"
            style={styles.todayNextCard}
            onPress={() =>
              nextTodayOccurrence
                ? openEventDetail(
                    nextTodayOccurrence.event,
                    nextTodayOccurrence.occurrenceDate,
                  )
                : openNewEventModal(currentTime)
            }
          >
            <View
              style={[
                styles.todayNextIcon,
                {
                  backgroundColor:
                    nextTodayOccurrence?.event.color ?? "#3D8B7D",
                },
              ]}
            >
              <Ionicons
                name={
                  nextTodayOccurrence
                    ? getCategoryForEvent(nextTodayOccurrence.event).icon
                    : "sparkles-outline"
                }
                size={20}
                color="#FFFFFF"
              />
            </View>

            <View style={styles.todayNextBody}>
              <Text style={styles.todayNextKicker}>
                {nextTodayOccurrence
                  ? "Próximo evento"
                  : canEditActiveAgenda
                    ? "Agenda limpia"
                    : "Solo ver"}
              </Text>
              <Text style={styles.todayNextTitle} numberOfLines={1}>
                {nextTodayOccurrence?.event.title ?? "No hay planes para hoy"}
              </Text>
              <Text style={styles.todayNextMeta} numberOfLines={1}>
                {nextTodayOccurrence
                  ? `${nextTodayOccurrence.event.startTime} · ${
                      getCategoryForEvent(nextTodayOccurrence.event).label
                    }${
                      nextTodayOccurrence.event.location
                        ? ` · ${nextTodayOccurrence.event.location}`
                        : ""
                    }`
                  : canEditActiveAgenda
                    ? "Toca para crear uno en segundos"
                    : "Cuando haya planes aparecerán aquí"}
              </Text>
            </View>

            <View
              style={[
                styles.todayTimingBadge,
                todayReminderInfo && {
                  backgroundColor: isDark
                    ? "rgba(255,255,255,0.08)"
                    : todayReminderInfo.tone,
                  borderColor: todayReminderInfo.color,
                },
              ]}
            >
              <Ionicons
                name={todayReminderInfo?.icon ?? "add-circle-outline"}
                size={14}
                color={todayReminderInfo?.color ?? primaryIconColor}
              />
              <Text
                style={[
                  styles.todayTimingText,
                  todayReminderInfo && { color: todayReminderInfo.color },
                ]}
                numberOfLines={2}
              >
                {todayReminderInfo
                  ? getReminderBadgeLabel(todayReminderInfo)
                  : canEditActiveAgenda
                    ? "Crear"
                    : "Ver"}
              </Text>
            </View>
          </Pressable>

          <View style={styles.todayStatsRow}>
            <View style={styles.todayStatCard}>
              <Text style={styles.todayStatValue}>{todayPendingEvents}</Text>
              <Text style={styles.todayStatLabel}>Pendientes</Text>
            </View>
            <View style={styles.todayStatCard}>
              <Text style={styles.todayStatValue}>{todayCompletedEvents}</Text>
              <Text style={styles.todayStatLabel}>Completados</Text>
            </View>
            <View style={styles.todayStatCard}>
              <Text style={styles.todayStatValue}>
                {todayOccurrences.length}
              </Text>
              <Text style={styles.todayStatLabel}>Planes</Text>
            </View>
          </View>

          <View style={styles.todayProgressTrack}>
            <View
              style={[
                styles.todayProgressFill,
                { width: `${todayCompletionPercent}%` },
              ]}
            />
          </View>
        </View>

        <View style={styles.homeActionRow}>
          <Pressable
            accessibilityLabel={
              canEditActiveAgenda
                ? "Crear evento"
                : "Agenda compartida de solo lectura"
            }
            accessibilityRole="button"
            style={[
              styles.homeActionButton,
              styles.homeActionButtonPrimary,
              !canEditActiveAgenda && styles.homeActionButtonReadOnly,
            ]}
            onPress={() => openNewEventModal(selectedDay.date)}
          >
            <View
              style={[
                styles.homeActionIcon,
                !canEditActiveAgenda && styles.homeActionIconReadOnly,
              ]}
            >
              <Ionicons
                name={canEditActiveAgenda ? "add" : "lock-closed-outline"}
                size={20}
                color="#FFFFFF"
              />
            </View>
            <View style={styles.homeActionTextBlock}>
              <Text
                style={[
                  styles.homeActionButtonText,
                  styles.homeActionButtonTextPrimary,
                ]}
                numberOfLines={1}
              >
                {canEditActiveAgenda ? "Nuevo" : "Solo ver"}
              </Text>
              <Text
                style={[
                  styles.homeActionButtonMeta,
                  styles.homeActionButtonMetaPrimary,
                ]}
                numberOfLines={1}
              >
                {canEditActiveAgenda
                  ? `${selectedDay.label} ${selectedDay.date.getDate()}`
                  : "Sin permiso"}
              </Text>
            </View>
          </Pressable>

          <Pressable
            accessibilityLabel="Buscar y filtrar eventos"
            accessibilityRole="button"
            accessibilityState={{ expanded: isFiltersExpanded }}
            style={styles.homeActionButton}
            onPress={() => openSearchPanel()}
          >
            <Ionicons
              name={hasActiveFilters ? "options-outline" : "search-outline"}
              size={19}
              color={primaryIconColor}
            />
            <View style={styles.homeActionTextBlock}>
              <Text style={styles.homeActionButtonText} numberOfLines={1}>
                {hasActiveFilters ? "Filtros" : "Buscar"}
              </Text>
              <Text style={styles.homeActionButtonMeta} numberOfLines={1}>
                {hasActiveFilters
                  ? filtersTriggerSubtitle
                  : `${upcomingEvents.length} próximos`}
              </Text>
            </View>
          </Pressable>

          <Pressable
            accessibilityLabel="Abrir calendario mensual"
            accessibilityRole="button"
            style={styles.homeActionButton}
            onPress={openCalendar}
          >
            <Ionicons name="calendar-outline" size={19} color={primaryIconColor} />
            <View style={styles.homeActionTextBlock}>
              <Text style={styles.homeActionButtonText} numberOfLines={1}>
                Mes
              </Text>
              <Text style={styles.homeActionButtonMeta} numberOfLines={1}>
                Saltar
              </Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.weekControls}>
          <Pressable
            accessibilityHint="Abre un calendario para saltar a cualquier día"
            accessibilityLabel={`Resumen de ${selectedMonthLabel}: ${selectedMonthEvents.length} planes. Abrir calendario`}
            accessibilityRole="button"
            style={styles.weekSummary}
            onPress={openCalendar}
          >
            <Text style={styles.weekSummaryValue}>
              {selectedMonthEvents.length} planes este mes
            </Text>
            <Text style={styles.weekSummaryProgress}>
              {selectedMonthPendingEvents} pendientes ·{" "}
              {selectedMonthCompletedEvents} completados
            </Text>
          </Pressable>
        </View>
          </>
        ) : null}

        {isSummaryScreen ? (
          <View style={styles.summaryWeekBlock}>
          <View style={styles.summaryWeekNavigator}>
            <Pressable
              accessibilityLabel="Semana anterior"
              accessibilityRole="button"
              style={styles.summaryWeekArrow}
              onPress={() => moveSummaryWeek(-1)}
            >
              <Ionicons name="chevron-back" size={21} color={primaryIconColor} />
            </Pressable>
            <Pressable
              accessibilityHint="Abre el selector rápido de mes y año"
              accessibilityLabel={`Saltar de semana. Actual: ${selectedWeekContextLabel}`}
              accessibilityRole="button"
              accessibilityState={{ expanded: isSummaryWeekPickerVisible }}
              style={styles.summaryWeekCenter}
              onPress={() => {
                setIsSummaryWeekPickerVisible((isVisible) => !isVisible);
                void playAgendaActionFeedback("selection");
              }}
            >
              <Text style={styles.summaryWeekLabel}>Semana</Text>
              <Text style={styles.summaryWeekTitle} numberOfLines={1}>
                {selectedWeekContextLabel}
              </Text>
              <Text style={styles.summaryWeekMeta} numberOfLines={1}>
                {allWeekOccurrences.length} planes · {habitWeekStats.completed}{" "}
                hábitos hechos
              </Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Semana siguiente"
              accessibilityRole="button"
              style={styles.summaryWeekArrow}
              onPress={() => moveSummaryWeek(1)}
            >
              <Ionicons
                name="chevron-forward"
                size={21}
                color={primaryIconColor}
              />
            </Pressable>
          </View>
          {weekOffset !== 0 ? (
            <Pressable
              accessibilityLabel="Volver a esta semana"
              accessibilityRole="button"
              style={styles.summaryWeekTodayButton}
              onPress={goToToday}
            >
              <Ionicons name="locate-outline" size={15} color={primaryIconColor} />
              <Text style={styles.summaryWeekTodayText}>Esta semana</Text>
            </Pressable>
          ) : null}
          </View>
        ) : (
        <>
        <View
          style={styles.dayStripHeader}
          onLayout={(event) => {
            agendaDaySectionYRef.current = event.nativeEvent.layout.y;

            if (pendingAgendaJumpScrollRef.current) {
              pendingAgendaJumpScrollRef.current = false;
              scrollToAgendaDaySection();
            }
          }}
        >
          <Animated.Text
            style={[
              styles.dayStripMonthLabel,
              {
                color: primaryIconColor,
                transform: [{ translateY: dayStripMonthTranslateY }],
              },
            ]}
            numberOfLines={1}
          >
            {visibleDayStripMonthLabel}
          </Animated.Text>
          {isDayStripReturnVisible ? (
            <Pressable
              accessibilityLabel="Ir al día seleccionado"
              accessibilityRole="button"
              hitSlop={6}
              style={styles.dayStripReturnButton}
              onPress={returnToSelectedDayStripWeek}
            >
              <Ionicons name="locate-outline" size={18} color={primaryIconColor} />
              <Text
                style={[
                  styles.dayStripReturnButtonText,
                  { color: primaryIconColor },
                ]}
              >
                Ir al día
              </Text>
            </Pressable>
          ) : null}
        </View>

        <FlatList
          ref={dayStripScrollRef}
          contentContainerStyle={styles.dayStripContent}
          data={dayStripDays}
          getItemLayout={(_data, index) => ({
            index,
            length: dayStripButtonWidth + DAY_STRIP_GAP,
            offset: (dayStripButtonWidth + DAY_STRIP_GAP) * index,
          })}
          horizontal
          initialScrollIndex={selectedWeekDayStripIndex}
          initialNumToRender={21}
          ItemSeparatorComponent={() => <View style={styles.dayStripSeparator} />}
          keyExtractor={(day) => day.dateKey}
          maxToRenderPerBatch={21}
          onLayout={(event) => {
            dayStripViewportWidthRef.current = event.nativeEvent.layout.width;
            const currentOffset = hasInitializedDayStripLayoutRef.current
              ? dayStripScrollOffsetRef.current
              : selectedWeekDayStripOffset;
            hasInitializedDayStripLayoutRef.current = true;
            dayStripScrollOffsetRef.current = currentOffset;
            updateVisibleDayStripMonthLabel(
              currentOffset,
              event.nativeEvent.layout.width,
            );
          }}
          onMomentumScrollEnd={(event) => {
            isDayStripProgrammaticScrollRef.current = false;
            if (dayStripProgrammaticScrollTimeoutRef.current) {
              clearTimeout(dayStripProgrammaticScrollTimeoutRef.current);
              dayStripProgrammaticScrollTimeoutRef.current = null;
            }
            updateVisibleDayStripMonthLabel(
              event.nativeEvent.contentOffset.x,
              event.nativeEvent.layoutMeasurement.width,
            );
          }}
          onScroll={(event) => {
            dayStripScrollOffsetRef.current = event.nativeEvent.contentOffset.x;
            dayStripViewportWidthRef.current =
              event.nativeEvent.layoutMeasurement.width;
            updateVisibleDayStripMonthLabel(
              event.nativeEvent.contentOffset.x,
              event.nativeEvent.layoutMeasurement.width,
            );
          }}
          onScrollEndDrag={(event) => {
            if (!isDayStripProgrammaticScrollRef.current) {
              updateVisibleDayStripMonthLabel(
                event.nativeEvent.contentOffset.x,
                event.nativeEvent.layoutMeasurement.width,
              );
            }
          }}
          removeClippedSubviews={Platform.OS !== "web"}
          renderItem={({ item: day }) => {
            const dayEvents = getVisibleEventsForDate(day.date);
            const isSelected = selectedDay.dateKey === day.dateKey;
            const isToday = isSameDay(day.date, today);

            return (
              <Pressable
                accessibilityLabel={`${FULL_DATE_FORMATTER.format(day.date)}, ${
                  dayEvents.length === 1
                    ? "1 evento"
                    : `${dayEvents.length} eventos`
                }`}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={[
                  styles.dayButton,
                  { width: dayStripButtonWidth },
                  day.startsMonth && styles.dayButtonMonthStart,
                  isSelected && styles.dayButtonSelected,
                ]}
                onPress={() => selectDayFromStrip(day.date)}
              >
                <Text
                  style={[
                    styles.dayLabel,
                    isSelected && styles.dayTextSelected,
                  ]}
                >
                  {day.label}
                </Text>
                <Text
                  style={[
                    styles.dayNumber,
                    isSelected && styles.dayTextSelected,
                  ]}
                >
                  {day.date.getDate()}
                </Text>
                <View
                  style={[
                    styles.eventDot,
                    dayEvents.length > 0 && styles.eventDotActive,
                    isToday && styles.todayDot,
                  ]}
                />
              </Pressable>
            );
          }}
          scrollEventThrottle={64}
          showsHorizontalScrollIndicator={false}
          style={styles.dayStrip}
          updateCellsBatchingPeriod={24}
          windowSize={7}
        />
        </>
        )}

        {!isSummaryScreen ? (
        <View style={styles.focusPanel}>
          {isSelectedDayToday ? (
            <View style={styles.focusFloatingTodayBadge}>
              <Ionicons name="locate-outline" size={12} color="#2F6BFF" />
              <Text style={styles.focusFloatingTodayBadgeText}>Hoy</Text>
            </View>
          ) : null}
          <View style={styles.focusHeader}>
            <View style={styles.focusTitleBlock}>
              <View style={styles.focusKickerRow}>
                <Text style={styles.sectionLabel}>Día seleccionado</Text>
                {isSameDay(selectedDay.date, today) ? (
                  <View style={styles.focusTodayBadge}>
                    <Ionicons name="locate-outline" size={12} color="#3D8B7D" />
                    <Text style={styles.focusTodayBadgeText}>Hoy</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.focusTitle}>
                {selectedDay.label}, {selectedDay.date.getDate()} de{" "}
                {MONTH_FORMATTER.format(selectedDay.date)}
              </Text>
            </View>
            <View style={styles.focusActions}>
              <Pressable
                accessibilityLabel="Volver a hoy"
                accessibilityRole="button"
                accessibilityState={{ disabled: isSelectedDayToday }}
                disabled={isSelectedDayToday}
                style={[
                  styles.todaySmallButton,
                  isSelectedDayToday && styles.todaySmallButtonDisabled,
                ]}
                onPress={goToToday}
              >
                <Ionicons
                  name="locate-outline"
                  size={15}
                  color={isSelectedDayToday ? mutedIconColor : primaryIconColor}
                />
                <Text
                  style={[
                    styles.todaySmallButtonText,
                    isSelectedDayToday && styles.todaySmallButtonTextDisabled,
                  ]}
                >
                  Hoy
                </Text>
              </Pressable>
              <Pressable
                accessibilityLabel={
                  isDayOrganizeMode
                    ? "Terminar modo mover eventos"
                    : "Activar modo mover eventos"
                }
                accessibilityRole="button"
                accessibilityState={{ disabled: !canOrganizeSelectedDay }}
                disabled={!canOrganizeSelectedDay}
                style={[
                  styles.dayOrganizeButton,
                  isDayOrganizeMode && styles.dayOrganizeButtonActive,
                  !canOrganizeSelectedDay && styles.dayOrganizeButtonDisabled,
                ]}
                onPress={toggleDayOrganizeMode}
              >
                <Ionicons
                  name={
                    isDayOrganizeMode
                      ? "checkmark-outline"
                      : "swap-vertical-outline"
                  }
                  size={17}
                  color={
                    isDayOrganizeMode
                      ? "#FFFFFF"
                      : canOrganizeSelectedDay
                        ? primaryIconColor
                        : mutedIconColor
                  }
                />
                <Text
                  style={[
                    styles.dayOrganizeButtonText,
                    isDayOrganizeMode &&
                      styles.dayOrganizeButtonTextActive,
                    !canOrganizeSelectedDay &&
                      styles.dayOrganizeButtonTextDisabled,
                  ]}
                >
                  {isDayOrganizeMode ? "Listo" : "Mover"}
                </Text>
              </Pressable>
              <Pressable
                accessibilityLabel={
                  canEditActiveAgenda
                    ? "Crear evento para el día seleccionado"
                    : "Agenda compartida de solo lectura"
                }
                style={[
                  styles.smallAddButton,
                  !canEditActiveAgenda && styles.smallAddButtonReadOnly,
                ]}
                onPress={() => openNewEventModal(selectedDay.date)}
              >
                <Ionicons
                  name={canEditActiveAgenda ? "add" : "lock-closed-outline"}
                  size={canEditActiveAgenda ? 24 : 21}
                  color="#FFFFFF"
                />
              </Pressable>
            </View>
          </View>

          {selectedDay.events.length > 0 ? (
            <View style={styles.dayViewModeSwitch}>
              {(
                [
                  { label: "Completa", value: "complete" },
                  { label: "Compacta", value: "compact" },
                ] as { label: string; value: AgendaDayViewMode }[]
              ).map((option) => {
                const isActive = agendaDayViewMode === option.value;

                return (
                  <Pressable
                    key={option.value}
                    accessibilityLabel={`Vista ${option.label}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isActive }}
                    style={[
                      styles.dayViewModeButton,
                      isActive && styles.dayViewModeButtonActive,
                    ]}
                    onPress={() => {
                      if (isActive) {
                        return;
                      }

                      setAgendaDayViewMode(option.value);
                      void playAgendaActionFeedback("selection");
                    }}
                  >
                    <Text
                      style={[
                        styles.dayViewModeText,
                        isActive && styles.dayViewModeTextActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {isDayOrganizeMode && selectedDay.events.length > 0 ? (
            <View style={styles.dayOrganizeHint}>
              <Ionicons name="move-outline" size={16} color="#3D8B7D" />
              <Text style={styles.dayOrganizeHintText}>
                Mantén pulsado un evento y suéltalo sobre otra hora.
              </Text>
            </View>
          ) : null}

          {canEditActiveAgenda &&
          !isAgendaDayCompact &&
          selectedDayFreeSlots.length > 0 ? (
            <View style={styles.freeSlotsPanel}>
              <View style={styles.freeSlotsHeader}>
                <View style={styles.freeSlotsIcon}>
                  <Ionicons name="flash-outline" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.freeSlotsTextBlock}>
                  <Text style={styles.freeSlotsTitle}>Huecos libres</Text>
                  <Text style={styles.freeSlotsSubtitle} numberOfLines={1}>
                    Horas rápidas para añadir algo sin reorganizar el día.
                  </Text>
                </View>
              </View>
              <View style={styles.freeSlotsRow}>
                {selectedDayFreeSlots.map((slot) => (
                  <Pressable
                    key={slot.time}
                    accessibilityLabel={`Crear evento a las ${slot.time}`}
                    style={styles.freeSlotButton}
                    onPress={() =>
                      openNewEventModal(
                        getDateWithTime(selectedDay.date, slot.time),
                        slot.time,
                      )
                    }
                  >
                    <Text style={styles.freeSlotTime}>{slot.time}</Text>
                    <Text style={styles.freeSlotLabel}>{slot.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {selectedDay.events.length === 0 ? (
            <AgendaEmptyState
              actionIcon={
                canEditActiveAgenda ? "add-circle-outline" : undefined
              }
              actionLabel={canEditActiveAgenda ? "Añadir plan" : undefined}
              icon={
                !isPersonalAgendaSelected ? "people-outline" : "sparkles-outline"
              }
              onAction={() => openNewEventModal(selectedDay.date)}
              text={
                !isPersonalAgendaSelected
                  ? canEditActiveAgenda
                    ? "Todavía no hay planes compartidos para este día."
                    : "Cuando el propietario cree planes, aparecerán aquí."
                  : "Perfecto para descansar o guardar un plan rápido cuando toque."
              }
              title={
                !isPersonalAgendaSelected
                  ? "Agenda compartida sin planes"
                  : "Día libre"
              }
            />
          ) : (
            isAgendaDayCompact ? (
            <View style={styles.dayCompactList}>
              {selectedDay.events.map((event) => {
                const occurrenceDate = getOccurrenceStartForDate(
                  event,
                  selectedDay.date,
                );
                const category = getCategoryForEvent(event);
                const eventTasksForItem = getTasksForEvent(event.id);

                return (
                  <SwipeableEventRow
                    key={event.id}
                    completed={event.completed}
                    enabled={canEditActiveAgenda}
                    onComplete={() => {
                      void toggleEventCompleted(event.id);
                    }}
                    onDelete={() => {
                      requestDeleteEvent(event.id, "list", occurrenceDate);
                    }}
                  >
                    <Pressable
                      accessibilityLabel={`${event.title}, ${event.startTime}`}
                      accessibilityRole="button"
                      style={[
                        styles.dayCompactCard,
                        event.completed && styles.dayCompactCardCompleted,
                      ]}
                      onPress={() => openEventDetail(event, occurrenceDate)}
                    >
                      <View
                        style={[
                          styles.dayCompactAccent,
                          {
                            backgroundColor: event.completed
                              ? "#9CA3AF"
                              : event.color,
                          },
                        ]}
                      />
                      <View
                        style={[
                          styles.dayCompactIcon,
                          {
                            backgroundColor: event.completed
                              ? "#9CA3AF"
                              : event.color,
                          },
                        ]}
                      >
                        <Ionicons
                          name={category.icon}
                          size={15}
                          color="#FFFFFF"
                        />
                      </View>
                      <View style={styles.dayCompactBody}>
                        <View style={styles.dayCompactTopRow}>
                          <Text
                            style={[
                              styles.dayCompactTitle,
                              event.completed && styles.completedText,
                            ]}
                            numberOfLines={1}
                          >
                            {event.title}
                          </Text>
                          <Text style={styles.dayCompactTime}>
                            {event.startTime}
                          </Text>
                        </View>
                        <Text style={styles.dayCompactMeta} numberOfLines={1}>
                          {category.label}
                          {event.location ? ` · ${event.location}` : ""}
                        </Text>
                        <View style={styles.dayCompactBadges}>
                          <View
                            style={[
                              styles.dayCompactStatusBadge,
                              event.completed &&
                                styles.dayCompactStatusBadgeDone,
                            ]}
                          >
                            <Ionicons
                              name={
                                event.completed
                                  ? "checkmark-circle-outline"
                                  : "ellipse-outline"
                              }
                              size={12}
                              color={event.completed ? "#3D8B7D" : "#D28A2E"}
                            />
                            <Text
                              style={[
                                styles.dayCompactStatusText,
                                event.completed &&
                                  styles.dayCompactStatusTextDone,
                              ]}
                            >
                              {event.completed ? "Hecho" : "Pendiente"}
                            </Text>
                          </View>
                          <EventTaskPill
                            color={event.color}
                            tasks={eventTasksForItem}
                            variant="inline"
                          />
                          {!isPersonalAgendaSelected ? (
                            <View style={styles.dayCompactMiniBadge}>
                              <Ionicons
                                name="people-outline"
                                size={12}
                                color={activeAgendaScope.color}
                              />
                              <Text
                                style={[
                                  styles.dayCompactMiniBadgeText,
                                  { color: activeAgendaScope.color },
                                ]}
                                numberOfLines={1}
                              >
                                Compartida
                              </Text>
                            </View>
                          ) : null}
                          {event.recurrence !== "none" ? (
                            <View style={styles.dayCompactMiniBadge}>
                              <Ionicons
                                name="repeat-outline"
                                size={12}
                                color={event.color}
                              />
                              <Text
                                style={[
                                  styles.dayCompactMiniBadgeText,
                                  { color: event.color },
                                ]}
                                numberOfLines={1}
                              >
                                {getRecurrenceSummaryLabel(event)}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                    </Pressable>
                  </SwipeableEventRow>
                );
              })}
            </View>
          ) : (
            <View style={styles.timeline}>
              {selectedDayTimelineHours.map((hour) => {
                const hourEvents = selectedDayEventsByHour[hour] ?? [];
                const isCurrentHour = selectedDayCurrentHour === hour;
                const slotTime = formatTimelineHour(hour);
                const openSlot = () =>
                  openNewEventModal(
                    getDateWithTime(selectedDay.date, slotTime),
                    slotTime,
                  );
                const nowLine = isCurrentHour ? (
                  <View
                    pointerEvents="none"
                    style={[
                      styles.timelineNowLine,
                      { top: selectedDayNowLineTop },
                    ]}
                  >
                    <View style={styles.timelineNowDot} />
                    <View style={styles.timelineNowRule} />
                    <Text style={styles.timelineNowText}>Ahora</Text>
                  </View>
                ) : null;

                return (
                  <View key={slotTime} style={styles.timelineHourRow}>
                    <Pressable
                      accessibilityLabel={`Crear evento a las ${slotTime}`}
                      style={styles.timelineHourLabelBlock}
                      onPress={openSlot}
                    >
                      <Text
                        style={[
                          styles.timelineHourLabel,
                          isCurrentHour && styles.timelineHourLabelNow,
                        ]}
                      >
                        {slotTime}
                      </Text>
                    </Pressable>

                    <View style={styles.timelineRail}>
                      <View
                        style={[
                          styles.timelineDot,
                          hourEvents.length > 0 && styles.timelineDotActive,
                          isCurrentHour && styles.timelineDotNow,
                        ]}
                      />
                    </View>

                    {hourEvents.length === 0 ? (
                      <Pressable
                        accessibilityLabel={`Crear evento a las ${slotTime}`}
                        ref={(node) => {
                          timelineDropTargetRefs.current[slotTime] = node;
                        }}
                        style={styles.timelineHourSlot}
                        onPress={openSlot}
                      >
                        {nowLine}
                        <View style={styles.timelineEmptySlot}>
                          <Ionicons
                            name="add-circle-outline"
                            size={16}
                            color="#9CA3AF"
                          />
                          <Text style={styles.timelineEmptyText}>
                            Libre
                          </Text>
                        </View>
                      </Pressable>
                    ) : (
                      <View
                        ref={(node) => {
                          timelineDropTargetRefs.current[slotTime] = node;
                        }}
                        style={styles.timelineHourSlot}
                      >
                        {nowLine}
                        <View style={styles.timelineEventStack}>
                          {hourEvents.map((event) => {
                            const occurrenceDate = getOccurrenceStartForDate(
                              event,
                              selectedDay.date,
                            );
                            const category = getCategoryForEvent(event);
                            const eventTasksForItem = getTasksForEvent(
                              event.id,
                            );

                            return (
                              <SwipeableEventRow
                                key={event.id}
                                completed={event.completed}
                                enabled={canEditActiveAgenda && !isDayOrganizeMode}
                                onComplete={() => {
                                  void toggleEventCompleted(event.id);
                                }}
                                onDelete={() => {
                                  requestDeleteEvent(
                                    event.id,
                                    "list",
                                    occurrenceDate,
                                  );
                                }}
                              >
                                <QuickDraggableEvent
                                  dragEnabled={
                                    canEditActiveAgenda && isDayOrganizeMode
                                  }
                                  event={event}
                                  isDragging={
                                    quickDrag?.mode === "hour" &&
                                    quickDrag.eventId === event.id
                                  }
                                  onDragCancel={cancelQuickDrag}
                                  onDragEnd={finishQuickDrag}
                                  onDragMove={updateQuickDrag}
                                  onDragStart={startTimelineHourDrag}
                                  onOpen={() =>
                                    openEventDetail(event, occurrenceDate)
                                  }
                                  variant="plain"
                                >
                                  <View
                                    style={[
                                      styles.timelineEventCard,
                                      {
                                        borderLeftColor: event.completed
                                          ? "#9CA3AF"
                                          : event.color,
                                      },
                                      event.completed &&
                                        styles.timelineEventCardCompleted,
                                      isDayOrganizeMode &&
                                        styles.timelineEventCardOrganizing,
                                    ]}
                                  >
                                    <View style={styles.timelineEventPressable}>
                                    <View
                                      style={[
                                        styles.timelineEventIcon,
                                        {
                                          backgroundColor: event.completed
                                            ? "#9CA3AF"
                                            : event.color,
                                        },
                                      ]}
                                    >
                                      <Ionicons
                                        name={category.icon}
                                        size={16}
                                        color="#FFFFFF"
                                      />
                                    </View>
                                    <View style={styles.timelineEventBody}>
                                      <View style={styles.timelineEventTopRow}>
                                        <Text
                                          style={[
                                            styles.timelineEventTitle,
                                            event.completed &&
                                              styles.completedText,
                                          ]}
                                          numberOfLines={1}
                                        >
                                          {event.title}
                                        </Text>
                                        <Text style={styles.timelineEventTime}>
                                          {event.startTime}
                                        </Text>
                                      </View>
                                      <Text
                                        style={styles.timelineEventMeta}
                                        numberOfLines={1}
                                      >
                                        {category.label}
                                        {event.location
                                          ? ` · ${event.location}`
                                          : ""}
                                      </Text>
                                      <View style={styles.timelineEventBadges}>
                                        <ReminderBadge
                                          currentTime={currentTime}
                                          event={event}
                                          occurrenceDate={occurrenceDate}
                                          variant="inline"
                                        />
                                        <EventTaskPill
                                          color={event.color}
                                          tasks={eventTasksForItem}
                                          variant="inline"
                                        />
                                        {!isPersonalAgendaSelected ? (
                                          <View
                                            style={styles.timelineMiniBadge}
                                          >
                                            <Ionicons
                                              name="people-outline"
                                              size={12}
                                              color={activeAgendaScope.color}
                                            />
                                            <Text
                                              style={[
                                                styles.timelineMiniBadgeText,
                                                { color: activeAgendaScope.color },
                                              ]}
                                              numberOfLines={1}
                                            >
                                              Compartida
                                            </Text>
                                          </View>
                                        ) : null}
                                        {event.recurrence !== "none" ? (
                                          <View
                                            style={styles.timelineMiniBadge}
                                          >
                                            <Ionicons
                                              name="repeat-outline"
                                              size={12}
                                              color={event.color}
                                            />
                                            <Text
                                              style={[
                                                styles.timelineMiniBadgeText,
                                                { color: event.color },
                                              ]}
                                              numberOfLines={1}
                                            >
                                              {getRecurrenceSummaryLabel(event)}
                                            </Text>
                                          </View>
                                        ) : null}
                                      </View>
                                    </View>
                                    </View>
                                  </View>
                                </QuickDraggableEvent>
                              </SwipeableEventRow>
                            );
                          })}
                        </View>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          ))}
        </View>
        ) : null}

        {isSummaryScreen ? (
        <>
        <View style={styles.habitPanel}>
          <View style={styles.habitPanelHeader}>
            <View style={styles.habitTitleBlock}>
              <Text style={styles.sectionLabel}>Rutina</Text>
              <Text style={styles.habitPanelTitle}>Hábitos de la semana</Text>
              <Text style={styles.habitPanelSubtitle} numberOfLines={1}>
                {habitWeekStats.completed} de {habitWeekStats.total} completados ·{" "}
                {habitWeekPercent}% semana
              </Text>
            </View>
            <Pressable
              accessibilityLabel="Crear hábito"
              style={styles.habitAddButton}
              onPress={openNewHabitModal}
            >
              <Ionicons name="add" size={21} color="#FFFFFF" />
            </Pressable>
          </View>

          <View style={styles.habitProgressTrack}>
            <View
              style={[
                styles.habitProgressFill,
                { width: `${habitWeekPercent}%` },
              ]}
            />
          </View>

          {summaryHabitItems.length === 0 ? (
            <View style={styles.habitEmptyState}>
              <Ionicons name="repeat-outline" size={20} color="#6B7280" />
              <View style={styles.habitEmptyTextBlock}>
                <Text style={styles.habitEmptyTitle}>Sin hábitos esta semana</Text>
                <Text style={styles.habitEmptyText}>
                  Crea uno diario o personalizado para verlo aquí.
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.habitList}>
              {summaryHabitItems.map(({ completedCount, days, habit, totalCount }) => {
                const isCompleted =
                  totalCount > 0 && completedCount === totalCount;

                return (
                  <Pressable
                    key={habit.id}
                    accessibilityLabel={`${habit.title}. ${completedCount} de ${totalCount} completados esta semana.`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isCompleted }}
                    style={[
                      styles.habitItem,
                      isCompleted && {
                        backgroundColor: isDark
                          ? "rgba(61,139,125,0.18)"
                          : habit.tone,
                        borderColor: habit.color,
                      },
                    ]}
                    onLongPress={() => openEditHabitModal(habit)}
                  >
                    <View
                      style={[
                        styles.habitIcon,
                        {
                          backgroundColor: isCompleted
                            ? habit.color
                            : isDark
                              ? "rgba(255,255,255,0.08)"
                              : habit.tone,
                        },
                      ]}
                    >
                      <Ionicons
                        name={isCompleted ? "checkmark" : habit.icon}
                        size={18}
                        color={isCompleted ? "#FFFFFF" : habit.color}
                      />
                    </View>
                    <View style={styles.habitItemBody}>
                      <Text
                        style={[
                          styles.habitItemTitle,
                          isCompleted && styles.habitItemTitleCompleted,
                        ]}
                        numberOfLines={1}
                      >
                        {habit.title}
                      </Text>
                      <Text style={styles.habitItemMeta} numberOfLines={1}>
                        {completedCount} de {totalCount} esta semana · mantén pulsado para editar
                      </Text>
                      <View style={styles.habitWeekDotsRow}>
                        {days.map((day) => {
                          const dateKey = toDateKey(day.date);

                          return (
                            <Pressable
                              accessibilityLabel={`${habit.title}, ${day.label}. ${
                                day.completed ? "Completado" : "Pendiente"
                              }`}
                              accessibilityRole="button"
                              accessibilityState={{
                                checked: day.completed,
                                disabled: !day.applies,
                              }}
                              disabled={!day.applies}
                              key={`${habit.id}-${dateKey}`}
                              style={[
                                styles.habitWeekDot,
                                !day.applies && styles.habitWeekDotDisabled,
                                day.completed && {
                                  backgroundColor: habit.color,
                                  borderColor: habit.color,
                                },
                              ]}
                              onPress={() =>
                                toggleHabitCompletedForDate(habit, day.date)
                              }
                            >
                              <Text
                                style={[
                                  styles.habitWeekDotText,
                                  day.completed &&
                                    styles.habitWeekDotTextCompleted,
                                  !day.applies &&
                                    styles.habitWeekDotTextDisabled,
                                ]}
                              >
                                {day.label.charAt(0)}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                    <Pressable
                      accessibilityLabel={
                        isCompleted
                          ? `Reabrir la semana de ${habit.title}`
                          : `Completar toda la semana de ${habit.title}`
                      }
                      accessibilityRole="button"
                      accessibilityState={{ checked: isCompleted }}
                      hitSlop={8}
                      onPress={() => toggleHabitCompletedForWeek(habit, days)}
                      style={styles.habitWeekToggleButton}
                    >
                      <Ionicons
                        name={
                          isCompleted
                            ? "checkmark-circle"
                            : "ellipse-outline"
                        }
                        size={24}
                        color={isCompleted ? habit.color : "#9CA3AF"}
                      />
                    </Pressable>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.activityPanel}>
          <View style={styles.activityHeader}>
            <View style={styles.activityHeaderText}>
              <Text style={styles.sectionLabel}>Resumen</Text>
              <Text style={styles.activityTitle}>Ritmo de la semana</Text>
              <Text style={styles.activitySubtitle} numberOfLines={1}>
                {formatWeekRange(currentWeekStart)} · {allWeekOccurrences.length}{" "}
                {allWeekOccurrences.length === 1 ? "plan" : "planes"}
              </Text>
            </View>
            <View style={styles.activityMonthBadge}>
              <Text style={styles.activityMonthValue}>
                {activityWeekCompletionPercent}%
              </Text>
              <Text style={styles.activityMonthLabel}>Semana</Text>
            </View>
          </View>

          <View style={styles.activityBarsRow}>
            {activityWeekBars.map((day) => {
              const hasEvents = day.events.length > 0;

              return (
                <View
                  key={`${day.label}-${toDateKey(day.date)}`}
                  style={styles.activityBarItem}
                >
                  <View style={styles.activityBarTrack}>
                    <View
                      style={[
                        styles.activityBarFill,
                        {
                          backgroundColor:
                            day.events.length > 0 &&
                            day.completedEvents === day.events.length
                              ? "#3D8B7D"
                              : hasEvents
                                ? "#E05D5D"
                                : "#D8CEC2",
                          height: day.barHeight,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.activityBarLabel}>{day.label}</Text>
                  <Text style={styles.activityBarCount}>
                    {day.events.length}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={styles.weekDetailPanel}>
            <View style={styles.weekDetailHeader}>
              <View>
                <Text style={styles.weekDetailTitle}>Semana día a día</Text>
                <Text style={styles.weekDetailSubtitle}>
                  Toca un día para verlo en Agenda.
                </Text>
              </View>
              <Ionicons name="calendar-outline" size={20} color="#8A6F5A" />
            </View>

            <View style={styles.weekDetailList}>
              {activityWeekDays.map((day) => {
                const pendingEvents = day.events.length - day.completedEvents;
                const previewEvents = day.events.slice(0, 2);
                const hiddenEvents = Math.max(0, day.events.length - 2);
                const isCurrentDay = isSameDay(day.date, today);

                return (
                  <Pressable
                    accessibilityLabel={`${day.label} ${day.date.getDate()}. ${day.events.length} planes. Abrir en Agenda.`}
                    accessibilityRole="button"
                    key={`${day.label}-${toDateKey(day.date)}-detail`}
                    style={[
                      styles.weekDetailItem,
                      isCurrentDay && styles.weekDetailItemToday,
                    ]}
                    onPress={() => openAgendaForDate(day.date)}
                  >
                    <View
                      style={[
                        styles.weekDetailDateBox,
                        isCurrentDay && styles.weekDetailDateBoxToday,
                      ]}
                    >
                      <Text
                        style={[
                          styles.weekDetailDayLabel,
                          isCurrentDay && styles.weekDetailDayLabelToday,
                        ]}
                      >
                        {day.label}
                      </Text>
                      <Text
                        style={[
                          styles.weekDetailDayNumber,
                          isCurrentDay && styles.weekDetailDayNumberToday,
                        ]}
                      >
                        {day.date.getDate()}
                      </Text>
                    </View>

                    <View style={styles.weekDetailBody}>
                      <View style={styles.weekDetailTopRow}>
                        <Text style={styles.weekDetailMainText} numberOfLines={1}>
                          {day.events.length === 0
                            ? "Sin planes"
                            : `${day.events.length} ${
                                day.events.length === 1 ? "plan" : "planes"
                              }`}
                        </Text>
                        <Text style={styles.weekDetailMonthText}>
                          {MONTH_FORMATTER.format(day.date)}
                        </Text>
                      </View>

                      <View style={styles.weekDetailChipsRow}>
                        <View style={styles.weekDetailChip}>
                          <Ionicons
                            name="time-outline"
                            size={12}
                            color="#D28A2E"
                          />
                          <Text style={styles.weekDetailChipText}>
                            {pendingEvents} pendientes
                          </Text>
                        </View>
                        <View style={styles.weekDetailChip}>
                          <Ionicons
                            name="checkmark-circle-outline"
                            size={12}
                            color="#3D8B7D"
                          />
                          <Text style={styles.weekDetailChipText}>
                            {day.completedEvents} hechos
                          </Text>
                        </View>
                        <View style={styles.weekDetailChip}>
                          <Ionicons
                            name="repeat-outline"
                            size={12}
                            color="#4D74B8"
                          />
                          <Text style={styles.weekDetailChipText}>
                            {day.habitCompletedCount}/{day.habitTotalCount} hábitos
                          </Text>
                        </View>
                      </View>

                      {previewEvents.length > 0 ? (
                        <View style={styles.weekDetailPreviewList}>
                          {previewEvents.map((event) => (
                            <View
                              key={`${event.id}-${toDateKey(day.date)}-summary-preview`}
                              style={styles.weekDetailPreviewItem}
                            >
                              <View
                                style={[
                                  styles.weekDetailPreviewDot,
                                  { backgroundColor: event.color },
                                ]}
                              />
                              <Text
                                style={styles.weekDetailPreviewText}
                                numberOfLines={1}
                              >
                                {event.startTime} · {event.title}
                              </Text>
                            </View>
                          ))}
                          {hiddenEvents > 0 ? (
                            <Text style={styles.weekDetailMoreText}>
                              +{hiddenEvents} más
                            </Text>
                          ) : null}
                        </View>
                      ) : null}
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#9CA3AF"
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.activityInsightBox}>
            <Ionicons name="sparkles-outline" size={18} color="#D28A2E" />
            <Text style={styles.activityInsightText}>{activityInsight}</Text>
          </View>
        </View>

        <View style={styles.overview}>
          <Pressable
            accessibilityLabel={
              isQuickMoveExpanded
                ? "Ocultar herramienta para mover eventos"
                : "Mostrar herramienta para mover eventos"
            }
            style={styles.quickMoveHeader}
            onPress={() => setIsQuickMoveExpanded((expanded) => !expanded)}
          >
            <View style={styles.quickMoveHeaderTextBlock}>
              <Text style={styles.sectionLabel}>Mover eventos</Text>
              <Text style={styles.quickMoveTitle}>
                Reorganizar la semana
              </Text>
              <Text style={styles.quickMoveSubtitle} numberOfLines={1}>
                {completedWeekEvents} de {weekSummaryEvents.length} completados
              </Text>
            </View>
            <View style={styles.quickMoveHeaderAction}>
              <Ionicons
                name={isQuickMoveExpanded ? "chevron-up" : "chevron-down"}
                size={22}
                color={primaryIconColor}
              />
            </View>
          </Pressable>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${weekCompletionRatio * 100}%` },
              ]}
            />
          </View>

          {isQuickMoveExpanded ? (
            <>
              <Text style={styles.quickDragHelpText}>
                {canEditActiveAgenda
                  ? "Toca para editar. Mantén pulsado solo si quieres moverlo de día."
                  : "Toca para consultar. Esta agenda es de solo lectura."}
              </Text>

              {weekDays.map((day, index) => {
                const isDropTarget = quickDrag?.targetIndex === index;
                const isCurrentDragDay = quickDragEvent?.dateKey === day.dateKey;

                return (
                  <View
                    key={day.dateKey}
                    ref={(node) => {
                      quickDropTargetRefs.current[day.dateKey] = node;
                    }}
                    style={[
                      styles.dayRow,
                      isCurrentDragDay && styles.dayRowDragOrigin,
                      isDropTarget && styles.dayRowDropZoneTarget,
                    ]}
                  >
                    {isDropTarget ? (
                      <View
                        pointerEvents="none"
                        style={styles.dayRowDropTopLine}
                      />
                    ) : null}
                    <View style={styles.dayRowDate}>
                      <Text style={styles.dayRowLabel}>{day.label}</Text>
                      <Text style={styles.dayRowNumber}>
                        {day.date.getDate()}
                      </Text>
                    </View>

                    <View style={styles.dayRowEvents}>
                      {day.events.length === 0 ? (
                        <Text style={styles.noEventsText}>Sin eventos</Text>
                      ) : (
                        day.events.map((event) => (
                          <QuickDraggableEvent
                            key={event.id}
                            dragEnabled={canEditActiveAgenda}
                            event={event}
                            isDragging={quickDrag?.eventId === event.id}
                            onDragCancel={cancelQuickDrag}
                            onDragEnd={finishQuickDrag}
                            onDragMove={updateQuickDrag}
                            onDragStart={startQuickDrag}
                            onOpen={() =>
                              openEventDetail(
                                event,
                                getOccurrenceStartForDate(event, day.date),
                              )
                            }
                          >
                            <View style={styles.compactEventPressable}>
                              <View
                                style={[
                                  styles.compactIconDot,
                                  {
                                    backgroundColor: event.completed
                                      ? "#9CA3AF"
                                      : event.color,
                                  },
                                ]}
                              >
                                <Ionicons
                                  name={getCategoryForEvent(event).icon}
                                  size={11}
                                  color="#FFFFFF"
                                />
                              </View>
                              <Text
                                style={[
                                  styles.compactEventText,
                                  event.completed && styles.completedText,
                                ]}
                                numberOfLines={1}
                              >
                                {event.startTime} {event.title}
                              </Text>
                              {event.recurrence !== "none" ? (
                                <Ionicons
                                  name="repeat-outline"
                                  size={14}
                                  color="#6B7280"
                                />
                              ) : null}
                              {getTasksForEvent(event.id).length > 0 ? (
                                <Ionicons
                                  name="checkbox-outline"
                                  size={14}
                                  color="#6B7280"
                                />
                              ) : null}
                            </View>
                          </QuickDraggableEvent>
                        ))
                      )}
                    </View>
                  </View>
                );
              })}
            </>
          ) : (
            <View style={styles.quickMoveCollapsedRow}>
              <View style={styles.quickMoveMiniStat}>
                <Text style={styles.quickMoveMiniValue}>{totalEvents}</Text>
                <Text style={styles.quickMoveMiniLabel}>planes</Text>
              </View>
              <View style={styles.quickMoveMiniStat}>
                <Text style={styles.quickMoveMiniValue}>
                  {pendingWeekEvents}
                </Text>
                <Text style={styles.quickMoveMiniLabel}>pendientes</Text>
              </View>
              <View style={styles.quickMoveMiniStat}>
                <Text style={styles.quickMoveMiniValue}>
                  {activityWeekCompletionPercent}%
                </Text>
                <Text style={styles.quickMoveMiniLabel}>semana</Text>
              </View>
            </View>
          )}
        </View>
        </>
        ) : null}
      </ScrollView>

      {quickDrag && quickDragEvent ? (
        <View pointerEvents="none" style={styles.quickDragLayer}>
          {quickDragTargetZone ? (
            <View
              style={[
                styles.quickDragTargetTopLine,
                {
                  left: quickDragTargetZone.x,
                  top: quickDragTargetZone.y,
                  width: quickDragTargetZone.width,
                },
              ]}
            />
          ) : null}
          {quickDragHourTargetZone ? (
            <View
              style={[
                styles.quickDragTargetTopLine,
                {
                  left: quickDragHourTargetZone.x,
                  top: quickDragHourTargetZone.y,
                  width: quickDragHourTargetZone.width,
                },
              ]}
            />
          ) : null}
          <View
            style={[
              styles.quickDragPreview,
              {
                borderColor: quickDragEvent.color,
                left: quickDrag.x,
                top: quickDrag.y,
              },
            ]}
          >
            <View
              style={[
                styles.compactIconDot,
                { backgroundColor: quickDragEvent.color },
              ]}
            >
              <Ionicons
                name={getCategoryForEvent(quickDragEvent).icon}
                size={11}
                color="#FFFFFF"
              />
            </View>
            <View style={styles.quickDragPreviewTextBlock}>
              <Text style={styles.quickDragPreviewTitle} numberOfLines={1}>
                {quickDragEvent.title}
              </Text>
              <Text style={styles.quickDragPreviewMeta}>
                {quickDrag.mode === "hour" && quickDrag.targetHour !== null
                  ? formatTimelineHour(quickDrag.targetHour)
                  : quickDragEvent.startTime}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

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
            {appToast.action === "undo-delete" && lastDeletedEvent ? (
              <Pressable
                accessibilityLabel="Deshacer borrado del evento"
                accessibilityRole="button"
                style={styles.appToastActionButton}
                onPress={() => {
                  void undoDeleteEvent();
                }}
              >
                <Text style={styles.appToastActionText}>Deshacer</Text>
              </Pressable>
            ) : appToast.action === "open-shared-agenda" &&
              appToast.actionAgendaScopeId ? (
              <Pressable
                accessibilityLabel="Abrir agenda compartida"
                accessibilityRole="button"
                style={styles.appToastActionButton}
                onPress={() => {
                  const targetScope = agendaScopesRef.current.find(
                    (scope) => scope.id === appToast.actionAgendaScopeId,
                  );

                  if (targetScope) {
                    selectAgendaScope(targetScope);
                  }

                  hideAppToast();
                }}
              >
                <Text style={styles.appToastActionText}>Abrir</Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityLabel="Cerrar aviso"
                accessibilityRole="button"
                hitSlop={8}
                style={styles.appToastCloseButton}
                onPress={hideAppToast}
              >
                <Ionicons name="close" size={17} color="#FFFFFF" />
              </Pressable>
            )}
          </Animated.View>
        );
      })() : null}

      {isSummaryScreen && isSummaryWeekPickerVisible ? (
        <View style={styles.calendarPickerOverlay}>
          <Pressable
            accessibilityLabel="Cerrar selector de semana"
            style={styles.calendarPickerBackdrop}
            onPress={() => setIsSummaryWeekPickerVisible(false)}
          />
          <View style={styles.calendarQuickPicker}>
            <View style={styles.calendarQuickPickerHeader}>
              <View>
                <Text style={styles.sectionLabel}>Saltar semana</Text>
                <Text style={styles.calendarQuickPickerTitle}>
                  {formatMonthYear(currentWeekStart)}
                </Text>
                <Text style={styles.summaryWeekPickerHint}>
                  Elige un mes y te llevo a su primera semana.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Cerrar selector"
                accessibilityRole="button"
                hitSlop={6}
                style={styles.calendarQuickPickerCloseButton}
                onPress={() => setIsSummaryWeekPickerVisible(false)}
              >
                <Ionicons name="close" size={21} color={primaryIconColor} />
              </Pressable>
            </View>

            <View style={styles.calendarQuickPickerYearRow}>
              <Pressable
                accessibilityLabel="Año anterior"
                accessibilityRole="button"
                hitSlop={6}
                style={styles.calendarQuickPickerStepButton}
                onPress={() => moveSummaryWeekPickerYear(-1)}
              >
                <Ionicons
                  name="remove-outline"
                  size={18}
                  color={primaryIconColor}
                />
              </Pressable>
              <TextInput
                accessibilityLabel="Año de la semana"
                keyboardType="number-pad"
                maxLength={4}
                onChangeText={setSummaryWeekPickerYear}
                onSubmitEditing={applySummaryWeekPickerYear}
                returnKeyType="done"
                selectTextOnFocus
                style={styles.calendarQuickPickerYearInput}
                value={summaryWeekPickerYear}
              />
              <Pressable
                accessibilityLabel="Año siguiente"
                accessibilityRole="button"
                hitSlop={6}
                style={styles.calendarQuickPickerStepButton}
                onPress={() => moveSummaryWeekPickerYear(1)}
              >
                <Ionicons
                  name="add-outline"
                  size={18}
                  color={primaryIconColor}
                />
              </Pressable>
              <Pressable
                accessibilityLabel="Usar año escrito"
                accessibilityRole="button"
                style={styles.calendarQuickPickerApplyButton}
                onPress={applySummaryWeekPickerYear}
              >
                <Text style={styles.calendarQuickPickerApplyText}>Usar</Text>
              </Pressable>
            </View>

            <View style={styles.calendarQuickPickerMonthGrid}>
              {CALENDAR_MONTH_OPTIONS.map((month) => {
                const isSelected = month.value === currentWeekStart.getMonth();

                return (
                  <Pressable
                    accessibilityLabel={`Saltar a ${month.label}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    key={month.value}
                    style={[
                      styles.calendarQuickPickerMonthButton,
                      isSelected && styles.calendarQuickPickerMonthButtonSelected,
                    ]}
                    onPress={() =>
                      selectSummaryWeekMonthAndYear(
                        month.value,
                        getSummaryWeekPickerYearOrCurrent(),
                      )
                    }
                  >
                    <Text
                      style={[
                        styles.calendarQuickPickerMonthText,
                        isSelected &&
                          styles.calendarQuickPickerMonthTextSelected,
                      ]}
                      numberOfLines={1}
                    >
                      {month.label.slice(0, 3)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      ) : null}

      <Modal
        animationType="fade"
        onRequestClose={() => undefined}
        transparent
        visible={Boolean(eventSyncConflict)}
      >
        <View style={styles.confirmOverlay}>
          <View style={[styles.confirmCard, styles.accountSwitchCard]}>
            <View style={[styles.confirmIcon, styles.eventConflictIcon]}>
              <Ionicons name="git-compare-outline" size={25} color="#D28A2E" />
            </View>
            <Text style={styles.confirmTitle}>Cambios en dos sitios</Text>
            <Text style={styles.confirmText}>
              Hay eventos modificados en este móvil y también una versión en
              Supabase. Elige qué versión usar para evitar pisar cambios.
            </Text>

            <View style={styles.accountSwitchStats}>
              <View style={styles.accountSwitchStat}>
                <Text style={styles.accountSwitchStatValue}>
                  {eventSyncConflictLocalCount}
                </Text>
                <Text style={styles.accountSwitchStatLabel}>móvil</Text>
              </View>
              <View style={styles.accountSwitchStat}>
                <Text style={styles.accountSwitchStatValue}>
                  {eventSyncConflictRemoteCount}
                </Text>
                <Text style={styles.accountSwitchStatLabel}>nube</Text>
              </View>
              <View style={styles.accountSwitchStat}>
                <Text style={styles.accountSwitchStatValue}>
                  {eventSyncConflictLocalUpdatedCount}
                </Text>
                <Text style={styles.accountSwitchStatLabel}>locales</Text>
              </View>
            </View>

            <View style={styles.accountSwitchActions}>
              <Pressable
                disabled={isResolvingEventSyncConflict}
                style={[
                  styles.accountSwitchSecondaryButton,
                  isResolvingEventSyncConflict && styles.disabledAction,
                ]}
                onPress={() => {
                  void resolveEventSyncConflict("cloud");
                }}
              >
                <Text style={styles.accountSwitchSecondaryText}>
                  Usar nube
                </Text>
              </Pressable>
              <Pressable
                disabled={isResolvingEventSyncConflict}
                style={[
                  styles.accountSwitchPrimaryButton,
                  isResolvingEventSyncConflict && styles.disabledAction,
                ]}
                onPress={() => {
                  void resolveEventSyncConflict("device");
                }}
              >
                <Ionicons name="phone-portrait-outline" size={18} color="#FFFFFF" />
                <Text style={styles.accountSwitchPrimaryText}>
                  {isResolvingEventSyncConflict
                    ? "Sincronizando..."
                    : "Subir móvil"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={() => setRecurrenceSeriesAction(null)}
        transparent
        visible={Boolean(recurrenceSeriesAction)}
      >
        <View style={styles.confirmOverlay}>
          <Pressable
            style={styles.timePickerBackdrop}
            onPress={() => setRecurrenceSeriesAction(null)}
          />
          <View style={[styles.confirmCard, styles.recurrenceChoiceCard]}>
            <View style={[styles.confirmIcon, styles.recurrenceChoiceIcon]}>
              <Ionicons name="repeat-outline" size={25} color="#4D74B8" />
            </View>
            <Text style={styles.confirmTitle}>
              {recurrenceSeriesAction?.action === "edit"
                ? "Editar repetición"
                : "Borrar repetición"}
            </Text>
            <Text style={styles.confirmText}>
              {recurrenceActionEvent?.title ?? "Este evento"} se repite. Elige
              si quieres cambiar una fecha, lo siguiente o toda la serie.
            </Text>
            {recurrenceActionDate ? (
              <View style={styles.recurrenceChoiceDateBadge}>
                <Ionicons name="calendar-outline" size={15} color="#4D74B8" />
                <Text style={styles.recurrenceChoiceDateText}>
                  {FULL_DATE_FORMATTER.format(recurrenceActionDate)}
                </Text>
              </View>
            ) : null}
            <View style={styles.recurrenceChoiceActions}>
              <Pressable
                disabled={isResolvingRecurrenceAction}
                style={[
                  styles.accountSwitchPrimaryButton,
                  isResolvingRecurrenceAction && styles.disabledAction,
                ]}
                onPress={() => {
                  void resolveRecurrenceSeriesAction("occurrence");
                }}
              >
                <Ionicons name="calendar-outline" size={18} color="#FFFFFF" />
                <Text style={styles.accountSwitchPrimaryText}>
                  {isResolvingRecurrenceAction
                    ? "Aplicando..."
                    : "Solo este día"}
                </Text>
              </Pressable>
              <Pressable
                disabled={isResolvingRecurrenceAction}
                style={[
                  styles.accountSwitchSecondaryButton,
                  isResolvingRecurrenceAction && styles.disabledAction,
                ]}
                onPress={() => {
                  void resolveRecurrenceSeriesAction("future");
                }}
              >
                <Text style={styles.accountSwitchSecondaryText}>
                  Este y siguientes
                </Text>
              </Pressable>
              <Pressable
                disabled={isResolvingRecurrenceAction}
                style={[
                  styles.accountSwitchSecondaryButton,
                  isResolvingRecurrenceAction && styles.disabledAction,
                ]}
                onPress={() => {
                  void resolveRecurrenceSeriesAction("series");
                }}
              >
                <Text style={styles.accountSwitchSecondaryText}>
                  Toda la serie
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>


      <Modal
        animationType="fade"
        onRequestClose={() => {
          setIsCalendarPickerVisible(false);
          setIsCalendarVisible(false);
        }}
        transparent
        visible={isCalendarVisible}
      >
        <View style={styles.calendarOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => {
              setIsCalendarPickerVisible(false);
              setIsCalendarVisible(false);
            }}
          />
          <View style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <Pressable
                accessibilityLabel="Mes anterior"
                accessibilityRole="button"
                hitSlop={6}
                style={styles.calendarNavButton}
                onPress={() => changeCalendarMonth(-1)}
              >
                <Ionicons name="chevron-back" size={21} color={primaryIconColor} />
              </Pressable>

              <View style={styles.calendarTitleBlock}>
                <Text style={styles.sectionLabel}>Ir a fecha</Text>
                <Pressable
                  accessibilityHint="Abre el selector rápido de mes y año"
                  accessibilityLabel={`Cambiar mes y año. Actual: ${formatMonthYear(
                    calendarMonthDate,
                  )}`}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isCalendarPickerVisible }}
                  style={styles.calendarPickerTrigger}
                  onPress={() =>
                    setIsCalendarPickerVisible(
                      (isVisible) => !isVisible,
                    )
                  }
                >
                  <Text style={styles.calendarMonthTitle} numberOfLines={1}>
                    {formatMonthYear(calendarMonthDate)}
                  </Text>
                  <Ionicons
                    name={
                      isCalendarPickerVisible
                        ? "chevron-up-outline"
                        : "chevron-down-outline"
                    }
                    size={18}
                    color={primaryIconColor}
                  />
                </Pressable>
              </View>

              <View style={styles.calendarHeaderActions}>
                <Pressable
                  accessibilityLabel="Mes siguiente"
                  accessibilityRole="button"
                  hitSlop={6}
                  style={styles.calendarNavButton}
                  onPress={() => changeCalendarMonth(1)}
                >
                  <Ionicons name="chevron-forward" size={21} color={primaryIconColor} />
                </Pressable>
                <Pressable
                  accessibilityLabel="Cerrar calendario"
                  accessibilityRole="button"
                  hitSlop={6}
                  style={styles.calendarNavButton}
                  onPress={() => {
                    setIsCalendarPickerVisible(false);
                    setIsCalendarVisible(false);
                  }}
                >
                  <Ionicons name="close" size={21} color={primaryIconColor} />
                </Pressable>
              </View>
            </View>

            <ScrollView
              contentContainerStyle={styles.calendarBodyContent}
              showsVerticalScrollIndicator={false}
              style={styles.calendarBodyScroll}
            >
              <View style={styles.calendarWeekRow}>
                {WEEK_DAYS.map((day, index) => (
                  <Text
                    key={day}
                    style={[
                      styles.calendarWeekday,
                      index >= 5 && styles.calendarWeekdayWeekend,
                    ]}
                  >
                    {day}
                  </Text>
                ))}
              </View>

              <View style={styles.calendarGrid}>
                {calendarDays.map((day) => {
                  const isSelected = day.dateKey === calendarPreviewDateKey;
                  const isToday = isSameDay(day.date, today);
                  const isWeekend = day.date.getDay() === 0 || day.date.getDay() === 6;
                  const hasOverdueEvents = day.overdueCount > 0;
                  const hasEventIndicator =
                    day.eventIndicatorColors.length > 0 && !hasOverdueEvents;

                  return (
                    <Pressable
                      accessibilityHint={
                        canEditActiveAgenda
                          ? "Mantén pulsado para crear un evento en este día"
                          : "Esta agenda es de solo lectura"
                      }
                      accessibilityLabel={`${day.date.getDate()}, ${
                        day.eventCount === 1
                          ? "1 evento"
                          : `${day.eventCount} eventos`
                      }${hasOverdueEvents ? `, ${day.overdueCount} atrasados` : ""}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      delayLongPress={320}
                      key={day.dateKey}
                      style={[
                        styles.calendarDayCell,
                        !day.isCurrentMonth && styles.calendarDayCellMuted,
                        isToday && styles.calendarDayCellToday,
                        hasOverdueEvents && styles.calendarDayCellOverdue,
                        isSelected && styles.calendarDayCellSelected,
                      ]}
                      onLongPress={() => {
                        previewCalendarDate(day.date);
                        setIsCalendarPickerVisible(false);
                        if (canEditActiveAgenda) {
                          setIsCalendarVisible(false);
                          openNewEventModal(day.date);
                          return;
                        }

                        showReadOnlyAgendaToast();
                      }}
                      onPress={() => previewCalendarDate(day.date)}
                    >
                      <Text
                        style={[
                          styles.calendarDayText,
                          isWeekend &&
                            day.isCurrentMonth &&
                            styles.calendarDayTextWeekend,
                          !day.isCurrentMonth && styles.calendarDayTextMuted,
                          isSelected && styles.calendarDayTextSelected,
                        ]}
                      >
                        {day.date.getDate()}
                      </Text>
                      {hasEventIndicator ? (
                        <View style={styles.calendarDayEventIndicator}>
                          {day.eventIndicatorColors.map((color, index) => (
                            <View
                              key={`${day.dateKey}-${color}-${index}`}
                              style={[
                                styles.calendarDayEventDot,
                                { backgroundColor: color },
                              ]}
                            />
                          ))}
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.calendarPreviewPanel}>
                <View style={styles.calendarPreviewHeader}>
                  <View style={styles.calendarPreviewTitleBlock}>
                    <Text style={styles.calendarPreviewTitle}>
                      {FULL_DATE_FORMATTER.format(calendarPreviewDate)}
                    </Text>
                  </View>
                  <View style={styles.calendarPreviewCountBadge}>
                    <Text style={styles.calendarPreviewCountText}>
                      {calendarPreviewDay?.eventCount ?? 0}
                    </Text>
                  </View>
                </View>

                <View style={styles.calendarPreviewStatsRow}>
                  <View style={styles.calendarPreviewStatPill}>
                    <Ionicons name="time-outline" size={13} color="#4D74B8" />
                    <Text style={styles.calendarPreviewStatText}>
                      {calendarPreviewPendingCount} pendientes
                    </Text>
                  </View>
                  <View style={styles.calendarPreviewStatPill}>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={13}
                      color="#3D8B7D"
                    />
                    <Text style={styles.calendarPreviewStatText}>
                      {calendarPreviewCompletedCount} hechos
                    </Text>
                  </View>
                  {calendarPreviewOverdueCount > 0 ? (
                    <View
                      style={[
                        styles.calendarPreviewStatPill,
                        styles.calendarPreviewStatPillOverdue,
                      ]}
                    >
                      <Ionicons
                        name="alert-circle-outline"
                        size={13}
                        color="#B42318"
                      />
                      <Text
                        style={[
                          styles.calendarPreviewStatText,
                          styles.calendarPreviewStatTextOverdue,
                        ]}
                      >
                        {calendarPreviewOverdueCount} atrasados
                      </Text>
                    </View>
                  ) : null}
                </View>

              {calendarPreviewDay?.events.length ? (
                <ScrollView
                  contentContainerStyle={styles.calendarPreviewList}
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={
                    calendarPreviewDay.events.length > 2
                  }
                  style={styles.calendarPreviewEventScroll}
                >
                  {calendarPreviewDay.events.map((event) => {
                    const category = getCategoryForEvent(event);
                    const occurrenceDate = getOccurrenceStartForDate(
                      event,
                      calendarPreviewDate,
                    );

                    return (
                      <Pressable
                        accessibilityLabel={`Abrir ${event.title}`}
                        accessibilityRole="button"
                        key={`${calendarPreviewDay.dateKey}-${event.id}`}
                        style={styles.calendarPreviewItem}
                        onPress={() => {
                          setIsCalendarPickerVisible(false);
                          setIsCalendarVisible(false);
                          openEventDetail(event, occurrenceDate);
                        }}
                      >
                        <View
                          style={[
                            styles.compactIconDot,
                            {
                              backgroundColor: event.completed
                                ? "#9CA3AF"
                                : event.color,
                            },
                          ]}
                        >
                          <Ionicons
                            name={category.icon}
                            size={13}
                            color="#FFFFFF"
                          />
                        </View>
                        <View style={styles.calendarPreviewItemBody}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.calendarPreviewItemTitle,
                              event.completed && styles.completedText,
                            ]}
                          >
                            {event.title}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={styles.calendarPreviewItemMeta}
                          >
                            {event.startTime} · {category.label}
                          </Text>
                        </View>
                        <Ionicons
                          name="chevron-forward"
                          size={16}
                          color="#9CA3AF"
                        />
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : (
                <View style={styles.calendarPreviewEmpty}>
                  <Ionicons
                    name="calendar-clear-outline"
                    size={18}
                    color="#6B7280"
                  />
                  <Text style={styles.calendarPreviewEmptyText}>
                    No hay eventos para este día.
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.calendarActionsRow}>
              <Pressable
                accessibilityLabel="Ir a hoy"
                accessibilityRole="button"
                style={styles.calendarSecondaryButton}
                onPress={() => {
                  setCalendarPreviewDateKey(toDateKey(today));
                  setCalendarMonthDate(startOfMonth(today));
                  setIsCalendarPickerVisible(false);
                }}
              >
                <Ionicons name="locate-outline" size={17} color={primaryIconColor} />
                <Text style={styles.todayButtonText}>Hoy</Text>
              </Pressable>
              <Pressable
                accessibilityLabel={
                  canEditActiveAgenda
                    ? "Añadir evento en la fecha seleccionada"
                    : "Agenda compartida de solo lectura"
                }
                accessibilityRole="button"
                style={styles.calendarSecondaryButton}
                onPress={() => {
                  setIsCalendarPickerVisible(false);
                  if (canEditActiveAgenda) {
                    setIsCalendarVisible(false);
                    openNewEventModal(calendarPreviewDate);
                    return;
                  }

                  showReadOnlyAgendaToast();
                }}
              >
                <Ionicons
                  name={canEditActiveAgenda ? "add" : "lock-closed-outline"}
                  size={18}
                  color={primaryIconColor}
                />
                <Text style={styles.todayButtonText}>
                  {canEditActiveAgenda ? "Añadir" : "Solo ver"}
                </Text>
              </Pressable>
              <Pressable
                accessibilityLabel="Ver día seleccionado"
                accessibilityRole="button"
                style={styles.calendarPrimaryButton}
                onPress={() => goToCalendarDate(calendarPreviewDate)}
              >
                <Text style={styles.calendarPrimaryButtonText}>Ver día</Text>
                <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
              </Pressable>
            </View>
            </ScrollView>
          </View>
          {isCalendarPickerVisible ? (
            <View style={styles.calendarPickerOverlay}>
              <Pressable
                accessibilityLabel="Cerrar selector de mes y año"
                style={styles.calendarPickerBackdrop}
                onPress={() => setIsCalendarPickerVisible(false)}
              />
              <View style={styles.calendarQuickPicker}>
                <View style={styles.calendarQuickPickerHeader}>
                  <View>
                    <Text style={styles.sectionLabel}>Mes y año</Text>
                    <Text style={styles.calendarQuickPickerTitle}>
                      {formatMonthYear(calendarMonthDate)}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityLabel="Cerrar selector"
                    accessibilityRole="button"
                    hitSlop={6}
                    style={styles.calendarQuickPickerCloseButton}
                    onPress={() => setIsCalendarPickerVisible(false)}
                  >
                    <Ionicons name="close" size={21} color={primaryIconColor} />
                  </Pressable>
                </View>

                <View style={styles.calendarQuickPickerYearRow}>
                  <Pressable
                    accessibilityLabel="Año anterior"
                    accessibilityRole="button"
                    hitSlop={6}
                    style={styles.calendarQuickPickerStepButton}
                    onPress={() => moveCalendarPickerYear(-1)}
                  >
                    <Ionicons
                      name="remove-outline"
                      size={18}
                      color={primaryIconColor}
                    />
                  </Pressable>
                  <TextInput
                    accessibilityLabel="Año del calendario"
                    keyboardType="number-pad"
                    maxLength={4}
                    onChangeText={setCalendarPickerYear}
                    onSubmitEditing={applyCalendarPickerYear}
                    returnKeyType="done"
                    selectTextOnFocus
                    style={styles.calendarQuickPickerYearInput}
                    value={calendarPickerYear}
                  />
                  <Pressable
                    accessibilityLabel="Año siguiente"
                    accessibilityRole="button"
                    hitSlop={6}
                    style={styles.calendarQuickPickerStepButton}
                    onPress={() => moveCalendarPickerYear(1)}
                  >
                    <Ionicons
                      name="add-outline"
                      size={18}
                      color={primaryIconColor}
                    />
                  </Pressable>
                  <Pressable
                    accessibilityLabel="Usar año escrito"
                    accessibilityRole="button"
                    style={styles.calendarQuickPickerApplyButton}
                    onPress={applyCalendarPickerYear}
                  >
                    <Text style={styles.calendarQuickPickerApplyText}>Usar</Text>
                  </Pressable>
                </View>

                <View style={styles.calendarQuickPickerMonthGrid}>
                  {CALENDAR_MONTH_OPTIONS.map((month) => {
                    const isSelected =
                      month.value === calendarMonthDate.getMonth();

                    return (
                      <Pressable
                        accessibilityLabel={`Ver ${month.label}`}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        key={month.value}
                        style={[
                          styles.calendarQuickPickerMonthButton,
                          isSelected &&
                            styles.calendarQuickPickerMonthButtonSelected,
                        ]}
                        onPress={() => {
                          selectCalendarMonthAndYear(
                            month.value,
                            getCalendarPickerYearOrCurrent(),
                          );
                          setIsCalendarPickerVisible(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.calendarQuickPickerMonthText,
                            isSelected &&
                              styles.calendarQuickPickerMonthTextSelected,
                          ]}
                          numberOfLines={1}
                        >
                          {month.label.slice(0, 3)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={() => closeFiltersPanel()}
        transparent
        visible={isFiltersExpanded}
      >
        <Animated.View
          style={[styles.dayDetailOverlay, { opacity: filtersFadeOpacity }]}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => closeFiltersPanel()}
          />
          <DraggableBottomSheet
            animationKey={isFiltersExpanded}
            onClose={finishCloseFiltersPanel}
            style={styles.filtersBottomSheet}
          >
            <View style={styles.filtersSheetHeader}>
              <View>
                <Text style={styles.sectionLabel}>Buscar</Text>
                <Text style={styles.filtersSheetTitle}>Encuentra tus planes</Text>
                <Text style={styles.filtersSheetSubtitle} numberOfLines={2}>
                  Usa texto, fecha, estado y categoría sin cargar la pantalla principal.
                </Text>
              </View>
            </View>

            <ScrollView
              contentContainerStyle={styles.filtersSheetScrollContent}
              showsVerticalScrollIndicator={false}
              style={styles.filtersSheetScroll}
            >
              <Text style={styles.filtersExpandedSectionLabel}>Texto</Text>
              <View style={styles.filtersExpandedSearch}>
                <Ionicons name="search-outline" size={19} color="#6B7280" />
                <TextInput
                  autoCapitalize="none"
                  onChangeText={setSearchQuery}
                  placeholder="Ej. mañana médico, pendientes, cumpleaños..."
                  placeholderTextColor="#9CA3AF"
                  style={styles.searchInput}
                  value={searchQuery}
                />
                {searchQuery ? (
                  <Pressable
                    accessibilityLabel="Limpiar búsqueda"
                    style={styles.clearSearchButton}
                    onPress={() => setSearchQuery("")}
                  >
                    <Ionicons name="close" size={17} color="#6B7280" />
                  </Pressable>
                ) : null}
              </View>
              {hasSmartSearchIntent ? (
                <View style={styles.smartSearchChips}>
                  {smartSearch.labels.map((label) => (
                    <View key={label} style={styles.smartSearchChip}>
                      <Ionicons
                        name="sparkles-outline"
                        size={12}
                        color="#4D74B8"
                      />
                      <Text style={styles.smartSearchChipText}>{label}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              <Text style={styles.filtersExpandedSectionLabel}>Fecha</Text>
              <View style={styles.filtersExpandedScopeRow}>
                {SEARCH_SCOPES.map((scope) => {
                  const isSelected = searchScope === scope.value;

                  return (
                    <Pressable
                      key={scope.value}
                      style={[
                        styles.searchScopeButton,
                        isSelected && styles.searchScopeButtonSelected,
                      ]}
                      onPress={() => setSearchScope(scope.value)}
                    >
                      <Text
                        style={[
                          styles.searchScopeText,
                          isSelected && styles.searchScopeTextSelected,
                        ]}
                      >
                        {scope.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.filtersExpandedSectionLabel}>Estado</Text>
              <View style={styles.statusFilterRow}>
                {STATUS_FILTERS.map((filter) => {
                  const isSelected = activeStatusFilter === filter.value;

                  return (
                    <Pressable
                      key={filter.value}
                      style={[
                        styles.statusFilterButton,
                        isSelected && styles.statusFilterButtonSelected,
                      ]}
                      onPress={() => setActiveStatusFilter(filter.value)}
                    >
                      <Text
                        style={[
                          styles.statusFilterText,
                          isSelected && styles.statusFilterTextSelected,
                        ]}
                      >
                        {filter.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.filtersExpandedSectionLabel}>Categoría</Text>
              <View style={styles.filtersCategoryGrid}>
                <Pressable
                  style={[
                    styles.filtersCategoryOption,
                    activeCategoryFilter === "all" && styles.filtersCategoryOptionSelected,
                  ]}
                  onPress={() => setActiveCategoryFilter("all")}
                >
                  <Ionicons
                    name="albums-outline"
                    size={17}
                    color={activeCategoryFilter === "all" ? "#FFFFFF" : "#374151"}
                  />
                  <Text
                    style={[
                      styles.filtersCategoryOptionText,
                      activeCategoryFilter === "all" && styles.filtersCategoryOptionTextSelected,
                    ]}
                  >
                    Todas
                  </Text>
                </Pressable>

                {categories.map((category) => {
                  const isSelected = activeCategoryFilter === category.id;

                  return (
                    <Pressable
                      key={category.id}
                      style={[
                        styles.filtersCategoryOption,
                        isSelected && styles.filtersCategoryOptionSelected,
                        isSelected && {
                          backgroundColor: category.color,
                          borderColor: category.color,
                        },
                      ]}
                      onPress={() => setActiveCategoryFilter(category.id)}
                    >
                      <Ionicons
                        name={category.icon}
                        size={17}
                        color={isSelected ? "#FFFFFF" : category.color}
                      />
                      <Text
                        style={[
                          styles.filtersCategoryOptionText,
                          isSelected && styles.filtersCategoryOptionTextSelected,
                        ]}
                        numberOfLines={1}
                      >
                        {category.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.filtersResultsHeader}>
                <View style={styles.filtersResultsTitleBlock}>
                  <Text style={styles.filtersExpandedSectionLabel}>
                    Resultados
                  </Text>
                  <Text style={styles.filtersResultsSubtitle}>
                    {smartSearchLabel} · {activeViewFilterLabel}
                  </Text>
                </View>
                <Text style={styles.filtersResultsCount}>
                  {listResults.length}
                </Text>
              </View>

              {listResults.length === 0 ? (
                <View style={styles.filtersEmptyResults}>
                  <Ionicons
                    name={hasSearchText ? "search-outline" : "calendar-outline"}
                    size={22}
                    color="#6B7280"
                  />
                  <Text style={styles.filtersEmptyResultsText}>
                    {hasSearchText
                      ? "No hay planes que coincidan con esa búsqueda."
                      : "No hay planes en este alcance con los filtros activos."}
                  </Text>
                </View>
              ) : (
                <View style={styles.filtersResultsList}>
                  {listResults.map(({ event, occurrenceDate }) => (
                    <Pressable
                      key={`${event.id}-${toDateKey(occurrenceDate)}-filters`}
                      style={styles.filtersResultItem}
                      onPress={() => {
                        closeFiltersPanel(() => {
                          openEventDetail(event, occurrenceDate);
                        });
                      }}
                    >
                      <View
                        style={[
                          styles.compactIconDot,
                          {
                            backgroundColor: event.completed
                              ? "#9CA3AF"
                              : event.color,
                          },
                        ]}
                      >
                        <Ionicons
                          name={getCategoryForEvent(event).icon}
                          size={11}
                          color="#FFFFFF"
                        />
                      </View>
                      <View style={styles.filtersResultBody}>
                        <Text
                          style={[
                            styles.filtersResultTitle,
                            event.completed && styles.completedText,
                          ]}
                          numberOfLines={1}
                        >
                          {event.title}
                        </Text>
                        <Text style={styles.filtersResultMeta} numberOfLines={1}>
                          {UPCOMING_DATE_FORMATTER.format(occurrenceDate)} ·{" "}
                          {event.startTime}
                          {event.location ? ` · ${event.location}` : ""}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={17} color="#9CA3AF" />
                    </Pressable>
                  ))}
                </View>
              )}
            </ScrollView>

            <View style={styles.filtersSheetActions}>
              <Pressable
                style={styles.filtersSheetSecondaryButton}
                onPress={resetFilters}
              >
                <Text style={styles.filtersSheetSecondaryText}>Limpiar</Text>
              </Pressable>
              <Pressable
                style={styles.filtersSheetPrimaryButton}
                onPress={() => closeFiltersPanel()}
              >
                <Text style={styles.filtersSheetPrimaryText}>Aplicar</Text>
              </Pressable>
            </View>
          </DraggableBottomSheet>
        </Animated.View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={closeCategoryManager}
        transparent
        visible={isCategoryManagerVisible}
      >
        <View style={styles.dayDetailOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={closeCategoryManager}
          />
          <DraggableBottomSheet
            animationKey={isCategoryManagerVisible}
            onClose={closeCategoryManager}
            style={styles.categoryManagerSheet}
          >
            <View style={styles.categoryManagerHeader}>
              <View style={styles.categoryManagerTitleBlock}>
                <Text style={styles.sectionLabel}>Categorías</Text>
                <Text style={styles.categoryManagerTitle}>
                  Personaliza tus tipos de evento
                </Text>
              </View>
              <Pressable style={styles.closeButton} onPress={closeCategoryManager}>
                <Ionicons name="close" size={22} color={primaryIconColor} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.categoryManagerContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.categoryManagerList}>
                {categories.map((category) => {
                  const isEditing = editingCategoryId === category.id;
                  const eventCount = visibleEvents.filter(
                    (event) => event.category === category.id,
                  ).length;

                  return (
                    <Pressable
                      key={category.id}
                      style={[
                        styles.categoryManagerItem,
                        isEditing && { borderColor: category.color },
                      ]}
                      onPress={() => openCategoryManager(category.id)}
                    >
                      <View
                        style={[
                          styles.categoryManagerItemIcon,
                          {
                            backgroundColor: isDark
                              ? "rgba(255,255,255,0.08)"
                              : category.tone,
                          },
                        ]}
                      >
                        <Ionicons
                          name={category.icon}
                          size={19}
                          color={category.color}
                        />
                      </View>
                      <View style={styles.categoryManagerItemBody}>
                        <Text style={styles.categoryManagerItemTitle}>
                          {category.label}
                        </Text>
                        <Text style={styles.categoryManagerItemMeta}>
                          {eventCount} {eventCount === 1 ? "evento" : "eventos"}
                        </Text>
                      </View>
                      <Ionicons name="create-outline" size={18} color="#6B7280" />
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.categoryEditorCard}>
                <Text style={styles.inputLabel}>
                  {editingCategoryId ? "Editar categoría" : "Nueva categoría"}
                </Text>
                <TextInput
                  onChangeText={(value) => {
                    setCategoryForm((currentForm) => ({
                      ...currentForm,
                      label: value,
                    }));
                    setCategoryFormErrors({});
                  }}
                  placeholder="Ej. Viajes, salud, compras..."
                  placeholderTextColor="#9CA3AF"
                  style={[
                    styles.textInput,
                    categoryFormErrors.label && styles.textInputError,
                  ]}
                  value={categoryForm.label}
                />
                {categoryFormErrors.label ? (
                  <Text style={styles.fieldError}>
                    {categoryFormErrors.label}
                  </Text>
                ) : null}

                <Text style={[styles.inputLabel, styles.categoryEditorLabel]}>
                  Icono
                </Text>
                <View style={styles.categoryIconGrid}>
                  {CATEGORY_ICON_OPTIONS.map((icon) => {
                    const isSelected = categoryForm.icon === icon;

                    return (
                      <Pressable
                        key={icon}
                        style={[
                          styles.categoryIconOption,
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
                          size={18}
                          color={isSelected ? "#FFFFFF" : "#374151"}
                        />
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={[styles.inputLabel, styles.categoryEditorLabel]}>
                  Color
                </Text>
                <ScrollView
                  contentContainerStyle={styles.colorScrollContent}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.colorScroll}
                >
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
                          selectCategoryPalette(palette.color, palette.tone)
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
                </ScrollView>
              </View>
            </ScrollView>

            <View style={styles.categoryManagerActions}>
              {editingCategoryId && editingCategoryId !== FALLBACK_CATEGORY_ID ? (
                <Pressable
                  style={styles.deleteButton}
                  onPress={() => {
                    void deleteCategory(editingCategoryId);
                  }}
                >
                  <Ionicons name="trash-outline" size={19} color="#B42318" />
                  <Text style={styles.deleteButtonText}>Borrar</Text>
                </Pressable>
              ) : null}
              <Pressable
                style={styles.categoryManagerSecondaryAction}
                onPress={() => {
                  setEditingCategoryId(null);
                  setCategoryForm(createEmptyCategoryForm());
                  setCategoryFormErrors({});
                }}
              >
                <Text style={styles.categoryManagerSecondaryText}>Nueva</Text>
              </Pressable>
              <Pressable
                style={styles.categoryManagerPrimaryAction}
                onPress={saveCategory}
              >
                <Text style={styles.categoryManagerPrimaryText}>
                  {editingCategoryId ? "Guardar" : "Crear"}
                </Text>
              </Pressable>
            </View>
          </DraggableBottomSheet>
        </View>
      </Modal>

      <Modal
        animationType="none"
        onRequestClose={closeDayDetail}
        transparent
        visible={isDayDetailVisible}
      >
        <Animated.View
          style={[styles.dayDetailOverlay, { opacity: dayDetailFadeOpacity }]}
        >
          <Pressable style={styles.modalBackdrop} onPress={closeDayDetail} />
          <DraggableBottomSheet
            animationKey={isDayDetailVisible}
            onClose={closeDayDetail}
            style={styles.dayDetailCard}
          >
            <View style={styles.dayDetailHeader}>
              <View style={styles.dayDetailTitleBlock}>
                <Text style={styles.sectionLabel}>Vista diaria</Text>
                <Text style={styles.dayDetailTitle}>
                  {FULL_DATE_FORMATTER.format(selectedDay.date)}
                </Text>
                <Text style={styles.dayDetailMeta}>
                  {activeViewFilterLabel} · {selectedDay.events.length}{" "}
                  {selectedDay.events.length === 1 ? "evento" : "eventos"}
                </Text>
              </View>
              <View style={styles.dayDetailActions}>
                <Pressable
                  accessibilityLabel={
                    canEditActiveAgenda
                      ? "Crear evento en este día"
                      : "Agenda compartida de solo lectura"
                  }
                  style={[
                    styles.smallAddButton,
                    !canEditActiveAgenda && styles.smallAddButtonReadOnly,
                  ]}
                  onPress={() => openNewEventModal(selectedDay.date)}
                >
                  <Ionicons
                    name={canEditActiveAgenda ? "add" : "lock-closed-outline"}
                    size={canEditActiveAgenda ? 24 : 21}
                    color="#FFFFFF"
                  />
                </Pressable>
                <Pressable
                  accessibilityLabel="Cerrar vista diaria"
                  style={styles.closeButton}
                  onPress={closeDayDetail}
                >
                  <Ionicons name="close" size={22} color={primaryIconColor} />
                </Pressable>
              </View>
            </View>

            <ScrollView
              contentContainerStyle={styles.dayDetailContent}
              showsVerticalScrollIndicator={false}
            >
              {selectedDay.events.length === 0 ? (
                <AgendaEmptyState
                  actionLabel={canEditActiveAgenda ? "Añadir evento" : undefined}
                  icon="calendar-outline"
                  onAction={() => openNewEventModal(selectedDay.date)}
                  text={
                    canEditActiveAgenda
                      ? "Puedes guardar una cita, una tarea o un recordatorio para este día."
                      : "Esta agenda es de solo lectura. Cuando haya planes, aparecerán aquí."
                  }
                  title="Día sin planes"
                />
              ) : (
                <View style={styles.eventList}>
                  {selectedDay.events.map((event) => (
                    <SwipeableEventRow
                      key={event.id}
                      completed={event.completed}
                      enabled={canEditActiveAgenda}
                      onComplete={() => {
                        void toggleEventCompleted(event.id);
                      }}
                      onDelete={() => {
                        requestDeleteEvent(
                          event.id,
                          "list",
                          getOccurrenceStartForDate(event, selectedDay.date),
                        );
                      }}
                    >
                      <View
                        style={[
                          styles.eventCard,
                          { backgroundColor: isDark ? "#1E293B" : event.tone },
                          event.completed && styles.eventCardCompleted,
                        ]}
                      >
                        <View
                          style={[
                            styles.eventAccent,
                            {
                              backgroundColor: event.completed
                                ? "#9CA3AF"
                                : event.color,
                            },
                          ]}
                        />
                        <View style={styles.eventCardMain}>
                          <Pressable
                            style={styles.eventCardPressable}
                            onPress={() =>
                              openEventDetail(
                                event,
                                getOccurrenceStartForDate(
                                  event,
                                  selectedDay.date,
                                ),
                              )
                            }
                          >
                            <View style={styles.eventBody}>
                              <View style={styles.eventTopRow}>
                                <Text style={styles.eventTime}>
                                  {event.startTime}
                                </Text>
                                <View style={styles.categoryPill}>
                                  <Ionicons
                                    name={getCategoryForEvent(event).icon}
                                    size={13}
                                    color={event.color}
                                  />
                                  <Text
                                    style={[
                                      styles.categoryText,
                                      { color: event.color },
                                    ]}
                                  >
                                    {getCategoryForEvent(event).label}
                                  </Text>
                                </View>
                              </View>
                              <View style={styles.eventTitleRow}>
                                <View
                                  style={[
                                    styles.eventIconBadge,
                                    { backgroundColor: event.color },
                                  ]}
                                >
                                  <Ionicons
                                    name={getCategoryForEvent(event).icon}
                                    size={17}
                                    color="#FFFFFF"
                                  />
                                </View>
                                <Text
                                  style={[
                                    styles.eventTitle,
                                    event.completed && styles.completedText,
                                  ]}
                                >
                                  {event.title}
                                </Text>
                                <Ionicons
                                  name={
                                    canEditActiveAgenda
                                      ? "create-outline"
                                      : "eye-outline"
                                  }
                                  size={18}
                                  color="#4B5563"
                                />
                              </View>
                              {event.location ? (
                                <View style={styles.eventLocationRow}>
                                  <Ionicons
                                    name="location-outline"
                                    size={14}
                                    color={event.color}
                                  />
                                  <Text
                                    style={[
                                      styles.eventLocationText,
                                      { color: event.color },
                                    ]}
                                  >
                                    {event.location}
                                  </Text>
                                </View>
                              ) : null}
                              <Text style={styles.eventDescription}>
                                {event.description}
                              </Text>
                              <View style={styles.dayDetailPills}>
                                <ReminderBadge
                                  currentTime={currentTime}
                                  event={event}
                                  occurrenceDate={getOccurrenceStartForDate(
                                    event,
                                    selectedDay.date,
                                  )}
                                  variant="inline"
                                />
                                <EventTaskPill
                                  color={event.color}
                                  tasks={getTasksForEvent(event.id)}
                                  variant="inline"
                                />
                                {event.recurrence !== "none" ? (
                                  <View style={styles.recurrencePill}>
                                    <Ionicons
                                      name="repeat-outline"
                                      size={13}
                                      color={event.color}
                                    />
                                    <Text
                                      style={[
                                        styles.recurrenceText,
                                        { color: event.color },
                                      ]}
                                    >
                                      {getRecurrenceSummaryLabel(event)}
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                            </View>
                          </Pressable>
                        </View>
                      </View>
                    </SwipeableEventRow>
                  ))}
                </View>
              )}
            </ScrollView>
          </DraggableBottomSheet>
        </Animated.View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={closeEventDetail}
        transparent
        visible={isEventDetailVisible}
      >
        <Animated.View
          style={[styles.modalOverlay, { opacity: eventDetailFadeOpacity }]}
        >
          <Pressable style={styles.modalBackdrop} onPress={closeEventDetail} />
          <DraggableBottomSheet
            animationKey={`${selectedEventId ?? "none"}-${isEventDetailVisible}`}
            onClose={closeEventDetail}
            style={[styles.modalCard, styles.eventDetailCard]}
          >
            {selectedDetailEvent ? (
              <>
                <View style={styles.eventDetailHero}>
                  <View
                    style={[
                      styles.eventDetailIcon,
                      { backgroundColor: selectedDetailEvent.color },
                    ]}
                  >
                    <Ionicons
                      name={selectedDetailCategory.icon}
                      size={28}
                      color="#FFFFFF"
                    />
                  </View>
                  <View style={styles.eventDetailHeaderText}>
                    <Text style={styles.sectionLabel}>Detalle del evento</Text>
                    <Text style={styles.eventDetailTitle}>
                      {selectedDetailEvent.title}
                    </Text>
                    <Text style={styles.eventDetailSubtitle}>
                      {FULL_DATE_FORMATTER.format(
                        selectedDetailOccurrenceDate ??
                          parseDateKey(selectedDetailEvent.dateKey),
                      )}
                      {' · '}
                      {selectedDetailEvent.startTime}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityLabel="Cerrar detalle del evento"
                    style={styles.closeButton}
                    onPress={closeEventDetail}
                  >
                    <Ionicons name="close" size={22} color={primaryIconColor} />
                  </Pressable>
                </View>

                <ScrollView
                  contentContainerStyle={styles.eventDetailContent}
                  style={styles.eventDetailScroll}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.eventDetailStatusCard}>
                    <View
                      style={[
                        styles.eventDetailStatusDot,
                        {
                          backgroundColor: selectedDetailEvent.completed
                            ? "#3D8B7D"
                            : selectedDetailReminderInfo?.color ??
                              selectedDetailEvent.color,
                        },
                      ]}
                    >
                      <Ionicons
                        name={
                          selectedDetailEvent.completed
                            ? "checkmark"
                            : selectedDetailReminderInfo?.icon ?? "time-outline"
                        }
                        size={18}
                        color="#FFFFFF"
                      />
                    </View>
                    <View style={styles.eventDetailStatusTextBlock}>
                      <Text style={styles.eventDetailStatusTitle}>
                        {selectedDetailReminderInfo?.label ??
                          (selectedDetailEvent.completed
                            ? "Evento completado"
                            : "Evento pendiente")}
                      </Text>
                      <Text style={styles.eventDetailStatusText}>
                        {selectedDetailEvent.completed
                          ? "Este plan ya aparece como hecho."
                          : "Todavía queda por completar este plan."}
                      </Text>
                      {selectedDetailOccurrenceDate ? (
                        <ReminderBadge
                          currentTime={currentTime}
                          event={selectedDetailEvent}
                          occurrenceDate={selectedDetailOccurrenceDate}
                          variant="detail"
                        />
                      ) : null}
                    </View>
                  </View>

                  <View style={styles.eventDetailInfoGrid}>
                    <View style={styles.eventDetailInfoCard}>
                      <Ionicons name="pricetag-outline" size={18} color={selectedDetailEvent.color} />
                      <Text style={styles.eventDetailInfoLabel}>Categoría</Text>
                      <Text style={styles.eventDetailInfoValue}>
                        {selectedDetailCategory.label}
                      </Text>
                    </View>
                    <View style={styles.eventDetailInfoCard}>
                      <Ionicons name="time-outline" size={18} color={selectedDetailEvent.color} />
                      <Text style={styles.eventDetailInfoLabel}>Hora</Text>
                      <Text style={styles.eventDetailInfoValue}>
                        {selectedDetailEvent.startTime}
                      </Text>
                    </View>
                    <View style={styles.eventDetailInfoCard}>
                      <Ionicons name="notifications-outline" size={18} color={selectedDetailEvent.color} />
                      <Text style={styles.eventDetailInfoLabel}>Recordatorio</Text>
                      <Text style={styles.eventDetailInfoValue}>
                        {getReminderDisplayLabel(
                          selectedDetailEvent.reminder,
                          selectedDetailEvent.reminderCustomAt,
                        )}
                      </Text>
                    </View>
                    <View style={styles.eventDetailInfoCard}>
                      <Ionicons name="repeat-outline" size={18} color={selectedDetailEvent.color} />
                      <Text style={styles.eventDetailInfoLabel}>Repetición</Text>
                      <Text style={styles.eventDetailInfoValue} numberOfLines={2}>
                        {selectedDetailEvent.recurrence === "none"
                          ? "No se repite"
                          : getRecurrenceSummaryLabel(selectedDetailEvent)}
                      </Text>
                    </View>
                  </View>

                  {selectedDetailTasks.length > 0 ? (
                    <View style={styles.eventDetailSection}>
                      <View style={styles.eventDetailSectionHeader}>
                        <Ionicons
                          name="checkbox-outline"
                          size={18}
                          color={selectedDetailEvent.color}
                        />
                        <Text style={styles.eventDetailSectionTitle}>
                          Checklist
                        </Text>
                      </View>
                      <EventTaskPill
                        color={selectedDetailEvent.color}
                        tasks={selectedDetailTasks}
                        variant="detail"
                      />
                      <View style={styles.eventDetailProgressCard}>
                        <View style={styles.eventDetailProgressHeader}>
                          <Text style={styles.eventDetailProgressTitle}>
                            Progreso
                          </Text>
                          <Text style={styles.eventDetailProgressValue}>
                            {selectedDetailTaskStats.completed}/
                            {selectedDetailTaskStats.total}
                          </Text>
                        </View>
                        <View style={styles.eventDetailProgressTrack}>
                          <View
                            style={[
                              styles.eventDetailProgressFill,
                              {
                                backgroundColor: selectedDetailEvent.color,
                                width: `${Math.round(
                                  selectedDetailTaskProgress * 100,
                                )}%`,
                              },
                            ]}
                          />
                        </View>
                        <Text style={styles.eventDetailProgressText}>
                          {selectedDetailTaskStats.pending === 0
                            ? "Checklist completada."
                            : `${selectedDetailTaskStats.pending} ${
                                selectedDetailTaskStats.pending === 1
                                  ? "tarea pendiente"
                                  : "tareas pendientes"
                              } antes de completar este plan.`}
                        </Text>
                      </View>
                      <View style={styles.detailTaskList}>
                        {selectedDetailTasks.map((task) => (
                          <Pressable
                            key={task.id}
                            accessibilityState={{
                              checked: task.completed,
                              disabled: !canEditActiveAgenda,
                            }}
                            style={styles.detailTaskRow}
                            onPress={() => {
                              if (canEditActiveAgenda) {
                                void toggleEventTaskCompleted(task.id);
                                return;
                              }

                              showReadOnlyAgendaToast();
                            }}
                          >
                            <View
                              style={[
                                styles.detailTaskCheck,
                                task.completed && styles.detailTaskCheckDone,
                              ]}
                            >
                              <Ionicons
                                name={
                                  task.completed
                                    ? "checkmark"
                                    : "ellipse-outline"
                                }
                                size={16}
                                color={
                                  task.completed ? "#FFFFFF" : selectedDetailEvent.color
                                }
                              />
                            </View>
                            <Text
                              style={[
                                styles.detailTaskText,
                                task.completed && styles.detailTaskTextDone,
                              ]}
                            >
                              {task.title}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  ) : null}

                  {selectedDetailEvent.location ? (
                    <View style={styles.eventDetailSection}>
                      <View style={styles.eventDetailSectionHeader}>
                        <Ionicons name="location-outline" size={18} color={selectedDetailEvent.color} />
                        <Text style={styles.eventDetailSectionTitle}>Ubicación</Text>
                      </View>
                      <Text style={styles.eventDetailSectionText}>
                        {selectedDetailEvent.location}
                      </Text>
                    </View>
                  ) : null}

                  <View style={styles.eventDetailSection}>
                    <View style={styles.eventDetailSectionHeader}>
                      <Ionicons name="document-text-outline" size={18} color={selectedDetailEvent.color} />
                      <Text style={styles.eventDetailSectionTitle}>Notas</Text>
                    </View>
                    <Text style={styles.eventDetailSectionText}>
                      {selectedDetailEvent.description}
                    </Text>
                  </View>

                </ScrollView>

                {canEditActiveAgenda ? (
                  <View style={styles.eventDetailActions}>
                    <Pressable
                      style={[
                        styles.eventDetailPrimaryAction,
                        selectedDetailEvent.completed &&
                          styles.eventDetailPrimaryActionDone,
                      ]}
                      onPress={() => {
                        void toggleSelectedDetailEventCompleted();
                      }}
                    >
                      <Ionicons
                        name={
                          selectedDetailEvent.completed
                            ? "refresh-outline"
                            : "checkmark"
                        }
                        size={20}
                        color="#FFFFFF"
                      />
                      <Text style={styles.eventDetailPrimaryActionText}>
                        {selectedDetailEvent.completed ? "Reabrir" : "Completar"}
                      </Text>
                    </Pressable>

                    <Pressable
                      style={styles.eventDetailSecondaryAction}
                      onPress={editSelectedDetailEvent}
                    >
                      <Ionicons
                        name="create-outline"
                        size={20}
                        color={primaryIconColor}
                      />
                      <Text style={styles.eventDetailSecondaryActionText}>
                        Editar
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityLabel="Duplicar evento"
                      style={[
                        styles.eventDetailIconAction,
                        styles.eventDetailDuplicateAction,
                      ]}
                      onPress={duplicateSelectedDetailEvent}
                    >
                      <Ionicons name="copy-outline" size={20} color="#4D74B8" />
                    </Pressable>

                    <Pressable
                      accessibilityLabel="Borrar evento"
                      style={[
                        styles.eventDetailIconAction,
                        styles.eventDetailDeleteAction,
                      ]}
                      onPress={deleteSelectedDetailEvent}
                    >
                      <Ionicons name="trash-outline" size={20} color="#B42318" />
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.eventDetailReadOnlyNotice}>
                    <View style={styles.eventDetailReadOnlyIcon}>
                      <Ionicons
                        name="lock-closed-outline"
                        size={18}
                        color="#FFFFFF"
                      />
                    </View>
                    <View style={styles.eventDetailReadOnlyTextBlock}>
                      <Text style={styles.eventDetailReadOnlyTitle}>
                        Agenda de solo lectura
                      </Text>
                      <Text style={styles.eventDetailReadOnlyText}>
                        Puedes consultar este evento, pero solo un editor puede
                        cambiarlo.
                      </Text>
                    </View>
                  </View>
                )}
              </>
            ) : null}
          </DraggableBottomSheet>
          {isDeleteConfirmVisible ? (
            <View style={styles.confirmOverlay}>
              <Pressable
                style={styles.timePickerBackdrop}
                onPress={cancelDeleteEvent}
              />
              <Animated.View
                style={[
                  styles.confirmCard,
                  {
                    opacity: deleteConfirmOpacity,
                    transform: [{ scale: deleteConfirmScale }],
                  },
                ]}
              >
                <View style={styles.confirmIcon}>
                  <Ionicons name="trash-outline" size={24} color="#B42318" />
                </View>
                <Text style={styles.confirmTitle}>Borrar evento</Text>
                <Text style={styles.confirmText}>
                  Este evento se eliminará de la agenda local.
                </Text>
                <View style={styles.confirmActions}>
                  <Pressable
                    style={styles.cancelDeleteButton}
                    onPress={cancelDeleteEvent}
                  >
                    <Text style={styles.cancelDeleteButtonText}>Cancelar</Text>
                  </Pressable>
                  <Pressable
                    style={styles.confirmDeleteButton}
                    onPress={confirmDeleteEvent}
                  >
                    <Text style={styles.confirmDeleteButtonText}>Borrar</Text>
                  </Pressable>
                </View>
              </Animated.View>
            </View>
          ) : null}
        </Animated.View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={closeEventModal}
        transparent
        visible={isEventModalVisible}
      >
        <Animated.View
          style={[styles.modalOverlay, { opacity: eventModalFadeOpacity }]}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.modalOverlay}
          >
            <Pressable style={styles.modalBackdrop} onPress={closeEventModal} />
            <DraggableBottomSheet
              animationKey={`${editingEventId ?? "new"}-${isEventModalVisible}`}
              canClose={requestEventModalClose}
              onClose={finishCloseEventModal}
              style={styles.modalCard}
            >
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleBlock}>
                <Text style={styles.sectionLabel}>
                  {editingEventId ? "Editar evento" : "Nuevo evento"}
                </Text>
                <Text style={styles.modalTitle}>
                  {editingEventId ? "Ajustar plan" : "Guardar plan"}
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Cerrar nuevo evento"
                style={styles.closeButton}
                onPress={closeEventModal}
              >
                <Ionicons name="close" size={22} color={primaryIconColor} />
              </Pressable>
            </View>

            <ScrollView
              ref={modalScrollRef}
              contentContainerStyle={styles.modalContent}
              keyboardShouldPersistTaps="handled"
              onScroll={(event) => {
                modalScrollOffsetRef.current =
                  event.nativeEvent.contentOffset.y;
              }}
              scrollEventThrottle={16}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.formSummaryCard}>
                <View
                  style={[
                    styles.formSummaryIcon,
                    { backgroundColor: form.color },
                  ]}
                >
                  <Ionicons
                    name={getCategory(form.category).icon}
                    size={20}
                    color="#FFFFFF"
                  />
                </View>
                <View style={styles.formSummaryTextBlock}>
                  <Text style={styles.formSummaryTitle} numberOfLines={1}>
                    {form.title.trim() || "Nuevo plan"}
                  </Text>
                  <Text style={styles.formSummaryMeta} numberOfLines={1}>
                    {form.startTime} · {getCategory(form.category).label}
                    {form.location.trim() ? ` · ${form.location.trim()}` : ""}
                  </Text>
                </View>
              </View>

              {agendaScopes.length > 1 ? (
                <View
                  style={[
                    styles.formAgendaScopeCard,
                    !canEditActiveAgenda && styles.formAgendaScopeCardReadOnly,
                  ]}
                >
                  <View
                    style={[
                      styles.formAgendaScopeIcon,
                      { backgroundColor: activeAgendaScope.color },
                    ]}
                  >
                    <Ionicons
                      name={getAgendaScopeIcon(activeAgendaScope)}
                      size={16}
                      color="#FFFFFF"
                    />
                  </View>
                  <View style={styles.formAgendaScopeTextBlock}>
                    <Text style={styles.formAgendaScopeTitle} numberOfLines={1}>
                      {editingEventId ? "Evento en" : "Se guardará en"}{" "}
                      {activeAgendaScope.label}
                    </Text>
                    <Text style={styles.formAgendaScopeText} numberOfLines={1}>
                      {activeAgendaDestinationLabel}
                    </Text>
                  </View>
                  <View style={styles.formAgendaScopeBadge}>
                    <Text
                      style={styles.formAgendaScopeBadgeText}
                      numberOfLines={1}
                    >
                      {getAgendaScopeRoleLabel(activeAgendaScope)}
                    </Text>
                  </View>
                </View>
              ) : null}

              {!editingEventId ? (
                <View style={styles.formSectionCard}>
                  <View style={styles.formSectionHeader}>
                    <Ionicons
                      name="albums-outline"
                      size={18}
                      color="#7C6250"
                    />
                    <Text style={styles.formSectionTitle}>Plantillas</Text>
                  </View>
                  <Text style={styles.formSectionHint}>
                    Si una plantilla ya está aplicada, tócala otra vez para
                    volver al estado inicial del formulario.
                  </Text>

                  <ScrollView
                    contentContainerStyle={styles.templateStripContent}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.templateStrip}
                  >
                    {eventTemplates.map((template) => {
                      const templateCategory = getCategory(template.categoryId);
                      const isSelected = isEventTemplateSelected(template);

                      return (
                        <Pressable
                          key={template.id}
                          style={[
                            styles.templateCard,
                            isSelected && {
                              borderColor: templateCategory.color,
                              backgroundColor: isDark
                                ? "rgba(255,255,255,0.08)"
                                : templateCategory.tone,
                            },
                          ]}
                          onPress={() => applyEventTemplate(template)}
                        >
                          <View
                            style={[
                              styles.templateIcon,
                              { backgroundColor: templateCategory.color },
                            ]}
                          >
                            <Ionicons
                              name={template.icon}
                              size={19}
                              color="#FFFFFF"
                            />
                          </View>
                          <Text style={styles.templateTitle} numberOfLines={1}>
                            {template.label}
                          </Text>
                          <Text style={styles.templateMeta} numberOfLines={1}>
                            {template.tasks.length} tareas
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              ) : null}

              <View style={styles.formSectionCard}>
                <View style={styles.formSectionHeader}>
                  <Ionicons name="create-outline" size={18} color="#7C6250" />
                  <Text style={styles.formSectionTitle}>Información básica</Text>
                </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Título</Text>
                <TextInput
                  onChangeText={(value) => updateForm("title", value)}
                  placeholder="Ej. Merienda, médico, cumple..."
                  placeholderTextColor="#9CA3AF"
                  style={[
                    styles.textInput,
                    formErrors.title && styles.textInputError,
                  ]}
                  value={form.title}
                />
                {formErrors.title ? (
                  <Text style={styles.fieldError}>{formErrors.title}</Text>
                ) : null}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Ubicación</Text>
                <View style={styles.locationInputWrap}>
                  <Ionicons name="location-outline" size={18} color="#6B7280" />
                  <TextInput
                    onChangeText={(value) => updateForm("location", value)}
                    placeholder="Ej. casa, restaurante, consulta..."
                    placeholderTextColor="#9CA3AF"
                    style={styles.locationInput}
                    value={form.location}
                  />
                </View>
              </View>

              </View>

              <View style={styles.formSectionCard}>
                <View style={styles.formSectionHeader}>
                  <Ionicons name="calendar-outline" size={18} color="#7C6250" />
                  <Text style={styles.formSectionTitle}>Fecha y hora</Text>
                </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Día</Text>
                <View style={styles.modalDayStripHeader}>
                  <Pressable
                    accessibilityLabel="Mes anterior"
                    accessibilityRole="button"
                    style={styles.modalDayMonthButton}
                    onPress={() => moveFormMonth(-1)}
                  >
                    <Ionicons
                      name="chevron-back"
                      size={17}
                      color={primaryIconColor}
                    />
                  </Pressable>
                  <Pressable
                    accessibilityHint="Abre el selector rápido de mes y año"
                    accessibilityLabel={`Cambiar fecha del evento. Actual: ${formMonthLabel}`}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isFormDatePickerVisible }}
                    style={[
                      styles.modalDayPickerTrigger,
                      isFormDatePickerVisible &&
                        styles.modalDayPickerTriggerActive,
                    ]}
                    onPress={() => {
                      setIsFormDatePickerVisible((isVisible) => !isVisible);
                      void playAgendaActionFeedback("selection");
                    }}
                  >
                    <View style={styles.modalDayPickerTitleRow}>
                      <Text style={styles.modalDayStripMonthLabel}>
                        {formMonthLabel}
                      </Text>
                      <Ionicons
                        name={
                          isFormDatePickerVisible
                            ? "chevron-up"
                            : "chevron-down"
                        }
                        size={15}
                        color={primaryIconColor}
                      />
                    </View>
                  </Pressable>
                  <Pressable
                    accessibilityLabel="Mes siguiente"
                    accessibilityRole="button"
                    style={styles.modalDayMonthButton}
                    onPress={() => moveFormMonth(1)}
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={17}
                      color={primaryIconColor}
                    />
                  </Pressable>
                </View>
                <ScrollView
                  ref={modalDayStripScrollRef}
                  contentContainerStyle={styles.modalDayStripContent}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.modalDayStrip}
                >
                  {formMonthDays.map((day) => {
                    const isSelected = form.dateKey === day.dateKey;

                    return (
                      <Pressable
                        key={day.dateKey}
                        style={[
                          styles.modalDayButton,
                          { width: modalDayStripButtonWidth },
                          isSelected && styles.modalDayButtonSelected,
                        ]}
                        onPress={() => {
                          setIsFormDatePickerVisible(false);
                          updateForm("dateKey", day.dateKey);
                        }}
                      >
                        <Text
                          style={[
                            styles.modalDayLabel,
                            isSelected && styles.modalDayTextSelected,
                          ]}
                        >
                          {day.label}
                        </Text>
                        <Text
                          style={[
                            styles.modalDayNumber,
                            isSelected && styles.modalDayTextSelected,
                          ]}
                        >
                          {day.date.getDate()}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Hora</Text>
                <Pressable
                  style={styles.timeSelectButton}
                  onPress={() => openTimePicker()}
                >
                  <Ionicons name="time-outline" size={18} color="#6B7280" />
                  <Text style={styles.timeSelectText}>{form.startTime}</Text>
                </Pressable>
              </View>

              </View>

              <View style={styles.formSectionCard}>
                <View style={styles.formSectionHeader}>
                  <Ionicons name="sparkles-outline" size={18} color="#7C6250" />
                  <Text style={styles.formSectionTitle}>Tipo de evento</Text>
                </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Categoría</Text>
                <View style={styles.categoryGrid}>
                  {categories.map((category) => {
                    const isSelected = form.category === category.id;

                    return (
                      <Pressable
                        key={category.id}
                        style={[
                          styles.categoryOption,
                          isSelected && styles.categoryOptionSelected,
                          isSelected && { borderColor: category.color },
                        ]}
                        onPress={() => selectCategory(category)}
                      >
                        <View
                          style={[
                            styles.categoryOptionIcon,
                            { backgroundColor: category.color },
                          ]}
                        >
                          <Ionicons
                            name={category.icon}
                            size={18}
                            color="#FFFFFF"
                          />
                        </View>
                        <Text style={styles.categoryOptionText}>
                          {category.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Recordatorio</Text>
                <View style={styles.optionWrap}>
                  {REMINDER_OPTIONS.map((option) => {
                    const isSelected = form.reminder === option;

                    return (
                      <Pressable
                        key={option}
                        style={[
                          styles.optionPill,
                          isSelected && styles.optionPillSelected,
                        ]}
                        onPress={() => updateForm("reminder", option)}
                      >
                        <Text
                          style={[
                            styles.optionPillText,
                            isSelected && styles.optionPillTextSelected,
                          ]}
                        >
                          {option}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {form.reminder === CUSTOM_REMINDER_OPTION ? (
                  <View style={styles.customReminderPanel}>
                    <View style={styles.customReminderSummary}>
                      <View style={styles.customReminderIcon}>
                        <Ionicons
                          name="alarm-outline"
                          size={18}
                          color="#FFFFFF"
                        />
                      </View>
                      <View style={styles.customReminderTextBlock}>
                        <Text style={styles.customReminderTitle}>
                          {UPCOMING_DATE_FORMATTER.format(
                            formReminderCustomDate,
                          )}
                        </Text>
                        <Text style={styles.customReminderMeta}>
                          {formReminderCustomDate.getTime() ===
                          formEventStartDate.getTime()
                            ? `A la hora del evento · ${form.startTime}`
                            : `${getReminderCustomTime(
                                form.reminderCustomAt,
                                form.startTime,
                              )} · antes de ${form.startTime}`}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityLabel="Elegir hora del aviso"
                        style={styles.customReminderTimeButton}
                        onPress={openReminderTimePicker}
                      >
                        <Ionicons
                          name="time-outline"
                          size={16}
                          color={primaryIconColor}
                        />
                        <Text style={styles.customReminderTimeButtonText}>
                          Hora
                        </Text>
                      </Pressable>
                    </View>

                    <View style={styles.modalDayStripHeader}>
                      <Pressable
                        accessibilityLabel="Mes anterior del aviso"
                        style={styles.modalDayMonthButton}
                        onPress={() => moveReminderCustomMonth(-1)}
                      >
                        <Ionicons
                          name="chevron-back"
                          size={17}
                          color={primaryIconColor}
                        />
                      </Pressable>
                      <Text style={styles.modalDayStripMonthLabel}>
                        {reminderCustomMonthLabel}
                      </Text>
                      <Pressable
                        accessibilityLabel="Mes siguiente del aviso"
                        style={styles.modalDayMonthButton}
                        onPress={() => moveReminderCustomMonth(1)}
                      >
                        <Ionicons
                          name="chevron-forward"
                          size={17}
                          color={primaryIconColor}
                        />
                      </Pressable>
                    </View>
                    <ScrollView
                      contentContainerStyle={styles.modalDayStripContent}
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.modalDayStrip}
                    >
                      {reminderCustomMonthDays.map((day) => {
                        const isSelected =
                          getReminderCustomDateKey(form.reminderCustomAt) ===
                          day.dateKey;

                        return (
                          <Pressable
                            disabled={day.isAfterEvent}
                            key={day.dateKey}
                            style={[
                              styles.modalDayButton,
                              { width: modalDayStripButtonWidth },
                              isSelected && styles.modalDayButtonSelected,
                              day.isAfterEvent && styles.modalDayButtonDisabled,
                            ]}
                            onPress={() => selectReminderCustomDate(day.date)}
                          >
                            <Text
                              style={[
                                styles.modalDayLabel,
                                isSelected && styles.modalDayTextSelected,
                                day.isAfterEvent &&
                                  styles.modalDayTextDisabled,
                              ]}
                            >
                              {day.label}
                            </Text>
                            <Text
                              style={[
                                styles.modalDayNumber,
                                isSelected && styles.modalDayTextSelected,
                                day.isAfterEvent &&
                                  styles.modalDayTextDisabled,
                              ]}
                            >
                              {day.date.getDate()}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                    <Text style={styles.customReminderHint}>
                      El aviso libre siempre debe quedar antes de la hora del
                      evento.
                    </Text>
                    {formHints.reminder ? (
                      <View style={styles.customReminderWarning}>
                        <Ionicons
                          name="information-circle-outline"
                          size={15}
                          color="#B7791F"
                        />
                        <Text style={styles.customReminderWarningText}>
                          {formHints.reminder}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
                {formErrors.reminder ? (
                  <Text style={styles.fieldError}>{formErrors.reminder}</Text>
                ) : null}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Repetir</Text>
                <View style={styles.optionWrap}>
                  {RECURRENCE_OPTIONS.map((option) => {
                    const isSelected = form.recurrence === option.value;

                    return (
                      <Pressable
                        key={option.value}
                        style={[
                          styles.optionPill,
                          isSelected && styles.optionPillSelected,
                        ]}
                        onPress={() => selectRecurrence(option.value)}
                      >
                        <Text
                          style={[
                            styles.optionPillText,
                            isSelected && styles.optionPillTextSelected,
                          ]}
                        >
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {form.recurrence !== "none" ? (
                  <View style={styles.recurrenceAdvancedBox}>
                    <View style={styles.recurrenceAdvancedHeader}>
                      <View>
                        <Text style={styles.recurrenceAdvancedTitle}>
                          {getRecurrenceSummaryLabel({
                            dateKey: form.dateKey,
                            recurrence: form.recurrence,
                            recurrenceEndDate: form.recurrenceEndDate,
                            recurrenceInterval: form.recurrenceInterval,
                            recurrenceWeekdays: form.recurrenceWeekdays,
                          })}
                        </Text>
                        <Text style={styles.recurrenceAdvancedHint}>
                          Ajusta cada cuánto se repite y cuándo termina.
                        </Text>
                      </View>
                    </View>

                    <View style={styles.recurrenceControlRow}>
                      <Text style={styles.recurrenceControlLabel}>
                        Intervalo
                      </Text>
                      <View style={styles.recurrenceStepper}>
                        <Pressable
                          accessibilityLabel="Reducir intervalo"
                          style={styles.recurrenceStepperButton}
                          onPress={() => changeRecurrenceInterval(-1)}
                        >
                          <Ionicons name="remove" size={18} color={primaryIconColor} />
                        </Pressable>
                        <Text style={styles.recurrenceStepperValue}>
                          {form.recurrenceInterval}
                        </Text>
                        <Pressable
                          accessibilityLabel="Aumentar intervalo"
                          style={styles.recurrenceStepperButton}
                          onPress={() => changeRecurrenceInterval(1)}
                        >
                          <Ionicons name="add" size={18} color={primaryIconColor} />
                        </Pressable>
                      </View>
                    </View>

                    {form.recurrence === "weekly" ? (
                      <View style={styles.recurrenceWeekdaysRow}>
                        {RECURRENCE_WEEK_DAYS.map((weekday) => {
                          const isSelected = form.recurrenceWeekdays.includes(
                            weekday.value,
                          );

                          return (
                            <Pressable
                              key={weekday.value}
                              style={[
                                styles.recurrenceWeekdayButton,
                                isSelected &&
                                  styles.recurrenceWeekdayButtonSelected,
                              ]}
                              onPress={() =>
                                toggleRecurrenceWeekday(weekday.value)
                              }
                            >
                              <Text
                                style={[
                                  styles.recurrenceWeekdayText,
                                  isSelected &&
                                    styles.recurrenceWeekdayTextSelected,
                                ]}
                              >
                                {weekday.label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : null}

                    <Text style={styles.recurrenceControlLabel}>Termina</Text>
                    <View style={styles.optionWrap}>
                      {RECURRENCE_END_OPTIONS.map((option) => {
                        const optionDateKey =
                          option.months === null
                            ? undefined
                            : toDateKey(
                                addMonths(
                                  parseDateKey(form.dateKey),
                                  option.months,
                                ),
                              );
                        const isSelected =
                          form.recurrenceEndDate === optionDateKey;

                        return (
                          <Pressable
                            key={option.label}
                            style={[
                              styles.optionPill,
                              isSelected && styles.optionPillSelected,
                            ]}
                            onPress={() => setRecurrenceEnd(option.months)}
                          >
                            <Text
                              style={[
                                styles.optionPillText,
                                isSelected && styles.optionPillTextSelected,
                              ]}
                            >
                              {option.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Color</Text>
                <ScrollView
                  contentContainerStyle={styles.colorScrollContent}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.colorScroll}
                >
                  {EVENT_COLORS.map((palette) => {
                    const isSelected = form.color === palette.color;

                    return (
                      <Pressable
                        accessibilityLabel={`Elegir color ${palette.color}`}
                        key={palette.color}
                        style={[
                          styles.colorSwatchOuter,
                          isSelected && styles.colorSwatchOuterSelected,
                        ]}
                        onPress={() => selectColor(palette.color, palette.tone)}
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
                </ScrollView>
              </View>

              </View>

              <View style={styles.formSectionCard}>
                <View style={styles.formSectionHeader}>
                  <Ionicons name="document-text-outline" size={18} color="#7C6250" />
                  <Text style={styles.formSectionTitle}>Notas</Text>
                </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Notas</Text>
                <TextInput
                  multiline
                  onChangeText={(value) => updateForm("description", value)}
                  onFocus={nudgeModalScrollForNotes}
                  placeholder="Detalles, sitio, cosas que llevar..."
                  placeholderTextColor="#9CA3AF"
                  style={[styles.textInput, styles.notesInput]}
                  textAlignVertical="top"
                  value={form.description}
                />
              </View>

              </View>

              <View style={styles.formSectionCard}>
                <View style={styles.formSectionHeader}>
                  <Ionicons name="checkbox-outline" size={18} color="#7C6250" />
                  <Text style={styles.formSectionTitle}>Checklist</Text>
                </View>

                <View style={styles.taskComposer}>
                  <TextInput
                    multiline
                    onChangeText={setTaskDraft}
                    onSubmitEditing={addFormTask}
                    placeholder="Añadir tarea dentro del evento"
                    placeholderTextColor="#9CA3AF"
                    returnKeyType="done"
                    scrollEnabled={false}
                    style={styles.taskComposerInput}
                    textAlignVertical="top"
                    value={taskDraft}
                  />
                  <Pressable
                    accessibilityLabel="Añadir tarea"
                    disabled={!taskDraft.trim()}
                    style={[
                      styles.taskComposerButton,
                      !taskDraft.trim() && styles.taskComposerButtonDisabled,
                    ]}
                    onPress={addFormTask}
                  >
                    <Ionicons name="add" size={20} color="#FFFFFF" />
                  </Pressable>
                </View>

                {formTasks.length === 0 ? (
                  <View style={styles.taskEmptyBox}>
                    <Ionicons
                      name="list-outline"
                      size={18}
                      color="#6B7280"
                    />
                    <Text style={styles.taskEmptyText}>
                      Puedes guardar pasos pequeños para este plan.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.taskListEditor}>
                    {formTasks.map((task) => (
                      <View key={task.id} style={styles.taskEditorRow}>
                        <Pressable
                          accessibilityLabel={
                            task.completed
                              ? "Marcar tarea como pendiente"
                              : "Marcar tarea como hecha"
                          }
                          style={[
                            styles.taskEditorCheck,
                            task.completed && styles.taskEditorCheckDone,
                          ]}
                          onPress={() => toggleFormTask(task.id)}
                        >
                          <Ionicons
                            name={
                              task.completed ? "checkmark" : "ellipse-outline"
                            }
                            size={17}
                            color={task.completed ? "#FFFFFF" : "#3D8B7D"}
                          />
                        </Pressable>
                        <TextInput
                          multiline
                          onChangeText={(value) =>
                            updateFormTaskTitle(task.id, value)
                          }
                          placeholder="Nombre de la tarea"
                          placeholderTextColor="#9CA3AF"
                          scrollEnabled={false}
                          style={[
                            styles.taskEditorInput,
                            task.completed && styles.taskEditorInputDone,
                          ]}
                          textAlignVertical="top"
                          value={task.title}
                        />
                        <Pressable
                          accessibilityLabel="Borrar tarea"
                          hitSlop={8}
                          style={styles.taskEditorDelete}
                          onPress={() => deleteFormTask(task.id)}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={18}
                            color="#B42318"
                          />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {editingEventId ? (
                <Pressable
                  style={[
                    styles.completedToggle,
                    form.completed && styles.completedToggleActive,
                  ]}
                  onPress={() =>
                    setForm((currentForm) => ({
                      ...currentForm,
                      completed: !currentForm.completed,
                    }))
                  }
                >
                  <View
                    style={[
                      styles.completedToggleIcon,
                      form.completed && styles.completedToggleIconActive,
                    ]}
                  >
                    <Ionicons
                      name={form.completed ? "checkmark" : "ellipse-outline"}
                      size={18}
                      color={form.completed ? "#FFFFFF" : "#3D8B7D"}
                    />
                  </View>
                  <View style={styles.completedToggleTextBlock}>
                    <Text style={styles.completedToggleTitle}>
                      {form.completed
                        ? "Evento completado"
                        : "Marcar como completado"}
                    </Text>
                    <Text style={styles.completedToggleText}>
                      {form.completed
                        ? "Se verá más suave, pero seguirá en la agenda."
                        : "Úsalo cuando este plan ya esté hecho."}
                    </Text>
                  </View>
                </Pressable>
              ) : null}

              <View style={styles.modalInlineActions}>
                {editingEventId ? (
                  <Pressable
                    style={styles.deleteButton}
                    onPress={deleteEditingEvent}
                  >
                    <Ionicons name="trash-outline" size={20} color="#B42318" />
                    <Text style={styles.deleteButtonText}>Borrar</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    style={styles.cancelButton}
                    onPress={closeEventModal}
                  >
                    <Text style={styles.cancelButtonText}>Cancelar</Text>
                  </Pressable>
                )}

                <Pressable
                  style={[styles.saveButton, styles.actionSaveButton]}
                  onPress={saveEvent}
                >
                  <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                  <Text style={styles.saveButtonText}>
                    {editingEventId ? "Guardar cambios" : "Guardar evento"}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
            </DraggableBottomSheet>

            {isFormDatePickerVisible ? (
              <View style={styles.calendarPickerOverlay}>
                <Pressable
                  accessibilityLabel="Cerrar selector de fecha del evento"
                  style={styles.calendarPickerBackdrop}
                  onPress={() => setIsFormDatePickerVisible(false)}
                />
                <View style={styles.calendarQuickPicker}>
                  <View style={styles.calendarQuickPickerHeader}>
                    <View>
                      <Text style={styles.sectionLabel}>Mes y año</Text>
                      <Text style={styles.calendarQuickPickerTitle}>
                        {formatMonthYear(formDate)}
                      </Text>
                    </View>
                    <Pressable
                      accessibilityLabel="Cerrar selector"
                      accessibilityRole="button"
                      hitSlop={6}
                      style={styles.calendarQuickPickerCloseButton}
                      onPress={() => setIsFormDatePickerVisible(false)}
                    >
                      <Ionicons name="close" size={21} color={primaryIconColor} />
                    </Pressable>
                  </View>

                  <View style={styles.calendarQuickPickerYearRow}>
                    <Pressable
                      accessibilityLabel="Año anterior"
                      accessibilityRole="button"
                      hitSlop={6}
                      style={styles.calendarQuickPickerStepButton}
                      onPress={() => moveFormDatePickerYear(-1)}
                    >
                      <Ionicons
                        name="remove-outline"
                        size={18}
                        color={primaryIconColor}
                      />
                    </Pressable>
                    <TextInput
                      accessibilityLabel="Año del evento"
                      keyboardType="number-pad"
                      maxLength={4}
                      onChangeText={setFormDatePickerYear}
                      onSubmitEditing={applyFormDatePickerYear}
                      returnKeyType="done"
                      selectTextOnFocus
                      style={styles.calendarQuickPickerYearInput}
                      value={formDatePickerYear}
                    />
                    <Pressable
                      accessibilityLabel="Año siguiente"
                      accessibilityRole="button"
                      hitSlop={6}
                      style={styles.calendarQuickPickerStepButton}
                      onPress={() => moveFormDatePickerYear(1)}
                    >
                      <Ionicons
                        name="add-outline"
                        size={18}
                        color={primaryIconColor}
                      />
                    </Pressable>
                    <Pressable
                      accessibilityLabel="Usar año escrito"
                      accessibilityRole="button"
                      style={styles.calendarQuickPickerApplyButton}
                      onPress={applyFormDatePickerYear}
                    >
                      <Text style={styles.calendarQuickPickerApplyText}>Usar</Text>
                    </Pressable>
                  </View>

                  <View style={styles.calendarQuickPickerMonthGrid}>
                    {CALENDAR_MONTH_OPTIONS.map((month) => {
                      const isSelected = month.value === formDate.getMonth();

                      return (
                        <Pressable
                          accessibilityLabel={`Elegir ${month.label}`}
                          accessibilityRole="button"
                          accessibilityState={{ selected: isSelected }}
                          key={month.value}
                          style={[
                            styles.calendarQuickPickerMonthButton,
                            isSelected &&
                              styles.calendarQuickPickerMonthButtonSelected,
                          ]}
                          onPress={() => {
                            selectFormMonthAndYear(
                              month.value,
                              getFormDatePickerYearOrCurrent(),
                            );
                            setIsFormDatePickerVisible(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.calendarQuickPickerMonthText,
                              isSelected &&
                                styles.calendarQuickPickerMonthTextSelected,
                            ]}
                            numberOfLines={1}
                          >
                            {month.label.slice(0, 3)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>
            ) : null}

            {activeTimeField ? (
            <View style={styles.timePickerOverlay}>
              <Pressable
                style={styles.timePickerBackdrop}
                onPress={closeTimePicker}
              />
              <View style={styles.timePickerCard}>
                <View style={styles.timePickerHeader}>
                  <View>
                    <Text style={styles.sectionLabel}>
                      {activeTimeField === "reminderCustomAt"
                        ? "Hora del aviso"
                        : "Hora del evento"}
                    </Text>
                    <Text style={styles.timePickerTitle}>
                      {timePickerHour}:{timePickerMinute}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityLabel="Cerrar selector de hora"
                    style={styles.closeButton}
                    onPress={closeTimePicker}
                  >
                    <Ionicons name="close" size={22} color={primaryIconColor} />
                  </Pressable>
                </View>

                <View style={styles.timePickerColumns}>
                  <View style={styles.timePickerColumn}>
                    <Text style={styles.inputLabel}>Hora</Text>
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
                                isSelected &&
                                  styles.timePickerOptionTextSelected,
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
                    <Text style={styles.inputLabel}>Minutos</Text>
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
                                isSelected &&
                                  styles.timePickerOptionTextSelected,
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
                  style={styles.saveButton}
                  onPress={confirmTimePicker}
                >
                  <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                  <Text style={styles.saveButtonText}>Usar esta hora</Text>
                </Pressable>
              </View>
            </View>
            ) : null}

            {isDiscardConfirmVisible ? (
              <View style={styles.confirmOverlay}>
                <Pressable
                  style={styles.timePickerBackdrop}
                  onPress={cancelDiscardEventChanges}
                />
                <Animated.View
                  style={[
                    styles.confirmCard,
                    {
                      opacity: discardConfirmOpacity,
                      transform: [{ scale: discardConfirmScale }],
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.confirmIcon,
                      styles.discardConfirmIcon,
                    ]}
                  >
                    <Ionicons
                      name="create-outline"
                      size={24}
                      color="#D28A2E"
                    />
                  </View>
                  <Text style={styles.confirmTitle}>Descartar cambios</Text>
                  <Text style={styles.confirmText}>
                    Hay cambios sin guardar en este evento. Puedes seguir
                    editando o salir sin guardarlos.
                  </Text>
                  <View style={styles.confirmActions}>
                    <Pressable
                      style={styles.cancelDeleteButton}
                      onPress={cancelDiscardEventChanges}
                    >
                      <Text style={styles.cancelDeleteButtonText}>
                        Seguir editando
                      </Text>
                    </Pressable>
                    <Pressable
                      style={[
                        styles.confirmDeleteButton,
                        styles.discardConfirmButton,
                      ]}
                      onPress={confirmDiscardEventChanges}
                    >
                      <Text style={styles.confirmDeleteButtonText}>
                        Descartar
                      </Text>
                    </Pressable>
                  </View>
                </Animated.View>
              </View>
            ) : null}

          {isDeleteConfirmVisible ? (
            <View style={styles.confirmOverlay}>
              <Pressable
                style={styles.timePickerBackdrop}
                onPress={cancelDeleteEvent}
              />
              <Animated.View
                style={[
                  styles.confirmCard,
                  {
                    opacity: deleteConfirmOpacity,
                    transform: [{ scale: deleteConfirmScale }],
                  },
                ]}
              >
                <View style={styles.confirmIcon}>
                  <Ionicons name="trash-outline" size={24} color="#B42318" />
                </View>
                <Text style={styles.confirmTitle}>Borrar evento</Text>
                <Text style={styles.confirmText}>
                  Este evento se eliminará de la agenda local.
                </Text>
                <View style={styles.confirmActions}>
                  <Pressable
                    style={styles.cancelDeleteButton}
                    onPress={cancelDeleteEvent}
                  >
                    <Text style={styles.cancelDeleteButtonText}>Cancelar</Text>
                  </Pressable>
                  <Pressable
                    style={styles.confirmDeleteButton}
                    onPress={confirmDeleteEvent}
                  >
                    <Text style={styles.confirmDeleteButtonText}>Borrar</Text>
                  </Pressable>
                </View>
              </Animated.View>
            </View>
            ) : null}

          </KeyboardAvoidingView>
        </Animated.View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={closeHabitModal}
        transparent
        visible={isHabitModalVisible}
      >
        <Animated.View
          style={[styles.modalOverlay, { opacity: habitModalFadeOpacity }]}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.modalOverlay}
          >
            <Pressable style={styles.modalBackdrop} onPress={closeHabitModal} />
            <DraggableBottomSheet
              animationKey={`${editingHabitId ?? "new"}-${isHabitModalVisible}`}
              onClose={finishCloseHabitModal}
              style={[styles.modalCard, styles.habitModalCard]}
            >
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleBlock}>
                <Text style={styles.sectionLabel}>
                  {editingHabitId ? "Editar hábito" : "Nuevo hábito"}
                </Text>
                <Text style={styles.modalTitle}>
                  {editingHabitId ? "Ajustar rutina" : "Crear rutina"}
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Cerrar hábitos"
                style={styles.closeButton}
                onPress={closeHabitModal}
              >
                <Ionicons name="close" size={22} color={primaryIconColor} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.habitModalContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.formSectionCard}>
                <View style={styles.formSectionHeader}>
                  <Ionicons name="repeat-outline" size={18} color="#7C6250" />
                  <Text style={styles.formSectionTitle}>Rutina</Text>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.inputLabel}>Nombre</Text>
                  <TextInput
                    onChangeText={(value) => updateHabitForm("title", value)}
                    placeholder="Ej. Pasear, agua, leer..."
                    placeholderTextColor="#9CA3AF"
                    style={[
                      styles.textInput,
                      habitFormErrors.title && styles.textInputError,
                    ]}
                    value={habitForm.title}
                  />
                  {habitFormErrors.title ? (
                    <Text style={styles.fieldError}>
                      {habitFormErrors.title}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.inputLabel}>Frecuencia</Text>
                  <View style={styles.habitFrequencyGrid}>
                    {HABIT_FREQUENCY_OPTIONS.map((option) => {
                      const isSelected = habitForm.frequency === option.value;

                      return (
                        <Pressable
                          key={option.value}
                          style={[
                            styles.habitFrequencyOption,
                            isSelected && styles.habitFrequencyOptionSelected,
                          ]}
                          onPress={() =>
                            updateHabitForm("frequency", option.value)
                          }
                        >
                          <Text
                            style={[
                              styles.habitFrequencyTitle,
                              isSelected &&
                                styles.habitFrequencyTitleSelected,
                            ]}
                          >
                            {option.label}
                          </Text>
                          <Text
                            style={[
                              styles.habitFrequencyText,
                              isSelected && styles.habitFrequencyTextSelected,
                            ]}
                            numberOfLines={2}
                          >
                            {option.description}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {habitForm.frequency === "custom" ? (
                  <View style={styles.fieldGroup}>
                    <Text style={styles.inputLabel}>Días</Text>
                    <View style={styles.habitWeekdayRow}>
                      {RECURRENCE_WEEK_DAYS.map((day) => {
                        const isSelected = habitForm.weekdays.includes(
                          day.value,
                        );

                        return (
                          <Pressable
                            key={day.value}
                            style={[
                              styles.habitWeekdayButton,
                              isSelected && styles.habitWeekdayButtonSelected,
                            ]}
                            onPress={() => toggleHabitWeekday(day.value)}
                          >
                            <Text
                              style={[
                                styles.habitWeekdayText,
                                isSelected && styles.habitWeekdayTextSelected,
                              ]}
                            >
                              {day.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}
              </View>

              <View style={styles.formSectionCard}>
                <View style={styles.formSectionHeader}>
                  <Ionicons name="color-palette-outline" size={18} color="#7C6250" />
                  <Text style={styles.formSectionTitle}>Aspecto</Text>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.inputLabel}>Icono</Text>
                  <View style={styles.habitIconGrid}>
                    {HABIT_ICON_OPTIONS.map((icon) => {
                      const isSelected = habitForm.icon === icon;

                      return (
                        <Pressable
                          accessibilityLabel={`Elegir icono ${icon}`}
                          key={icon}
                          style={[
                            styles.habitIconOption,
                            isSelected && {
                              backgroundColor: habitForm.color,
                              borderColor: habitForm.color,
                            },
                          ]}
                          onPress={() => updateHabitForm("icon", icon)}
                        >
                          <Ionicons
                            name={icon}
                            size={20}
                            color={isSelected ? "#FFFFFF" : primaryIconColor}
                          />
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.inputLabel}>Color</Text>
                  <ScrollView
                    contentContainerStyle={styles.colorScrollContent}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.colorScroll}
                  >
                    {EVENT_COLORS.map((palette) => {
                      const isSelected = habitForm.color === palette.color;

                      return (
                        <Pressable
                          accessibilityLabel={`Elegir color ${palette.color}`}
                          key={palette.color}
                          style={[
                            styles.colorSwatchOuter,
                            isSelected && styles.colorSwatchOuterSelected,
                          ]}
                          onPress={() =>
                            selectHabitColor(palette.color, palette.tone)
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
                  </ScrollView>
                </View>
              </View>

              <View style={styles.modalInlineActions}>
                {editingHabitId ? (
                  <Pressable
                    style={styles.deleteButton}
                    onPress={deleteEditingHabit}
                  >
                    <Ionicons name="trash-outline" size={20} color="#B42318" />
                    <Text style={styles.deleteButtonText}>Borrar</Text>
                  </Pressable>
                ) : (
                  <Pressable style={styles.cancelButton} onPress={closeHabitModal}>
                    <Text style={styles.cancelButtonText}>Cancelar</Text>
                  </Pressable>
                )}

                <Pressable
                  style={[styles.saveButton, styles.actionSaveButton]}
                  onPress={() => {
                    void saveHabit();
                  }}
                >
                  <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                  <Text style={styles.saveButtonText}>
                    {editingHabitId ? "Guardar cambios" : "Guardar hábito"}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
            </DraggableBottomSheet>
          </KeyboardAvoidingView>
        </Animated.View>
      </Modal>


      {isDeleteConfirmVisible && !isEventModalVisible && !isEventDetailVisible ? (
        <View style={styles.confirmOverlay}>
          <Pressable
            style={styles.timePickerBackdrop}
            onPress={cancelDeleteEvent}
          />
          <Animated.View
            style={[
              styles.confirmCard,
              {
                opacity: deleteConfirmOpacity,
                transform: [{ scale: deleteConfirmScale }],
              },
            ]}
          >
            <View style={styles.confirmIcon}>
              <Ionicons name="trash-outline" size={24} color="#B42318" />
            </View>
            <Text style={styles.confirmTitle}>Borrar evento</Text>
            <Text style={styles.confirmText}>
              Este evento se eliminará de la agenda local.
            </Text>
            <View style={styles.confirmActions}>
              <Pressable
                style={styles.cancelDeleteButton}
                onPress={cancelDeleteEvent}
              >
                <Text style={styles.cancelDeleteButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={styles.confirmDeleteButton}
                onPress={confirmDeleteEvent}
              >
                <Text style={styles.confirmDeleteButtonText}>Borrar</Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      ) : null}

      {isSignOutConfirmVisible ? (
        <View style={styles.confirmOverlay}>
          <Pressable
            style={styles.timePickerBackdrop}
            onPress={() => setIsSignOutConfirmVisible(false)}
          />
          <Animated.View
            style={[
              styles.confirmCard,
              {
                opacity: signOutConfirmOpacity,
                transform: [{ scale: signOutConfirmScale }],
              },
            ]}
          >
            <View style={styles.confirmIcon}>
              <Ionicons name="log-out-outline" size={24} color="#4D74B8" />
            </View>
            <Text style={styles.confirmTitle}>Cerrar sesión</Text>
            <Text style={styles.confirmText}>
              ¿Estás seguro de que quieres cerrar sesión?
            </Text>
            <View style={styles.confirmActions}>
              <Pressable
                style={styles.cancelDeleteButton}
                onPress={() => setIsSignOutConfirmVisible(false)}
              >
                <Text style={styles.cancelDeleteButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable style={styles.confirmDeleteButton} onPress={signOut}>
                <Text style={styles.confirmDeleteButtonText}>Cerrar sesión</Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      ) : null}
      </SafeAreaView>
    </AgendaStylesContext.Provider>
  );
}

export default function HomeScreen() {
  return <AgendaScreen />;
}

const styles = StyleSheet.create({
  eventDetailCard: {
    backgroundColor: "#FFFDF9",
    height: "88%",
    maxHeight: "88%",
    paddingBottom: Platform.OS === "ios" ? 22 : 14,
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  eventDetailHero: {
    alignItems: "flex-start",
    borderBottomColor: "#EFE4D8",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 14,
    paddingHorizontal: 22,
    paddingBottom: 18,
    paddingTop: 20,
  },
  eventDetailIcon: {
    alignItems: "center",
    borderRadius: 20,
    height: 58,
    justifyContent: "center",
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 4,
    width: 58,
  },
  eventDetailHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  eventDetailTitle: {
    color: "#172033",
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: -0.4,
    lineHeight: 30,
    marginTop: 4,
  },
  eventDetailSubtitle: {
    color: "#7C6B5C",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 7,
    textTransform: "capitalize",
  },
  eventDetailContent: {
    gap: 14,
    paddingHorizontal: 22,
    paddingBottom: 34,
    paddingTop: 18,
  },
  eventDetailScroll: {
    flex: 1,
  },
  eventDetailStatusCard: {
    alignItems: "center",
    backgroundColor: "#F8F1E8",
    borderColor: "#EFE4D8",
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    padding: 14,
  },
  eventDetailStatusDot: {
    alignItems: "center",
    borderRadius: 16,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  eventDetailStatusTextBlock: {
    flex: 1,
  },
  eventDetailStatusTitle: {
    color: "#172033",
    fontSize: 15,
    fontWeight: "900",
  },
  eventDetailStatusText: {
    color: "#7C6B5C",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  eventDetailInfoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  eventDetailInfoCard: {
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE4D8",
    borderRadius: 18,
    borderWidth: 1,
    flexBasis: "47%",
    flexGrow: 1,
    gap: 5,
    minHeight: 96,
    padding: 14,
  },
  eventDetailInfoLabel: {
    color: "#8A7565",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  eventDetailInfoValue: {
    color: "#172033",
    fontSize: 14,
    fontWeight: "800",
  },
  eventDetailSection: {
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE4D8",
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  eventDetailSectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  eventDetailSectionTitle: {
    color: "#172033",
    fontSize: 14,
    fontWeight: "900",
  },
  eventDetailSectionText: {
    color: "#4B5563",
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 21,
  },
  detailTaskList: {
    gap: 8,
    marginTop: 12,
  },
  eventDetailProgressCard: {
    backgroundColor: "#F9FAFB",
    borderColor: "#E5E7EB",
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 12,
    padding: 12,
  },
  eventDetailProgressHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  eventDetailProgressTitle: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "900",
  },
  eventDetailProgressValue: {
    color: "#4B5563",
    fontSize: 12,
    fontWeight: "900",
  },
  eventDetailProgressTrack: {
    backgroundColor: "#E5E7EB",
    borderRadius: 999,
    height: 8,
    marginTop: 9,
    overflow: "hidden",
  },
  eventDetailProgressFill: {
    borderRadius: 999,
    height: "100%",
  },
  eventDetailProgressText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
    marginTop: 8,
  },
  detailTaskRow: {
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderColor: "#E5E7EB",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    minHeight: 44,
    paddingHorizontal: 10,
  },
  detailTaskCheck: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#D1E7DF",
    borderRadius: 10,
    borderWidth: 1,
    height: 30,
    justifyContent: "center",
    width: 30,
  },
  detailTaskCheckDone: {
    backgroundColor: "#3D8B7D",
    borderColor: "#3D8B7D",
  },
  detailTaskText: {
    color: "#172033",
    flex: 1,
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 19,
  },
  detailTaskTextDone: {
    color: "#6B7280",
    textDecorationLine: "line-through",
  },
  eventDetailActions: {
    alignItems: "center",
    backgroundColor: "#FFFDF9",
    borderTopColor: "#EFE4D8",
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 22,
    paddingBottom: Platform.OS === "ios" ? 26 : 20,
    paddingTop: 14,
  },
  eventDetailPrimaryAction: {
    alignItems: "center",
    backgroundColor: "#3D8B7D",
    borderRadius: 18,
    flex: 1.2,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: 14,
  },
  eventDetailPrimaryActionDone: {
    backgroundColor: "#6B7280",
  },
  eventDetailPrimaryActionText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
  },
  eventDetailSecondaryAction: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE4D8",
    borderRadius: 18,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: 14,
  },
  eventDetailSecondaryActionText: {
    color: "#1F2A37",
    fontSize: 14,
    fontWeight: "900",
  },
  eventDetailIconAction: {
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    height: 52,
    justifyContent: "center",
    width: 52,
  },
  eventDetailDuplicateAction: {
    backgroundColor: "#EAF0FB",
    borderColor: "#D8E3F7",
  },
  eventDetailDeleteAction: {
    backgroundColor: "#FFF4F2",
    borderColor: "#FFD9D4",
  },
  eventDetailReadOnlyNotice: {
    alignItems: "center",
    backgroundColor: "#FFF7F5",
    borderTopColor: "#FFD9D4",
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 22,
    paddingBottom: Platform.OS === "ios" ? 26 : 20,
    paddingTop: 14,
  },
  eventDetailReadOnlyIcon: {
    alignItems: "center",
    backgroundColor: "#B42318",
    borderRadius: 14,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  eventDetailReadOnlyTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  eventDetailReadOnlyTitle: {
    color: "#172033",
    fontSize: 14,
    fontWeight: "900",
  },
  eventDetailReadOnlyText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
    marginTop: 2,
  },
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F1EA",
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 36,
    paddingTop: 18,
  },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 14,
    marginBottom: 2,
  },
  headerTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  headerActions: {
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 0,
    gap: 8,
  },
  agendaScopePanel: {
    marginBottom: 14,
    marginTop: 14,
  },
  agendaScopePanelHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  agendaScopePanelLabel: {
    color: "#8A7565",
    fontSize: 12,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  agendaScopePanelBadge: {
    alignItems: "center",
    backgroundColor: "#EAF3FF",
    borderColor: "#D8E3F7",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    maxWidth: 160,
    minHeight: 28,
    paddingHorizontal: 9,
  },
  agendaScopePanelBadgeReadOnly: {
    backgroundColor: "#FFF4F2",
    borderColor: "#FFD9D4",
  },
  agendaScopePanelBadgeText: {
    color: "#172033",
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "900",
  },
  agendaScopePanelBadgeTextReadOnly: {
    color: "#B42318",
  },
  activeAgendaScopeCard: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E9DED1",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  activeAgendaScopeCardReadOnly: {
    backgroundColor: "#FFF7F5",
    borderColor: "#FFD9D4",
  },
  activeAgendaScopeIcon: {
    alignItems: "center",
    borderRadius: 18,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  activeAgendaScopeTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  activeAgendaScopeKicker: {
    color: "#8A7565",
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  activeAgendaScopeTitle: {
    color: "#172033",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 2,
  },
  activeAgendaScopeDescription: {
    color: "#5D6675",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
    marginTop: 3,
  },
  activeAgendaScopePillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 8,
  },
  activeAgendaScopePill: {
    alignItems: "center",
    backgroundColor: "#F6F3ED",
    borderColor: "#E9DED1",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    minHeight: 26,
    paddingHorizontal: 8,
  },
  activeAgendaScopePillText: {
    color: "#4B5563",
    flexShrink: 1,
    fontSize: 11,
    fontWeight: "900",
  },
  activeAgendaScopePillTextReadOnly: {
    color: "#B42318",
  },
  activeAgendaScopeManageButton: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#E9DED1",
    borderRadius: 14,
    borderWidth: 1,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  agendaScopeContent: {
    gap: 8,
    paddingRight: 0,
  },
  agendaScopeChip: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E9DED1",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    minHeight: 52,
    minWidth: 148,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  agendaScopeChipSelected: {
    backgroundColor: "#172033",
    borderColor: "#172033",
  },
  agendaScopeDot: {
    alignItems: "center",
    borderRadius: 13,
    height: 26,
    justifyContent: "center",
    width: 26,
  },
  agendaScopeTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  agendaScopeTitle: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "900",
  },
  agendaScopeTitleSelected: {
    color: "#FFFFFF",
  },
  agendaScopeMeta: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2,
  },
  agendaScopeMetaReadOnly: {
    color: "#B42318",
  },
  agendaScopeMetaSelected: {
    color: "#D7E3E4",
  },
  agendaScopeLoadingChip: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderColor: "#E9DED1",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    minHeight: 52,
    paddingHorizontal: 12,
  },
  agendaScopeLoadingText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
  },
  syncStatusBadge: {
    alignItems: "center",
    backgroundColor: "#EAF0FB",
    borderRadius: 16,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  syncStatusBadgeOnline: {
    backgroundColor: "#E7F4F1",
  },
  syncStatusBadgeOffline: {
    backgroundColor: "#FFF1DF",
  },
  syncStatusBadgeText: {
    color: "#4D74B8",
    fontSize: 12,
    fontWeight: "600",
  },
  syncStatusBadgeTextOnline: {
    color: "#3D8B7D",
  },
  syncStatusBadgeTextOffline: {
    color: "#D28A2E",
  },
  kicker: {
    color: "#8A7565",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.6,
    marginBottom: 5,
    textTransform: "uppercase",
  },
  title: {
    color: "#172033",
    fontSize: 31,
    fontWeight: "900",
    letterSpacing: -0.6,
    lineHeight: 37,
    textTransform: "capitalize",
  },
  iconHeaderButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E9DED1",
    borderRadius: 14,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    width: 42,
  },
  syncIconButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E9DED1",
    borderRadius: 14,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    width: 42,
  },
  syncTooltipOverlay: {
    left: -214,
    position: "absolute",
    top: 50,
    width: 256,
    zIndex: 100,
  },
  syncTooltip: {
    alignItems: "flex-start",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  syncTooltipDot: {
    borderRadius: 4,
    flexShrink: 0,
    height: 10,
    marginTop: 4,
    width: 10,
  },
  syncTooltipTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  syncTooltipText: {
    color: "#1F2A37",
    fontSize: 14,
    fontWeight: "900",
  },
  syncTooltipHint: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 16,
    marginTop: 3,
  },
  syncPendingList: {
    gap: 6,
    marginTop: 10,
    width: "100%",
  },
  syncPendingItem: {
    alignItems: "center",
    backgroundColor: "#FFF7E8",
    borderColor: "#FFE0AF",
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 28,
    paddingHorizontal: 9,
  },
  syncPendingLabel: {
    color: "#6B4B16",
    flex: 1,
    fontSize: 12,
    fontWeight: "900",
    textTransform: "capitalize",
  },
  syncPendingCount: {
    color: "#B45309",
    fontSize: 12,
    fontWeight: "900",
  },
  syncRetryButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#1F2A37",
    borderRadius: 999,
    flexDirection: "row",
    gap: 5,
    marginTop: 9,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  syncRetryButtonDisabled: {
    opacity: 0.62,
  },
  syncRetryButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
  },
  todayButtonText: {
    color: "#1F2A37",
    fontSize: 13,
    fontWeight: "700",
  },
  weekControls: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    marginTop: 20,
  },
  todayButton: {
    alignItems: "center",
    backgroundColor: "#E05D5D",
    borderRadius: 20,
    height: 32,
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  weekSummary: {
    backgroundColor: "#172033",
    borderRadius: 18,
    flex: 1,
    minHeight: 62,
    paddingHorizontal: 16,
    paddingVertical: 10,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.13,
    shadowRadius: 18,
    elevation: 4,
  },
  weekSummaryTopRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
  },
  weekSummaryTitleInline: {
    color: "#F8EFE2",
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    minWidth: 0,
  },
  weekSummaryTapHint: {
    color: "#C5D4D6",
    fontSize: 11,
    fontWeight: "700",
  },
  weekSummaryCalendarBadge: {
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 8,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  weekSummaryLabel: {
    color: "#F8EFE2",
    fontSize: 13,
    fontWeight: "700",
  },
  weekSummaryValue: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    marginTop: 1,
  },
  weekSummaryProgress: {
    color: "#F8EFE2",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 3,
  },
  weekSummaryHint: {
    color: "#D7E3E4",
    fontSize: 10,
    fontWeight: "600",
    marginTop: 4,
    opacity: 0.8,
  },
  weekSummarySync: {
    color: "#D7E3E4",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2,
  },
  summaryHero: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 24,
    flexDirection: "row",
    gap: 13,
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  summaryHeroIcon: {
    alignItems: "center",
    backgroundColor: "#F07F8F",
    borderRadius: 18,
    height: 46,
    justifyContent: "center",
    width: 46,
  },
  summaryHeroTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  summaryHeroTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "900",
  },
  summaryHeroText: {
    color: "#E5E7EB",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
    marginTop: 3,
  },
  summaryWeekBlock: {
    marginTop: 14,
  },
  summaryWeekNavigator: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    padding: 12,
  },
  summaryWeekArrow: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 16,
    borderWidth: 1,
    height: 46,
    justifyContent: "center",
    width: 46,
  },
  summaryWeekCenter: {
    alignItems: "center",
    flex: 1,
    minWidth: 0,
  },
  summaryWeekLabel: {
    color: "#8A6F5A",
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  summaryWeekTitle: {
    color: "#1F2A37",
    fontSize: 17,
    fontWeight: "900",
    marginTop: 3,
    textTransform: "capitalize",
  },
  summaryWeekMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 3,
  },
  summaryWeekTodayButton: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: "center",
    flexDirection: "row",
    gap: 5,
    marginTop: 8,
    minHeight: 30,
    paddingHorizontal: 10,
  },
  summaryWeekTodayText: {
    color: "#1F2A37",
    fontSize: 12,
    fontWeight: "900",
  },
  summaryWeekPickerHint: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
    marginTop: 5,
  },
  todayHero: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 16,
    padding: 16,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.055,
    shadowRadius: 18,
    elevation: 2,
  },
  todayHeroHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  todayHeroTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  todayHeroKickerRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  todayWeekBadge: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    maxWidth: 190,
    minHeight: 26,
    paddingHorizontal: 9,
  },
  todayWeekBadgeText: {
    color: "#4B5563",
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "900",
    textTransform: "capitalize",
  },
  todayHeroTitle: {
    color: "#1F2A37",
    fontSize: 22,
    fontWeight: "900",
    lineHeight: 28,
    marginTop: 3,
    textTransform: "capitalize",
  },
  todayHeroSummary: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "800",
    marginTop: 4,
  },
  todayHeroBadges: {
    alignItems: "flex-end",
    flexShrink: 0,
    gap: 6,
  },
  todayOverdueBadge: {
    alignItems: "center",
    backgroundColor: "#FFF1F0",
    borderColor: "#FECACA",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    minHeight: 30,
    paddingHorizontal: 9,
  },
  todayOverdueText: {
    color: "#B42318",
    fontSize: 12,
    fontWeight: "900",
  },
  todayProgressBadge: {
    alignItems: "center",
    backgroundColor: "#E7F4F1",
    borderColor: "#CFE8E1",
    borderRadius: 18,
    borderWidth: 1,
    flexShrink: 0,
    minWidth: 66,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  todayProgressValue: {
    color: "#1F2A37",
    fontSize: 18,
    fontWeight: "900",
  },
  todayProgressLabel: {
    color: "#3D8B7D",
    fontSize: 10,
    fontWeight: "900",
    marginTop: 1,
    textTransform: "uppercase",
  },
  todayNextCard: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
    minHeight: 78,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  todayNextIcon: {
    alignItems: "center",
    borderRadius: 16,
    flexShrink: 0,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  todayNextBody: {
    flex: 1,
    minWidth: 0,
  },
  todayNextKicker: {
    color: "#8A6F5A",
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  todayNextTitle: {
    color: "#111827",
    fontSize: 16,
    fontWeight: "900",
    marginTop: 3,
  },
  todayNextMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 3,
  },
  todayTimingBadge: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: "row",
    flexShrink: 0,
    gap: 4,
    justifyContent: "center",
    maxWidth: 122,
    minHeight: 40,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  todayTimingBadgeWarning: {
    backgroundColor: "#FFF1DF",
    borderColor: "#F4C47F",
  },
  todayTimingText: {
    color: "#1F2A37",
    fontSize: 11,
    fontWeight: "900",
    lineHeight: 14,
    textAlign: "center",
  },
  todayTimingTextWarning: {
    color: "#9A5B12",
  },
  todayStatsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  todayStatCard: {
    backgroundColor: "#F8FAFC",
    borderColor: "#E5E7EB",
    borderRadius: 16,
    borderWidth: 1,
    flex: 1,
    minHeight: 56,
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  todayStatValue: {
    color: "#1F2A37",
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
  },
  todayStatLabel: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2,
    textAlign: "center",
  },
  todayProgressTrack: {
    backgroundColor: "#EEE8DF",
    borderRadius: 8,
    height: 8,
    marginTop: 12,
    overflow: "hidden",
  },
  todayProgressFill: {
    backgroundColor: "#3D8B7D",
    borderRadius: 8,
    height: "100%",
  },
  homeActionRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  homeActionButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 18,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 58,
    paddingHorizontal: 10,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.04,
    shadowRadius: 14,
    elevation: 1,
  },
  homeActionButtonPrimary: {
    backgroundColor: "#172033",
    borderColor: "#172033",
  },
  homeActionButtonReadOnly: {
    backgroundColor: "#3B1717",
    borderColor: "#B42318",
  },
  homeActionIcon: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 13,
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  homeActionIconReadOnly: {
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  homeActionTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  homeActionButtonText: {
    color: "#172033",
    fontSize: 14,
    fontWeight: "900",
  },
  homeActionButtonTextPrimary: {
    color: "#FFFFFF",
  },
  homeActionButtonMeta: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2,
  },
  homeActionButtonMetaPrimary: {
    color: "#D7E3E4",
  },
  activityPanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E5E7EB",
    borderRadius: 22,
    borderWidth: 1,
    marginTop: 14,
    padding: 12,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 22,
    elevation: 3,
  },
  activityHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  activityHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  activityTitle: {
    color: "#111827",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.2,
    marginTop: 3,
  },
  activitySubtitle: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },
  activityMonthBadge: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 16,
    borderWidth: 1,
    minWidth: 58,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  activityMonthValue: {
    color: "#172033",
    fontSize: 17,
    fontWeight: "900",
  },
  activityMonthLabel: {
    color: "#6B7280",
    fontSize: 10,
    fontWeight: "900",
    marginTop: 1,
    textTransform: "uppercase",
  },
  activityStatsGrid: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
  },
  activityStatCard: {
    backgroundColor: "#F9FAFB",
    borderColor: "#E5E7EB",
    borderRadius: 16,
    borderWidth: 1,
    flex: 1,
    minHeight: 90,
    paddingHorizontal: 10,
    paddingVertical: 11,
  },
  activityStatValue: {
    color: "#172033",
    fontSize: 15,
    fontWeight: "900",
    marginTop: 8,
  },
  activityStatLabel: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2,
    textTransform: "uppercase",
  },
  activityBarsRow: {
    alignItems: "flex-end",
    backgroundColor: "#F8FAFC",
    borderColor: "#E5E7EB",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    justifyContent: "space-between",
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  activityBarItem: {
    alignItems: "center",
    flex: 1,
  },
  activityBarTrack: {
    alignItems: "center",
    backgroundColor: "#E5E7EB",
    borderRadius: 999,
    height: 48,
    justifyContent: "flex-end",
    overflow: "hidden",
    width: 12,
  },
  activityBarFill: {
    borderRadius: 999,
    width: "100%",
  },
  activityBarLabel: {
    color: "#6B7280",
    fontSize: 10,
    fontWeight: "900",
    marginTop: 6,
  },
  activityBarCount: {
    color: "#172033",
    fontSize: 11,
    fontWeight: "900",
    marginTop: 1,
  },
  activityInsightBox: {
    alignItems: "flex-start",
    backgroundColor: "transparent",
    borderColor: "#E5E7EB",
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 2,
    paddingTop: 12,
  },
  activityInsightText: {
    color: "#624514",
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
  },
  weekDetailPanel: {
    marginTop: 12,
  },
  weekDetailHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 10,
  },
  weekDetailTitle: {
    color: "#172033",
    fontSize: 16,
    fontWeight: "900",
  },
  weekDetailSubtitle: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2,
  },
  weekDetailList: {
    backgroundColor: "#F9FAFB",
    borderColor: "#E5E7EB",
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
  },
  weekDetailItem: {
    alignItems: "center",
    backgroundColor: "transparent",
    borderBottomColor: "#E5E7EB",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 92,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  weekDetailItemToday: {
    backgroundColor: "#FFF8FA",
  },
  weekDetailDateBox: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderRadius: 14,
    height: 52,
    justifyContent: "center",
    width: 48,
  },
  weekDetailDateBoxToday: {
    backgroundColor: "#FFF0F3",
  },
  weekDetailDayLabel: {
    color: "#8A6F5A",
    fontSize: 10,
    fontWeight: "900",
  },
  weekDetailDayLabelToday: {
    color: "#B42318",
  },
  weekDetailDayNumber: {
    color: "#172033",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 1,
  },
  weekDetailDayNumberToday: {
    color: "#B42318",
  },
  weekDetailBody: {
    flex: 1,
    minWidth: 0,
  },
  weekDetailTopRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
  },
  weekDetailMainText: {
    color: "#111827",
    flex: 1,
    fontSize: 14,
    fontWeight: "900",
  },
  weekDetailMonthText: {
    color: "#8A6F5A",
    flexShrink: 0,
    fontSize: 11,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  weekDetailChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 7,
  },
  weekDetailChip: {
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderColor: "#E5E7EB",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 4,
    minHeight: 24,
    paddingHorizontal: 8,
  },
  weekDetailChipText: {
    color: "#4B5563",
    fontSize: 11,
    fontWeight: "800",
  },
  weekDetailPreviewList: {
    gap: 5,
    marginTop: 8,
  },
  weekDetailPreviewItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
  },
  weekDetailPreviewDot: {
    borderRadius: 999,
    height: 7,
    width: 7,
  },
  weekDetailPreviewText: {
    color: "#4B5563",
    flex: 1,
    fontSize: 12,
    fontWeight: "800",
  },
  weekDetailMoreText: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "800",
  },
  activityActionsRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  activitySearchButton: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 16,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 46,
    paddingHorizontal: 13,
  },
  activitySearchButtonText: {
    color: "#FFFFFF",
    flexShrink: 1,
    fontSize: 14,
    fontWeight: "900",
  },
  activityClearButton: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderColor: "#E8DFD3",
    borderRadius: 16,
    borderWidth: 1,
    height: 46,
    justifyContent: "center",
    width: 46,
  },
  categoryStatsPanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 22,
    borderWidth: 1,
    marginTop: 16,
    padding: 16,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.045,
    shadowRadius: 16,
    elevation: 2,
  },
  categoryStatsHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  categoryStatsTitle: {
    color: "#172033",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 3,
  },
  categoryManageButton: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 11,
  },
  categoryManageText: {
    color: "#172033",
    fontSize: 12,
    fontWeight: "900",
  },
  categoryStatsStrip: {
    gap: 10,
    paddingTop: 12,
  },
  categoryStatsCard: {
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 18,
    borderWidth: 1,
    minHeight: 108,
    padding: 12,
    width: 118,
  },
  categoryStatsIcon: {
    alignItems: "center",
    borderRadius: 15,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  categoryStatsLabel: {
    color: "#172033",
    fontSize: 14,
    fontWeight: "900",
    marginTop: 10,
  },
  categoryStatsLabelSelected: {
    color: "#FFFFFF",
  },
  categoryStatsCount: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 3,
  },
  categoryStatsCountSelected: {
    color: "#FFFFFF",
    opacity: 0.9,
  },
  filtersTrigger: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE1D5",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 1,
  },
  filtersTriggerIconWrap: {
    alignItems: "center",
    backgroundColor: "#F6F1EA",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  filtersTriggerTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  filtersTriggerTitleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  filtersTriggerTitle: {
    color: "#1F2A37",
    fontSize: 16,
    fontWeight: "800",
  },

  quickSearchCard: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    minHeight: 52,
    paddingHorizontal: 14,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
    elevation: 1,
  },
  quickSearchInput: {
    color: "#111827",
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    minHeight: 48,
  },
  filtersTriggerSubtitle: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },
  filtersTriggerExpanded: {
    backgroundColor: "#FAFAF8",
    borderColor: "#D4C4B6",
  },
  filtersActiveDot: {
    backgroundColor: "#3D8B7D",
    borderRadius: 5,
    height: 8,
    width: 8,
  },
  filtersResetButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  filtersResetButtonText: {
    color: "#4D74B8",
    fontSize: 14,
    fontWeight: "800",
  },
  filtersExpandedPanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 10,
    paddingBottom: 16,
    paddingHorizontal: 16,
    paddingTop: 14,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
    elevation: 1,
  },
  filtersExpandedToolbar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  filtersExpandedToolbarTitle: {
    color: "#1F2A37",
    flex: 1,
    fontSize: 14,
    fontWeight: "800",
    minWidth: 0,
  },
  filtersExpandedSectionLabel: {
    color: "#7C6250",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.2,
    marginBottom: 6,
    marginTop: 14,
    textTransform: "uppercase",
  },
  filtersExpandedSectionFirst: {
    marginTop: 0,
  },
  filtersExpandedSectionHint: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 17,
    marginBottom: 10,
  },
  filtersExpandedScopeRow: {
    flexDirection: "row",
    gap: 8,
  },
  filtersExpandedSearch: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  smartSearchChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 10,
  },
  smartSearchChip: {
    alignItems: "center",
    backgroundColor: "#EAF0FB",
    borderColor: "#D8E3F7",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    minHeight: 28,
    paddingHorizontal: 9,
  },
  smartSearchChipText: {
    color: "#2F5C9F",
    fontSize: 12,
    fontWeight: "900",
  },
  filtersExpandedCategoryBlock: {
    backgroundColor: "#F9F7F3",
    borderColor: "#EFE7DC",
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 16,
    paddingBottom: 12,
    paddingTop: 10,
  },
  categoryFilterPanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 12,
    paddingVertical: 12,
  },
  categoryFilterHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 14,
  },
  categoryFilterHeaderSpaced: {
    marginTop: 14,
  },
  categoryFilterValue: {
    color: "#4B5563",
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "800",
    textAlign: "right",
  },
  statusFilterRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
    paddingHorizontal: 14,
  },
  statusFilterButton: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  statusFilterButtonSelected: {
    backgroundColor: "#3D8B7D",
    borderColor: "#3D8B7D",
  },
  statusFilterText: {
    color: "#374151",
    fontSize: 12,
    fontWeight: "800",
  },
  statusFilterTextSelected: {
    color: "#FFFFFF",
  },
  filterStrip: {
    marginTop: 10,
  },
  filterStripContent: {
    gap: 8,
    paddingHorizontal: 14,
  },
  filterChip: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
  },
  filterChipSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  filterChipText: {
    color: "#374151",
    fontSize: 13,
    fontWeight: "800",
  },
  filterChipTextSelected: {
    color: "#FFFFFF",
  },
  searchPanel: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
    minHeight: 48,
    paddingHorizontal: 13,
  },
  searchInput: {
    color: "#111827",
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    minHeight: 46,
  },
  clearSearchButton: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderRadius: 8,
    height: 30,
    justifyContent: "center",
    width: 30,
  },
  searchScopeRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  searchScopeButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    minHeight: 38,
    justifyContent: "center",
  },
  searchScopeButtonSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  searchScopeText: {
    color: "#374151",
    fontSize: 13,
    fontWeight: "800",
  },
  searchScopeTextSelected: {
    color: "#FFFFFF",
  },
  upcomingPanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 22,
    borderWidth: 1,
    marginTop: 16,
    padding: 16,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.045,
    shadowRadius: 16,
    elevation: 2,
  },
  upcomingSubtitle: {
    color: "#4B5563",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
    marginTop: 3,
  },
  upcomingHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  upcomingSeeAllButton: {
    alignItems: "center",
    backgroundColor: "#EAF0FB",
    borderColor: "#D8E3F7",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    flexShrink: 0,
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 10,
  },
  upcomingSeeAllText: {
    color: "#4D74B8",
    fontSize: 12,
    fontWeight: "900",
  },
  todaySmallButton: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    flexShrink: 0,
    gap: 5,
    minHeight: 36,
    paddingLeft: 10,
    paddingRight: 14,
  },
  todaySmallButtonDisabled: {
    backgroundColor: "#F3F4F6",
    borderColor: "#E5E7EB",
    opacity: 0.62,
  },
  todaySmallButtonText: {
    color: "#1F2A37",
    fontSize: 13,
    fontWeight: "800",
  },
  todaySmallButtonTextDisabled: {
    color: "#9CA3AF",
  },
  upcomingList: {
    gap: 8,
    marginTop: 12,
  },
  upcomingMoreButton: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderColor: "#E8DFD3",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
  },
  upcomingMoreText: {
    color: "#4D74B8",
    fontSize: 13,
    fontWeight: "900",
  },
  swipeRow: {
    borderRadius: 8,
    overflow: "hidden",
  },
  swipeActionPane: {
    borderRadius: 8,
    flexDirection: "row",
    overflow: "hidden",
    width: 112,
  },
  swipeActionPaneLeft: {
    justifyContent: "flex-start",
  },
  swipeActionPaneRight: {
    justifyContent: "flex-end",
  },
  swipeActionButton: {
    alignItems: "center",
    gap: 6,
    justifyContent: "center",
    width: 112,
  },
  swipeCompleteButton: {
    backgroundColor: "#3D8B7D",
  },
  swipeDeleteButton: {
    backgroundColor: "#B42318",
  },
  swipeActionText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  completionAnimatedWrap: {
    position: "relative",
  },
  completionCheckBadge: {
    alignItems: "center",
    backgroundColor: "#3D8B7D",
    borderColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 2,
    height: 34,
    justifyContent: "center",
    position: "absolute",
    right: 10,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    top: 10,
    width: 34,
    zIndex: 5,
    elevation: 8,
  },
  upcomingItem: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 62,
    paddingHorizontal: 12,
  },
  upcomingItemCompleted: {
    opacity: 0.64,
  },
  upcomingItemReminderSoon: {
    backgroundColor: "#FFF9ED",
    borderColor: "#D28A2E",
  },
  upcomingItemReminderCritical: {
    backgroundColor: "#FFF1F0",
    borderColor: "#B42318",
    borderWidth: 2,
  },
  upcomingItemMain: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 58,
    minWidth: 0,
    paddingVertical: 4,
  },
  upcomingItemBody: {
    flex: 1,
    minWidth: 0,
  },
  upcomingItemTitle: {
    color: "#111827",
    fontSize: 15,
    fontWeight: "800",
  },
  upcomingItemMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
    textTransform: "capitalize",
  },
  visualReminderBadge: {
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    flexShrink: 0,
    gap: 4,
    maxWidth: 124,
    minHeight: 28,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  visualReminderBadgeInline: {
    maxWidth: 150,
    minHeight: 27,
  },
  visualReminderBadgeDetail: {
    alignSelf: "flex-start",
    borderRadius: 14,
    gap: 6,
    marginTop: 10,
    maxWidth: "100%",
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  visualReminderText: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: "900",
  },
  visualReminderTextDetail: {
    fontSize: 13,
    lineHeight: 17,
  },
  eventTaskPill: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.68)",
    borderRadius: 999,
    flexDirection: "row",
    flexShrink: 0,
    gap: 4,
    maxWidth: 124,
    minHeight: 28,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  eventTaskPillInline: {
    maxWidth: 150,
    minHeight: 27,
  },
  eventTaskPillDetail: {
    alignSelf: "flex-start",
    backgroundColor: "#F8FAFC",
    borderColor: "#E5E7EB",
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
    marginTop: 10,
    maxWidth: "100%",
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  eventTaskPillText: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: "900",
  },
  eventTaskPillTextDetail: {
    fontSize: 13,
    lineHeight: 17,
  },
  agendaEmptyState: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 14,
    paddingHorizontal: 18,
    paddingVertical: 20,
  },
  agendaEmptyStateCompact: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  agendaEmptyIcon: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 18,
    borderWidth: 1,
    height: 48,
    justifyContent: "center",
    marginBottom: 10,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    width: 48,
  },
  agendaEmptyTitle: {
    color: "#172033",
    fontSize: 17,
    fontWeight: "900",
    textAlign: "center",
  },
  agendaEmptyText: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 19,
    marginTop: 5,
    textAlign: "center",
  },
  agendaEmptyAction: {
    alignItems: "center",
    backgroundColor: "#172033",
    borderRadius: 15,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    marginTop: 13,
    minHeight: 40,
    paddingHorizontal: 13,
  },
  agendaEmptyActionText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },
  completedText: {
    color: "#6B7280",
    textDecorationLine: "line-through",
  },
  dayStrip: {
    marginTop: 2,
  },
  dayStripHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    justifyContent: "flex-start",
    marginTop: 14,
    minHeight: 44,
    paddingRight: 104,
    position: "relative",
  },
  dayStripMonthLabel: {
    color: "#1F2A37",
    flex: 1,
    fontSize: 15,
    fontWeight: "900",
    minWidth: 0,
    textTransform: "capitalize",
  },
  dayStripReturnButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    height: 34,
    justifyContent: "center",
    paddingHorizontal: 10,
    position: "absolute",
    right: 0,
    top: 0,
  },
  dayStripReturnButtonText: {
    color: "#1F2A37",
    fontSize: 12,
    fontWeight: "900",
  },
  dayStripMonthHint: {
    color: "#8A6F5A",
    flexShrink: 0,
    fontSize: 12,
    fontWeight: "800",
    maxWidth: 130,
    textAlign: "right",
    textTransform: "capitalize",
  },
  dayStripContent: {
    paddingRight: 18,
  },
  dayStripSeparator: {
    width: 8,
  },
  dayButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 18,
    borderWidth: 1,
    minHeight: 78,
    paddingVertical: 10,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 1,
  },
  dayButtonSelected: {
    backgroundColor: "#172033",
    borderColor: "#172033",
    shadowOpacity: 0.12,
    elevation: 3,
  },
  dayButtonMonthStart: {
    borderTopColor: "#E05D5D",
    borderTopWidth: 3,
  },
  dayLabel: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
  },
  dayNumber: {
    color: "#1F2A37",
    fontSize: 20,
    fontWeight: "800",
    marginTop: 4,
  },
  dayTextSelected: {
    color: "#FFFFFF",
  },
  eventDot: {
    backgroundColor: "#D8CEC2",
    borderRadius: 4,
    height: 6,
    marginTop: 8,
    width: 6,
  },
  eventDotActive: {
    backgroundColor: "#E05D5D",
    width: 18,
  },
  todayDot: {
    backgroundColor: "#3D8B7D",
  },
  focusPanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 18,
    padding: 18,
    position: "relative",
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
    elevation: 2,
  },
  focusHeader: {
    alignItems: "flex-start",
    gap: 12,
  },
  focusTitleBlock: {
    minWidth: 0,
    width: "100%",
  },
  focusActions: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "flex-end",
    width: "100%",
  },
  focusKickerRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  focusTodayBadge: {
    alignItems: "center",
    backgroundColor: "#E7F4F1",
    borderColor: "#CFE8E1",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 4,
    minHeight: 24,
    paddingHorizontal: 8,
    display: "none",
  },
  focusTodayBadgeText: {
    color: "#3D8B7D",
    fontSize: 11,
    fontWeight: "900",
  },
  focusFloatingTodayBadge: {
    alignItems: "center",
    backgroundColor: "transparent",
    borderLeftColor: "#2F6BFF",
    borderLeftWidth: 3,
    flexDirection: "row",
    gap: 5,
    minHeight: 26,
    paddingLeft: 7,
    position: "absolute",
    right: 18,
    top: 16,
    zIndex: 2,
  },
  focusFloatingTodayBadgeText: {
    color: "#2F6BFF",
    fontSize: 11,
    fontWeight: "900",
  },
  sectionLabel: {
    color: "#8A6F5A",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  focusTitle: {
    color: "#1F2A37",
    fontSize: 22,
    fontWeight: "900",
    lineHeight: 28,
    marginTop: 4,
    textTransform: "capitalize",
  },
  smallAddButton: {
    alignItems: "center",
    backgroundColor: "#172033",
    borderRadius: 15,
    flexShrink: 0,
    height: 44,
    justifyContent: "center",
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 4,
    width: 44,
  },
  smallAddButtonReadOnly: {
    backgroundColor: "#6B7280",
    shadowOpacity: 0.06,
  },
  dayOrganizeButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 11,
  },
  dayOrganizeButtonActive: {
    backgroundColor: "#3D8B7D",
    borderColor: "#3D8B7D",
  },
  dayOrganizeButtonDisabled: {
    backgroundColor: "#F3F4F6",
    borderColor: "#E5E7EB",
    opacity: 0.62,
  },
  dayOrganizeButtonText: {
    color: "#1F2A37",
    fontSize: 13,
    fontWeight: "900",
  },
  dayOrganizeButtonTextActive: {
    color: "#FFFFFF",
  },
  dayOrganizeButtonTextDisabled: {
    color: "#9CA3AF",
  },
  dayOrganizeHint: {
    alignItems: "center",
    backgroundColor: "#E7F4F1",
    borderColor: "#CFE8E2",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dayOrganizeHintText: {
    color: "#1F2A37",
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
  },
  dayViewModeSwitch: {
    backgroundColor: "#F7F5F0",
    borderColor: "#E8DFD3",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 4,
    marginTop: 14,
    padding: 4,
  },
  dayViewModeButton: {
    alignItems: "center",
    borderRadius: 12,
    flex: 1,
    minHeight: 36,
    justifyContent: "center",
  },
  dayViewModeButtonActive: {
    backgroundColor: "#172033",
  },
  dayViewModeText: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "900",
  },
  dayViewModeTextActive: {
    color: "#FFFFFF",
  },
  freeSlotsPanel: {
    backgroundColor: "#F8FAFC",
    borderColor: "#E5E7EB",
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    marginTop: 14,
    padding: 12,
  },
  freeSlotsHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  freeSlotsIcon: {
    alignItems: "center",
    backgroundColor: "#2F6BFF",
    borderRadius: 12,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  freeSlotsTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  freeSlotsTitle: {
    color: "#111827",
    fontSize: 14,
    fontWeight: "900",
  },
  freeSlotsSubtitle: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  freeSlotsRow: {
    flexDirection: "row",
    gap: 8,
  },
  freeSlotButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E5E7EB",
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    minHeight: 52,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  freeSlotTime: {
    color: "#172033",
    fontSize: 15,
    fontWeight: "900",
  },
  freeSlotLabel: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2,
  },
  habitPanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 18,
    padding: 16,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
    elevation: 2,
  },
  habitPanelHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  habitTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  habitPanelTitle: {
    color: "#1F2A37",
    fontSize: 21,
    fontWeight: "900",
    lineHeight: 27,
    marginTop: 4,
  },
  habitPanelSubtitle: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "800",
    marginTop: 3,
  },
  habitAddButton: {
    alignItems: "center",
    backgroundColor: "#00A884",
    borderRadius: 15,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  habitProgressTrack: {
    backgroundColor: "#EEE8DF",
    borderRadius: 999,
    height: 8,
    marginTop: 14,
    overflow: "hidden",
  },
  habitProgressFill: {
    backgroundColor: "#00A884",
    borderRadius: 999,
    height: "100%",
  },
  habitList: {
    gap: 8,
    marginTop: 12,
  },
  habitItem: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#EFE7DC",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 58,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  habitIcon: {
    alignItems: "center",
    borderRadius: 14,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  habitItemBody: {
    flex: 1,
    minWidth: 0,
  },
  habitItemTitle: {
    color: "#111827",
    fontSize: 15,
    fontWeight: "900",
  },
  habitItemTitleCompleted: {
    textDecorationLine: "line-through",
  },
  habitItemMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  habitWeekDotsRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 8,
  },
  habitWeekDot: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E5E7EB",
    borderRadius: 999,
    borderWidth: 1,
    height: 26,
    justifyContent: "center",
    width: 26,
  },
  habitWeekDotDisabled: {
    opacity: 0.28,
  },
  habitWeekDotText: {
    color: "#6B7280",
    fontSize: 10,
    fontWeight: "900",
  },
  habitWeekDotTextCompleted: {
    color: "#FFFFFF",
  },
  habitWeekDotTextDisabled: {
    color: "#9CA3AF",
  },
  habitWeekToggleButton: {
    alignItems: "center",
    alignSelf: "stretch",
    justifyContent: "center",
    paddingLeft: 4,
  },
  habitEmptyState: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#EFE7DC",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
    padding: 12,
  },
  habitEmptyTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  habitEmptyTitle: {
    color: "#111827",
    fontSize: 14,
    fontWeight: "900",
  },
  habitEmptyText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
    marginTop: 2,
  },
  dayCompactList: {
    gap: 8,
    marginTop: 14,
  },
  dayCompactCard: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 68,
    overflow: "hidden",
    paddingRight: 10,
  },
  dayCompactCardCompleted: {
    opacity: 0.68,
  },
  dayCompactAccent: {
    alignSelf: "stretch",
    width: 4,
  },
  dayCompactIcon: {
    alignItems: "center",
    borderRadius: 13,
    flexShrink: 0,
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  dayCompactBody: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 9,
  },
  dayCompactTopRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  dayCompactTitle: {
    color: "#111827",
    flex: 1,
    fontSize: 15,
    fontWeight: "900",
  },
  dayCompactTime: {
    color: "#4B5563",
    flexShrink: 0,
    fontSize: 12,
    fontWeight: "900",
  },
  dayCompactMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2,
  },
  dayCompactBadges: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 7,
  },
  dayCompactStatusBadge: {
    alignItems: "center",
    backgroundColor: "#FFF9ED",
    borderColor: "#F2B15E",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 4,
    minHeight: 25,
    paddingHorizontal: 8,
  },
  dayCompactStatusBadgeDone: {
    backgroundColor: "#E7F4F1",
    borderColor: "#BFE1D8",
  },
  dayCompactStatusText: {
    color: "#D28A2E",
    fontSize: 11,
    fontWeight: "900",
  },
  dayCompactStatusTextDone: {
    color: "#3D8B7D",
  },
  dayCompactMiniBadge: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.68)",
    borderRadius: 999,
    flexDirection: "row",
    gap: 4,
    maxWidth: 150,
    minHeight: 25,
    paddingHorizontal: 8,
  },
  dayCompactMiniBadgeText: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: "900",
  },
  timeline: {
    gap: 0,
    marginTop: 16,
  },
  timelineHourRow: {
    flexDirection: "row",
    gap: 10,
    minHeight: 86,
  },
  timelineHourLabelBlock: {
    alignItems: "flex-end",
    paddingTop: 12,
    width: 48,
  },
  timelineHourLabel: {
    color: "#8A7565",
    fontSize: 12,
    fontWeight: "900",
  },
  timelineHourLabelNow: {
    color: "#E05D5D",
  },
  timelineRail: {
    alignItems: "center",
    paddingTop: 15,
    width: 16,
  },
  timelineDot: {
    backgroundColor: "#D8CEC2",
    borderColor: "#FFFFFF",
    borderRadius: 7,
    borderWidth: 2,
    height: 13,
    width: 13,
    zIndex: 2,
  },
  timelineDotActive: {
    backgroundColor: "#172033",
  },
  timelineDotNow: {
    backgroundColor: "#E05D5D",
  },
  timelineHourSlot: {
    borderLeftColor: "#ECE3D8",
    borderLeftWidth: 1,
    flex: 1,
    minHeight: TIMELINE_HOUR_SLOT_HEIGHT,
    paddingBottom: 12,
    paddingLeft: 12,
    position: "relative",
  },
  timelineEmptySlot: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 16,
    borderStyle: "dashed",
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  timelineEmptyText: {
    color: "#9CA3AF",
    fontSize: 13,
    fontWeight: "800",
  },
  timelineNowLine: {
    alignItems: "center",
    flexDirection: "row",
    left: -18,
    position: "absolute",
    right: 0,
    zIndex: 4,
  },
  timelineNowDot: {
    backgroundColor: "#E05D5D",
    borderColor: "#FFFFFF",
    borderRadius: 6,
    borderWidth: 2,
    height: 12,
    width: 12,
  },
  timelineNowRule: {
    backgroundColor: "#E05D5D",
    flex: 1,
    height: 2,
    opacity: 0.7,
  },
  timelineNowText: {
    color: "#E05D5D",
    fontSize: 10,
    fontWeight: "900",
    marginLeft: 6,
    textTransform: "uppercase",
  },
  timelineEventStack: {
    gap: 8,
  },
  timelineEventCard: {
    alignItems: "stretch",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderLeftWidth: 4,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 74,
    overflow: "hidden",
  },
  timelineEventCardCompleted: {
    opacity: 0.68,
  },
  timelineEventCardOrganizing: {
    borderColor: "#CFE8E2",
    borderWidth: 1,
  },
  timelineEventPressable: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 10,
    minWidth: 0,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },
  timelineEventIcon: {
    alignItems: "center",
    borderRadius: 13,
    flexShrink: 0,
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  timelineEventBody: {
    flex: 1,
    minWidth: 0,
  },
  timelineEventTopRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  timelineEventTitle: {
    color: "#111827",
    flex: 1,
    fontSize: 15,
    fontWeight: "900",
  },
  timelineEventTime: {
    color: "#4B5563",
    flexShrink: 0,
    fontSize: 12,
    fontWeight: "900",
  },
  timelineEventMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 3,
  },
  timelineEventBadges: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  timelineMiniBadge: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.68)",
    borderRadius: 999,
    flexDirection: "row",
    gap: 4,
    maxWidth: 150,
    minHeight: 27,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  timelineMiniBadgeText: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: "900",
  },
  timelineDuplicateButton: {
    alignItems: "center",
    borderLeftColor: "rgba(31, 42, 55, 0.08)",
    borderLeftWidth: 1,
    justifyContent: "center",
    width: 42,
  },
  eventList: {
    gap: 12,
    marginTop: 16,
  },
  eventCard: {
    borderColor: "rgba(31, 42, 55, 0.06)",
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    overflow: "hidden",
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.04,
    shadowRadius: 14,
    elevation: 1,
  },
  eventCardCompleted: {
    opacity: 0.68,
  },
  eventAccent: {
    width: 5,
  },
  eventCardMain: {
    flex: 1,
    flexDirection: "row",
    minWidth: 0,
  },
  eventCardPressable: {
    flex: 1,
    minWidth: 0,
  },
  eventDuplicateButton: {
    alignItems: "center",
    borderLeftColor: "rgba(31, 42, 55, 0.08)",
    borderLeftWidth: 1,
    justifyContent: "center",
    paddingHorizontal: 10,
    width: 44,
  },
  eventBody: {
    flex: 1,
    padding: 16,
  },
  eventTopRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  eventTime: {
    color: "#4B5563",
    fontSize: 13,
    fontWeight: "800",
  },
  reminderPill: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.68)",
    borderRadius: 8,
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  topPills: {
    alignItems: "flex-end",
    gap: 6,
  },
  reminderText: {
    fontSize: 12,
    fontWeight: "800",
  },
  customReminderPanel: {
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 18,
    borderWidth: 1,
    marginTop: 10,
    padding: 12,
  },
  customReminderSummary: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  customReminderIcon: {
    alignItems: "center",
    backgroundColor: "#4D74B8",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  customReminderTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  customReminderTitle: {
    color: "#1F2A37",
    fontSize: 14,
    fontWeight: "900",
    textTransform: "capitalize",
  },
  customReminderMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2,
  },
  customReminderTimeButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    minHeight: 34,
    paddingHorizontal: 10,
  },
  customReminderTimeButtonText: {
    color: "#1F2A37",
    fontSize: 12,
    fontWeight: "900",
  },
  customReminderHint: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
    marginTop: 9,
  },
  customReminderWarning: {
    alignItems: "flex-start",
    backgroundColor: "#FFF7E6",
    borderColor: "#F2B15E",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    marginTop: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  customReminderWarningText: {
    color: "#8A5A12",
    flex: 1,
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
  },
  categoryPill: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.68)",
    borderRadius: 8,
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: "800",
  },
  eventTitle: {
    color: "#111827",
    flex: 1,
    fontSize: 18,
    fontWeight: "800",
  },
  eventTitleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  eventIconBadge: {
    alignItems: "center",
    borderRadius: 12,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  eventDescription: {
    color: "#4B5563",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  eventLocationRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
    marginTop: 8,
  },
  eventLocationText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
  },
  recurrencePill: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.62)",
    borderRadius: 8,
    flexDirection: "row",
    gap: 4,
    marginTop: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  recurrenceText: {
    fontSize: 12,
    fontWeight: "800",
  },
  overview: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 18,
    padding: 18,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
    elevation: 2,
  },
  overviewHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  overviewMeta: {
    color: "#4B5563",
    fontSize: 13,
    fontWeight: "700",
  },
  quickMoveHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
  },
  quickMoveHeaderTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  quickMoveTitle: {
    color: "#172033",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 3,
  },
  quickMoveSubtitle: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 3,
  },
  quickMoveHeaderAction: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 40,
  },
  quickMoveCollapsedRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  quickMoveMiniStat: {
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderColor: "#E5E7EB",
    borderRadius: 16,
    borderWidth: 1,
    flex: 1,
    minHeight: 58,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  quickMoveMiniValue: {
    color: "#172033",
    fontSize: 17,
    fontWeight: "900",
  },
  quickMoveMiniLabel: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2,
    textTransform: "uppercase",
  },
  progressTrack: {
    backgroundColor: "#EEE8DF",
    borderRadius: 8,
    height: 8,
    marginTop: 12,
    overflow: "hidden",
  },
  progressFill: {
    backgroundColor: "#3D8B7D",
    borderRadius: 8,
    height: "100%",
  },
  quickDragHelpText: {
    color: "#8A7565",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
    marginBottom: 12,
    marginTop: 10,
  },
  dayRow: {
    borderTopColor: "#EFE7DC",
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 14,
    overflow: "visible",
    paddingVertical: 13,
    position: "relative",
  },
  dayRowDragOrigin: {
    opacity: 0.72,
  },
  dayRowDropZoneTarget: {
    backgroundColor: "#F2FBF8",
  },
  dayRowDropTopLine: {
    backgroundColor: "#3D8B7D",
    borderRadius: 999,
    height: 3,
    left: 0,
    position: "absolute",
    right: 0,
    top: -2,
    zIndex: 5,
  },
  dayRowDate: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#EEE4D8",
    borderRadius: 16,
    borderWidth: 1,
    height: 56,
    justifyContent: "center",
    width: 50,
  },
  dayRowLabel: {
    color: "#7C6250",
    fontSize: 11,
    fontWeight: "800",
  },
  dayRowNumber: {
    color: "#1F2A37",
    fontSize: 17,
    fontWeight: "800",
    marginTop: 2,
  },
  dayRowEvents: {
    flex: 1,
    gap: 6,
    justifyContent: "center",
  },
  noEventsText: {
    color: "#9CA3AF",
    fontSize: 14,
    fontWeight: "700",
  },
  compactEventTouchArea: {
    borderRadius: 10,
  },
  compactEvent: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  compactEventPressable: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 8,
    minWidth: 0,
  },
  compactEventCompleted: {
    opacity: 0.68,
  },
  compactEventDragging: {
    backgroundColor: "#FFFFFF",
    borderColor: "#172033",
    borderRadius: 14,
    borderWidth: 1,
    opacity: 0.48,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  draggablePlainEvent: {
    borderRadius: 18,
  },
  draggablePlainEventDragging: {
    opacity: 0.5,
  },
  compactDot: {
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  compactIconDot: {
    alignItems: "center",
    borderRadius: 8,
    height: 22,
    justifyContent: "center",
    width: 22,
  },
  compactEventText: {
    color: "#374151",
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
  },
  quickDragLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 35,
  },
  quickDragTargetTopLine: {
    backgroundColor: "#3D8B7D",
    borderRadius: 999,
    height: 4,
    position: "absolute",
    zIndex: 40,
  },
  quickDragPreview: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 2,
    elevation: 16,
    flexDirection: "row",
    gap: 9,
    maxWidth: 240,
    minHeight: 52,
    minWidth: 190,
    paddingHorizontal: 12,
    position: "absolute",
    shadowColor: "#000000",
    zIndex: 36,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    transform: [{ translateX: -95 }, { translateY: -58 }],
  },
  quickDragPreviewTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  quickDragPreviewTitle: {
    color: "#111827",
    fontSize: 14,
    fontWeight: "800",
  },
  quickDragPreviewMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2,
  },
  floatingAddButton: {
    alignItems: "center",
    backgroundColor: "#E05D5D",
    borderRadius: 8,
    bottom: 24,
    elevation: 8,
    height: 58,
    justifyContent: "center",
    position: "absolute",
    right: 20,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    width: 58,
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
    backgroundColor: "#FFFFFF",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  appToastActionText: {
    color: "#1F2A37",
    fontSize: 13,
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
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  dayDetailOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    backgroundColor: "rgba(15, 23, 42, 0.50)",
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  calendarOverlay: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingVertical: 18,
  },
  calendarCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    elevation: 12,
    maxHeight: "94%",
    maxWidth: 430,
    padding: 14,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    width: "100%",
  },
  calendarHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  calendarHeaderActions: {
    flexDirection: "row",
    gap: 8,
  },
  calendarTitleBlock: {
    alignItems: "center",
    flex: 1,
    minWidth: 0,
  },
  calendarPickerTrigger: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    marginTop: 2,
    maxWidth: "100%",
    minHeight: 34,
    paddingHorizontal: 6,
  },
  calendarMonthTitle: {
    color: "#1F2A37",
    fontSize: 22,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  calendarPickerHint: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 16,
    marginTop: 6,
    textAlign: "center",
  },
  calendarNavButton: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  calendarPickerOverlay: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    paddingHorizontal: 26,
    position: "absolute",
    right: 0,
    top: 0,
    zIndex: 30,
  },
  calendarPickerBackdrop: {
    backgroundColor: "rgba(15, 23, 42, 0.20)",
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  calendarQuickPicker: {
    backgroundColor: "#F9F7F3",
    borderColor: "#EFE7DC",
    borderRadius: 22,
    borderWidth: 1,
    elevation: 16,
    maxWidth: 390,
    padding: 14,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    width: "100%",
  },
  calendarQuickPickerHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
  },
  calendarQuickPickerTitle: {
    color: "#1F2A37",
    fontSize: 24,
    fontWeight: "900",
    marginTop: 2,
    textTransform: "capitalize",
  },
  calendarQuickPickerCloseButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  calendarQuickPickerYearRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  calendarQuickPickerStepButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 12,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  calendarQuickPickerYearInput: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 12,
    borderWidth: 1,
    color: "#1F2A37",
    flex: 1,
    fontSize: 18,
    fontWeight: "900",
    minHeight: 44,
    paddingHorizontal: 12,
    textAlign: "center",
  },
  calendarQuickPickerApplyButton: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 12,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 13,
  },
  calendarQuickPickerApplyText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },
  calendarQuickPickerMonthGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  calendarQuickPickerMonthButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 12,
    borderWidth: 1,
    flexBasis: "23%",
    flexGrow: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 8,
  },
  calendarQuickPickerMonthButtonSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  calendarQuickPickerMonthText: {
    color: "#374151",
    fontSize: 12,
    fontWeight: "900",
    textTransform: "capitalize",
  },
  calendarQuickPickerMonthTextSelected: {
    color: "#FFFFFF",
  },
  calendarBodyScroll: {
    flexShrink: 1,
    marginTop: 10,
  },
  calendarBodyContent: {
    paddingBottom: 2,
  },
  calendarWeekRow: {
    flexDirection: "row",
  },
  calendarWeekday: {
    color: "#8A6F5A",
    flex: 1,
    fontSize: 12,
    fontWeight: "800",
    textAlign: "center",
    textTransform: "uppercase",
  },
  calendarWeekdayWeekend: {
    color: "#E05D5D",
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 8,
  },
  calendarDayCell: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#EFE7DC",
    borderRadius: 12,
    borderWidth: 1,
    height: 48,
    justifyContent: "center",
    width: "14.285%",
  },
  calendarDayCellMuted: {
    backgroundColor: "#FFFFFF",
    opacity: 0.46,
  },
  calendarDayCellToday: {
    backgroundColor: "#EAF3FF",
    borderColor: "#4D74B8",
    borderWidth: 2,
  },
  calendarDayCellOverdue: {
    backgroundColor: "#FEF3F2",
    borderColor: "#FECACA",
  },
  calendarDayCellSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
    opacity: 1,
  },
  calendarDayText: {
    color: "#1F2A37",
    fontSize: 15,
    fontWeight: "800",
  },
  calendarDayTextMuted: {
    color: "#9CA3AF",
  },
  calendarDayTextWeekend: {
    color: "#E05D5D",
  },
  calendarDayTextSelected: {
    color: "#FFFFFF",
  },
  calendarDayEventIndicator: {
    bottom: 6,
    flexDirection: "row",
    gap: 3,
    height: 6,
    position: "absolute",
  },
  calendarDayEventDot: {
    borderRadius: 999,
    height: 5,
    width: 5,
  },
  calendarPreviewPanel: {
    backgroundColor: "#F9F7F3",
    borderColor: "#EFE7DC",
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 10,
    padding: 10,
  },
  calendarPreviewHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between",
  },
  calendarPreviewTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  calendarPreviewTitle: {
    color: "#1F2A37",
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 20,
    textTransform: "capitalize",
  },
  calendarPreviewCountBadge: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 10,
    height: 30,
    justifyContent: "center",
    width: 30,
  },
  calendarPreviewCountText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
  calendarPreviewStatsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  calendarPreviewStatPill: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    minHeight: 28,
    paddingHorizontal: 8,
  },
  calendarPreviewStatPillOverdue: {
    backgroundColor: "#FEF3F2",
    borderColor: "#FECACA",
  },
  calendarPreviewStatText: {
    color: "#4B5563",
    fontSize: 12,
    fontWeight: "900",
  },
  calendarPreviewStatTextOverdue: {
    color: "#B42318",
  },
  calendarPreviewList: {
    gap: 8,
    marginTop: 10,
  },
  calendarPreviewEventScroll: {
    maxHeight: 132,
  },
  calendarPreviewItem: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    minHeight: 48,
    paddingHorizontal: 10,
  },
  calendarPreviewItemBody: {
    flex: 1,
    minWidth: 0,
  },
  calendarPreviewItemTitle: {
    color: "#111827",
    fontSize: 14,
    fontWeight: "800",
  },
  calendarPreviewItemMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  calendarPreviewMoreText: {
    color: "#8A6F5A",
    fontSize: 12,
    fontWeight: "800",
    paddingHorizontal: 4,
  },
  calendarPreviewEmpty: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
    minHeight: 44,
    paddingHorizontal: 10,
  },
  calendarPreviewEmptyText: {
    color: "#6B7280",
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
  },
  calendarActionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  calendarSecondaryButton: {
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
  },
  calendarPrimaryButton: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 14,
    flex: 1,
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 44,
  },
  calendarPrimaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
  },
  draggableSheet: {
    elevation: 24,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
  },
  sheetDragHandleArea: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 42,
    paddingTop: 10,
  },
  modalCard: {
    backgroundColor: "#FFFFFF",
    borderColor: "rgba(229, 231, 235, 0.95)",
    borderRadius: 28,
    borderWidth: 1,
    maxHeight: "91%",
    overflow: "hidden",
    paddingBottom: Platform.OS === "ios" ? 34 : 16,
    paddingHorizontal: 22,
    paddingTop: 4,
  },
  habitModalCard: {
    maxHeight: "86%",
    paddingTop: 18,
  },
  habitModalContent: {
    paddingBottom: 12,
    paddingTop: 18,
  },
  dayDetailCard: {
    backgroundColor: "#FFFFFF",
    borderColor: "rgba(229, 231, 235, 0.95)",
    borderRadius: 28,
    borderWidth: 1,
    maxHeight: "88%",
    overflow: "hidden",
    paddingBottom: Platform.OS === "ios" ? 34 : 16,
    paddingHorizontal: 22,
    paddingTop: 4,
  },
  dayDetailHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  dayDetailTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  dayDetailTitle: {
    color: "#1F2A37",
    fontSize: 25,
    fontWeight: "800",
    lineHeight: 31,
    marginTop: 2,
    textTransform: "capitalize",
  },
  dayDetailMeta: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "800",
    marginTop: 5,
  },
  dayDetailActions: {
    flexDirection: "row",
    flexShrink: 0,
    gap: 8,
  },
  dayDetailContent: {
    paddingBottom: 10,
    paddingTop: 18,
  },
  dayDetailPills: {
    alignItems: "flex-start",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },

  formSummaryCard: {
    alignItems: "center",
    backgroundColor: "#172033",
    borderRadius: 22,
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
    padding: 14,
  },
  formSummaryIcon: {
    alignItems: "center",
    borderRadius: 16,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  formSummaryTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  formSummaryTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "900",
  },
  formSummaryMeta: {
    color: "#D8DEE9",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },
  formAgendaScopeCard: {
    alignItems: "center",
    backgroundColor: "#F8FBFF",
    borderColor: "#D8E3F7",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  formAgendaScopeCardReadOnly: {
    backgroundColor: "#FFF7F5",
    borderColor: "#FFD9D4",
  },
  formAgendaScopeIcon: {
    alignItems: "center",
    borderRadius: 13,
    height: 30,
    justifyContent: "center",
    width: 30,
  },
  formAgendaScopeTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  formAgendaScopeTitle: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "900",
  },
  formAgendaScopeText: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2,
  },
  formAgendaScopeBadge: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#D8E3F7",
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 28,
    minWidth: 74,
    maxWidth: 92,
    paddingHorizontal: 8,
  },
  formAgendaScopeBadgeText: {
    color: "#172033",
    flexShrink: 1,
    fontSize: 11,
    fontWeight: "900",
    textAlign: "center",
  },
  formSectionCard: {
    backgroundColor: "#FFFFFF",
    borderColor: "#EFE7DC",
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 14,
    paddingHorizontal: 14,
    paddingTop: 14,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.035,
    shadowRadius: 14,
    elevation: 1,
  },
  formSectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  formSectionTitle: {
    color: "#7C6250",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
  formSectionHint: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 18,
    marginBottom: 10,
    marginTop: -4,
  },
  taskComposer: {
    alignItems: "flex-start",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  taskComposerInput: {
    color: "#111827",
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 20,
    maxHeight: 96,
    minHeight: 38,
    paddingVertical: 8,
  },
  taskComposerButton: {
    alignItems: "center",
    backgroundColor: "#172033",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    marginTop: 2,
    width: 36,
  },
  taskComposerButtonDisabled: {
    opacity: 0.45,
  },
  taskEmptyBox: {
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderColor: "#E5E7EB",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  taskEmptyText: {
    color: "#6B7280",
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18,
  },
  taskListEditor: {
    gap: 8,
    marginBottom: 14,
  },
  taskEditorRow: {
    alignItems: "flex-start",
    backgroundColor: "#F9FAFB",
    borderColor: "#E5E7EB",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    minHeight: 48,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  taskEditorCheck: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#D1E7DF",
    borderRadius: 11,
    borderWidth: 1,
    height: 32,
    justifyContent: "center",
    marginTop: 2,
    width: 32,
  },
  taskEditorCheckDone: {
    backgroundColor: "#3D8B7D",
    borderColor: "#3D8B7D",
  },
  taskEditorInput: {
    color: "#172033",
    flex: 1,
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 20,
    minHeight: 44,
    paddingVertical: 6,
  },
  taskEditorInputDone: {
    color: "#6B7280",
    textDecorationLine: "line-through",
  },
  taskEditorDelete: {
    alignItems: "center",
    height: 34,
    justifyContent: "center",
    marginTop: 1,
    width: 34,
  },
  templateStrip: {
    marginHorizontal: -2,
    marginBottom: 14,
  },
  templateStripContent: {
    gap: 10,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  templateCard: {
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 16,
    borderWidth: 1,
    minHeight: 96,
    padding: 11,
    width: 106,
  },
  templateIcon: {
    alignItems: "center",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  templateTitle: {
    color: "#172033",
    fontSize: 14,
    fontWeight: "900",
    marginTop: 9,
  },
  templateMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 3,
  },
  modalHandle: {
    alignSelf: "center",
    backgroundColor: "#C9BFB4",
    borderRadius: 999,
    height: 5,
    width: 54,
  },
  modalHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  modalTitleBlock: {
    flex: 1,
  },
  modalTitle: {
    color: "#1F2A37",
    fontSize: 26,
    fontWeight: "800",
    lineHeight: 32,
    marginTop: 2,
  },
  closeButton: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#ECE3D8",
    borderRadius: 15,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  modalContent: {
    paddingBottom: 10,
    paddingTop: 18,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    color: "#374151",
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 16,
    borderWidth: 1,
    color: "#111827",
    fontSize: 16,
    fontWeight: "700",
    minHeight: 48,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  textInputError: {
    borderColor: "#B42318",
  },
  locationInputWrap: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 13,
  },
  locationInput: {
    color: "#111827",
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    minHeight: 46,
  },
  notesInput: {
    minHeight: 92,
  },
  modalDayStrip: {
    marginTop: 8,
  },
  modalDayStripHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  modalDayMonthButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 12,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  modalDayPickerTrigger: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 10,
  },
  modalDayPickerTriggerActive: {
    backgroundColor: "#F9F7F3",
    borderRadius: 14,
  },
  modalDayPickerTitleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
    justifyContent: "center",
  },
  modalDayStripMonthLabel: {
    color: "#1F2A37",
    fontSize: 14,
    fontWeight: "900",
    textTransform: "capitalize",
  },
  modalDayStripContent: {
    flexDirection: "row",
    gap: 7,
    paddingRight: 0,
  },
  modalDayButton: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 16,
    borderWidth: 1,
    minHeight: 58,
    paddingVertical: 8,
  },
  modalDayButtonSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  modalDayButtonDisabled: {
    opacity: 0.35,
  },
  modalDayLabel: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "800",
  },
  modalDayNumber: {
    color: "#1F2A37",
    fontSize: 17,
    fontWeight: "800",
    marginTop: 3,
  },
  modalDayTextSelected: {
    color: "#FFFFFF",
  },
  modalDayTextDisabled: {
    color: "#9CA3AF",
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
  optionWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  habitFrequencyGrid: {
    gap: 8,
  },
  habitFrequencyOption: {
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  habitFrequencyOptionSelected: {
    backgroundColor: "#172033",
    borderColor: "#172033",
  },
  habitFrequencyTitle: {
    color: "#1F2A37",
    fontSize: 14,
    fontWeight: "900",
  },
  habitFrequencyTitleSelected: {
    color: "#FFFFFF",
  },
  habitFrequencyText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
    marginTop: 2,
  },
  habitFrequencyTextSelected: {
    color: "#D8DEE9",
  },
  habitWeekdayRow: {
    flexDirection: "row",
    gap: 7,
  },
  habitWeekdayButton: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    minHeight: 42,
    justifyContent: "center",
  },
  habitWeekdayButtonSelected: {
    backgroundColor: "#172033",
    borderColor: "#172033",
  },
  habitWeekdayText: {
    color: "#374151",
    fontSize: 13,
    fontWeight: "900",
  },
  habitWeekdayTextSelected: {
    color: "#FFFFFF",
  },
  habitIconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  habitIconOption: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  optionPill: {
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  optionPillSelected: {
    backgroundColor: "#263238",
    borderColor: "#263238",
  },
  optionPillText: {
    color: "#4B5563",
    fontSize: 13,
    fontWeight: "800",
  },
  optionPillTextSelected: {
    color: "#FFFFFF",
  },
  recurrenceAdvancedBox: {
    backgroundColor: "#F9F7F3",
    borderColor: "#EFE7DC",
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 10,
    padding: 12,
  },
  recurrenceAdvancedHeader: {
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between",
  },
  recurrenceAdvancedTitle: {
    color: "#1F2A37",
    fontSize: 14,
    fontWeight: "900",
  },
  recurrenceAdvancedHint: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
    marginTop: 3,
  },
  recurrenceControlRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  recurrenceControlLabel: {
    color: "#374151",
    fontSize: 13,
    fontWeight: "900",
    marginBottom: 8,
    marginTop: 12,
  },
  recurrenceStepper: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    padding: 4,
  },
  recurrenceStepperButton: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderRadius: 9,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  recurrenceStepperValue: {
    color: "#1F2A37",
    fontSize: 16,
    fontWeight: "900",
    minWidth: 26,
    textAlign: "center",
  },
  recurrenceWeekdaysRow: {
    flexDirection: "row",
    gap: 7,
    marginTop: 12,
  },
  recurrenceWeekdayButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 10,
    borderWidth: 1,
    flex: 1,
    height: 38,
    justifyContent: "center",
  },
  recurrenceWeekdayButtonSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  recurrenceWeekdayText: {
    color: "#374151",
    fontSize: 13,
    fontWeight: "900",
  },
  recurrenceWeekdayTextSelected: {
    color: "#FFFFFF",
  },
  colorRow: {
    flexDirection: "row",
    gap: 10,
  },
  colorScroll: {
    marginHorizontal: -2,
  },
  colorScrollContent: {
    gap: 10,
    paddingHorizontal: 2,
    paddingVertical: 2,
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
  fieldError: {
    color: "#B42318",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 7,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryOption: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 10,
    width: "48%",
  },
  categoryOptionSelected: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
  },
  categoryOptionIcon: {
    alignItems: "center",
    borderRadius: 8,
    height: 30,
    justifyContent: "center",
    width: 30,
  },
  categoryOptionText: {
    color: "#374151",
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
  },
  modalInlineActions: {
    flexDirection: "row",
    gap: 10,
    paddingBottom: Platform.OS === "ios" ? 28 : 20,
    paddingTop: 8,
  },
  cancelButton: {
    alignItems: "center",
    backgroundColor: "#F7F3EC",
    borderColor: "#E8DFD3",
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: 18,
  },
  cancelButtonText: {
    color: "#374151",
    fontSize: 15,
    fontWeight: "900",
  },
  completedToggle: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 11,
    marginBottom: 16,
    minHeight: 62,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  completedToggleActive: {
    backgroundColor: "#E7F4F1",
    borderColor: "#3D8B7D",
  },
  completedToggleIcon: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#3D8B7D",
    borderRadius: 14,
    borderWidth: 1,
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  completedToggleIconActive: {
    backgroundColor: "#3D8B7D",
  },
  completedToggleTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  completedToggleTitle: {
    color: "#1F2A37",
    fontSize: 15,
    fontWeight: "800",
  },
  completedToggleText: {
    color: "#4B5563",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
    marginTop: 2,
  },
  saveButton: {
    alignItems: "center",
    backgroundColor: "#172033",
    borderRadius: 16,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 52,
  },
  actionSaveButton: {
    flex: 1,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  deleteButton: {
    alignItems: "center",
    backgroundColor: "#FFF3F1",
    borderColor: "#FECACA",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: 16,
  },
  deleteButtonText: {
    color: "#B42318",
    fontSize: 15,
    fontWeight: "800",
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
  confirmOverlay: {
    alignItems: "center",
    bottom: 0,
    flex: 1,
    justifyContent: "center",
    left: 0,
    paddingHorizontal: 24,
    position: "absolute",
    right: 0,
    top: 0,
    zIndex: 30,
  },
  confirmCard: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    elevation: 14,
    maxWidth: 380,
    padding: 20,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    width: "100%",
  },
  confirmIcon: {
    alignItems: "center",
    backgroundColor: "#FEF3F2",
    borderRadius: 14,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  discardConfirmIcon: {
    backgroundColor: "#FFF1DF",
  },
  confirmTitle: {
    color: "#111827",
    fontSize: 21,
    fontWeight: "800",
    marginTop: 12,
  },
  confirmText: {
    color: "#6B7280",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
    marginTop: 6,
    textAlign: "center",
  },
  confirmActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
    width: "100%",
  },
  accountSwitchCard: {
    maxWidth: 410,
  },
  accountSwitchIcon: {
    backgroundColor: "#EAF0FB",
  },
  eventConflictIcon: {
    backgroundColor: "#FFF1DF",
  },
  recurrenceChoiceCard: {
    maxWidth: 410,
  },
  recurrenceChoiceIcon: {
    backgroundColor: "#EAF0FB",
  },
  recurrenceChoiceDateBadge: {
    alignItems: "center",
    backgroundColor: "#EAF0FB",
    borderRadius: 999,
    flexDirection: "row",
    gap: 6,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  recurrenceChoiceDateText: {
    color: "#334C7A",
    fontSize: 12,
    fontWeight: "900",
    textTransform: "capitalize",
  },
  recurrenceChoiceActions: {
    gap: 10,
    marginTop: 18,
    width: "100%",
  },
  accountSwitchStats: {
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
    width: "100%",
  },
  accountSwitchStat: {
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderColor: "#E5E7EB",
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  accountSwitchStatValue: {
    color: "#111827",
    fontSize: 19,
    fontWeight: "900",
  },
  accountSwitchStatLabel: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2,
  },
  accountSwitchActions: {
    gap: 10,
    marginTop: 18,
    width: "100%",
  },
  accountSwitchPrimaryButton: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 14,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 50,
    paddingHorizontal: 14,
  },
  accountSwitchPrimaryText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
  accountSwitchSecondaryButton: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 50,
    paddingHorizontal: 14,
  },
  accountSwitchSecondaryText: {
    color: "#374151",
    fontSize: 15,
    fontWeight: "900",
  },
  disabledAction: {
    opacity: 0.6,
  },
  cancelDeleteButton: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderColor: "#E8DFD3",
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 48,
  },
  cancelDeleteButtonText: {
    color: "#374151",
    fontSize: 15,
    fontWeight: "800",
  },
  confirmDeleteButton: {
    alignItems: "center",
    backgroundColor: "#B42318",
    borderRadius: 14,
    flex: 1,
    justifyContent: "center",
    minHeight: 48,
  },
  discardConfirmButton: {
    backgroundColor: "#D28A2E",
  },
  confirmDeleteButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  authScreen: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  authCard: {
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 8,
    borderWidth: 1,
    padding: 18,
  },
  authIcon: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 8,
    height: 52,
    justifyContent: "center",
    marginBottom: 16,
    width: 52,
  },
  authTitle: {
    color: "#1F2A37",
    fontSize: 30,
    fontWeight: "800",
    lineHeight: 36,
    marginTop: 2,
  },
  authText: {
    color: "#6B7280",
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 21,
    marginBottom: 20,
    marginTop: 8,
  },
  authError: {
    color: "#B42318",
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 12,
  },
  authActions: {
    flexDirection: "row",
    gap: 10,
  },
  secondaryAuthButton: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderColor: "#E8DFD3",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 52,
  },
  // Estilos de autenticación modernizados
  authLoadingContainer: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },
  authLoadingIcon: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderColor: "#ECE3D8",
    borderRadius: 20,
    borderWidth: 1,
    height: 100,
    justifyContent: "center",
    marginBottom: 16,
    width: 100,
  },
  authLoadingText: {
    color: "#1F2A37",
    fontSize: 28,
    fontWeight: "800",
  },
  authContainer: {
    flex: 1,
  },
  authScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 40,
  },
  authHeader: {
    alignItems: "center",
    marginBottom: 32,
  },
  authLogoContainer: {
    alignItems: "center",
    backgroundColor: "#F7F5F0",
    borderColor: "#ECE3D8",
    borderRadius: 16,
    borderWidth: 1,
    height: 72,
    justifyContent: "center",
    marginBottom: 16,
    width: 72,
  },
  authBrand: {
    color: "#1F2A37",
    fontSize: 32,
    fontWeight: "800",
    marginBottom: 8,
  },
  authTagline: {
    color: "#6B7280",
    fontSize: 16,
    fontWeight: "500",
    textAlign: "center",
  },
  authToggle: {
    backgroundColor: "#F0EBE3",
    borderRadius: 12,
    flexDirection: "row",
    marginBottom: 24,
    padding: 4,
  },
  authToggleButton: {
    alignItems: "center",
    borderRadius: 10,
    flex: 1,
    paddingVertical: 12,
  },
  authToggleButtonActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  authToggleText: {
    color: "#6B7280",
    fontSize: 15,
    fontWeight: "600",
  },
  authToggleTextActive: {
    color: "#1F2A37",
    fontWeight: "700",
  },
  authForm: {
    gap: 20,
  },
  authInputGroup: {
    gap: 6,
  },
  authInputLabel: {
    color: "#374151",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 4,
  },
  authInputContainer: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#ECE3D8",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  authInputContainerError: {
    borderColor: "#B42318",
    backgroundColor: "#FEF3F2",
  },
  authInputIcon: {
    marginRight: 12,
  },
  authInput: {
    color: "#1F2A37",
    flex: 1,
    fontSize: 16,
    fontWeight: "500",
    paddingVertical: 14,
  },
  authInputEye: {
    padding: 4,
  },
  authInputError: {
    color: "#B42318",
    fontSize: 13,
    fontWeight: "500",
    marginLeft: 4,
  },
  authErrorContainer: {
    alignItems: "center",
    backgroundColor: "#FEF3F2",
    borderColor: "#FECACA",
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  authErrorText: {
    color: "#B42318",
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
  },
  authNoticeContainer: {
    alignItems: "flex-start",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  authNoticeIconWrap: {
    alignItems: "center",
    borderRadius: 999,
    height: 34,
    justifyContent: "center",
    marginTop: 1,
    width: 34,
  },
  authNoticeTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  authNoticeTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  authNoticeText: {
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
    marginTop: 3,
  },
  authNoticeActionButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    borderRadius: 999,
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  authNoticeActionButtonDisabled: {
    opacity: 0.62,
  },
  authNoticeActionText: {
    color: "#1F2A37",
    fontSize: 13,
    fontWeight: "900",
  },
  authPrimaryButton: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 12,
    paddingVertical: 16,
  },
  authPrimaryButtonPressed: {
    backgroundColor: "#374151",
    transform: [{ scale: 0.98 }],
  },
  authPrimaryButtonDisabled: {
    backgroundColor: "#9CA3AF",
  },
  authPrimaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  authInfoText: {
    color: "#9CA3AF",
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
  },
  proSearchRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  quickSearchCardClean: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E5E7EB",
    borderRadius: 20,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 9,
    minHeight: 48,
    paddingHorizontal: 14,
    shadowColor: "#111827",
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
    elevation: 2,
  },
  filterIconButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E5E7EB",
    borderRadius: 18,
    borderWidth: 1,
    height: 48,
    justifyContent: "center",
    position: "relative",
    width: 48,
    shadowColor: "#111827",
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
    elevation: 2,
  },
  filterIconButtonActive: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  filterBadgeDot: {
    backgroundColor: "#3D8B7D",
    borderColor: "#FFFFFF",
    borderRadius: 5,
    borderWidth: 2,
    height: 10,
    position: "absolute",
    right: 10,
    top: 10,
    width: 10,
  },
  activeFiltersSummary: {
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderColor: "#E5E7EB",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  activeFiltersSummaryText: {
    color: "#4B5563",
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    marginRight: 10,
  },
  activeFiltersClearText: {
    color: "#1F2A37",
    fontSize: 12,
    fontWeight: "800",
  },
  filtersBottomSheet: {
    backgroundColor: "#FFFFFF",
    borderColor: "rgba(229, 231, 235, 0.95)",
    borderRadius: 28,
    borderWidth: 1,
    maxHeight: "82%",
    overflow: "hidden",
    paddingBottom: Platform.OS === "ios" ? 34 : 16,
    paddingHorizontal: 22,
    paddingTop: 4,
  },
  filtersSheetHeader: {
    marginBottom: 18,
  },
  filtersSheetTitle: {
    color: "#111827",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.4,
    marginTop: 3,
  },
  filtersSheetSubtitle: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 19,
    marginTop: 5,
  },
  filtersSheetScroll: {
    flexShrink: 1,
    maxHeight: 520,
  },
  filtersSheetScrollContent: {
    paddingBottom: 4,
  },
  filtersCategoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
    marginTop: 10,
  },
  filtersCategoryOption: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E5E7EB",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    minHeight: 42,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  filtersCategoryOptionSelected: {
    backgroundColor: "#1F2A37",
    borderColor: "#1F2A37",
  },
  filtersCategoryOptionText: {
    color: "#374151",
    fontSize: 13,
    fontWeight: "800",
  },
  filtersCategoryOptionTextSelected: {
    color: "#FFFFFF",
  },
  filtersResultsHeader: {
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 8,
  },
  filtersResultsTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  filtersResultsSubtitle: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    marginTop: -2,
  },
  filtersResultsCount: {
    color: "#1F2A37",
    fontSize: 22,
    fontWeight: "900",
    marginBottom: 2,
  },
  filtersEmptyResults: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#EFE7DC",
    borderRadius: 18,
    borderWidth: 1,
    gap: 7,
    marginTop: 10,
    padding: 14,
  },
  filtersEmptyResultsText: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18,
    textAlign: "center",
  },
  filtersResultsList: {
    gap: 8,
    marginTop: 10,
  },
  filtersResultItem: {
    alignItems: "center",
    backgroundColor: "#F9F7F3",
    borderColor: "#EFE7DC",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 58,
    paddingHorizontal: 12,
  },
  filtersResultBody: {
    flex: 1,
    minWidth: 0,
  },
  filtersResultTitle: {
    color: "#111827",
    fontSize: 14,
    fontWeight: "900",
  },
  filtersResultMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
    textTransform: "capitalize",
  },
  filtersSheetActions: {
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    gap: 10,
    marginTop: 24,
    paddingTop: 4,
  },
  filtersSheetSecondaryButton: {
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 18,
    flex: 1,
    justifyContent: "center",
    minHeight: 50,
  },
  filtersSheetSecondaryText: {
    color: "#374151",
    fontSize: 15,
    fontWeight: "900",
  },
  filtersSheetPrimaryButton: {
    alignItems: "center",
    backgroundColor: "#1F2A37",
    borderRadius: 18,
    flex: 1,
    justifyContent: "center",
    minHeight: 50,
  },
  filtersSheetPrimaryText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
  categoryManagerSheet: {
    backgroundColor: "#FFFFFF",
    borderColor: "rgba(229, 231, 235, 0.95)",
    borderRadius: 28,
    borderWidth: 1,
    maxHeight: "88%",
    overflow: "hidden",
    paddingBottom: Platform.OS === "ios" ? 34 : 16,
    paddingHorizontal: 22,
    paddingTop: 18,
  },
  categoryManagerHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  categoryManagerTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  categoryManagerTitle: {
    color: "#111827",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.3,
    lineHeight: 27,
    marginTop: 3,
  },
  categoryManagerContent: {
    paddingBottom: 18,
    paddingTop: 16,
  },
  categoryManagerList: {
    gap: 8,
  },
  categoryManagerItem: {
    alignItems: "center",
    backgroundColor: "#FAF8F4",
    borderColor: "#EFE7DC",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 58,
    paddingHorizontal: 12,
  },
  categoryManagerItemIcon: {
    alignItems: "center",
    borderRadius: 13,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  categoryManagerItemBody: {
    flex: 1,
    minWidth: 0,
  },
  categoryManagerItemTitle: {
    color: "#172033",
    fontSize: 15,
    fontWeight: "900",
  },
  categoryManagerItemMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  categoryEditorCard: {
    backgroundColor: "#F9F7F3",
    borderColor: "#EFE7DC",
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 14,
    padding: 14,
  },
  categoryEditorLabel: {
    marginTop: 14,
  },
  categoryIconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryIconOption: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#E8DFD3",
    borderRadius: 13,
    borderWidth: 1,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  categoryManagerActions: {
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    gap: 10,
    paddingTop: 10,
  },
  categoryManagerSecondaryAction: {
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 16,
    justifyContent: "center",
    minHeight: 50,
    paddingHorizontal: 16,
  },
  categoryManagerSecondaryText: {
    color: "#374151",
    fontSize: 15,
    fontWeight: "900",
  },
  categoryManagerPrimaryAction: {
    alignItems: "center",
    backgroundColor: "#172033",
    borderRadius: 16,
    flex: 1,
    justifyContent: "center",
    minHeight: 50,
  },
  categoryManagerPrimaryText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },

});

type AgendaStyles = typeof styles;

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
  authScrollContent: {
    alignSelf: "center",
    maxWidth: 520,
    paddingBottom: 96,
    paddingHorizontal: 20,
    width: "100%",
  },
  floatingAddButton: {
    bottom: 94,
  },
  appToast: {
    bottom: 86,
    left: 14,
    right: 14,
  },
  modalOverlay: {
    alignItems: "center",
  },
  dayDetailOverlay: {
    alignItems: "center",
  },
  modalCard: {
    maxWidth: 400,
    paddingBottom: 24,
    width: "100%",
  },
  dayDetailCard: {
    maxWidth: 400,
    paddingBottom: 24,
    width: "100%",
  },
  eventDetailCard: {
    maxWidth: 400,
    width: "100%",
  },
  filtersBottomSheet: {
    maxWidth: 400,
    paddingBottom: 24,
    width: "100%",
  },
  calendarOverlay: {
    paddingBottom: 86,
  },
});

function getDarkStyleColor(propertyName: string, color: string) {
  const normalizedColor = color.toUpperCase();
  const isTextColor = propertyName === "color";
  const isBorderColor = propertyName.toLowerCase().includes("border");
  const isBackgroundColor = propertyName.toLowerCase().includes("background");

  if (isTextColor) {
    if (
      [
        "#111827",
        "#172033",
        "#1F2A37",
        "#263238",
        "#374151",
      ].includes(normalizedColor)
    ) {
      return "#F8FAFC";
    }

    if (
      [
        "#4B5563",
        "#5D6675",
        "#6B4B16",
        "#6B7280",
        "#B42318",
        "#B45309",
        "#624514",
        "#7C6250",
        "#8A6F5A",
        "#8A7565",
        "#9CA3AF",
      ].includes(normalizedColor)
    ) {
      return normalizedColor === "#B42318" ? "#FDA4AF" : "#CBD5E1";
    }

    return color;
  }

  if (isBorderColor) {
    if (
      [
        "#D4C4B6",
        "#CFE7E1",
        "#D8CEC2",
        "#D8E3F7",
        "#E5E7EB",
        "#E7DED1",
        "#E8DFD3",
        "#E9DED1",
        "#ECE3D8",
        "#EFE4D8",
        "#EFE7DC",
        "#FFE0AF",
        "#FFD9D4",
        "#FECACA",
      ].includes(normalizedColor)
    ) {
      return "#273244";
    }

    if (normalizedColor === "#FFFFFF") {
      return "#334155";
    }

    if (["#111827", "#172033", "#1F2A37", "#263238"].includes(normalizedColor)) {
      return "#475569";
    }

    return color;
  }

  if (isBackgroundColor) {
    if (color.startsWith("rgba(255,255,255") || color.startsWith("rgba(255, 255, 255")) {
      return "rgba(255,255,255,0.08)";
    }

    if (
      [
        "#FFFDF9",
        "#F7F5F0",
        "#F8F1E8",
        "#FAF8F4",
        "#FAFAF8",
      ].includes(normalizedColor)
    ) {
      return "#0F172A";
    }

    if (
      [
        "#FFFFFF",
        "#F9FAFB",
        "#F8FAFC",
        "#F9F7F3",
        "#F7F3EC",
        "#F7F5F0",
        "#F6F3ED",
        "#F6F1EA",
        "#F5F1EA",
        "#F3F4F6",
        "#F0EBE3",
        "#EEE8DF",
      ].includes(normalizedColor)
    ) {
      return "#111827";
    }

    if (["#111827", "#172033", "#1F2A37", "#263238"].includes(normalizedColor)) {
      return "#334155";
    }

    if (
      [
        "#FEF3F2",
        "#FFF0F3",
        "#FFF3F1",
        "#FFF4F2",
        "#FFF7F5",
        "#FFF7E8",
        "#FFF8FA",
        "#FFF1F0",
      ].includes(normalizedColor)
    ) {
      return "#3B1717";
    }

    if (["#E7F4F1", "#F2FBF8"].includes(normalizedColor)) {
      return "#12362F";
    }

    if (["#EAF3FF", "#F6FAFF", "#F8FBFF"].includes(normalizedColor)) {
      return "#12233A";
    }

    if (["#FFF1DF", "#FFF9ED"].includes(normalizedColor)) {
      return "#3B2A12";
    }
  }

  return color;
}

function createDarkStyleOverrides<T extends Record<string, unknown>>(baseStyles: T) {
  return Object.entries(baseStyles).reduce(
    (overrides, [styleName, styleValue]) => {
      if (!styleValue || typeof styleValue !== "object" || Array.isArray(styleValue)) {
        return overrides;
      }

      const nextStyle = Object.entries(styleValue).reduce(
        (styleOverride, [propertyName, propertyValue]) => {
          if (typeof propertyValue !== "string") {
            return styleOverride;
          }

          const nextColor = getDarkStyleColor(propertyName, propertyValue);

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

const darkStyleOverrides = StyleSheet.create(createDarkStyleOverrides(styles));

function mergeAgendaStyles(isDark: boolean): AgendaStyles {
  let mergedStyles: AgendaStyles = styles;

  if (isDark) {
    mergedStyles = Object.keys(styles).reduce((nextStyles, styleName) => {
      const key = styleName as keyof AgendaStyles;

      return {
        ...nextStyles,
        [key]: darkStyleOverrides[key]
          ? [styles[key], darkStyleOverrides[key]]
          : styles[key],
      };
    }, {} as AgendaStyles);
  }

  if (Platform.OS !== "web") {
    return mergedStyles;
  }

  const agendaWebStyleOverrides = webStyleOverrides as Partial<
    Record<keyof AgendaStyles, object>
  >;

  return Object.keys(mergedStyles).reduce((nextStyles, styleName) => {
    const key = styleName as keyof AgendaStyles;
    const webOverride = agendaWebStyleOverrides[key];

    return {
      ...nextStyles,
      [key]: webOverride ? [mergedStyles[key], webOverride] : mergedStyles[key],
    };
  }, {} as AgendaStyles);
}

function getAgendaStyles(isDark: boolean) {
  return mergeAgendaStyles(isDark);
}

const AgendaStylesContext = createContext(styles);

function useAgendaStyles() {
  return useContext(AgendaStylesContext);
}
