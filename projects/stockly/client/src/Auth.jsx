
import { useEffect, useState } from "react";
import { Boxes, LockKeyhole, Mail, User, Eye, EyeOff } from "lucide-react";
import "./Auth.css";

const AUTH_API = "http://localhost:5000/api/auth";

function Auth({ onLogin }) {
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checking, setChecking] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  useEffect(() => {
    const checkSetup = async () => {
      try {
        const response = await fetch(`${AUTH_API}/setup-status`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to check setup.");
        }

        setNeedsSetup(data.needsSetup);
      } catch (err) {
        setError(err.message);
      } finally {
        setChecking(false);
      }
    };

    checkSetup();
  }, []);

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${AUTH_API}/${needsSetup ? "register" : "login"}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(
            needsSetup
              ? form
              : {
                  email: form.email,
                  password: form.password
                }
          )
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed.");
      }

      if (!data.token || !data.user) {
        throw new Error("Invalid server response.");
      }

      onLogin(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <Boxes size={30} />
          <p>Checking account setup...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-logo">
            <Boxes size={25} />
          </div>
          <h2>Stockly</h2>
          <p>Inventory & Billing Management</p>
        </div>

        <div className="auth-heading">
          <h1>{needsSetup ? "Create Admin Account" : "Welcome Back"}</h1>
          <p>
            {needsSetup
              ? "Set up your first administrator account."
              : "Sign in to continue to your workspace."}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {needsSetup && (
            <div className="auth-field">
              <label>Full Name</label>
              <div className="auth-input">
                <User size={17} />
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  required
                />
              </div>
            </div>
          )}

          <div className="auth-field">
            <label>Email Address</label>
            <div className="auth-input">
              <Mail size={17} />
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <label>Password</label>
            <div className="auth-input">
              <LockKeyhole size={17} />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
                minLength={6}
                required
              />
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {error && <div className="auth-error">{error}</div>}

          <button className="auth-submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : needsSetup
              ? "Create Admin Account"
              : "Sign In"}
          </button>
        </form>

        <div className="auth-footer">
          <span>Secure access to your business workspace</span>
        </div>
      </div>
    </div>
  );
}

export default Auth;
