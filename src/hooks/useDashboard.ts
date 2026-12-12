import { useQuery } from '@tanstack/react-query';
import { axiosInstance } from '@/lib/axios';

export type DashboardPeriod = 'week' | 'month' | 'all';

export const useDashboard = (period: DashboardPeriod = 'month') => {
  return useQuery({
    queryKey: ['dashboard', period],
    queryFn: async () => {
      const response = await axiosInstance.get('/dashboard', { params: { period } });
      return response.data;
    },
  });
};
export default useDashboard;
