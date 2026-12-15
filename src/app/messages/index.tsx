import { Redirect } from 'expo-router';

export default function MessagesScreen() {
  return <Redirect href={{ pathname: '/requests', params: { section: 'messages' } }} />;
}
