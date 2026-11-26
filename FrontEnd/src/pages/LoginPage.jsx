import React from "react";
import AuthGraphicPanel from "../components/AuthGraphicPanel";
import Login from "../components/Login";

export default function LoginPage() {
  return (
<div className="flex">
  <AuthGraphicPanel />

  {/* Right side login */}
  <div className="w-full md:w-1/2">
    <Login />
  </div>
</div>

    );

}
