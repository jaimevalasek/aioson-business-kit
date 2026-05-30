import { prisma } from "@/lib/db";

// Aplica a resposta do aioson.com a um evento outbound já sincronizado.
// Para license.created: preenche aioson_license_id + license_key e ativa a licença
// (aioson.com é a autoridade — BR-08).
export async function applyAiosonResponse(
  ev: { eventType: string; licenseId: number | null },
  data: { aioson_license_id?: string; license_key?: string } | null,
): Promise<void> {
  if (!ev.licenseId || ev.eventType !== "license.created" || !data) return;
  await prisma.license.update({
    where: { id: ev.licenseId },
    data: {
      aiosonLicenseId: data.aioson_license_id ?? undefined,
      licenseKey: data.license_key ?? undefined,
      status: "active",
      issuedAt: new Date(),
      lastEventType: "license.created",
    },
  });
}
