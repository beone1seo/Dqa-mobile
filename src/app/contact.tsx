import { useLocalSearchParams } from 'expo-router';

import { ContactScreen } from '@/features/contact/components/contact-screen';

/** "تواصل معانا"; the booking buttons pass the requested service or subject. */
export default function ContactRoute() {
  const { serviceId, topic } = useLocalSearchParams<{ serviceId?: string; topic?: string }>();
  return <ContactScreen key={`${serviceId ?? ''}|${topic ?? ''}`} serviceId={serviceId} topic={topic} />;
}
