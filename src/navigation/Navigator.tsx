import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BackHandler } from 'react-native';

/** All screens of the app and their parameters. */
export type Route =
  | { name: 'home' }
  | { name: 'scan' }
  | { name: 'measure' }
  | { name: 'history' }
  | { name: 'recording'; id: number };

interface Navigation {
  route: Route;
  push(route: Route): void;
  back(): void;
  /** Go back to home and drop everything else. */
  reset(): void;
}

const NavigationContext = createContext<Navigation | null>(null);

/**
 * A very small stack navigator. The app has five screens, so a library is not needed.
 * The Android back button pops the stack.
 */
export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const [stack, setStack] = useState<Route[]>([{ name: 'home' }]);

  const push = useCallback((route: Route) => setStack((s) => [...s, route]), []);
  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);
  const reset = useCallback(() => setStack([{ name: 'home' }]), []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length <= 1) return false; // let Android close the app
      back();
      return true;
    });
    return () => sub.remove();
  }, [stack.length, back]);

  const value = useMemo(() => ({ route: stack[stack.length - 1], push, back, reset }), [stack, push, back, reset]);
  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

export function useNavigation(): Navigation {
  const nav = useContext(NavigationContext);
  if (!nav) throw new Error('useNavigation must be used inside NavigationProvider');
  return nav;
}
