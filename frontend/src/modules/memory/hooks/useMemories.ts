import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/services/api';

const KEY = ['memories'];

export const useMemories = () => useQuery({ queryKey: KEY, queryFn: api.memories });

export const useMemoryActions = () => {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: KEY });
  const add = useMutation({ mutationFn: api.addMemory, onSuccess: refresh });
  const remove = useMutation({ mutationFn: api.removeMemory, onSuccess: refresh });
  const clear = useMutation({ mutationFn: api.clearMemories, onSuccess: refresh });
  return { add, remove, clear };
};
