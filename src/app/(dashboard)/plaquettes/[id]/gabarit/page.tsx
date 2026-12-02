import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { TemplateStep } from "@/sections/plaquettes/components/template-step";
import { templateStepAction } from "@/sections/plaquettes/server/actions";
import { getBrochure } from "@/sections/plaquettes/server/brochures";

export const metadata = { title: "Gabarit · Plaquette" };

export default async function GabaritPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ enregistre?: string }>;
}) {
  await requireUser();
  const { id } = await params;
  const brochure = await getBrochure(id);
  if (!brochure) notFound();
  const { enregistre } = await searchParams;
  return <TemplateStep brochureId={id} action={templateStepAction.bind(null, id)} saved={enregistre === "1"} />;
}
