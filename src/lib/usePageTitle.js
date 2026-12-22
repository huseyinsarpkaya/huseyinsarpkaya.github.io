import { useEffect } from 'react';
import { pageTitle } from './pageTitle';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = pageTitle(title);
  }, [title]);
}
