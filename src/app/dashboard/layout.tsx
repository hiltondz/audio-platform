import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: ledgerRows }, { data: profile }] = await Promise.all([
    supabase.from("credits_ledger").select("amount").eq("user_id", user.id),
    supabase.from("profiles").select("display_name").eq("id", user.id).single(),
  ]);

  const creditBalance = (ledgerRows ?? []).reduce((sum, row) => sum + row.amount, 0);

  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader
        email={user.email ?? ""}
        displayName={profile?.display_name ?? null}
        creditBalance={creditBalance}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">{children}</main>
      <SiteFooter />
    </div>
  );
}
