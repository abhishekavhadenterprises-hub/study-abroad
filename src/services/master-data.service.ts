import type { MasterDataStore } from "@/types/cip";

export type MasterEntityKey = keyof MasterDataStore;

export interface DependencyCheckResult {
  canDelete: boolean;
  referencedBy: string[];
}

export function checkMasterRecordDependencies(
  entityKey: MasterEntityKey,
  recordId: string,
  master: MasterDataStore,
): DependencyCheckResult {
  const refs: string[] = [];

  if (entityKey === "countries") {
    if (master.provinces.some((p) => p.countryId === recordId)) refs.push("Provinces");
    if (master.universities.some((u) => u.countryId === recordId)) refs.push("Universities");
    if (master.programmes.some((p) => p.countryId === recordId)) refs.push("Programmes");
  } else if (entityKey === "provinces") {
    if (master.cities.some((c) => c.provinceId === recordId)) refs.push("Cities");
    if (master.universities.some((u) => u.provinceId === recordId)) refs.push("Universities");
    if (master.programmes.some((p) => p.provinceId === recordId)) refs.push("Programmes");
  } else if (entityKey === "cities") {
    if (master.universities.some((u) => u.cityId === recordId)) refs.push("Universities");
    if (master.livingExpenses.some((l) => l.cityId === recordId)) refs.push("Living Expenses");
  } else if (entityKey === "universities") {
    if (master.programmes.some((p) => p.universityId === recordId)) refs.push("Programmes");
  } else if (entityKey === "studyLevels") {
    if (master.programmes.some((p) => p.studyLevelId === recordId)) refs.push("Programmes");
  } else if (entityKey === "subjectCategories") {
    if (master.programmes.some((p) => p.subjectCategoryId === recordId)) refs.push("Programmes");
  } else if (entityKey === "eligibilities") {
    if (master.programmes.some((p) => p.eligibilityId === recordId)) refs.push("Programmes");
  } else if (entityKey === "languageTests") {
    if (master.languageRules.some((r) => r.testId === recordId)) refs.push("Language Rules");
  } else if (entityKey === "languageRules") {
    if (master.programmes.some((p) => p.languageRuleId === recordId)) refs.push("Programmes");
  } else if (entityKey === "tuitionFees") {
    if (master.programmes.some((p) => p.tuitionFeeId === recordId)) refs.push("Programmes");
  } else if (entityKey === "livingExpenses") {
    if (master.programmes.some((p) => p.livingExpenseId === recordId)) refs.push("Programmes");
  } else if (entityKey === "lenders") {
    if (master.loanSchemes.some((s) => s.lenderId === recordId)) refs.push("Loan Schemes");
  } else if (entityKey === "counsellors") {
    if (master.consultationSlots.some((s) => s.counsellorId === recordId)) refs.push("Consultation Slots");
  } else if (entityKey === "intakes") {
    if (master.programmes.some((p) => p.intakeIds.includes(recordId))) refs.push("Programmes");
  }

  return {
    canDelete: refs.length === 0,
    referencedBy: refs,
  };
}
