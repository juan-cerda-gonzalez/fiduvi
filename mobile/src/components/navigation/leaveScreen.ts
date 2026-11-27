import { router } from 'expo-router';

/** Returns to the previous screen, or to Hogar when there is none (deep link, web reload). */
export function leaveScreen(): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}
