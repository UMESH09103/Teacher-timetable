import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

let cachedTeacherId = null;
let cachedClasses = null;

export const clearClassTeacherCache = () => {
  cachedTeacherId = null;
  cachedClasses = null;
};

/**
 * Checks whether the currently logged-in teacher is assigned as a Class Teacher
 * for at least one class in the school.
 */
export const useIsClassTeacher = () => {
  const { user, isPrincipal } = useAuth();
  const teacherId =
    (typeof user?.teacherId === 'object' ? user?.teacherId?._id : user?.teacherId) || null;

  const hasValidCache = !isPrincipal && teacherId && cachedTeacherId === String(teacherId) && Array.isArray(cachedClasses);

  const [assignedClasses, setAssignedClasses] = useState(() => (hasValidCache ? cachedClasses : []));
  const [loading, setLoading] = useState(() => (!isPrincipal && !!teacherId && !hasValidCache));

  useEffect(() => {
    if (isPrincipal || !teacherId) {
      setAssignedClasses([]);
      setLoading(false);
      return;
    }

    if (cachedTeacherId === String(teacherId) && Array.isArray(cachedClasses)) {
      setAssignedClasses(cachedClasses);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    api
      .get('/classes')
      .then((res) => {
        if (cancelled) return;
        const all = res.data?.success ? res.data.data || [] : [];
        const mine = all.filter((c) => {
          const ctId = typeof c.classTeacher === 'object' ? c.classTeacher?._id : c.classTeacher;
          return ctId && String(ctId) === String(teacherId);
        });
        cachedTeacherId = String(teacherId);
        cachedClasses = mine;
        setAssignedClasses(mine);
      })
      .catch(() => {
        if (!cancelled) setAssignedClasses([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [teacherId, isPrincipal]);

  return {
    isClassTeacher: assignedClasses.length > 0,
    assignedClasses,
    loading
  };
};
