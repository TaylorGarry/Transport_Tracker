import { ApiError } from "../utils/apiError";
import { getTaskManagerUserModel } from "../models/TaskManagerUser";
import mongoose from "mongoose";
import type { UpdateTaskManagerEmployeeTransportFieldsInput } from "../validators/employeeSchemas";

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const TASK_MANAGER_ACCOUNT_TYPES = [
  "employee",
] as const;

// Only fields approved for the employee directory.
const TASK_MANAGER_EMPLOYEE_PROJECTION = {
  _id: 1,
  empId: 1,
  username: 1,
  realName: 1,
  pseudoName: 1,
  personalEmailId: 1,
  contactNumber: 1,
  department: 1,
  designation: 1,
  officeLocation: 1,
  transportOffice: 1,
  pickupLocation: 1,
  profilePhotoUrl: 1,
  accountType: 1,
  isActive: 1,
  employmentStatus: 1,
  shift: 1,
  shiftStartHour: 1,
  shiftEndHour: 1,
  dob: 1,
  dateOfJoining: 1,
  permanentAddress: 1,
  currentAddress: 1,
  bloodGroup: 1,
  emergencyContactName: 1,
  emergencyContactNumber: 1,
  emergencyContactRelation: 1,
  employmentType: 1,
  docsStatus: 1,
  isCoreTeam: 1,
  isTeamLeader: 1,
  policyDocuments: 1,
  policyAgreement: 1,
  createdAt: 1,
  updatedAt: 1,
};

