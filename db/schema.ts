import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const leads = sqliteTable(
  "leads",
  {
    id: text("id").primaryKey(),
    submissionId: text("submission_id").notNull(),
    createdAt: text("created_at").notNull(),
    leadName: text("lead_name").notNull(),
    contactType: text("contact_type").notNull(),
    contactValue: text("contact_value").notNull(),
    consentVersion: text("consent_version").notNull(),
    consentedAt: text("consented_at").notNull(),
    femaleEducation: text("female_education").notNull(),
    maleEducation: text("male_education").notNull(),
    femaleSocial: text("female_social").notNull(),
    maleSocial: text("male_social").notNull(),
    femaleCompany: text("female_company").notNull(),
    femaleHolding: text("female_holding").notNull().default(""),
    femaleRevenue: text("female_revenue").notNull().default(""),
    maleCompany: text("male_company").notNull(),
    maleHolding: text("male_holding").notNull().default(""),
    maleRevenue: text("male_revenue").notNull().default(""),
    birthPlan: text("birth_plan").notNull(),
    pregnancyStage: text("pregnancy_stage").notNull().default(""),
    pregnancyWeeks: integer("pregnancy_weeks").notNull().default(0),
    reportRouteKey: text("report_route_key").notNull(),
    reportRoute: text("report_route").notNull(),
    reportReason: text("report_reason").notNull(),
    reportCycle: text("report_cycle").notNull(),
    reportCost: text("report_cost").notNull(),
    reportSummary: text("report_summary").notNull(),
    reportServiceItems: text("report_service_items").notNull().default("[]"),
  },
  (table) => [
    uniqueIndex("leads_submission_id_unique").on(table.submissionId),
    index("leads_created_at_idx").on(table.createdAt),
    index("leads_contact_value_idx").on(table.contactValue),
  ],
);

export type LeadRecord = typeof leads.$inferSelect;
export type NewLeadRecord = typeof leads.$inferInsert;
