import { Redirect } from 'expo-router';

/**
 * Old address of "رسائلي مع دقة". Conversations are now a section of "طلباتي" (next to the submitted
 * requests); links and notifications that still open /messages land there.
 */
export default function MessagesScreen() {
  return <Redirect href={{ pathname: '/requests', params: { section: 'messages' } }} />;
}