export interface TaskManagerEmployeeRecord {
  id: string;
  _id: string;
  empId?: string;
  employeeId?: string;
  username?: string;
  realName?: string;
  name: string;
  pseudoName?: string;
  personalEmailId?: string;
  email?: string;
  contactNumber?: string;
  phone?: string;
  department?: string;
  designation?: string;
  officeLocation?: string;
  transportOffice?: string;
  pickupLocation?: string;
  profilePhotoUrl?: string;
  accountType: string;
  isActive?: boolean;
  employmentStatus?: string;
  shift?: string;
  shiftStartHour?: number;
  shiftEndHour?: number;
  dob?: Date;
  dateOfJoining?: Date;
  permanentAddress?: string;
  currentAddress?: string;
  bloodGroup?: string;
  emergencyContactName?: string;
  emergencyContactNumber?: string;
  emergencyContactRelation?: string;
  employmentType?: string;
  docsStatus?: string;
  isCoreTeam?: boolean;
  isTeamLeader?: boolean;
  policyDocuments?: string[];
  policyAgreed?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const sanitizeTaskManagerUser = (user: Record<string, unknown>): TaskManagerEmployeeRecord => {
  const empId = typeof user.empId === "string" ? user.empId : undefined;
  const username = typeof user.username === "string" ? user.username : undefined;
  const realName = typeof user.realName === "string" ? user.realName : undefined;
  const pseudoName = typeof user.pseudoName === "string" ? user.pseudoName : undefined;
  const personalEmailId = typeof user.personalEmailId === "string" ? user.personalEmailId : undefined;
  const contactNumber = typeof user.contactNumber === "string" ? user.contactNumber : undefined;

  return {
    id: String(user._id),
    _id: String(user._id),
    empId,
    employeeId: empId,
    username,
    realName,
    name: realName || username || pseudoName || "Unnamed employee",
    pseudoName,
    personalEmailId,
    email: personalEmailId,
    contactNumber,
    phone: contactNumber,
    department: typeof user.department === "string" ? user.department : undefined,
    designation: typeof user.designation === "string" ? user.designation : undefined,
    officeLocation: typeof user.officeLocation === "string" ? user.officeLocation : undefined,
    transportOffice: typeof user.transportOffice === "string" ? user.transportOffice : undefined,
    pickupLocation: typeof user.pickupLocation === "string" ? user.pickupLocation : undefined,
    profilePhotoUrl: typeof user.profilePhotoUrl === "string" ? user.profilePhotoUrl : undefined,
    accountType: String(user.accountType),
    isActive: typeof user.isActive === "boolean" ? user.isActive : undefined,
    employmentStatus: typeof user.employmentStatus === "string" ? user.employmentStatus : undefined,
    shift: typeof user.shift === "string" ? user.shift : undefined,
    shiftStartHour: typeof user.shiftStartHour === "number" ? user.shiftStartHour : undefined,
    shiftEndHour: typeof user.shiftEndHour === "number" ? user.shiftEndHour : undefined,
    dob: user.dob instanceof Date ? user.dob : undefined,
    dateOfJoining: user.dateOfJoining instanceof Date ? user.dateOfJoining : undefined,
    permanentAddress: typeof user.permanentAddress === "string" ? user.permanentAddress : undefined,
    currentAddress: typeof user.currentAddress === "string" ? user.currentAddress : undefined,
    bloodGroup: typeof user.bloodGroup === "string" ? user.bloodGroup : undefined,
    emergencyContactName: typeof user.emergencyContactName === "string" ? user.emergencyContactName : undefined,
    emergencyContactNumber: typeof user.emergencyContactNumber === "string" ? user.emergencyContactNumber : undefined,
    emergencyContactRelation: typeof user.emergencyContactRelation === "string" ? user.emergencyContactRelation : undefined,
    employmentType: typeof user.employmentType === "string" ? user.employmentType : undefined,
    docsStatus: typeof user.docsStatus === "string" ? user.docsStatus : undefined,
    isCoreTeam: typeof user.isCoreTeam === "boolean" ? user.isCoreTeam : undefined,
    isTeamLeader: typeof user.isTeamLeader === "boolean" ? user.isTeamLeader : undefined,
    policyDocuments: Array.isArray(user.policyDocuments) ? user.policyDocuments.filter((item): item is string => typeof item === "string") : undefined,
    policyAgreed: typeof (user.policyAgreement as Record<string, unknown> | undefined)?.agreed === "boolean" ? Boolean((user.policyAgreement as Record<string, unknown>).agreed) : undefined,
    createdAt: user.createdAt instanceof Date ? user.createdAt : undefined,
    updatedAt: user.updatedAt instanceof Date ? user.updatedAt : undefined,
  };
};

export const getMyTaskManagerProfile = async (id: string) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid employee ID.", "INVALID_EMPLOYEE_ID");
  const TaskManagerUser = getTaskManagerUserModel();
  const user = await TaskManagerUser.findById(id).select(TASK_MANAGER_EMPLOYEE_PROJECTION).lean();
  if (!user) throw new ApiError(404, "Employee not found.", "EMPLOYEE_NOT_FOUND");
  const profile = sanitizeTaskManagerUser(user as Record<string, unknown>);
  const {
    designation: _designation,
    employmentStatus: _employmentStatus,
    employmentType: _employmentType,
    shift: _shift,
    shiftStartHour: _shiftStartHour,
    shiftEndHour: _shiftEndHour,
    dateOfJoining: _dateOfJoining,
    dob: _dob,
    bloodGroup: _bloodGroup,
    emergencyContactName: _emergencyContactName,
    emergencyContactNumber: _emergencyContactNumber,
    emergencyContactRelation: _emergencyContactRelation,
    docsStatus: _docsStatus,
    policyAgreed: _policyAgreed,
    ...visibleProfile
  } = profile;
  return visibleProfile;
};

const taskManagerEmployeeFilter = {
  accountType: { $in: [...TASK_MANAGER_ACCOUNT_TYPES] },
};

