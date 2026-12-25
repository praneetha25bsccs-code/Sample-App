import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';

const TasksContext = createContext(null);

function getStorageKey(userId) {
  return `@movingmate/tasks_${userId}`;
}

function generateTaskId() {
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function tasksReducer(state, action) {
  switch (action.type) {
    case 'SET_TASKS':
      return Array.isArray(action.payload) ? action.payload : [];

    case 'CLEAR_TASKS':
      return [];

    case 'ADD_TASK': {
      const { title, category, notes = '', dueDate } = action.payload;
      const newTask = {
        id: generateTaskId(),
        title: title.trim(),
        category,
        notes: notes.trim(),
        dueDate,
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
      };
      return [newTask, ...state];
    }

    case 'UPDATE_TASK': {
      const { id, title, category, notes = '', dueDate } = action.payload;
      return state.map((task) => {
        if (task.id !== id) {
          return task;
        }
        return {
          ...task,
          title: title.trim(),
          category,
          notes: notes.trim(),
          dueDate,
        };
      });
    }

    case 'TOGGLE_COMPLETE': {
      const id = action.payload;
      return state.map((task) => {
        if (task.id !== id) {
          return task;
        }
        const nextCompleted = !task.completed;
        return {
          ...task,
          completed: nextCompleted,
          completedAt: nextCompleted ? new Date().toISOString() : null,
        };
      });
    }

    case 'DELETE_TASK':
      return state.filter((task) => task.id !== action.payload);

    default:
      return state;
  }
}

export function TasksProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id || null;

  const [tasks, dispatch] = useReducer(tasksReducer, []);
  const [isLoading, setIsLoading] = useState(false);
  const [storageError, setStorageError] = useState('');
  const loadedUserIdRef = useRef(null);
  const loadRequestIdRef = useRef(0);

  const loadTasksFromStorage = useCallback(async (targetUserId) => {
    const requestId = loadRequestIdRef.current + 1;
    loadRequestIdRef.current = requestId;

    if (!targetUserId) {
      loadedUserIdRef.current = null;
      dispatch({ type: 'CLEAR_TASKS' });
      setStorageError('');
      setIsLoading(false);
      return { ok: true };
    }

    setIsLoading(true);
    setStorageError('');
    loadedUserIdRef.current = null;

    try {
      const raw = await AsyncStorage.getItem(getStorageKey(targetUserId));
      if (loadRequestIdRef.current !== requestId) {
        return { ok: false, stale: true };
      }

      if (raw) {
        const parsed = JSON.parse(raw);
        dispatch({
          type: 'SET_TASKS',
          payload: Array.isArray(parsed) ? parsed : [],
        });
      } else {
        dispatch({ type: 'SET_TASKS', payload: [] });
      }
      loadedUserIdRef.current = targetUserId;
      return { ok: true };
    } catch (error) {
      if (loadRequestIdRef.current !== requestId) {
        return { ok: false, stale: true };
      }
      console.warn('TasksContext: failed to load tasks', error);
      dispatch({ type: 'SET_TASKS', payload: [] });
      setStorageError('Could not load saved tasks from device storage.');
      return { ok: false, error: 'Could not load saved tasks.' };
    } finally {
      if (loadRequestIdRef.current === requestId) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadTasksFromStorage(userId);
  }, [loadTasksFromStorage, userId]);

  useEffect(() => {
    if (!userId || loadedUserIdRef.current !== userId) {
      return;
    }

    let cancelled = false;

    AsyncStorage.setItem(getStorageKey(userId), JSON.stringify(tasks))
      .then(() => {
        if (!cancelled) {
          setStorageError('');
        }
      })
      .catch((error) => {
        console.warn('TasksContext: failed to save tasks', error);
        if (!cancelled) {
          setStorageError('Could not save your latest task changes.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [tasks, userId]);

  const refreshTasks = useCallback(() => {
    return loadTasksFromStorage(userId);
  }, [loadTasksFromStorage, userId]);

  const addTask = useCallback((payload) => {
    dispatch({ type: 'ADD_TASK', payload });
  }, []);

  const updateTask = useCallback((payload) => {
    dispatch({ type: 'UPDATE_TASK', payload });
  }, []);

  const toggleComplete = useCallback((id) => {
    dispatch({ type: 'TOGGLE_COMPLETE', payload: id });
  }, []);

  const deleteTask = useCallback((id) => {
    dispatch({ type: 'DELETE_TASK', payload: id });
  }, []);

  const clearTasks = useCallback(() => {
    loadedUserIdRef.current = null;
    dispatch({ type: 'CLEAR_TASKS' });
    setStorageError('');
  }, []);

  return (
    <TasksContext.Provider
      value={{
        tasks,
        isLoading,
        storageError,
        dispatch,
        addTask,
        updateTask,
        toggleComplete,
        deleteTask,
        refreshTasks,
        clearTasks,
      }}
    >
      {children}
    </TasksContext.Provider>
  );
}

export function useTasks() {
  const context = useContext(TasksContext);
  if (!context) {
    throw new Error('useTasks must be used within a TasksProvider.');
  }
  return context;
}

export default TasksContext;
