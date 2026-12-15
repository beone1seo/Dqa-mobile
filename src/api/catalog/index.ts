import { api } from '../client';

/**
 * Services catalogue and quick health check (public, managed from the website's Admin Dashboard).
 * The same endpoints feed the website, so both always show the same content.
 */

/** One service or sub-service; nested to any depth. Addressed by its slug path from the main service. */
export type ServiceNode = {
  /** Database id, when the backend sends it (ties a review request to the service). */
  id?: string;
  slug: string;
  title: string;
  /** Wording of the inline row under an expanded service (reference 13); empty = `title`. */
  listTitle: string;
  /** Own category, or the main service's. */
  category: string;
  description: string;
  /** Short line under the title. */
  subtitle: string;
  /** Material Symbols name (the backend only accepts names the app can render). */
  icon: string;
  /** Optional picture: absolute https URL or a backend `/uploads/...` path. */
  imageUrl: string;
  /** Cards show the image (`image`, only sent when an image is set) or the icon. */
  visualType: 'icon' | 'image';
  /** Header image of the service screen ('' = none). Same URL forms as `imageUrl`. */
  heroImageUrl: string;
  /** Heading above the inline sub-services of an expanded card. */
  subServicesHeading: string;
  /** Hero text of the node's sub-services screen; empty = `description`. */
  intro: string;
  /** Call to action, inherited from the nearest ancestor when the node has none. */
  bookingAction: string;
  keywords: string;
  /** Main services only: shown in Home's "خدماتنا" grid. */
  showOnHome: boolean;
  /** Guided questions are configured and active for this service (GET /services/:id/questionnaire). */
  hasQuestionnaire?: boolean;
  /**
   * Sub-services: "السعر الاسترشادي", read live from "أسعارنا" by the backend. Absent = no price
   * is shown (never a zero or a placeholder).
   */
  indicativePrice?: IndicativePrice;
  children: ServiceNode[];
};

/** A real price of "أسعارنا" (amount above zero), as the backend resolved it. */
export type IndicativePrice = { amount: number; currency: string; period: string; label: string; note: string };

export type HealthCheckOptionAction =
  | { type: 'service'; path: string[] }
  | { type: 'question'; questionId: string }
  | { type: 'emergency' };

export type HealthCheckEmergencyAction =
  | { type: 'contact' }
  | { type: 'phone'; value: string }
  | { type: 'whatsapp'; value: string }
  | { type: 'url'; value: string }
  | { type: 'service'; path: string[] };

export type HealthCheckOptionData = { id: string; label: string; description: string; icon: string; action: HealthCheckOptionAction };

export type HealthCheckQuestion = {
  id: string;
  text: string;
  hint: string;
  stepLabel: string;
  stepCaption: string;
  options: HealthCheckOptionData[];
};

export type HealthCheckFlow = {
  /** false when nothing is configured yet (the screen shows an empty state). */
  available: boolean;
  title: string;
  badge: string;
  heroTitle: string;
  heroText: string;
  startQuestionId: string | null;
  questions: HealthCheckQuestion[];
  emergency: {
    stepLabel: string;
    stepCaption: string;
    eyebrow: string;
    text: string;
    buttonText: string;
    action: HealthCheckEmergencyAction;
  };
};

/** A message box of a questionnaire; `tone` decides its look. */
export type ServiceMessageTone = 'result' | 'info' | 'warning' | 'legal' | 'duration' | 'help';
export type ServiceMessage = { tone: ServiceMessageTone | (string & {}); title: string; text: string; items: string[] };

export type ServiceOption = {
  id: string;
  label: string;
  description: string;
  icon: string;
  /** Shown as soon as the answer is chosen. */
  blocks: ServiceMessage[];
  action: { type: 'question'; questionId: string } | { type: 'finish' } | { type: 'service'; serviceId: string; path: string[] };
  /**
   * Price of this answer, read live from "أسعارنا" by the backend (null or absent: no price, or its
   * item is hidden, zero or deleted). Shown once the answer is chosen; never added into a total.
   */
  price?: IndicativePrice | null;
};

export type ServiceQuestion = { id: string; text: string; hint: string; stage: string; options: ServiceOption[] };
export type QuestionnaireAnswer = { questionId: string; optionId: string };

/** Guided questions of a service, managed in the Dashboard ("أسئلة الخدمات"). */
export type ServiceQuestionnaireData = {
  available: boolean;
  service: { id: string; title: string; path: string[] };
  intro: ServiceMessage[];
  startQuestionId: string | null;
  /** Empty: the introduction leads straight to the booking button. */
  questions: ServiceQuestion[];
  result: { title: string; text: string };
  actionLabel: string;
  popup: { title: string; contactMethods: { value: 'whatsapp' | 'call' | 'office'; label: string }[] };
  /** Some answers can lead to an "السعر الاسترشادي" on the final step (ask getQuestionnairePrice). */
  hasIndicativePrice?: boolean;
};

/** "السعر الاسترشادي" of the final step for the answers given, decided by the backend (null: none). */
export const getQuestionnairePrice = (serviceId: string, answers: QuestionnaireAnswer[]) =>
  api.post<{ price: IndicativePrice | null }>(`/services/${encodeURIComponent(serviceId)}/questionnaire/price`, { answers });

export const getServiceQuestionnaire = (serviceId: string) => api.get<ServiceQuestionnaireData>(`/services/${encodeURIComponent(serviceId)}/questionnaire`);
export const getServiceTree = () => api.get<{ services: ServiceNode[] }>('/services');
export const getHealthCheckFlow = () => api.get<HealthCheckFlow>('/health-check');
