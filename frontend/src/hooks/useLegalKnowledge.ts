import { useEffect, useState } from 'react';
import { loadLegalKnowledge, type LegalKnowledgeBundle } from '../lib/dataClient';

interface State {
  data: LegalKnowledgeBundle | null;
  loading: boolean;
  error: string | null;
}

export function useLegalKnowledge(): State {
  const [state, setState] = useState<State>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    loadLegalKnowledge()
      .then((bundle) => {
        if (active) setState({ data: bundle, loading: false, error: null });
      })
      .catch((err: unknown) => {
        const message =
          err instanceof Error ? err.message : 'Failed to load verified legal records.';
        if (active) setState({ data: null, loading: false, error: message });
      });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
