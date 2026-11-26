import AuthGraphicPanel2 from "../components/AuthGraphicPanel2";
import Signup from "../components/SignUp";

export default function SignUpPage() {
  return (
    <div className="flex">
      <AuthGraphicPanel2 />

      <div className="w-full md:w-1/2">
        <Signup />
      </div>
    </div>
  );
}
