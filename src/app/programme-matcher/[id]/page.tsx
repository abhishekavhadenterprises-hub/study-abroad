import { ProgrammeDetailsView } from "@/features/programme-matcher/programme-details-view";

export default async function ProgrammeDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProgrammeDetailsView programmeId={id} />;
}