export const getTaskManagerEmployeesByIds = async (ids: string[]) => {
  const uniqueIds = [...new Set(ids.filter((id) => mongoose.isValidObjectId(id)))];
  if (uniqueIds.length === 0) return new Map<string, TaskManagerEmployeeRecord>();

  const TaskManagerUser = getTaskManagerUserModel();
  const users = await TaskManagerUser.find({
    ...taskManagerEmployeeFilter,
    _id: { $in: uniqueIds },
  })
    .select(TASK_MANAGER_EMPLOYEE_PROJECTION)
    .lean();

  return new Map(
    users.map((user: Record<string, unknown>) => {
      const employee = sanitizeTaskManagerUser(user);
      return [employee.id, employee];
    }),
  );
};

export const ensureTaskManagerEmployee = async (id: string) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid employee ID.", "INVALID_EMPLOYEE_ID");
  }

  const employees = await getTaskManagerEmployeesByIds([id]);
  const employee = employees.get(id);
  if (!employee) {
    throw new ApiError(404, "Employee not found.", "EMPLOYEE_NOT_FOUND");
  }
  if (employee.isActive !== true) {
    throw new ApiError(400, "Inactive employees cannot be assigned.", "EMPLOYEE_INACTIVE");
  }
  return employee;
};

export const ensureTaskManagerEmployees = async (ids: string[]) => {
  const uniqueIds = [...new Set(ids)];
  const invalidId = uniqueIds.find((id) => !mongoose.isValidObjectId(id));
  if (invalidId) {
    throw new ApiError(400, "Invalid employee ID.", "INVALID_EMPLOYEE_ID");
  }

  const employees = await getTaskManagerEmployeesByIds(uniqueIds);
  for (const id of uniqueIds) {
    const employee = employees.get(id);
    if (!employee) {
      throw new ApiError(404, "Employee not found.", "EMPLOYEE_NOT_FOUND");
    }
    if (employee.isActive !== true) {
      throw new ApiError(400, "Inactive employees cannot be assigned.", "EMPLOYEE_INACTIVE");
    }
  }
  return employees;
};

export const findTaskManagerEmployeesByIdentifiers = async (identifiers: string[]) => {
  const patterns = [...new Set(identifiers.map((value) => value.trim()).filter(Boolean))]
    .map((value) => new RegExp(`^${escapeRegExp(value)}$`, "i"));
  if (patterns.length === 0) return [];

  const TaskManagerUser = getTaskManagerUserModel();
  const users = await TaskManagerUser.find({
    ...taskManagerEmployeeFilter,
    isActive: true,
    $or: [
      { empId: { $in: patterns } },
      { username: { $in: patterns } },
      { pseudoName: { $in: patterns } },
      { personalEmailId: { $in: patterns } },
    ],
  })
    .select(TASK_MANAGER_EMPLOYEE_PROJECTION)
    .lean();

  return users.map((user: Record<string, unknown>) => sanitizeTaskManagerUser(user));
};

export const findTaskManagerEmployeeIdsBySearch = async (search: string) => {
  const term = search.trim();
  if (!term) return [];

  const regex = new RegExp(escapeRegExp(term), "i");
  const TaskManagerUser = getTaskManagerUserModel();
  const users = await TaskManagerUser.find({
    ...taskManagerEmployeeFilter,
    $or: [
      { empId: regex },
      { username: regex },
      { realName: regex },
      { pseudoName: regex },
      { personalEmailId: regex },
      { contactNumber: regex },
      { department: regex },
      { designation: regex },
      { officeLocation: regex },
      { transportOffice: regex },
      { pickupLocation: regex },
    ],
  })
    .select("_id")
    .lean();

  return users.map((user: { _id: { toString(): string } }) => user._id.toString());
};

export const getTaskManagerEmployeeByIdentifier = async (identifier: string) => {
  return getTaskManagerEmployeeByIdentifiers([identifier]);
};

