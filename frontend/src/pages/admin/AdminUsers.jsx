import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../../api/client.js";
import { useAuth } from "../../context/AuthContext.jsx";

export default function AdminUsers() {
  const { admin } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ username: "", password: "", role: "staff" });

  async function load() {
    setLoading(true);
    try {
      const data = await api("/auth/users", { auth: true });
      setUsers(data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (admin && admin.role !== "owner") {
    return <Navigate to="/admin" replace />;
  }

  async function createUser(e) {
    e.preventDefault();
    try {
      await api("/auth/users", { method: "POST", body: form, auth: true });
      setForm({ username: "", password: "", role: "staff" });
      await load();
    } catch (err) {
      alert(err.message);
    }
  }

  async function changeRole(id, role) {
    try {
      await api(`/auth/users/${id}`, { method: "PUT", body: { role }, auth: true });
      await load();
    } catch (err) {
      alert(err.message);
    }
  }

  async function resetPassword(id) {
    const pwd = prompt("New password (min 15 chars):");
    if (!pwd) return;
    try {
      await api(`/auth/users/${id}`, { method: "PUT", body: { password: pwd }, auth: true });
      alert("Password updated");
    } catch (err) {
      alert(err.message);
    }
  }

  async function removeUser(id) {
    if (!confirm("Delete this admin?")) return;
    try {
      await api(`/auth/users/${id}`, { method: "DELETE", auth: true });
      await load();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Admins</h1>

      <form onSubmit={createUser} className="card p-5 grid sm:grid-cols-4 gap-3">
        <div className="sm:col-span-1">
          <label className="label">Username</label>
          <input
            className="input"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            required
            minLength={2}
          />
        </div>
        <div className="sm:col-span-1">
          <label className="label">Password</label>
          <input
            type="password"
            className="input"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
            minLength={15}
            maxLength={72}
          />
        </div>
        <div className="sm:col-span-1">
          <label className="label">Role</label>
          <select
            className="input"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            <option value="staff">Staff</option>
            <option value="owner">Owner</option>
          </select>
        </div>
        <div className="sm:col-span-1 flex items-end">
          <button className="btn-primary w-full">Add admin</button>
        </div>
      </form>

      {error ? <div className="text-sm text-red-600">{error}</div> : null}

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-neutral-600">
            <tr>
              <th className="text-left font-medium px-4 py-2">Username</th>
              <th className="text-left font-medium px-4 py-2">Role</th>
              <th className="text-left font-medium px-4 py-2">Created</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((u) => (
              <tr key={u._id}>
                <td className="px-4 py-2 font-medium">{u.username}</td>
                <td className="px-4 py-2">
                  <select
                    value={u.role || "staff"}
                    onChange={(e) => changeRole(u._id, e.target.value)}
                    className="text-xs rounded-md border border-neutral-300 px-2 py-1"
                  >
                    <option value="staff">Staff</option>
                    <option value="owner">Owner</option>
                  </select>
                </td>
                <td className="px-4 py-2 text-neutral-600">
                  {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                </td>
                <td className="px-4 py-2 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => resetPassword(u._id)}
                      className="btn-ghost text-xs"
                    >
                      Reset password
                    </button>
                    <button
                      type="button"
                      onClick={() => removeUser(u._id)}
                      className="btn-ghost text-xs text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && users.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-neutral-500">
                  No admins.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
