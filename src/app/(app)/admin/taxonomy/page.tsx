import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { formatDate } from "@/components/problems/problem-overview";
import { PageHeader, SectionTitle } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/states";
import { requireStaff } from "@/modules/admin/guard";
import { listTaxonomy } from "@/modules/admin/queries";
import { reviewTechnologyAction, updateCategoryAction, updateDomainAction } from "@/modules/moderation/actions";

export const metadata: Metadata = { title: "Taxonomy", robots: { index: false } };

/** Domains, problem types and technology tags are data, managed here (v1 §3, §17.1, Blueprint C4). */
export default function TaxonomyPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="Admin" title="Taxonomy" description="Launch status and availability of domains and problem types (admins), and technology suggestions from creators (moderators)." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Taxonomy />
      </Suspense>
    </div>
  );
}

async function Taxonomy() {
  const staff = await requireStaff("/admin/taxonomy");
  const admin = staff.role === "ADMIN";
  const t = await listTaxonomy();
  return (
    <>
      <section className="flex flex-col gap-3">
        <SectionTitle>Technology suggestions ({t.pendingTech.length})</SectionTitle>
        <p className="text-[13px] text-muted">{t.techCount} approved technologies. Approve suggestions that are real and not duplicates.</p>
        {t.pendingTech.length === 0 ? (
          <p className="text-sm text-muted">No suggestions waiting.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border" aria-label="Technology suggestions">
            {t.pendingTech.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="flex-1 text-sm"><strong className="font-medium">{x.name}</strong> <span className="text-[13px] text-muted">· {x.kind.toLowerCase()} · by @{x.suggestedBy?.username ?? "—"} · {formatDate(x.createdAt)}</span></span>
                <ActionForm action={reviewTechnologyAction} submitLabel="Approve" variant="accent">
                  <input type="hidden" name="technologyId" value={x.id} />
                  <input type="hidden" name="decision" value="approve" />
                </ActionForm>
                <ActionForm action={reviewTechnologyAction} submitLabel="Reject" variant="ghost">
                  <input type="hidden" name="technologyId" value={x.id} />
                  <input type="hidden" name="decision" value="reject" />
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Domains</SectionTitle>
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
          {t.domains.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span className="flex-1 text-sm">{d.name} <span className="text-[13px] text-muted">· {d._count.problems} problems</span></span>
              {admin ? (
                <ActionForm action={updateDomainAction} submitLabel="Save">
                  <input type="hidden" name="domainId" value={d.id} />
                  <select name="launchStatus" defaultValue={d.launchStatus} aria-label={`Launch status of ${d.name}`} className="h-8 rounded-md border border-border bg-panel px-2 text-sm">
                    <option value="FEATURED">Featured</option>
                    <option value="STANDARD">Standard</option>
                    <option value="EARLY_ACCESS">Early access</option>
                  </select>
                  <label className="flex items-center gap-1.5 text-[13px]"><input type="checkbox" name="isActive" defaultChecked={d.isActive} /> Active</label>
                </ActionForm>
              ) : (
                <span className="text-[13px] text-muted">{d.launchStatus.toLowerCase().replace("_", " ")}{d.isActive ? "" : " · inactive"}</span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Problem types</SectionTitle>
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
          {t.categories.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span className="flex-1 text-sm">{c.name} <span className="text-[13px] text-muted">· {c._count.problems} problems</span></span>
              {admin ? (
                <ActionForm action={updateCategoryAction} submitLabel="Save">
                  <input type="hidden" name="categoryId" value={c.id} />
                  <label className="flex items-center gap-1.5 text-[13px]"><input type="checkbox" name="isActive" defaultChecked={c.isActive} /> Active</label>
                </ActionForm>
              ) : (
                <span className="text-[13px] text-muted">{c.isActive ? "active" : "inactive"}</span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
