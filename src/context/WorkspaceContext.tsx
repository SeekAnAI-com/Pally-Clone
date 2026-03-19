import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import { fetchUserWorkspaces, fetchWorkspaceMembers } from '../services/workspace';
import type { Workspace, WorkspaceMember } from '../types';

interface WorkspaceContextValue {
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  members: WorkspaceMember[];
  isLoading: boolean;
  switchWorkspace: (workspace: Workspace) => void;
  refreshWorkspaces: () => Promise<void>;
  refreshMembers: () => Promise<void>;
  currentUserRole: WorkspaceMember['role'] | null;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

const STORAGE_KEY = 'pally_current_workspace_id';

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshWorkspaces = useCallback(async () => {
    if (!user) {
      setWorkspaces([]);
      setCurrentWorkspace(null);
      setMembers([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const { data } = await fetchUserWorkspaces(user.id);
    const list = data ?? [];
    setWorkspaces(list);

    // Restore last selected workspace or pick first
    const savedId = localStorage.getItem(STORAGE_KEY);
    const saved = list.find((w) => w.id === savedId);
    const selected = saved ?? list[0] ?? null;
    setCurrentWorkspace(selected);

    if (selected) {
      localStorage.setItem(STORAGE_KEY, selected.id);
    }

    setIsLoading(false);
  }, [user]);

  const refreshMembers = useCallback(async () => {
    if (!currentWorkspace) {
      setMembers([]);
      return;
    }
    const { data } = await fetchWorkspaceMembers(currentWorkspace.id);
    setMembers(data ?? []);
  }, [currentWorkspace]);

  useEffect(() => {
    refreshWorkspaces();
  }, [refreshWorkspaces]);

  useEffect(() => {
    refreshMembers();
  }, [refreshMembers]);

  function switchWorkspace(workspace: Workspace) {
    setCurrentWorkspace(workspace);
    localStorage.setItem(STORAGE_KEY, workspace.id);
  }

  const currentUserRole =
    user && currentWorkspace
      ? members.find((m) => m.user_id === user.id)?.role ?? null
      : null;

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        currentWorkspace,
        members,
        isLoading,
        switchWorkspace,
        refreshWorkspaces,
        refreshMembers,
        currentUserRole,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return ctx;
}
