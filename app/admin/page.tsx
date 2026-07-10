import { chatGPTSignOutPath, requireChatGPTUser } from "@/app/chatgpt-auth";
import { AdminDashboard } from "@/components/AdminDashboard";
import { isRuntimeAdminEmail } from "@/lib/admin-authorization";

export const dynamic = "force-dynamic";

async function ProtectedAdmin() {
  const user = await requireChatGPTUser("/admin");
  if (!isRuntimeAdminEmail(user.email)) {
    return (
      <main className="admin-shell admin-access-denied">
        <section className="admin-card">
          <p className="eyebrow">ACCESS DENIED</p>
          <h1>当前账号没有后台权限</h1>
          <p>你正在使用 {user.email} 登录。请切换到已授权的管理员 ChatGPT 账号。</p>
          <a className="primary-button admin-link-button" href={chatGPTSignOutPath("/admin")}>退出并切换账号</a>
        </section>
      </main>
    );
  }
  return <AdminDashboard userEmail={user.email} signOutPath={chatGPTSignOutPath("/")} />;
}

export default function AdminPage() {
  return <ProtectedAdmin />;
}
