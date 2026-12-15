import type { IndicativePrice, ServiceMessage } from '../catalog';
import { api } from '../client';

/**
 * "طلباتي" (/api/my-requests): service requests, document reviews and contact messages of the
 * signed-in customer in one list. `kind` tells which screen opens an item.
 */

/** Date, time and place the team set; `mapUrl` is a Google Maps link. */
export type Appointment = { date: string; time: string; dateLabel: string; timeLabel: string; location: string; mapUrl: string | null };

/** Place a team reply sends the customer to (same identifiers as notifications). */
export type ReplyDestination = { screen: string; params: Record<string, string>; label: string; appOnly: boolean };

/** One answered question, as it was when the request was sent. */
export type RequestAnswer = {
  question: string;
  answer: string;
  blocks: ServiceMessage[];
  /** The answer's price when the request was submitted (a copy; null or absent: none). */
  price?: IndicativePrice | null;
};

export type RequestSource = 'questionnaire' | 'documents' | 'contact' | (string & {});
export type RequestType = 'service' | 'documents' | 'contact';

export type MyRequest = {
  id: string;
  kind: 'request' | 'contact';
  source: RequestSource;
  sourceLabel: string;
  number: string;
  title: string;
  status: string;
  statusLabel: string;
  awaitingCustomer: boolean;
  appointment: Appointment | null;
  createdAt: string;
  lastActivityAt: string;
};

export type MyRequestsPage = {
  items: MyRequest[];
  counts: Record<'all' | RequestType, number>;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export const myRequestsApi = {
  list: (params: { type?: RequestType; page: number; limit: number }) => api.get<MyRequestsPage>('/my-requests', { params }),
};
