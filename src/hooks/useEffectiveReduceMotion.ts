import { useReducedMotion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export function useEffectiveReduceMotion(): boolean {
  const osReduceMotion = useReducedMotion() ?? false;

  const { data: settings } = useQuery<any>({
    queryKey: ['settings'],
    queryFn: () => api.get('/api/settings'),
    staleTime: 5 * 60 * 1000,
  });

  const userReduceMotion = settings?.accessibility?.reduce_motion ?? false;

  return osReduceMotion || userReduceMotion;
}

export default useEffectiveReduceMotion;
