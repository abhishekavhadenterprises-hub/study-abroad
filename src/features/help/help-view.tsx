"use client";

import { useMemo, useState } from "react";
import { HelpCircle, MessageSquarePlus } from "lucide-react";
import {
  Card,
  CardTitle,
  EmptyState,
  MagneticButton,
  PageHeader,
  SegmentedPills,
  TextInput,
} from "@/components/shared/ui-kit";
import { useCIPStore } from "@/store/cip-store";

interface FaqItem {
  id: string;
  topic: "all" | "matcher" | "pr" | "loan" | "profile";
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    id: "f1",
    topic: "profile",
    question: "How does the Central Student Profile connect to the three tools?",
    answer:
      "Your academic records, language scores, non-overlapping work experience, preferences, and financial funding flow into Programme Matcher, PR Pathway Simulator, and Education Loan Calculator automatically. Saving profile changes updates matches immediately and flags saved PR/Loan plans as Requires Recalculation without overwriting your custom assumptions.",
  },
  {
    id: "f2",
    topic: "matcher",
    question: "Why does Admission Probability show 'Admission Estimate Unavailable'?",
    answer:
      "CIP separates profile compatibility (weighted Academic 30%, Language 20%, Budget 20%, Preferences 15%, Experience 10%, Intake 5%) from admission probability. Numerical admission odds are only shown when backed by a validated prediction model and reliable historical data.",
  },
  {
    id: "f3",
    topic: "matcher",
    question: "Can a high compatibility score override a failed mandatory requirement?",
    answer:
      "No. Mandatory eligibility (prior qualification, minimum percentage, backlog limit, language floor, and required work experience) is evaluated strictly first. Failed mandatory criteria always mark the programme as Requirements not met.",
  },
  {
    id: "f4",
    topic: "pr",
    question: "Which countries are supported in the PR Pathway Simulator?",
    answer:
      "Canada is currently supported with an illustrative Express Entry / PGWP demonstration ruleset (version CA-DEMO-2026.12). Other destinations clearly display 'Calculation Unavailable' with destination-specific guidance instead of invented CRS scores.",
  },
  {
    id: "f5",
    topic: "pr",
    question: "Do simulated CRS scores guarantee an Invitation to Apply or PR approval?",
    answer:
      "No. Immigration policies, draw cut-offs, and post-graduation work rules change frequently. Simulation results are illustrative planning scenarios only and should be reviewed with an Immigration Counsellor.",
  },
  {
    id: "f6",
    topic: "loan",
    question: "How are multi-currency expenses and EMIs calculated?",
    answer:
      "Every expense is converted into the selected calculation currency using the active Exchange Rate Master. One-time fees are counted once, while recurring expenses multiply by their study periods. Standard EMIs use reducing-balance formula P*r*(1+r)^n / ((1+r)^n - 1), and 0% interest loans divide principal evenly by tenure months.",
  },
  {
    id: "f7",
    topic: "loan",
    question: "Does the Loan Readiness percentage indicate loan approval odds?",
    answer:
      "No. Loan Readiness strictly measures information and document completeness across your profile, expenses, funding, income, co-applicant, and collateral details.",
  },
];

export function HelpSupportView() {
  const { openBookingModal } = useCIPStore();
  const [topic, setTopic] = useState<FaqItem["topic"]>("all");
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return FAQS.filter((f) => {
      if (topic !== "all" && f.topic !== topic) return false;
      if (query && !`${f.question} ${f.answer}`.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [q, topic]);

  return (
    <>
      <PageHeader
        title="Help & Support"
        subtitle="Contextual guidance and FAQs for Programme Matcher, PR Pathway Simulator, and Education Loan Calculator."
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Help & Support" }]}
        actions={
          <MagneticButton
            variant="primary"
            onClick={() => openBookingModal({ category: "Programme Counselling" })}
          >
            <MessageSquarePlus className="h-4 w-4" />
            Book Advisor Call
          </MagneticButton>
        }
      />

      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedPills<FaqItem["topic"]>
            id="help-topics"
            label="Help topics"
            value={topic}
            onChange={setTopic}
            options={[
              { id: "all", label: "All Topics" },
              { id: "profile", label: "Student Profile" },
              { id: "matcher", label: "Programme Matcher" },
              { id: "pr", label: "PR Simulator" },
              { id: "loan", label: "Education Loan" },
            ]}
          />
          <TextInput
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search FAQs..."
            className="w-64 sm:w-72"
          />
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No matching help articles"
          description="Try clearing your search term or switching back to All Topics."
        />
      ) : (
        <div className="grid gap-3">
          {filtered.map((item) => (
            <Card key={item.id}>
              <CardTitle className="text-base">{item.question}</CardTitle>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.answer}</p>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