export const getTaskManagerEmployeeByIdentifiers = async (identifiers: string[]) => {
  const employees = await findTaskManagerEmployeesByIdentifiers(identifiers);
  if (employees.length === 0) {
    throw new ApiError(404, "Employee not found.", "EMPLOYEE_NOT_FOUND");
  }
  if (employees.length > 1) {
    throw new ApiError(409, "Employee identifier is ambiguous.", "EMPLOYEE_IDENTIFIER_AMBIGUOUS");
  }
  return employees[0];
};

export interface ListTaskManagerEmployeesParams {
  search?: string;
  status?: "active" | "inactive" | "";
  page?: number;
  limit?: number;
}

export const listTaskManagerEmployees = async (
  params: ListTaskManagerEmployeesParams,
) => {
  const TaskManagerUser = getTaskManagerUserModel();

  const page = Math.max(1, Math.floor(params.page ?? 1));
  const limit = Math.min(100, Math.max(1, Math.floor(params.limit ?? 20)));

  const filter: Record<string, unknown> = { ...taskManagerEmployeeFilter };

  if (params.status === "active") {
    filter.isActive = true;
  } else if (params.status === "inactive") {
    filter.isActive = false;
  }

  const search = params.search?.trim();

  if (search) {
    const regex = new RegExp(escapeRegExp(search), "i");

    filter.$or = [
      { empId: regex },
      { username: regex },
      { realName: regex },
      { personalEmailId: regex },
      { contactNumber: regex },
      { department: regex },
      { designation: regex },
      { transportOffice: regex },
      { officeLocation: regex },
      { pickupLocation: regex },
      { accountType: regex },
    ];
  }

  const [users, total] = await Promise.all([
    TaskManagerUser.find(filter)
      .select(TASK_MANAGER_EMPLOYEE_PROJECTION)
      .sort({ realName: 1, username: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    TaskManagerUser.countDocuments(filter),
  ]);

  return {
    items: users.map((user) =>
      sanitizeTaskManagerUser(user as Record<string, unknown>)
    ),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
};

export const getTaskManagerEmployeeById = async (id: string) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid employee ID.", "INVALID_EMPLOYEE_ID");
  }

  const TaskManagerUser = getTaskManagerUserModel();
  const user = await TaskManagerUser.findOne({
    _id: id,
    ...taskManagerEmployeeFilter,
  })
    .select(TASK_MANAGER_EMPLOYEE_PROJECTION)
    .lean();

  if (!user) {
    throw new ApiError(404, "Employee not found.", "EMPLOYEE_NOT_FOUND");
  }

  return sanitizeTaskManagerUser(user as Record<string, unknown>);
};

export const updateTaskManagerEmployeeTransportFields = async (
  id: string,
  input: UpdateTaskManagerEmployeeTransportFieldsInput,
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid employee ID.", "INVALID_EMPLOYEE_ID");
  }
  const TaskManagerUser = getTaskManagerUserModel();
  const result = await TaskManagerUser.updateOne(
    { _id: id, ...taskManagerEmployeeFilter },
     { $set: { pickupLocation: input.pickupLocation, transportOffice: input.transportOffice } },
  );
  if (result.matchedCount === 0) {
    throw new ApiError(404, "Employee not found.", "EMPLOYEE_NOT_FOUND");
  }
  return getTaskManagerEmployeeById(id);
};

export const getTaskManagerEmployeeSummary = async () => {
  const TaskManagerUser = getTaskManagerUserModel();

  const baseFilter = taskManagerEmployeeFilter;

  const [total, active, inactive, departments] = await Promise.all([
    TaskManagerUser.countDocuments(baseFilter),
    TaskManagerUser.countDocuments({
      ...baseFilter,
      isActive: true,
    }),
    TaskManagerUser.countDocuments({
      ...baseFilter,
      isActive: false,
    }),
    TaskManagerUser.distinct("department", baseFilter),
  ]);

  return {
    total,
    active,
    inactive,
    departments: departments.filter(
      (department: unknown) =>
        typeof department === "string" && department.trim().length > 0,
    ).length,
  };
};
