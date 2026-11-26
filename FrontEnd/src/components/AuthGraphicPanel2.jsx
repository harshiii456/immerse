import React from "react";
import logo from "../assets/Immerse_Logo_1.png"; // adjust path if needed

export default function AuthGraphicPanel() {
  return (
    <div className="hidden md:flex w-1/2 h-screen bg-[#0E1416] items-center justify-center px-16">
      
      <div className="max-w-lg w-full">

        {/*  LOGO */}
       <div className="flex justify-center mb-12">
  <img 
    src={logo} 
    alt="Immerse Logo" 
    className="w-30 h-30 object-contain"
  />
</div>

        {/* HERO TEXT */}
         <p className="text-gray-400 text-xl mb-3">
          Build a Strong community by getting
        </p>
        <h1 className="text-5xl font-semibold text-white leading-tight">

          <span className="bg-[linear-gradient(to_right,#07485E_0%,#44B2AA_40%,#44B2AA_65%,#FFBE21_85%,#ED6E32_100%)] bg-clip-text text-transparent">
            Verified
          </span>

          <span className="text-gray-500 mx-3">·</span>

          <span className="bg-[linear-gradient(to_right,#07485E_0%,#44B2AA_40%,#44B2AA_65%,#FFBE21_85%,#ED6E32_100%)] bg-clip-text text-transparent">
            Trusted
          </span>

          <span className="text-gray-500 mx-3">·</span>

          <span className="bg-[linear-gradient(to_right,#07485E_0%,#44B2AA_40%,#44B2AA_65%,#FFBE21_85%,#ED6E32_100%)] bg-clip-text text-transparent">
            Real
          </span>

        </h1>

        {/* Divider */}
        <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-gray-700 to-transparent my-10" />

        <p className="text-2xl font-semibold text-white leading-snug">
          Verified people, safer meetups.
        </p>

        <p className="text-2xl font-semibold bg-gradient-to-r from-teal-400 via-teal-400 to-yellow-400 bg-clip-text text-transparent">
          Know more. Worry less.
        </p>

      </div>
    </div>
  );
}
