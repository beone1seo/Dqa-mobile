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
  children: ServiceNode[];
};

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

export const getServiceTree = () => api.get<{ services: ServiceNode[] }>('/services');
export const getHealthCheckFlow = () => api.get<HealthCheckFlow>('/health-check');
