export type StaffEmployee = {
  id: string;
  name: string;
  payCycle: string;
  active: boolean;
  jobRole: string | null;
  salaryAmount: number | string;
  phone: string | null;
};

export type StaffResponse = {
  employees: StaffEmployee[];
  total: number;
};

export type StaffStatusFilter = "all" | "active" | "inactive";
