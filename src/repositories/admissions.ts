import {
  getApplications,
  getMyApplications,
  createApplication,
  hasWorkApplication,
  createWorkApplication,
  getWorkApplications,
  updateApplication,
  updateWorkApplication,
  type MockApplication,
  type MockWorkApplication,
} from "@/lib/mock-data";

/** Persistence boundary for admissions/work applications.
 * Current adapter is the mock store. The future Supabase adapter should keep
 * this contract so screens don't know where the data lives.
 */
export interface AdmissionsRepository {
  listApplications(): MockApplication[];
  listMyApplications(): MockApplication[];
  createApplication(input: Parameters<typeof createApplication>[0]): MockApplication;
  updateApplication(id: string, patch: Partial<MockApplication>): void;
  listWorkApplications(): MockWorkApplication[];
  hasWorkApplication(area: WorkArea): boolean;
  createWorkApplication(input: Parameters<typeof createWorkApplication>[0]): MockWorkApplication;
  updateWorkApplication(id: string, patch: Partial<MockWorkApplication>): void;
}

export const admissionsRepository: AdmissionsRepository = {
  listApplications: getApplications,
  listMyApplications: getMyApplications,
  createApplication,
  updateApplication,
  listWorkApplications: getWorkApplications,
  hasWorkApplication,
  createWorkApplication,
  updateWorkApplication,
};
