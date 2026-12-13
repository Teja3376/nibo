import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/services/api';

const KEY = ['schedule'];

export const useSchedule = () => useQuery({ queryKey: KEY, queryFn: api.schedule });

export const useScheduleActions = () => {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: KEY });
  const add = useMutation({ mutationFn: api.addScheduleItem, onSuccess: refresh });
  const toggle = useMutation({ mutationFn: api.toggleScheduleItem, onSuccess: refresh });
  const remove = useMutation({ mutationFn: api.removeScheduleItem, onSuccess: refresh });
  return { add, toggle, remove };
};
