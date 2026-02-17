import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export function useGrades() {
  const [grades, setGrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('grades').select('*').order('name').then(({ data }) => {
      setGrades(data || []);
      setLoading(false);
    });
  }, []);

  return { grades, loading };
}
