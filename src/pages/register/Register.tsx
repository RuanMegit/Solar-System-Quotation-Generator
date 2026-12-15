import { useState } from "react";
import "./Register.css";

interface RegisterForm {
  email: string;
  password: string;
  company_name: string;
  registration_number: string;
  contact_name: string;
  phone: string;
  address: string;
  bank_name: string;
  account_holder: string;
  account_number: string;
  branch_code: string;
}

const initialForm: RegisterForm = {
  email: "",
  password: "",
  company_name: "",
  registration_number: "",
  contact_name: "",
  phone: "",
  address: "",
  bank_name: "",
  account_holder: "",
  account_number: "",
  branch_code: "",
};

function Register() {
  const [form, setForm] = useState<RegisterForm>(initialForm);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = event.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch("http://localhost:5000/api/companies", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Registration failed.");
        return;
      }

      setMessage("Company registered successfully!");
      setForm(initialForm);
    } catch {
      setMessage("Could not connect to the backend. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">
        <div className="register-heading">
          <h1>Register your company</h1>
          <p>Create an account to manage your solar business.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <h2>Login details</h2>

          <div className="register-field">
            <label htmlFor="email">Email address *</label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="password">Password *</label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          <h2>Company details</h2>

          <div className="register-field">
            <label htmlFor="company_name">Company name *</label>
            <input
              id="company_name"
              name="company_name"
              value={form.company_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="registration_number">Registration number</label>
            <input
              id="registration_number"
              name="registration_number"
              value={form.registration_number}
              onChange={handleChange}
            />
          </div>

          <div className="register-field">
            <label htmlFor="contact_name">Contact person</label>
            <input
              id="contact_name"
              name="contact_name"
              value={form.contact_name}
              onChange={handleChange}
            />
          </div>

          <div className="register-field">
            <label htmlFor="phone">Phone number</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
            />
          </div>

          <div className="register-field">
            <label htmlFor="address">Company address</label>
            <textarea
              id="address"
              name="address"
              value={form.address}
              onChange={handleChange}
              rows={3}
            />
          </div>

          <h2>Banking details</h2>

          <div className="register-field">
            <label htmlFor="bank_name">Bank name</label>
            <input
              id="bank_name"
              name="bank_name"
              value={form.bank_name}
              onChange={handleChange}
            />
          </div>

          <div className="register-field">
            <label htmlFor="account_holder">Account holder</label>
            <input
              id="account_holder"
              name="account_holder"
              value={form.account_holder}
              onChange={handleChange}
            />
          </div>

          <div className="register-field">
            <label htmlFor="account_number">Account number</label>
            <input
              id="account_number"
              name="account_number"
              value={form.account_number}
              onChange={handleChange}
            />
          </div>

          <div className="register-field">
            <label htmlFor="branch_code">Branch code</label>
            <input
              id="branch_code"
              name="branch_code"
              value={form.branch_code}
              onChange={handleChange}
            />
          </div>

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Registering..." : "Register company"}
          </button>

          {message && (
            <p className="register-message" role="status">
              {message}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

export default Register;
