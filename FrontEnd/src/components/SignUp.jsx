import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    institution: "",
    personalEmail: "",
    universityEmail: "",
    birthDate: "",
    phone: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const isPhoneValid = form.phone.length === 10;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm({
      ...form,
      [name]: name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value,
    });
  };

  const validateForm = () => {
    if (!form.fullName || !form.personalEmail || !form.phone) {
      return "Required fields missing";
    }
    if (!isPhoneValid) {
      return "Phone number must be exactly 10 digits";
    }
    return "";
  };

  const handleSignup = async () => {
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      await new Promise((resolve) => setTimeout(resolve, 300));
      setSuccess("Direct signup is currently unavailable. Please use Google Sign-In on the login page.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async () => {
    try {
      setVerifyingEmail(true);
      await new Promise((resolve) => setTimeout(resolve, 300));
      alert("Email verification is not available right now. Please continue with Google Sign-In.");
    } finally {
      setVerifyingEmail(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#000] text-white">
      <div className="w-full max-w-lg bg-[#0E1416] p-8 rounded-2xl shadow-lg">
        <h1 className="text-gray-300 lg font-semibold text-left mb-6">Sign Up to Immerse</h1>

        <input
          name="fullName"
          value={form.fullName}
          onChange={handleChange}
          type="text"
          placeholder="Full Name"
          className="w-full p-3 mb-4 rounded-lg bg-[#1A2326] border border-gray-700 focus:outline-none focus:border-teal-500"
        />

        <input
          name="phone"
          value={form.phone}
          onChange={handleChange}
          type="tel"
          placeholder="Phone Number"
          className={`w-full p-3 mb-6 rounded-lg bg-[#1A2326] border focus:outline-none ${
            isPhoneValid
              ? "border-green-500 focus:border-green-500"
              : "border-gray-700 focus:border-teal-500"
          }`}
        />

        <button className="w-full mb-4 bg-[#1A2326] border border-gray-700 p-3 rounded-lg hover:border-teal-500">
          Verify with DigiLocker
        </button>

        <input
          name="institution"
          value={form.institution}
          onChange={handleChange}
          type="text"
          placeholder="Educational Institution"
          className="w-full p-3 mb-4 rounded-lg bg-[#1A2326] border border-gray-700 focus:outline-none focus:border-teal-500"
        />

        <input
          name="personalEmail"
          value={form.personalEmail}
          onChange={handleChange}
          type="email"
          placeholder="Personal Email"
          className="w-full p-3 mb-4 rounded-lg bg-[#1A2326] border border-gray-700 focus:outline-none focus:border-teal-500"
        />

        <div className="flex gap-2 mb-4">
          <input
            name="universityEmail"
            value={form.universityEmail}
            onChange={handleChange}
            type="email"
            placeholder="University Email"
            className="flex-1 p-3 rounded-lg bg-[#1A2326] border border-gray-700 focus:outline-none focus:border-teal-500"
          />
          <button
            onClick={handleVerifyEmail}
            disabled={verifyingEmail}
            className="px-4 bg-teal-500 rounded-lg text-sm disabled:opacity-50"
          >
            {verifyingEmail ? "Sending..." : "Verify"}
          </button>
        </div>

        <input
          name="birthDate"
          value={form.birthDate}
          onChange={handleChange}
          type="date"
          className="w-full p-3 mb-4 rounded-lg bg-[#1A2326] border border-gray-700 focus:outline-none focus:border-teal-500"
        />

        {error && <p className="text-red-400 text-sm mb-3">{error}</p>}
        {success && <p className="text-green-400 text-sm mb-3">{success}</p>}

        <button
          onClick={handleSignup}
          disabled={loading || !isPhoneValid}
          className="w-full bg-teal-500 hover:bg-teal-600 p-3 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Creating..." : "Create Account"}
        </button>

        <p className="text-sm text-gray-400 text-center mt-6">
          Already have an account?{" "}
          <span
            className="text-teal-400 cursor-pointer"
            onClick={() => navigate("/")}
          >
            Login
          </span>
        </p>
      </div>
    </div>
  );
}
