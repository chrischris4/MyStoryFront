import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from '~/types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

const PUBLIC_ROUTES = ['Opening', 'Login', 'Register', 'ForgotPassword', 'CompleteProfileScreen'];

let pendingNavigation: (() => void) | null = null;

const canNavigate = () => {
  if (!navigationRef.isReady()) return false;
  const current = navigationRef.getCurrentRoute()?.name;
  return !!current && !PUBLIC_ROUTES.includes(current);
};

// Navigue tout de suite si l'app est prête, sinon attend d'être sur un écran connecté
export function navigateWhenReady(navigate: () => void) {
  if (canNavigate()) {
    navigate();
  } else {
    pendingNavigation = navigate;
  }
}

export function flushPendingNavigation() {
  if (pendingNavigation && canNavigate()) {
    const navigate = pendingNavigation;
    pendingNavigation = null;
    navigate();
  }
}
