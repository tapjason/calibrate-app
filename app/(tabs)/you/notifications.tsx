import { ScrollView } from 'react-native';

import { NotificationsPage } from '@/components/settings/NotificationsPage';
import { askForReminders } from '@/notifications/permission';

/** You, then Notifications (1.2.0). */
export default function NotificationsScreen() {
  return (
    <ScrollView testID="you-notifications-scroll">
      <NotificationsPage onAskPermission={askForReminders} />
    </ScrollView>
  );
}
