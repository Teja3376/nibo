import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/services/api';

const KEY = ['conversations'];

export const useConversations = () => useQuery({ queryKey: KEY, queryFn: api.conversations });

export const useConversationActions = () => {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: KEY });
  const addTurn = useMutation({ mutationFn: (t: { me: string; nibo: string }) => api.addTurn(t.me, t.nibo), onSuccess: refresh });
  const clear = useMutation({ mutationFn: api.clearConversations, onSuccess: refresh });
  return { addTurn, clear };
};
