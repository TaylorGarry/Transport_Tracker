import { ROLES, type Role } from "../../constants/access";

export const routeForRole = (role: Role): string => {
  switch (role) {
    case ROLES.SUPER_ADMIN:
      return "/super-admin";
    case ROLES.TRANSPORT_MANAGER:
      return "/transport-manager";
    case ROLES.DRIVER:
      return "/driver";
    case ROLES.EMPLOYEE:
      return "/employee";
  }
};
