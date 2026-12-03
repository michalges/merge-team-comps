import { AdminLoginForm, AdminPanel, isAuthenticated } from "@/features/admin";
import { getTraits, getTroops } from "@/features/sidebar";

export default async function AdminPage() {
  const isAuth = await isAuthenticated();

  if (!isAuth) {
    return (
      <div className="flex-1 overflow-y-auto">
        <AdminLoginForm />
      </div>
    );
  }

  const troops = await getTroops({ includeHidden: true });
  const traits = await getTraits({ includeHidden: true });

  return <AdminPanel initialTroops={troops} initialTraits={traits} />;
}
