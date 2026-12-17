import { ROLE_PERMISSIONS_MAP } from "@/constants/cip";
import type { PermissionAction, UserRole, UserRolePermissionMaster } from "@/types/cip";

export function getPermissionsForRole(
  role: UserRole,
  roleMasters?: UserRolePermissionMaster[],
): PermissionAction[] {
  const custom = roleMasters?.find((r) => r.active && r.role === role);
  return custom ? custom.permissions : ROLE_PERMISSIONS_MAP[role] ?? [];
}

export function hasPermission(
  role: UserRole,
  action: PermissionAction,
  roleMasters?: UserRolePermissionMaster[],
): boolean {
  return getPermissionsForRole(role, roleMasters).includes(action);
}

export function canAccessRoute(role: UserRole, pathname: string): boolean {
  if (pathname.startsWith("/admin")) {
    return hasPermission(role, "manage_master_data");
  }
  return true;
}

export function assertPermission(
  role: UserRole,
  action: PermissionAction,
  roleMasters?: UserRolePermissionMaster[],
): { ok: true } | { ok: false; error: string } {
  if (hasPermission(role, action, roleMasters)) {
    return { ok: true };
  }
  return {
    ok: false,
    error: `Permission denied: "${action}" is not permitted for the current demo role (${role}).`,
  };
}
